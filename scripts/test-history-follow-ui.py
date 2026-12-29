"""Serve the repository on localhost:8124. External image bytes are simulated."""
import os
from playwright.sync_api import sync_playwright, expect
from history_fixture import mock_account

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375, 1280):
        page = browser.new_page(viewport={"width":width,"height":850}, reduced_motion="reduce")
        page.route("https://**", lambda r:r.abort())
        mock_account(page)
        page.route("https://upload.wikimedia.org/**", lambda r:r.fulfill(
            content_type="image/svg+xml", body='<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"/>'))
        q = page.locator
        page.goto("http://localhost:8124/#season=1960&archiveTeam=GB")
        history = q("#past .season-history")
        history.wait_for()
        q(".history-rail").wait_for()
        assert history.bounding_box()["y"] < q(".history-rail").bounding_box()["y"]
        expect(q(".route-pin.selected")).to_have_count(1)
        assert q(".stadium-leg").count()
        expect(q(".season-evidence")).to_have_attribute("open","")
        expect(q(".title-game")).to_be_visible()
        rail = q(".season-calendar .tl-scroll")
        if width == 375:
            rail.evaluate("s=>s.scrollLeft=s.scrollWidth")
            expect(q(".season-slider")).to_have_value("13")
            rail.evaluate("s=>s.scrollLeft=0")
            expect(q(".season-slider")).to_have_value("1")
        q('.cell[data-game="1960-11-20-LAR-GB"]').click()
        card = q(".season-stop .sf-card")
        expect(card.locator(".venue-photo img")).to_be_visible()
        expect(card.locator(".sf-stats")).to_be_hidden()
        card.locator("summary").click()
        expect(card.locator(".sf-stats")).to_be_visible()
        q(".season-next").click()
        expect(card.locator(".sf-name")).to_have_text("Briggs Stadium")
        expect(card.locator(".venue-photo")).to_have_count(0)
        expect(q(".active-site")).to_have_count(1)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.goto("http://localhost:8124/#season=2022")
        q(".season-map[data-game^='2022-']").wait_for()
        rail.evaluate("s=>s.scrollTop=0")
        page.wait_for_timeout(220)
        previous = q(".season-map").get_attribute("data-game")
        rail.evaluate("s=>s.scrollTop=s.scrollHeight")
        expect(q(".season-map")).not_to_have_attribute("data-game",previous,timeout=2000)
        assert q(".cell.selected").evaluate_all("""items=>items.some(item=>{
          const box=item.closest(".tl-scroll").getBoundingClientRect(), r=item.getBoundingClientRect();
          return r.bottom>box.top+40 && r.top<box.bottom;
        })""")
        page.close()
    print("History card, default route, calendar, game media and playoffs passed")
