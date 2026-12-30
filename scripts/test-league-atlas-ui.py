"""Serve on localhost:8124. Check the season-wide atlas separately from franchise routes."""
import os, re
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (320, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850},
                                has_touch=True, reduced_motion="reduce")
        page.route(re.compile("^https://"), lambda request: request.abort())
        page.set_default_timeout(8000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        q = page.locator
        page.goto("http://localhost:8124/#season=1995&archiveTeam=CHI")
        q(".route-pin.selected").wait_for()
        svg = q(".atlas-canvas svg")
        picker = q(".league-more")
        expect(q(".league-teams")).to_be_hidden()
        expect(q(".league-club")).to_have_count(0)
        expect(picker).to_be_visible()
        assert picker.bounding_box()["width"] < 120
        assert q(".league-tools").bounding_box()["height"] < 60
        assert q(".league-mode").evaluate("e=>e.scrollWidth<=e.clientWidth")
        def options():
            return picker.evaluate("s=>Array.from(s.options,o=>o.value).filter(Boolean).sort()")
        played = q("#past-opponent optgroup").first.evaluate("g=>Array.from(g.children,o=>o.value).sort()")
        assert options() == played and "TB" in played and "GB" in played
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
        for club, count in (("GB", 2), ("DET", 4)):
            picker.select_option(club)
            chip = q(".league-club[data-team="+club+"]")
            expect(chip).to_have_accessible_name(re.compile("^Remove "))
            expect(chip).to_have_attribute("aria-pressed", "true")
            assert club not in options()
            expect(q(".season-calendar button.cell")).to_have_count(count)
            expect(q(".league-opponents")).to_have_attribute("aria-pressed", "true")
        q(".league-club[data-team=GB]").tap()
        expect(q(".season-calendar button.cell")).to_have_count(2)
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
        q('.season-map[data-era="2000"]').wait_for()
        expect(q(".league-teams")).to_be_hidden()
        # Tampa Bay changed divisions but still played Chicago this season.
        assert "TB" in options() and "GB" in options()
        picker.select_option("TB")
        expect(q(".season-calendar button.cell")).to_have_count(1)
        page.goto("http://localhost:8124/#season=2009-2011&teams=CHI")
        q("#page-season option[value='2010']").wait_for(state="attached")
        for club in ("GB","DET"):
            picker.select_option(club)
        expect(q(".season-calendar button.cell")).to_have_count(4)
        q("#page-season").select_option("2010")
        # Four regular meetings per season plus the 2010 NFC championship.
        expect(q("#schedule .timeline:visible .cell[data-game]")).to_have_count(9)
        q("#page-season").select_option("2009")
        expect(q(".season-calendar button.cell")).to_have_count(4)
        for club in ("GB","DET"):
            expect(q(".league-club[data-team="+club+"]")).to_have_attribute("aria-pressed", "true")
        assert not errors, errors
        print("League zoom, Fit, opponents and division realignment passed", width)
        page.close()
    browser.close()
