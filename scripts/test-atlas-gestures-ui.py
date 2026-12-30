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


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (390, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850},
                                has_touch=True, reduced_motion="reduce")
        page.route(re.compile("^https://"), lambda request: request.abort())
        page.set_default_timeout(8000)
        q = page.locator
        for season in (1995, 2000):
            page.goto(f"http://127.0.0.1:8124/#season={season}&archiveTeam=CHI")
            q(".route-pin.selected").wait_for()
            svg = q(".atlas-canvas svg")
            fit = q(".atlas-fit")
            fit.tap()
            route = svg.get_attribute("viewBox")
            q(".atlas-league").tap()
            pins = q(".league-pin")
            pins.first.wait_for()
            overview = svg.get_attribute("viewBox")
            count = pins.count()
            assert count > 4
            for gesture in ((200, 100), (200, 184, 170, 158, 142, 126, 114, 100)):
                fit.tap()
                expect(svg).to_have_attribute("viewBox", route)
                pinch(page, svg, gesture)
                expect(svg).to_have_attribute("viewBox", overview, timeout=1250)
                assert pins.count() == count
            # A separate gesture should still zoom the league normally.
            pinch(page, svg, (125, 180))
            expect(svg).not_to_have_attribute("viewBox", overview)
            fit.tap()
            expect(svg).to_have_attribute("viewBox", route)
            pinch(page, svg, (200, 192, 185))
            expect(pins).to_have_count(0)
            svg.press("Home")
            expect(svg).to_have_attribute("viewBox", route)
            svg.press("-")
            expect(svg).to_have_attribute("viewBox", overview)
            svg.press("Home")
            expect(svg).to_have_attribute("viewBox", route)
            # Trackpads send a stream of Ctrl+wheel events for a single pinch.
            svg.evaluate("""e=>{
                const r=e.getBoundingClientRect()
                for(let i=0;i<6;i++)e.dispatchEvent(new WheelEvent('wheel',{
                    deltaY:45,ctrlKey:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2
                }))
            }""")
            expect(svg).to_have_attribute("viewBox", overview, timeout=1250)
            assert pins.count() == count
            fit.tap()
            expect(svg).to_have_attribute("viewBox", route)
            # Scrolling down the page over an unfocused map must still work.
            assert svg.evaluate("""e=>e.dispatchEvent(new WheelEvent('wheel',{deltaY:100,cancelable:true}))""")
            print("Fit, deliberate pinch, input reset and wheel passed", season, width)
        page.close()
    browser.close()
