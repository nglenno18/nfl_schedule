"""Division rotation. Run against the static site with ROTATION_PORT (8124)."""
import os
from playwright.sync_api import sync_playwright, expect

url = "http://127.0.0.1:" + os.getenv("ROTATION_PORT", "8124") + "/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (320, 375, 412, 1280):
        phone = width < 600
        page = browser.new_page(viewport={"width": width, "height": 568 if width == 320 else 812},
                                has_touch=phone, reduced_motion="reduce" if phone else "no-preference",
                                color_scheme="dark" if width == 412 else "light")
        page.route("https://**", lambda route: route.abort())
        page.set_default_timeout(7000)
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        dlg = page.locator(".rotation[open]")
        q = dlg.locator
        year = q(".rot-year")
        follow = q("select")
        def launch(query="season=2026"):
            page.goto(url + "#" + query)
            page.locator("#rotation-open").click()
            expect(dlg).to_be_visible()
            expect(follow).to_be_enabled()
        def check_width():
            assert dlg.evaluate("""d => [d,...d.querySelectorAll('.rot-scroll,.lr-row,.tm-full,.tm-row,.rot-top,.lr-about')]
                .every(el=>el.scrollWidth<=el.clientWidth+1)"""), width
        def tap_top(ring):
            box = q(".lr-dial").bounding_box()
            x = box["x"] + box["width"]/2
            y = box["y"] + box["height"] * (30 if ring=="outer" else 69)/380
            (page.touchscreen.tap if phone else page.mouse.click)(x,y)
        def item(key):
            return q(f'button[data-field="{key}"]')
        launch()
        expect(q("select option")).to_have_count(9)
        expect(year).to_have_text("2026")
        expect(follow).to_have_value("")
        expect(q(".lr-nav")).to_have_count(0)
        expect(q(".lr-tile textPath")).to_have_count(8)
        expect(q(".lr-about .rot-standings-description")).to_be_visible()
        expect(q(".lr-about")).to_contain_text("Follow a division to see its same-place 17th game. The NFC hosts.")
        for conf, color in (("AFC","rgb(178, 25, 51)"),("NFC","rgb(5, 71, 131)")):
            expect(q(f'[data-league={conf}] .lr-surface').first).to_have_css("fill",color)
        check_width()
        tap_top("outer")
        expect(follow).to_have_value("AFC-E")
        page.keyboard.press("ArrowRight")
        expect(year).to_have_text("2027")
        page.keyboard.press("ArrowLeft")
        expect(year).to_have_text("2026")
        follow.select_option("")
        tap_top("inner")
        expect(follow).to_have_value("NFC-N")
        expect(q(".lr-tile textPath")).to_have_count(7)
        expect(q(".lr-center")).to_contain_text("NFC North")
        expect(item("all")).to_contain_text("NFC South")
        expect(item("cross")).to_contain_text("AFC East")
        expect(item("home")).to_contain_text("NFC East")
        expect(item("away")).to_contain_text("NFC West")
        expect(item("extra")).to_contain_text("AFC South")
        check_width()
        q(".rot-step").last.click()
        expect(year).to_have_text("2027")
        expect(item("all")).to_contain_text("NFC West")
        expect(item("cross")).to_contain_text("AFC West")
        expect(item("extra")).to_contain_text("AFC North")
        expect(item("home")).to_contain_text("NFC East")
        page.keyboard.press("ArrowLeft")
        expect(year).to_have_text("2026")
        if width == 412:
            box = q(".lr-dial").bounding_box()
            r = box["width"]/2
            x,y = box["x"]+r, box["y"]+r
            touch = page.context.new_cdp_session(page)
            for sign, radius, target in [(-1,.84,2027),(1,.64,2026)]:
                for i,(dx,dy) in enumerate([(0,-1),(.38,-.92),(.7,-.7),(.92,-.38),(1,0)]):
                    touch.send("Input.dispatchTouchEvent", {
                        "type":"touchMove" if i else "touchStart",
                        "touchPoints":[{"x": x+sign*radius*dx*r,"y":y+radius*dy*r,"id":0}]})
                    page.evaluate("()=>new Promise(requestAnimationFrame)")
                touch.send("Input.dispatchTouchEvent", {"type":"touchEnd","touchPoints":[]})
                expect(year).to_have_text(str(target))
                expect(follow).to_have_value("NFC-N")
            touch.detach()
        for key in ("all","cross"):
            item(key).click()
            expect(q(".tm-schedule")).to_have_count(4)
            expect(q(".tm-schedule").first).to_be_in_viewport()
            expect(q(".tm-schedule [data-site=home] .tm-name")).to_have_count(8)
            expect(q(".tm-schedule [data-site=away] .tm-name")).to_have_count(8)
            check_width()
            item(key).click()
            expect(q(".tm-schedule")).to_have_count(0)
        item("extra").click()
        expect(q(".tm-game")).to_have_count(4)
        expect(q(".tm-game").first).to_have_text("Jaguars1stBears")
        expect(q(".tm-game").last).to_have_text("Titans4thLions")
        check_width()
        expect(q(".sr-next")).to_contain_text("2030")
        q(".sr-next").click()
        expect(year).to_have_text("2030")
        expect(item("extra")).to_have_attribute("aria-expanded","true")
        item("extra").click()
        expect(follow).to_have_value("NFC-N")
        item("extra").click()
        expect(q(".tm-pending")).to_contain_text("2029")
        expect(q(".tm-game")).to_have_count(0)
        expect(q(".tm-list .tm-name")).to_have_count(8)
        item("home").click()
        expect(q(".ha-pair")).to_have_css("display","flex")
        expect(q(".lr-strip button")).to_have_count(6)
        expect(q(".lr-strip button").first).to_have_text("2030Home")
        expect(q(".lr-strip button").nth(1)).to_have_text("2031Home")
        q(".lr-strip button").nth(1).click()
        expect(year).to_have_text("2031")
        check_width()
        q(".rot-close").click()
        launch("season=2020&teams=CHI")
        expect(year).to_have_text("2020")
        expect(follow).to_have_value("NFC-N")
        expect(item("extra")).to_have_count(0)
        expect(q(".lr-about")).not_to_contain_text("17th")
        q(".rot-step").last.click()
        expect(year).to_have_text("2021")
        item("extra").click()
        expect(q(".tm-game")).to_have_count(4)
        expect(q(".tm-game").first).to_contain_text("at")
        q(".rot-years summary").click()
        q(".rot-years button.pr-pair").first.click()
        expect(q(".tm-schedule")).to_have_count(4)
        expect(q(".rot-years")).not_to_have_attribute("open", "")
        check_width()
        if width == 320:
            for start, edge, step, reverse in [(2011,2010,0,"ArrowRight"),(2035,2036,1,"ArrowLeft")]:
                q(".rot-close").click()
                launch(f"season={start}&teams=CHI")
                q(".rot-step").nth(step).click()
                expect(year).to_have_text(str(edge))
                expect(q(".rot-step").nth(1-step)).to_be_focused()
                page.keyboard.press(reverse)
                expect(year).to_have_text(str(start))
        assert not errors, errors
        print(width, "rotation checks passed")
        page.close()
    # If a single return year fails, show partial coverage rather than silently
    # skipping a meeting. A successful retry must repair both views.
    page = browser.new_page(reduced_motion="reduce")
    page.route("https://**", lambda route: route.abort())
    # Isolate the dialog from app-wide schedule prefetching.
    errors = []
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.route(url+"dialog-test", lambda route: route.fulfill(content_type="text/html",body="""
      <link rel="stylesheet" href="/css/style.css"><link rel="stylesheet" href="/css/rotation.css">
      <script type="module">
        import {loadLeague} from "/js/data.js";
        import {openRotation} from "/js/rotation.js";
        openRotation(await loadLeague(), 2026);
      </script>"""))
    delayed = []
    page.route("**/seasons/2026.json",lambda route:delayed.append(route),times=1)
    page.route("**/seasons/2030.json",lambda route:route.abort(),times=1)
    with page.expect_request("**/seasons/2026.json"):
        page.goto(url+"dialog-test",wait_until="domcontentloaded")
    dlg = page.locator(".rotation[open]")
    q = dlg.locator
    expect(q(".rot-close")).to_be_visible()
    expect(q(".lr-dial")).to_be_hidden()
    expect(q("select")).to_be_disabled()
    delayed[0].continue_()
    expect(q(".lr-dial")).to_be_visible()
    expect(q(".rot-missing")).to_contain_text("2030")
    expect(q(".pr-next").last).to_contain_text("2034")
    for y in [2027,2028,2029,2030]:
        q(".rot-step").last.click()
        expect(q(".rot-year")).to_have_text(str(y))
    expect(q(".rot-missing")).to_be_hidden()
    for y in [2029,2028,2027,2026]:
        q(".rot-step").first.click()
        expect(q(".rot-year")).to_have_text(str(y))
    expect(q(".pr-next").last).to_contain_text("2030, 2034")
    print("Return years recover after a missing season")
    q(".rot-years summary").click()
    q(".pr-pair").last.press("ArrowLeft")
    expect(q(".rot-year")).to_have_text("2025")
    expect(q(".rot-year")).to_be_in_viewport()
    expect(q(".rot-step:focus")).to_have_count(1)
    for y in [2024,2023,2022]:
        page.keyboard.press("ArrowLeft")
        expect(q(".rot-year")).to_have_text(str(y))
    q("select").select_option("AFC-E")
    expect(q(".lr-about")).to_contain_text("Bills at Bengals was canceled")
    q("button[data-field=all]").click()
    expect(q(".tm-schedule").first.locator("[data-site=away] .tm-name")).to_have_count(1)
    assert not errors,errors
    page.close()
    browser.close()
