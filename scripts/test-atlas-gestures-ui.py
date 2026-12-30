"""Serve at :8124. Exercise gesture boundaries on both desktop and mobile."""
import os
import re
from playwright.sync_api import sync_playwright, expect


def pinch(page, svg, distances):
    svg.scroll_into_view_if_needed()
    rect = svg.bounding_box()
    cx = rect["x"] + rect["width"] / 2
    cy = rect["y"] + rect["height"] / 2
    session = page.context.new_cdp_session(page)
    for j, span in enumerate(distances):
        session.send("Input.dispatchTouchEvent", {
            "type": "touchStart" if j == 0 else "touchMove",
            "touchPoints": [{"x": cx + span * sign / 2, "y": cy, "id": i}
                            for i, sign in enumerate((-1, 1))]})
        # Vary the number of frames crossing Fit, not the gesture's distance.
        page.evaluate("()=>new Promise(requestAnimationFrame)")
    session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    session.detach()


def box(svg):
    return list(map(float, svg.get_attribute("viewBox").split()))


def anchor(view, u=.5, v=.5):
    return view[0] + view[2]*u, view[1] + view[3]*v


def widened(svg, start, factor, u=.5, v=.5):
    svg.evaluate("()=>new Promise(requestAnimationFrame)")
    end = box(svg)
    assert abs(end[2] / start[2] - factor) < .01, (start, end, factor)
    # Tolerate one pixel of touch rounding at the new scale.
    scale = end[2] / svg.bounding_box()['width']
    for a, b in zip(anchor(start, u, v), anchor(end, u, v)):
        assert abs(a - b) < scale * 2, (a, b, scale)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (390, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850},
                                has_touch=True, reduced_motion="reduce")
        page.route(re.compile("^https://"), lambda request: request.abort())
        page.set_default_timeout(4500)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        q = page.locator
        svg = q(".atlas-canvas svg")
        fit = q(".atlas-fit")
        league = q(".atlas-league")
        choices = q(".league-choice")
        for season in (1981, 1995, 2000):
            page.goto(f"http://127.0.0.1:8124/#season={season}&archiveTeam=CHI")
            q(".route-pin.selected").wait_for()
            fit.tap()
            route = box(svg)
            page.get_by_role("button", name="Zoom out", exact=True).tap()
            widened(svg, route, 1.25)
            expect(q(".route-pin.selected")).to_have_count(1)
            svg.press("Home")
            svg.press("-")
            widened(svg, route, 1.25)
            for gesture in ((200, 100), (200, 184, 170, 158, 142, 126, 114, 100)):
                fit.tap()
                pinch(page, svg, gesture)
                widened(svg, route, 2)
                expect(q(".season-map[data-league]")).to_have_count(1)
            pinch(page, svg, (125, 180))
            widened(svg, route, 2*125/180)
            # A trackpad gesture keeps its off-center anchor across the overlay switch.
            fit.tap()
            svg.evaluate("""e=>{
                const r=e.getBoundingClientRect()
                for(let i=0;i<5;i++)e.dispatchEvent(new WheelEvent('wheel',{
                    deltaY:18,ctrlKey:true,clientX:r.x+r.width*.35,clientY:r.y+r.height*.6
                }))
            }""")
            svg.evaluate("()=>new Promise(requestAnimationFrame)")
            end = box(svg)
            assert 1 < end[2] / route[2] < 3
            widened(svg, route, end[2] / route[2], .35, .6)
            fit.tap()
            svg.evaluate("()=>new Promise(requestAnimationFrame)")
            assert box(svg) == route
            # Scrolling down the page over an unfocused map must still work.
            assert svg.evaluate("""e=>e.dispatchEvent(new WheelEvent('wheel',{deltaY:100,cancelable:true}))""")
            league.tap()
            overview = box(svg)
            assert overview[2] > route[2] * 3
            cluster = q(".league-pin").filter(has=q("text")).first
            cluster.wait_for()
            if width == 390:
                cluster.tap()
            else:
                cluster.press("Enter")
            assert box(svg)[2] < overview[2] / 2
            assert q(".league-pin").count() > 1
            assert not choices.count()
            fit.tap()
            expect(q(".route-pin.selected")).to_have_count(1)
            if season == 1981:
                # Candlestick and Oakland share a dot on the full travel leg.
                game = "1981-09-13-CHI-SF"
                q(f'.season-calendar [data-game="{game}"]').tap()
                fit.tap()
                cluster = q('.game-pin[aria-label*="Candlestick"][aria-label*="Oakland"]')
                cluster.wait_for()
                before = box(svg)
                cluster.tap()
                assert box(svg)[2] < before[2] / 2
                expect(q(".season-map")).to_have_attribute("data-game", game)
                assert q('.game-pin[data-site="candlestick-park"]').count()
                assert q('.game-pin[data-site="oakland-alameda-county-coliseum"]').count()
            print("Gradual anchored zoom, League, cluster and Fit passed", season, width)

        # Selecting a numbered group zooms to the area. Choosing coincident
        # grounds requires an explicit second action. Neither changes filters.
        page.goto("http://127.0.0.1:8124/#season=1956&archiveTeam=GB")
        group = q('.route-pin[data-group="1,3,8"], .route-pin[data-group="1,2,3,8"]').first
        group.wait_for()
        start = box(svg)
        original = q(".season-stop").inner_text()
        group.press("Enter")
        assert box(svg)[2] < start[2] / 2
        assert q(".season-stop").inner_text() == original
        q('.route-pin[data-group="1,3"]').tap()
        expect(choices).to_have_count(2)
        svg.press("Home")
        expect(choices).to_have_count(0)
        assert not errors, errors
        page.close()
    browser.close()
