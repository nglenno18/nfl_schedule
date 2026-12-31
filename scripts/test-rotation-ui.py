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
        mode = lambda name: q(f'.lr-nav [data-mode="{name}"]')
        year = q(".rot-year")
        follow = q("select")
        def launch(query="season=2026"):
            page.goto(url + "#" + query)
            page.locator("#rotation-open").click()
            expect(dlg).to_be_visible()
        def check_all_teams():
            expect(follow).to_have_value("")
            expect(q(".ha-dir")).to_have_count(8)
            expect(q(".ha-expanded")).to_have_count(0)
            expect(q(".ha-table [aria-expanded=true]")).to_have_count(0)
        def check_width():
            assert dlg.evaluate("""d => [d,...d.querySelectorAll('.rot-scroll,.lr-nav,.ha-row,.tm-full,.tm-row,.rot-top,.lr-about')]
                .every(el=>el.scrollWidth<=el.clientWidth+1)"""), width
        def tap_top(ring):
            box = q(".lr-dial").bounding_box()
            x = box["x"] + box["width"]/2
            y = box["y"] + box["height"] * (20 if ring=="outer" else 55)/360
            (page.touchscreen.tap if phone else page.mouse.click)(x,y)
        def order():
            for conf, color in (("AFC","rgb(178, 25, 51)"), ("NFC","rgb(5, 71, 131)")):
                expect(q(f'[data-league={conf}] .lr-surface').first).to_have_css("fill",color)
            return q('[data-ring=outer]').get_attribute("data-league")
        launch()
        expect(year).to_have_text("2026")
        expect(q(".lr-tile")).to_have_count(8)
        expect(q('.lr-tile[aria-pressed=true]')).to_have_count(0)
        expect(q(".sr-match")).to_have_count(4)
        first = order()
        check_width()
        if width == 1280:
            # The picker must only consume arrows when deliberately focused.
            page.keyboard.press("ArrowRight")
            expect(year).to_have_text("2027")
            expect(follow).to_have_value("")
            page.keyboard.press("ArrowLeft")
            expect(year).to_have_text("2026")
            q(".sr-match").last.click()
            for key, expected in [("ArrowRight", 2027), ("ArrowRight", 2028), ("ArrowLeft", 2027), ("ArrowLeft", 2026)]:
                page.keyboard.press(key)
                expect(year).to_have_text(str(expected))
                expect(q(".sr-match")).to_be_focused()
                expect(follow).to_have_value("AFC-E")
            q(".sr-match").click()
            follow.focus()
            page.keyboard.press("ArrowDown")
            expect(follow).not_to_have_value("")
            expect(year).to_have_text("2026")
            follow.select_option("")
        if width == 412:
            # A drag changes season only once and suppresses the release click.
            expect(q(".sr-next")).to_have_text("Next 2030")
            box = q(".lr-dial").bounding_box()
            r = box["width"]/2
            x, y = box["x"]+r, box["y"]+r
            touch = page.context.new_cdp_session(page)
            for i,(dx,dy) in enumerate([(0,-.89),(.34,-.82),(.63,-.63),(.82,-.34),(.89,0)]):
                touch.send("Input.dispatchTouchEvent", {
                    "type": "touchMove" if i else "touchStart",
                    "touchPoints": [{"x": x+dx*r, "y": y+dy*r, "id": 0}]})
                page.evaluate("()=>new Promise(requestAnimationFrame)")
            touch.send("Input.dispatchTouchEvent", {"type":"touchEnd", "touchPoints":[]})
            touch.detach()
            expect(year).not_to_have_text("2026")
            expect(q(".sr-match")).to_have_count(4)
            assert order()==first
            current = int(year.inner_text())
            while current != 2026:
                page.keyboard.press("ArrowLeft" if current>2026 else "ArrowRight")
                current += -1 if current>2026 else 1
                expect(year).to_have_text(str(current))
        q(".sr-match").filter(has_text="AFC South").click()
        expect(q(".tm-game")).to_have_count(4)
        expect(q(".tm-game").first).to_have_text("Jaguars1stBears")
        expect(q(".tm-game").last).to_have_text("Titans4thLions")
        expect(q(".sr-next")).to_contain_text("2030")
        check_width()
        q(".sr-next").click()
        expect(year).to_have_text("2030")
        expect(q(".lr-center")).to_contain_text("AFC hosts")
        expect(q(".tm-pending")).to_contain_text("2029")
        expect(q(".tm-game")).to_have_count(0)
        expect(q(".tm-list .tm-name")).to_have_count(8)
        assert order()==first
        q(".sr-match").click()
        expect(q(".sr-match")).to_have_count(4)
        mode("cross").click()
        expect(q(".tm-name")).to_have_count(0)
        for ring in ("inner","outer"):
            tap_top(ring)
            expect(q(".tm-schedule")).to_have_count(4)
            expect(q(".tm-schedule [data-site=home] .tm-name")).to_have_count(8)
            expect(q(".tm-schedule [data-site=away] .tm-name")).to_have_count(8)
            check_width()
            tap_top(ring)
            expect(q(".tm-schedule")).to_have_count(0)
        mode("same").click()
        check_all_teams()
        q('[data-division="NFC-N"] [data-kind=home]').click()
        expect(q(".lr-strip button")).to_have_count(6)
        expect(q(".lr-strip button").first).to_have_text("2030Home")
        expect(q(".lr-strip button").nth(1)).to_have_text("2031Home")
        expect(q(".tm-list .tm-name")).to_have_count(8)
        q(".lr-strip button").nth(1).click()
        expect(year).to_have_text("2031")
        check_width()
        follow.select_option("CHI")
        expect(q(".ha-teamtitle")).to_contain_text("Bears")
        mode("extra").click()
        expect(follow).to_have_value("NFC-N")
        mode("same").click()
        expect(follow).to_have_value("CHI")
        page.keyboard.press("Escape")
        page.locator("#rotation-open").click()
        expect(year).to_have_text("2026")
        assert order()!=first
        q(".rot-close").click()
        # A schedule filter can guide the wheels without narrowing Same conference.
        for code, division in (("CHI", "NFC-N"), ("BUF", "AFC-E")):
            launch("season=2026&teams=" + code)
            expect(follow).to_have_value(division)
            mode("same").click()
            check_all_teams()
            mode("cross").click()
            expect(follow).to_have_value(division)
            mode("same").click()
            check_all_teams()
            follow.select_option(division)
            expect(q(".ha-expanded")).to_have_count(1)
            expect(q(".ha-dir")).to_have_count(1)
            mode("extra").click()
            mode("same").click()
            expect(follow).to_have_value(division)
            follow.select_option("")
            check_all_teams()
            mode("extra").click()
            expect(follow).to_have_value("")
            q(".rot-close").click()
            assert page.url.endswith("teams=" + code)
            page.locator("#rotation-open").click()
            expect(follow).to_have_value(division)
            mode("same").click()
            check_all_teams()
            q(".rot-close").click()
        launch("season=2020&teams=CHI")
        expect(year).to_have_text("2020")
        expect(follow).to_have_value("NFC-N")
        expect(mode("extra")).to_be_disabled()
        expect(q(".tm-schedule")).to_have_count(4)
        mode("same").click()
        check_all_teams()
        mode("cross").click()
        q(".rot-step").last.click()
        expect(year).to_have_text("2021")
        mode("extra").click()
        expect(q(".tm-game")).to_have_count(4)
        expect(q(".tm-game").first).to_contain_text("at")
        if width == 320:
            # The earlier site's complete list of meeting years remains usable.
            q(".rot-years summary").click()
            q(".rot-years button.pr-pair").first.click()
            expect(q(".tm-schedule")).to_have_count(4)
            expect(q(".rot-years")).not_to_have_attribute("open", "")
        if width == 1280:
            # Reopening in the same tab should alternate, even across a reload.
            before = order()
            page.reload()
            page.locator("#rotation-open").click()
            expect(year).to_have_text("2020")
            assert before != order()
        check_width()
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
    expect(q(".sr-next")).to_be_visible()
    expect(q(".rot-missing")).to_contain_text("2030")
    expect(q(".sr-next")).to_have_text("View 2034")
    for y in [2027,2028,2029,2030]:
        q(".rot-step").last.click()
        expect(q(".rot-year")).to_have_text(str(y))
    expect(q(".rot-missing")).to_be_hidden()
    for y in [2029,2028,2027,2026]:
        q(".rot-step").first.click()
        expect(q(".rot-year")).to_have_text(str(y))
    expect(q(".sr-next")).to_have_text("Next 2030")
    expect(q(".pr-next").last).to_contain_text("2030, 2034")
    print("Return years recover after a missing season")
    q(".lr-nav [data-mode=same]").click()
    q('[data-division="AFC-W"] .ha-dir').click()
    den = q(".ha-club").filter(has_text="DEN")
    den.press("Enter")
    expect(q('.ha-season[aria-pressed=true]')).to_be_focused()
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
    q(".ha-row [data-kind=all]").click()
    expect(q(".tm-schedule").first.locator("[data-site=away] .tm-name")).to_have_count(1)
    assert not errors,errors
    page.close()
    browser.close()
