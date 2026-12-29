"""Serve on localhost:8124. Check the season-wide atlas separately from franchise routes."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (320, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850},
                                has_touch=True, reduced_motion="reduce")
        page.route("https://**", lambda request: request.abort())
        page.set_default_timeout(8000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        q = page.locator
        page.goto("http://localhost:8124/#season=1995&archiveTeam=CHI")
        q(".route-pin.selected").wait_for()
        svg = q(".atlas-canvas svg")
        initial = svg.get_attribute("viewBox")
        page.get_by_role("button", name="Zoom out", exact=True).tap()
        q(".league-pin").first.wait_for()
        assert float(svg.get_attribute("viewBox").split()[2]) > float(initial.split()[2])
        assert q(".league-pin").count() > 4
        expect(q(".league-stadiums")).to_have_attribute("aria-pressed", "true")
        q(".atlas-fit").tap()
        expect(svg).to_have_attribute("viewBox", initial)
        expect(q(".route-pin.selected")).to_have_count(1)
        # A two-finger zoom out from the route overview opens the same map.
        if width == 320:
            svg.scroll_into_view_if_needed()
            rect = svg.bounding_box()
            session = page.context.new_cdp_session(page)
            for kind, xs in (("touchStart", (42, 235)), ("touchMove", (90, 185)), ("touchEnd", ())):
                session.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [
                    {"x": rect["x"] + x, "y": rect["y"] + 130, "id": i} for i, x in enumerate(xs)]})
            session.detach()
        else:
            q(".atlas-league").click()
        soldier = q('.league-pin[aria-label*="Soldier Field"]').first
        soldier.tap()
        if q(".league-choices button").count():
            q(".league-choices button").filter(has_text="Soldier Field").tap()
        expect(q("#past-site")).to_have_value("soldier-field")
        expect(q(".season-calendar button.cell")).to_have_count(8)
        q(".league-opponents").tap()
        expect(q(".league-teams")).to_contain_text("NFC Central")
        expect(q(".league-club[data-team=TB]")).to_be_visible()
        for club, count in (("GB", 2), ("DET", 4), ("GB", 2)):
            q(".league-club[data-team="+club+"]").tap()
            expect(q(".season-calendar button.cell")).to_have_count(count)
            expect(q(".league-opponents")).to_have_attribute("aria-pressed", "true")
        expect(q("#past-opponent")).to_have_value("DET")
        q(".league-club[data-team=DET]").press("Enter")
        expect(q(".season-calendar button.cell")).to_have_count(16)
        # Select an opponent using the map, including crowded touch targets.
        marker = q('.league-pin[aria-label*="Green Bay Packers"]').first
        marker.press("Enter")
        if q(".league-choices button").count():
            q(".league-choices button[data-team=GB]").tap()
        expect(q("#past-opponent")).to_have_value("GB")
        expect(q(".season-calendar button.cell")).to_have_count(2)
        q(".atlas-fit").tap()
        expect(q(".route-pin.selected")).to_have_count(1)
        expect(q(".season-calendar button.cell")).to_have_count(2)
        q(".game-position").tap()
        expect(q(".season-map[data-game]")).to_have_count(1)
        # A user who already opened a game must return to that game, even
        # when the club has a separate stadium route for the same season.
        q(".season-calendar button.cell").last.tap()
        match=q(".archive-selected-game .past-game[open]")
        chosen=match.get_attribute("id")
        q(".league-stadiums").tap()
        q(".atlas-fit").tap()
        expect(match).to_have_attribute("id",chosen)
        expect(q(".season-map")).to_have_attribute("data-game",chosen.removeprefix("game-"))
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.goto("http://localhost:8124/#season=2002&archiveTeam=CHI")
        expect(q(".league-teams")).to_contain_text("NFC North")
        expect(q(".league-club[data-team=TB]")).to_have_count(0)
        page.goto("http://localhost:8124/#season=2022-2024&teams=CHI")
        q("#page-season option[value='2023']").wait_for(state="attached")
        for club in ("GB","DET"):
            q(".league-club[data-team="+club+"]").tap()
        expect(q(".season-calendar button.cell")).to_have_count(4)
        q("#page-season").select_option("2023")
        expect(q("#schedule .timeline:visible .cell[data-game]")).to_have_count(8)
        q("#page-season").select_option("2022")
        expect(q(".season-calendar button.cell")).to_have_count(4)
        for club in ("GB","DET"):
            expect(q(".league-club[data-team="+club+"]")).to_have_attribute("aria-pressed","true")
        assert not errors, errors
        print("League zoom, Fit, opponents and division realignment passed", width)
        page.close()
    browser.close()
