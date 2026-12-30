"""Exercise the real isolated tour in Chromium: run with a static server on port 8125."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width, height in [(375, 812), (320, 568), (412, 915), (1280, 800)]:
        page = browser.new_page(viewport={"width": width, "height": height},
                                has_touch=width < 650, reduced_motion="no-preference" if width == 1280 else "reduce")
        page.set_default_timeout(10000)
        page.route("https://**", lambda route: route.abort())
        page.goto("http://localhost:" + os.getenv("TOUR_PORT", "8125") + "/?intro=1")
        tour = page.locator(".intro-dialog")
        frame = page.frame_locator(".intro-frame")
        script = tour.locator(".intro-script")
        status = tour.locator(".intro-frame-status")
        expect(script.get_by_role("heading")).to_have_text("Welcome to Stadium Season!", timeout=20000)
        expect(script.locator(".intro-cover-logo")).to_be_visible()
        expect(script).to_contain_text("A visualization of the NFL Schedule, with a special focus on stadiums and locations")
        expect(status).to_have_text("Tour changes are not saved.", timeout=20000)
        expect(frame.locator("#picker-summary")).to_contain_text("Packers")
        assert script.evaluate("n => n.scrollHeight <= n.clientHeight + 1"), f"Welcome cover scrolls at {width}x{height}"
        if os.getenv("TOUR_SCREENSHOTS"):
            page.screenshot(path=f"/tmp/stadium-welcome-{width}.png")
        stops = [
            ("Hard Rock Stadium", "Ever thought to yourself, “Wow, I would love to see my team play in Miami”, but you never see that matchup on the schedule?", "Dolphins"),
            ("GEHA Field at Arrowhead Stadium", "“I want to see Patrick Mahomes at Arrowhead”, but the Chiefs aren't in your division?", "Chiefs"),
            ("Soldier Field", "“We should go to Soldier Field before the Bears move to Indiana!”, but you're not sure when your team travels to Chicago?", "Bears")
        ]
        football = frame.locator(".tour-football")
        expect(football).to_have_count(0)
        for i, (name, story, opponent) in enumerate(stops):
            tour.get_by_role("button", name="Next ›", exact=True).click()
            panel = tour.locator(".intro-popup.intro-example-panel")
            expect(panel.locator(".sf-toggle")).to_contain_text(name)
            expect(panel.locator(".intro-matchup")).to_contain_text(f"Packers @ {opponent}")
            bubble = tour.locator(".intro-thought.intro-anchored:visible")
            expect(bubble).to_have_text(story)
            expect(bubble.locator("em")).to_be_visible()
            assert bubble.locator("em").evaluate("n => getComputedStyle(n).fontStyle") == "italic"
            expect(bubble.locator("button")).to_have_count(0)
            expect(bubble.locator(".sf-toggle")).to_have_count(0)
            expect(tour.locator(".intro-thought-dot")).to_have_count(2)
            expect(frame.locator(".tour-example-pin .dot")).to_be_visible()
            expect(football).to_be_visible()
            # Actual SVG map coordinate, not guessed pixel positions; the
            # static transform stays at the destination during the pass.
            selected = frame.locator(".tour-example-pin").get_attribute("transform")
            xy = selected.removeprefix("translate(").removesuffix(")").split()
            expected_x, expected_y = float(xy[0]), float(xy[1]) + 23
            ball_xy = football.get_attribute("transform").removeprefix("translate(").removesuffix(")").split()
            assert abs(float(ball_xy[0])-expected_x) < .01 and abs(float(ball_xy[1])-expected_y) < .01
            expect(football.locator("animateMotion")).to_have_count(1 if width == 1280 and i > 0 else 0)

            box = bubble.bounding_box()
            panel_box = panel.bounding_box()
            assert box["x"] >= 0 and box["y"] >= 0
            assert box["x"] + box["width"] <= width + 1
            assert abs(panel_box["y"] + panel_box["height"] - height) <= 1, (width, name, panel_box)
            assert box["y"] + box["height"] <= panel_box["y"] + 1
            expect(tour.locator(".intro-thought-trail")).to_be_visible()
            for key in ("MIA", "KC", "CHI"):
                pin_locator = frame.locator(f'.st-map .pin[data-key="{key}"] .dot')
                expect(pin_locator).to_be_visible()
                pin = pin_locator.bounding_box()
                assert pin is not None
                assert pin["y"] + pin["height"] <= panel_box["y"] + 1
                assert (box["x"] + box["width"] <= pin["x"] or box["x"] >= pin["x"] + pin["width"] or
                        box["y"] + box["height"] <= pin["y"] or box["y"] >= pin["y"] + pin["height"]), (width,name,key,box,pin)
            if opponent == "Bears":
                kc = frame.locator('.st-map .pin[data-key="KC"] .dot').bounding_box()
                chi = frame.locator('.st-map .pin[data-key="CHI"] .dot').bounding_box()
                assert box["x"] + box["width"] <= min(kc["x"], chi["x"]), (width, "Chicago story must float west of KC and CHI", box, kc, chi)
                expect(panel).not_to_contain_text(story)
            assert tour.locator(".intro-frame").get_attribute("tabindex") == "-1"
            expect(panel.locator(".intro-primary")).to_be_visible()
            expect(panel.get_by_role("button", name="Back")).to_be_visible()
            # No manual app scrolling or tapping should change the preview.
            assert tour.locator(".intro-frame").evaluate("n => getComputedStyle(n).pointerEvents") == "none"
            if os.getenv("TOUR_SCREENSHOTS"):
                page.screenshot(path=f"/tmp/stadium-bubble-{width}-{name.split()[0]}.png")

        # Back follows the same real route in reverse, and another Next
        # must leave exactly one ball on the Chicago map.
        tour.get_by_role("button", name="Back").click()
        expect(panel.locator(".sf-toggle")).to_contain_text("Arrowhead")
        expect(tour.locator(".intro-thought.intro-anchored:visible")).to_contain_text("Mahomes")
        expect(football).to_be_visible()
        expect(football.locator("animateMotion")).to_have_count(1 if width == 1280 else 0)
        tour.get_by_role("button", name="Next ›", exact=True).click()
        expect(panel.locator(".sf-toggle")).to_contain_text("Soldier Field")
        expect(football).to_be_visible()
        expect(football).to_have_count(1)
        expect(bubble).to_have_text(stops[-1][1])
        right = bubble.bounding_box()["x"] + bubble.bounding_box()["width"]
        for key in ("KC", "CHI"):
            assert right <= frame.locator(f'.st-map .pin[data-key="{key}"] .dot').bounding_box()["x"]
        if os.getenv("TOUR_OPENING_ONLY"):
            page.close()
            print(f"All three stories float and Chicago stays west of both pins at {width}x{height}, including Back/Next")
            continue
        tour.get_by_role("button", name="Start tour").click()
        expect(football).to_have_count(0)
        expect(status).to_have_text("Tour changes are not saved.")
        expect(script.get_by_role("heading")).to_have_text("Your starting lineup")
        expect(tour.locator(".intro-counter")).to_have_text("2 of 8")
        expect(tour.locator(".intro-guide-item")).to_have_count(4)
        expect(tour.locator(".intro-guide-ring:not([hidden])")).to_have_count(4)
        expect(frame.locator("#picker-summary")).to_contain_text("Packers")
        assert tour.locator(".intro-frame").get_attribute("tabindex") == "-1"
        coords = page.evaluate("""() => {
          const f = document.querySelector('.intro-frame');
          const doc = f.contentDocument;
          const selectors = ['#account .acct-signin','#game-day-shortcut > summary','#rotation-open','#playoffs-open'];
          return selectors.map((sel,i) => {
            const control = doc.querySelector(sel);
            const button = control.getBoundingClientRect();
            const ring = document.querySelectorAll('.intro-guide-ring')[i].getBoundingClientRect();
            const badge = document.querySelectorAll('.intro-guide-number')[i].getBoundingClientRect();
            const frame = f.getBoundingClientRect();
            return {
              selector:sel,
              visible:button.top >= 0 && button.bottom <= f.clientHeight && button.left >= 0 && button.right <= f.clientWidth &&
                      control.scrollWidth <= control.clientWidth + 1 && control.scrollHeight <= control.clientHeight + 1,
              marked:[ring,badge].every(r => r.left >= frame.left && r.right <= frame.right && r.top >= frame.top && r.bottom <= frame.bottom),
              aligned:Math.abs(ring.x-frame.x-button.x)<4 && Math.abs(ring.y-frame.y-button.y)<4 &&
                      Math.abs(ring.width-button.width)<5 && Math.abs(ring.height-button.height)<5
            };
          });
        }""")
        assert all(c["visible"] and c["aligned"] and c["marked"] for c in coords), (width, coords)
        assert script.evaluate("n => n.scrollHeight <= n.clientHeight + 1"), f"Header guide scrolls at {width}x{height}"
        if os.getenv("TOUR_SCREENSHOTS"):
            page.screenshot(path=f"/tmp/stadium-header-{width}.png")
        tour.get_by_role("button", name="Back").click()
        expect(tour.locator(".intro-guide-ring:not([hidden])")).to_have_count(0)
        expect(script.locator(".sf-toggle")).to_contain_text("Soldier Field")
        expect(tour.locator(".intro-thought.intro-anchored:visible")).to_be_visible()
        tour.get_by_role("button", name="Start tour").click()
        tour.get_by_role("button", name="Next", exact=True).click()
        expect(tour.locator(".intro-counter")).to_have_text("3 of 8")
        rotation = frame.locator(".rot-dialog[open]")
        expect(rotation.locator(".rot-top")).to_be_visible()
        assert rotation.locator(".rot-top").evaluate("n => getComputedStyle(n).backgroundColor") == "rgb(1, 51, 105)"
        expect(rotation.locator(".lr-about .rot-standings-description")).to_be_visible()
        expect(rotation.locator("select")).to_have_value("")
        expect(rotation.locator(".ha-dir")).to_have_count(8)
        expect(rotation.locator(".ha-expanded")).to_have_count(0)
        expect(rotation.locator(".ha-table [aria-expanded=true]")).to_have_count(0)
        if os.getenv("TOUR_SCREENSHOTS"):
            page.screenshot(path=f"/tmp/stadium-rotation-{width}.png")
        tour.get_by_role("button", name="Next", exact=True).click()
        expect(tour.locator(".intro-counter")).to_have_text("4 of 8")
        expect(script.get_by_role("heading")).to_have_text("Your Playoff Picture")
        expect(frame.locator(".pl-dialog[open] .pl-team")).to_be_visible(timeout=20000)
        selected = frame.locator(".pl-dialog[open] .rot-title b").text_content()
        tour.get_by_role("button", name="Next", exact=True).click()
        expect(script.get_by_role("heading")).to_have_text("Who should you root for?")
        expect(tour.locator(".intro-counter")).to_have_text("4 of 8")
        expect(frame.locator(".pl-dialog[open] .pp-root")).to_be_visible(timeout=20000)
        expect(frame.locator(".pl-dialog[open] .rot-title b")).to_have_text(selected)
        tour.get_by_role("button", name="Next", exact=True).click()
        expect(tour.locator(".intro-counter")).to_have_text("5 of 8")
        expect(script.get_by_role("heading")).to_have_text("Game Day timeline")
        switch = frame.get_by_role("switch", name="Game Day")
        expect(frame.locator("#picker-open.empty #picker-summary")).to_contain_text("Choose Your Teams")
        expect(frame.locator("#schedule .tl-grid .tl-team")).to_have_count(32)
        expect(switch).to_be_visible()
        expect(switch).to_have_attribute("aria-checked","false")
        assert tour.locator(".intro-frame").get_attribute("tabindex") == "0"
        switch.click()
        expect(switch).to_have_attribute("aria-checked","true")
        expect(frame.locator(".tl-grid.by-kickoff")).to_be_visible()
        expect(frame.locator(".kickoff-cell").first).to_be_visible()
        if os.getenv("TOUR_SCREENSHOTS"):
            page.screenshot(path=f"/tmp/stadium-gameday-{width}.png")
        switch.click()
        expect(switch).to_have_attribute("aria-checked","false")
        expect(frame.locator(".tl-grid.by-kickoff")).to_have_count(0)
        switch.click()
        expect(switch).to_have_attribute("aria-checked","true")
        tour.get_by_role("button", name="Back").click()
        expect(script.get_by_role("heading")).to_have_text("Your Playoff Picture")
        tour.get_by_role("button", name="Next", exact=True).click()
        expect(script.get_by_role("heading")).to_have_text("Who should you root for?")
        tour.get_by_role("button", name="Next", exact=True).click()
        expect(switch).to_have_attribute("aria-checked","false")
        tour.get_by_role("button", name="Next", exact=True).click()
        for number, title, label, target in [
            (6, "Let's plan a trip", "Find Denver", '.st-map .pin[data-key="DEN"]'),
            (7, "Get to know the stadium", "Stadium changes", ".st-listbox[open]")]:
            expect(script.get_by_role("heading")).to_have_text(title)
            expect(tour.locator(".intro-counter")).to_have_text(f"{number} of 8")
            expect(frame.locator("#picker-summary")).to_contain_text("Bears")
            expect(script.locator(".intro-plan-action")).to_have_count(2)
            action = script.get_by_role("button", name=label, exact=True)
            action.click()
            expect(action).to_have_attribute("aria-pressed", "true")
            expect(frame.locator(target)).to_be_visible()
            expect(tour.locator(".intro-counter")).to_have_text(f"{number} of 8")
            tour.get_by_role("button", name="Next", exact=True).click()
        expect(script.get_by_role("heading")).to_have_text("Make it yours")
        expect(tour.locator(".intro-counter")).to_have_text("8 of 8")
        expect(script.locator(".intro-plan-action")).to_have_count(4)
        expect(frame.locator(".tile")).to_be_visible()
        for label, target in [
            ("View Game Plan","#trip-slot .sec-plan[open]"),
            ("Share Game Plan","#trip-slot .copy-share"),
            ("My Visits",".st-visits[open]"),
            ("Add a matchup",".tile")]:
            action=script.get_by_role("button",name=label,exact=True)
            action.click()
            expect(action).to_have_attribute("aria-pressed","true")
            expect(tour.locator(".intro-counter")).to_have_text("8 of 8")
            expect(frame.locator(target)).to_be_visible()
        expect(tour.get_by_role("button",name="Start exploring")).to_be_visible()
        page.close()
        print(f"Tour typography, logo, Packers, four actual header controls, locked preview and navigation passed at {width}x{height}")
    browser.close()
