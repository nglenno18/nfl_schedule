"""Offline Chromium test of the archive links, using an ephemeral local port."""
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

with ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375, 1280):
        p = browser.new_page(viewport={"width": width, "height": 820}, has_touch=True)
        p.set_default_timeout(6000)
        p.route("https://**", lambda r: r.abort())
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        q = p.locator
        p.goto(f"http://127.0.0.1:{server.server_port}/#season=1940&archiveTeam=CHI")
        team = q(".team-evidence").get_by_role("button", name="Archive links")
        team.click()
        assert "Chicago Bears" in q(".team-evidence").inner_text()
        assert q(".team-evidence a[href*='sportslogos.net']").count()
        team.click()
        q(".archive-game-list > summary").click()
        q(".past-game button#game-1940-12-08-CHI-WAS").click()
        target = q('.season-map[data-game="1940-12-08-CHI-WAS"] .season-stop')
        target.locator(".venue-more[open]").wait_for()
        toggle = target.get_by_role("button", name="Archive links")
        assert toggle.bounding_box()["height"] >= 44
        toggle.click()
        source = target.locator("a[href*='1940NFLChampionshipGameProgram']")
        assert source.count() == 1 and source.is_visible()
        assert "Cover artist unknown" in target.inner_text()
        # Opening archive links must not add another nested disclosure.
        media = target.locator(".archive-media-links")
        assert media.is_visible() and media.locator("details,summary").count() == 0
        assert media.locator("a[href*='1940NFLChampionshipGameProgram']").is_visible()
        assert p.evaluate("document.documentElement.scrollWidth") <= width
        toggle.click()
        assert not source.is_visible()
        assert target.locator(".venue-more[open] .archive-why").is_visible()
        toggle.click()
        assert source.count() == 1
        q("#through").select_option("1941")
        p.wait_for_function("document.querySelector('#past-year option[value=\"1941\"]')")
        q("#page-season").select_option("1941")
        q(".archive-game-list > summary").click()
        q(".past-game button#game-1941-12-21-NYG-CHI").press("Enter")
        second = q('.season-map[data-game="1941-12-21-NYG-CHI"] .season-stop')
        second.locator(".venue-more[open]").wait_for()
        second.get_by_role("button", name="Archive links").click()
        assert second.locator("a[href*='1941NFLChampionshipGameProgram']").is_visible()
        assert not q("a[href*='1940NFLChampionshipGameProgram']").count()
        assert not errors, errors
        p.close()
    browser.close()
    server.shutdown()
    print("Archive media integration passed at 375 and 1280 px")
