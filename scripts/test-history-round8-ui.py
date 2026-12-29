"""Serve on localhost:8124. Check actual SVG positions and navigation on the Packers route."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (320, 375, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850},
                                has_touch=True, reduced_motion="reduce")
        page.route("https://**", lambda request: request.abort())
        page.set_default_timeout(5000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        q = page.locator
        page.goto("http://localhost:8124/#season=1956&archiveTeam=GB")
        star = q(".route-pin.selected")
        star.wait_for()
        atlas = q(".atlas-canvas svg")
        def span():
            return float(atlas.get_attribute("viewBox").split()[2])
        def pick(number):
            q(".venue-track button").nth(number-1).tap()
            expect(star.locator(".pin-number")).to_have_text(str(min(8, number)))
        def inside():
            assert star.evaluate("""pin=>{
              const p=pin.getBoundingClientRect(),s=pin.closest('svg').getBoundingClientRect()
              return p.left>=s.left-1 && p.right<=s.right+1 && p.top>=s.top-1 && p.bottom<=s.bottom+1
                && document.elementFromPoint(p.x+p.width/2,p.y+p.height/2)?.closest('.route-pin')===pin
            }""")
        assert sorted(q(".route-order").all_text_contents()) == ["1 · 2 · 3 · 8", "4 · 5 · 6 · 7"]
        overview = span()
        for number in range(1,10):
            pick(number)
            inside()
            assert span() < overview / 4
            assert not q(".route-travel").count()
            if number in (1,3):
                expect(star).to_have_attribute("data-group", "1,3")
                assert "shared" in star.get_attribute("aria-label").lower()
            if number in (2,6,7):
                expect(star).to_have_attribute("data-group", str(number))
            if number in (6,7):
                assert q('.route-pin[data-number="6"],.route-pin[data-number="7"]').count() == 2
            if number == 4:
                assert "Wauwatosa" in q(".route-place").all_text_contents()
            if number == 8 and width == 375:
                assert "Ashwaubenon" in q(".route-place").all_text_contents()
        q(".atlas-fit").tap()
        expect(q(".route-order")).to_have_count(2)
        assert span() == overview
        inside()
        if width != 320:
            # Advance Chromium's page clock explicitly to observe the moving
            # trail and the settling transition even on a busy test host.
            page.clock.install(time=1_700_000_000)
            page.clock.pause_at(1_700_000_002)
            page.emulate_media(reduced_motion="no-preference")
            stroke = q(".route-travel path")
            def moving(a, b):
                page.clock.run_for(216)
                page.wait_for_function("""([a,b])=>{
                  const path=document.querySelector('.route-travel path')
                  if(!path||!path.getAttribute('stroke-dasharray'))return false
                  const pin=n=>document.querySelector('.route-pin[data-number="'+n+'"]')?.transform.baseVal[0].matrix
                  const start=pin(a),end=pin(b)
                  if(!start||!end)return false
                  const length=path.getTotalLength(),first=path.getPointAtLength(0),last=path.getPointAtLength(length)
                  const remaining=Math.hypot(end.e-last.x,end.f-last.y)
                  return Math.hypot(first.x-start.e,first.y-start.f)<1 && length>10 && remaining>10 &&
                    Math.abs(length+remaining-Math.hypot(end.e-start.e,end.f-start.f))<1
                }""", arg=[a,b])
                expect(star.locator(".pin-number")).to_have_text(str(b))
            previous = page.get_by_role("button",name="Previous stadium")
            following = page.get_by_role("button",name="Next stadium")
            # Lambeau / City Stadium share a building.
            previous.tap()
            assert not stroke.count()
            previous.tap()
            moving(8,7)
            page.clock.fast_forward(1500)
            expect(stroke).to_have_count(0)
            q(".route-label").first.wait_for()
            inside()
            assert span() < overview/4
            following.tap()
            moving(7,8)
            # A timeline jump interrupts the return leg.
            pick(1)
            moving(8,1)
            page.clock.fast_forward(1500)
            expect(stroke).to_have_count(0)
            q(".route-label").first.wait_for()
            q('.route-pin[data-number="2"]').tap()
            moving(1,2)
            previous.tap()
            moving(2,1)
            # Shared map point. Skip travel and keep the selection stable.
            pick(3)
            assert not stroke.count()
            q(".venue-tour").tap()
            page.clock.fast_forward(2400)
            moving(3,4)
            q(".venue-tour").tap()
            # Fit on the first settling frame must win over the queued zoom.
            page.clock.fast_forward(860)
            expect(stroke).to_have_count(0)
            page.evaluate("document.querySelector('.atlas-fit').click()")
            page.clock.run_for(32)
            expect(q(".route-order")).to_have_count(2)
            assert span() == overview
            inside()
            previous.tap()
            moving(4,3)
            q(".game-position").tap()
            expect(q(".season-map[data-game]")).to_have_count(1)
            assert not stroke.count()
        assert not errors, errors
        page.close()
        print("Stadium order and geographic framing passed", width)
    browser.close()
