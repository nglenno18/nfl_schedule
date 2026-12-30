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
        q(".history-rail").wait_for()
        expect(history).to_have_count(0)
        expect(q("#history-open")).to_be_visible()
        card = q(".season-stop .venue-card")
        expect(card.locator(".sf-toggle.titled:not([open])")).to_be_visible()
        assert card.bounding_box()["height"] <= 84
        expect(card.locator(".sf-stats")).to_be_hidden()
        expect(q(".venue-track .timeline-icon").first).to_be_visible()
        owner=q('[data-kind="ownership"]').filter(has_text="1923")
        expect(owner).to_have_count(1)
        expect(q('[data-kind="ownership"]').filter(has_text="1933")).to_have_count(1)
        owner.click()
        expect(q(".franchise-event-card")).to_contain_text("Community ownership")
        logo=q('[data-kind="logo"]').filter(has_text="1970")
        logo.click()
        expect(logo.locator("img")).to_be_visible()
        expect(q(".franchise-event-card")).to_contain_text("Primary logo")
        logo.click()
        expect(q(".route-pin.selected")).to_have_count(1)
        assert q(".stadium-leg").count()
        expect(q(".season-evidence")).to_have_attribute("open","")
        expect(q(".title-game")).to_be_visible()
        rail = q(".season-calendar .tl-scroll")
        if width == 375:
            rail.evaluate("s=>s.scrollLeft=s.scrollWidth")
            expect(q(".game-counter")).to_have_text("Game 13 of 13")
            rail.evaluate("s=>s.scrollLeft=0")
            expect(q(".game-counter")).to_have_text("Game 1 of 13")
        q('.cell[data-game="1960-11-20-LAR-GB"]').click()
        assert card.bounding_box()["height"] <= 84
        expect(card.locator(".venue-photo img")).to_be_hidden()
        expect(card.locator(".sf-stats")).to_be_hidden()
        card.locator("summary").click()
        expect(card.locator(".venue-photo img")).to_be_visible()
        expect(card.locator(".sf-stats")).to_be_visible()
        q(".season-next").click()
        expect(card.locator(".sf-toggle-name")).to_contain_text("Briggs Stadium")
        expect(card.locator(".venue-photo")).to_have_count(0)
        expect(q(".active-site")).to_have_count(1)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        for year, team, count in [(1943,"PIT",0),(1984,"IND",0),(1921,"CHI",1)]:
            page.goto(f"http://localhost:8124/#season={year}&archiveTeam={team}")
            page.wait_for_function("id=>document.querySelector('#past-team')?.value===id",arg=team)
            assert q('[data-kind="ownership"]').filter(has_text=str(year)).count()==count
        page.goto("http://localhost:8124/#season=2022&seasonMap=2022")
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
