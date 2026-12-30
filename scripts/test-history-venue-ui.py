"""Check the real season UI with only the external image bytes simulated."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from threading import Thread
from urllib.parse import unquote

from playwright.sync_api import sync_playwright


class Server(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser, origin, width):
    page = browser.new_page(viewport={"width": width, "height": 850}, has_touch=True)
    page.set_default_timeout(5000)
    errors, requests = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: requests.append(unquote(req.url)))
    page.route("https://**", lambda route: route.abort())
    page.route("https://upload.wikimedia.org/**", lambda route: route.fulfill(
        content_type="image/svg+xml", body='<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"/>'))
    q = page.locator
    card = q(".season-stop .venue-card")
    image = card.locator(".venue-photo img")

    def visit(name):
        q(".venue-track button").filter(has_text=name).first.tap()
        card.get_by_text(name, exact=True).first.wait_for()
        assert card.locator("details:not([open])").count()
        card.locator("summary").click()
        assert card.locator(".sf-stats").count(), f"No historical statistics for {name}"
        assert card.evaluate("c=>c.getBoundingClientRect().top >= document.querySelector('.atlas-canvas').getBoundingClientRect().bottom")
        assert card.evaluate("c=>c.scrollWidth<=c.clientWidth+1")
        assert "81,441" not in card.text_content() and "$" not in card.text_content()

    def stat(label):
        return card.locator(".sf-stat").filter(has_text=label).locator("dd").inner_text()

    page.goto(origin + "/#season=1960&archiveTeam=GB")
    visit("Milwaukee County Stadium")
    image.wait_for()
    assert "1960.jpg" in image.get_attribute("src") and "Braves" in image.get_attribute("alt")
    assert image.evaluate("i=>i.getBoundingClientRect().width>=i.closest('figure').clientWidth-1")
    assert "Sep 1960" in card.inner_text() and "Jahnke" in card.inner_text()
    assert "36,011" not in card.text_content()
    assert stat("Games · 1960") == "2" and stat("Opened") == "1953"
    assert card.locator("details").evaluate("c=>getComputedStyle(c).borderLeftColor==='rgb(32, 55, 49)'")
    card.locator(".venue-photo button").press("Enter")
    dialog = page.get_by_role("dialog")
    assert "cropped" in dialog.inner_text() and "Robert Jahnke" in dialog.inner_text()
    assert dialog.locator('a[href="https://creativecommons.org/licenses/by/2.0/"]').count()
    assert dialog.locator('a[href*="commons.wikimedia.org/wiki/File:Milwaukee_Braves"]').count()
    dialog.get_by_role("button", name="Second view").click()
    dialog.locator('img[src$="1960-2.jpg"]').wait_for()
    assert dialog.locator('a[href$="1960-2.jpg"]').is_visible()
    page.keyboard.press("Escape")

    visit("Original City Stadium")
    image.wait_for()
    assert "City_Stadium_(NBY_2272)" in unquote(image.get_attribute("src"))
    assert "1948" in card.inner_text() and "Newberry" in card.inner_text()
    assert stat("Opened") == "1925" and "32,154" not in card.text_content()
    page.get_by_role("button", name="Next stadium").click()
    card.get_by_text("Borchert Field", exact=True).wait_for()
    assert not card.locator(".venue-photo").count()

    q(".venue-track button").filter(has_text="City Stadium").last.tap()
    card.locator("summary").press("Enter")
    card.get_by_text("City Stadium", exact=True).wait_for()
    assert stat("Seats · 1960") == "32,154" and stat("Games · 1960") == "4"
    assert stat("Renamed") == "1965" and not card.locator(".venue-photo").count()
    card.locator(".venue-source-toggle").click()
    assert card.locator('.venue-more a[href*="lambeaus-return-to-green-bay"]').is_visible()
    visit("Lambeau Field")
    assert stat("Former name") == "City Stadium"
    assert stat("Seats · 1965") == "50,852" and "32,154" not in card.inner_text()
    assert not card.locator(".venue-photo").count()

    page.get_by_role("button", name="Return to selected game").click()
    q(".season-next").evaluate("b=>{for(let i=0;i<7;i++)b.click()}")
    assert not image.is_visible()
    assert not card.locator(".sf-stats").is_visible()
    card.locator("summary").tap()
    image.wait_for()
    assert "1960.jpg" in image.get_attribute("src")
    q(".game-position").press("ArrowRight")
    assert "Briggs Stadium" in card.inner_text() and not card.locator(".venue-photo").count()

    page.route("https://upload.wikimedia.org/**", lambda route: route.abort())
    with page.expect_event("requestfailed", predicate=lambda req: "Milwaukee_Braves" in req.url):
        visit("Milwaukee County Stadium")
    assert not card.locator(".venue-photo").count()
    assert "Jahnke" not in card.inner_text() and stat("Games · 1960") == "2"
    assert not any("pageimages" in url or "LambeaufieldGreenbay" in url or "06CountyStadium" in url for url in requests)
    page.goto(origin + "/#season=1994&archiveTeam=GB")
    q(".route-pin.selected").wait_for()
    before = len(requests)
    visit("Milwaukee County Stadium")
    assert "1994" in card.inner_text() and not card.locator(".venue-photo").count()
    assert any("Milwaukee_Braves_at_Milwaukee_County_Stadium_1960" in url for url in requests[before:])
    assert not errors, errors
    page.close()


with ThreadingHTTPServer(("127.0.0.1", 8127), Server) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375, 1280):
        check(browser, f"http://127.0.0.1:{server.server_port}", width)
        print("Historical venue cards passed", width)
    browser.close()
    server.shutdown()
