"""Exercise the real isolated tour in Chromium: run with a static server on port 8125."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width, height in [(375, 812), (320, 568), (1280, 800)]:
        page = browser.new_page(viewport={"width": width, "height": height},
                                has_touch=width < 650, reduced_motion="reduce")
        page.set_default_timeout(10000)
        page.route("https://**", lambda route: route.abort())
        page.goto("http://localhost:8125/?intro=1")
        tour = page.locator(".intro-dialog")
        frame = page.frame_locator(".intro-frame")
        script = tour.locator(".intro-script")
        status = tour.locator(".intro-frame-status")
        expect(script.get_by_role("heading")).to_have_text("Welcome to Stadium Season!")
        expect(script.locator(".intro-cover-logo")).to_be_visible()
        expect(status).to_have_text("Tour changes are not saved.")
        expect(frame.locator("#picker-summary")).to_contain_text("Packers")
        assert script.evaluate("n => n.scrollHeight <= n.clientHeight + 1"), f"Welcome cover scrolls at {width}x{height}"
        if os.getenv("TOUR_SCREENSHOTS"):
            page.screenshot(path=f"/tmp/stadium-welcome-{width}.png")
        for name in ["Hard Rock Stadium", "GEHA Field at Arrowhead Stadium", "Soldier Field"]:
            tour.get_by_role("button", name="Next ›", exact=True).click()
            expect(script.locator(".sf-toggle")).to_contain_text(name)
            bubble = tour.locator(".intro-popup.intro-thought.intro-anchored")
            expect(bubble).to_be_visible()
            expect(tour.locator(".intro-thought-trail")).to_be_visible()
            expect(tour.locator(".intro-thought-dot")).to_have_count(2)
            expect(frame.locator(".tour-example-pin .dot")).to_be_visible()
            box, pin = bubble.bounding_box(), frame.locator(".tour-example-pin .dot").bounding_box()
            assert box["x"] >= 0 and box["y"] >= 0
            assert box["x"] + box["width"] <= width + 1 and box["y"] + box["height"] <= height + 1
            assert (box["x"] + box["width"] <= pin["x"] or box["x"] >= pin["x"] + pin["width"] or
                    box["y"] + box["height"] <= pin["y"] or box["y"] >= pin["y"] + pin["height"]), (width,name,box,pin)
            assert tour.locator(".intro-frame").get_attribute("tabindex") == "-1"
            expect(bubble.locator(".intro-primary")).to_be_visible()
            if os.getenv("TOUR_SCREENSHOTS"):
                page.screenshot(path=f"/tmp/stadium-bubble-{width}-{name.split()[0]}.png")

        tour.get_by_role("button", name="Start tour").click()
        expect(status).to_have_text("Tour changes are not saved.")
        expect(tour.locator(".intro-guide-item")).to_have_count(4)
        expect(tour.locator(".intro-guide-ring:not([hidden])")).to_have_count(4)
        expect(frame.locator("#picker-summary")).to_contain_text("Packers")
        assert tour.locator(".intro-frame").get_attribute("tabindex") == "-1"
        coords = page.evaluate("""() => {
          const f = document.querySelector('.intro-frame');
          const doc = f.contentDocument;
          const selectors = ['#account .acct-signin','#game-day-shortcut > summary','#rotation-open','#playoffs-open'];
          return selectors.map((sel,i) => {
            const button = doc.querySelector(sel).getBoundingClientRect();
            const ring = document.querySelectorAll('.intro-guide-ring')[i].getBoundingClientRect();
            const frame = f.getBoundingClientRect();
            return {
              selector:sel,
              visible:button.top >= 0 && button.bottom <= f.clientHeight && button.left >= 0 && button.right <= f.clientWidth,
              aligned:Math.abs(ring.x-frame.x-button.x)<4 && Math.abs(ring.y-frame.y-button.y)<4 &&
                      Math.abs(ring.width-button.width)<5 && Math.abs(ring.height-button.height)<5
            };
          });
        }""")
        assert all(c["visible"] and c["aligned"] for c in coords), (width, coords)
        assert script.evaluate("n => n.scrollHeight <= n.clientHeight + 1"), f"Header guide scrolls at {width}x{height}"
        if os.getenv("TOUR_SCREENSHOTS"):
            page.screenshot(path=f"/tmp/stadium-header-{width}.png")
        tour.get_by_role("button", name="Back").click()
        expect(tour.locator(".intro-guide-ring:not([hidden])")).to_have_count(0)
        expect(script.locator(".sf-toggle")).to_contain_text("Soldier Field")
        expect(tour.locator(".intro-popup.intro-thought.intro-anchored")).to_be_visible()
        tour.get_by_role("button", name="Start tour").click()
        tour.get_by_role("button", name="Next", exact=True).click()
        expect(tour.locator(".intro-counter")).to_have_text("3 of 13")
        tour.get_by_role("button", name="Next", exact=True).click()
        expect(tour.locator(".intro-counter")).to_have_text("4 of 13")
        expect(script.get_by_role("heading")).to_have_text("Your Playoff Picture")
        expect(frame.locator(".pl-dialog[open] .pl-team")).to_be_visible(timeout=20000)
        selected = frame.locator(".pl-dialog[open] .rot-title b").inner_text()
        tour.get_by_role("button", name="Next", exact=True).click()
        expect(script.get_by_role("heading")).to_have_text("Who should you root for?")
        expect(frame.locator(".pl-dialog[open] .pp-root")).to_be_visible(timeout=20000)
        expect(frame.locator(".pl-dialog[open] .rot-title b")).to_have_text(selected)
        page.close()
        print(f"Tour typography, logo, Packers, four actual header controls, locked preview and navigation passed at {width}x{height}")
    browser.close()
