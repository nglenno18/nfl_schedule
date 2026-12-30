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
        picker = q("#past-opponent")
        venue = q("#past-site")
        assert not q(".league-tools,.league-stadiums,.league-opponents,.league-more").count()
        expect(picker).to_be_visible()
        expect(venue).to_be_visible()
        assert picker.bounding_box()["y"] < svg.bounding_box()["y"]
        assert q(".season-calendar").count()==1
        rail=q(".atlas-canvas + .season-calendar")
        expect(rail).to_be_visible()
        atlas=q(".atlas-canvas").bounding_box()
        assert abs(rail.bounding_box()["y"]-atlas["height"]-atlas["y"]) <= 1
        expect(q(".season-calendar + .season-controls")).to_be_visible()
        def options():
            return picker.evaluate("s=>Array.from(s.options,o=>o.value).filter(Boolean).sort()")
        played = q("#past-opponent optgroup").first.evaluate("g=>Array.from(g.children,o=>o.value).sort()")
        assert options() == played and "TB" in played and "GB" in played
        initial=svg.get_attribute("viewBox")
        page.get_by_role("button",name="Zoom out",exact=True).tap()
        page.wait_for_function("before=>document.querySelector('.atlas-canvas svg').getAttribute('viewBox')!==before",arg=initial)
        assert 1 < float(svg.get_attribute("viewBox").split()[2])/float(initial.split()[2]) < 1.5
        q(".atlas-fit").tap()
        expect(svg).to_have_attribute("viewBox", initial)
        expect(q(".route-pin.selected")).to_have_count(1)
        def highlighted(count):
            expect(q(".season-calendar button.cell")).to_have_count(16)
            expect(q(".season-calendar button.cell.filter-match")).to_have_count(count)
        venue.select_option("soldier-field")
        highlighted(8)
        assert len(options())==8
        for club, count in (("GB", 1), ("DET", 2)):
            picker.focus()
            picker.select_option(club)
            expect(picker).to_be_focused()
            expect(venue).to_have_value("soldier-field")
            highlighted(count)
        expect(q("#past-total")).to_contain_text("2 games")
        venue.select_option("")
        highlighted(4)
        q('#chosen-teams [data-opponent="GB"]').tap()
        highlighted(2)
        expect(picker).to_have_value("DET")
        q('#chosen-teams [data-opponent="DET"]').press("Enter")
        expect(q(".season-calendar button.cell")).to_have_count(16)
        # Select an opponent at a League stadium, zooming into groups first.
        q(".atlas-league").tap()
        def pin(label):
            mark=q('.league-pin[aria-label*="'+label+'"]').first
            for _ in range(6):
                clustered=mark.locator("text").count()
                mark.press("Enter")
                page.wait_for_timeout(180)
                if not clustered or q(".league-choices button").count(): return
            raise AssertionError("unresolved cluster "+label)
        pin("Soldier Field")
        expect(venue).to_have_value("soldier-field")
        venue.select_option("")
        q(".atlas-league").tap()
        pin("Green Bay Packers")
        before=svg.get_attribute("viewBox")
        q(".league-choices button[data-team=GB]").tap()
        expect(svg).to_have_attribute("viewBox",before)
        expect(picker).to_have_value("GB")
        highlighted(2)
        q(".atlas-fit").tap()
        expect(q(".route-pin.selected")).to_have_count(1)
        highlighted(2)
        q(".game-position").tap()
        expect(q(".season-map[data-game]")).to_have_count(1)
        # A user who already opened a game must return to that game, even
        # when the club has a separate stadium route for the same season.
        # Tap a nearby game. Scrolling to the far end already selects the
        # last game, in which case a tap would correctly deselect it.
        game=q(".season-calendar button.cell:not(.selected)").first
        chosen=game.get_attribute("data-game")
        game.tap()
        match=q(".season-map[data-game]")
        expect(match).to_have_attribute("data-game",chosen)
        match.locator(".season-stop .venue-body").tap()
        expect(match.locator(".archive-why")).to_be_visible()
        q(".atlas-league").tap()
        q(".atlas-fit").tap()
        expect(match).to_have_attribute("data-game",chosen)
        expect(match.locator(".season-calendar .cell.selected")).to_have_attribute("data-game",chosen)
        expect(match.locator(".venue-more[open] .archive-why")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.goto("http://localhost:8124/#season=2002&archiveTeam=CHI")
        q('.season-map[data-era="2000"]').wait_for()
        expect(q(".league-teams")).to_have_count(0)
        # Tampa Bay changed divisions but still played Chicago this season.
        assert "TB" in options() and "GB" in options()
        picker.select_option("TB")
        highlighted(1)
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
            expect(q("#chosen-teams [data-opponent="+club+"]")).to_be_visible()
        expect(q(".atlas-canvas + .season-calendar")).to_be_visible()
        expect(q(".season-map + .season-calendar")).to_have_count(0)
        page.goto("http://localhost:8124/#season=1981")
        expect(q(".season-map + .season-calendar")).to_be_visible()
        expect(q(".season-map .season-calendar")).to_have_count(0)
        expect(q(".season-calendar > small")).to_have_count(0)
        assert q(".season-controls .game-step").bounding_box()["height"] == 28
        assert not errors, errors
        print("League zoom, Fit, opponents and division realignment passed", width)
        page.close()
    browser.close()
