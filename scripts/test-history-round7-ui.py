"""Serve the project on localhost:8124. Exercise the 1956 Packers example."""
import os, re
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (320, 375, 1280):
        p = browser.new_page(viewport={"width":width,"height":850}, has_touch=True, reduced_motion="reduce")
        p.set_default_timeout(5000)
        p.route("https://**", lambda r:r.abort())
        errors = []
        p.on("pageerror", lambda e:errors.append(str(e)))
        q = p.locator
        p.goto("http://localhost:8124/#season=1956&archiveTeam=GB")
        q(".season-map").wait_for()
        assert not q(".season-map input[type=range]").count()
        q(".season-calendar button.cell").nth(3).tap()
        q(".venue-track button").filter(has_text="1957–1964").tap()
        expect(q(".game-counter")).to_have_text("Game 4 of 12")
        expect(q(".stadium-step")).to_contain_text("Home 1957–1964")
        controls = q(".season-controls")
        assert controls.evaluate("""c=>c.scrollWidth<=c.clientWidth+1 && c.offsetHeight<=50 &&
          new Set([...c.querySelectorAll('button')].map(b=>b.getBoundingClientRect().top)).size===1""")
        assert q(".route-pin").count() >= 2
        expect(q(".route-pin.selected")).to_have_attribute("aria-label",re.compile("Green Bay"))
        expect(q(".route-pin.selected .pin-number")).to_have_text("8")
        assert not q(".atlas-canvas svg line").count()
        expect(q(".venue-body .st-hosts")).to_contain_text("Green Bay Packers")
        expect(q(".venue-body .sf-toggle-sub")).to_contain_text("1957")
        assert q(".venue-card").bounding_box()["height"]<85
        svg=q(".atlas-canvas svg")
        svg.focus()
        for _ in range(2):
            svg.press("=")
            p.evaluate("()=>new Promise(resolve=>requestAnimationFrame(resolve))")
        assert q(".route-pin.selected").count()==1
        svg.press("Home")
        expect(q(".route-pin")).to_have_count(2)
        q(".venue-body").tap()
        expect(q(".sf-stats").first).to_be_visible()
        q(".venue-body").tap()
        q(".game-position").tap()
        expect(q(".season-map")).to_have_attribute("data-game",q(".season-calendar button.cell").nth(3).get_attribute("data-game"))
        q(".season-next").tap()
        expect(q(".game-counter")).to_have_text("Game 5 of 12")
        q(".stadium-step button").first.tap()
        expect(q(".season-stop")).to_contain_text("Milwaukee County Stadium")
        assert not errors, errors
        p.close()
        print("Round 7 passed",width)
    browser.close()
