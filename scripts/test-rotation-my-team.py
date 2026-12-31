"""My Team defaults for Division rotation. Serve the site on ROTATION_PORT."""
import os
import re

from playwright.sync_api import expect, sync_playwright


url = "http://127.0.0.1:" + os.getenv("ROTATION_PORT", "8124") + "/"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (320, 375, 412, 1280):
        page = browser.new_page(viewport={"width": width, "height": 568 if width==320 else 812},
                                has_touch=width < 600, reduced_motion="reduce")
        page.route("https://**", lambda route: route.abort())
        page.set_default_timeout(7000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        # Restore a signed-out schedule with unrelated favorite and opponent.
        page.add_init_script("""
            if (!localStorage.getItem("nfl-schedule:view")) {
              localStorage.setItem("nfl-schedule:view", "#season=2027-2028&teams=CHI&vs=BUF");
              localStorage.setItem("nfl-schedule:favorites", '["KC"]');
            }
        """)
        page.goto(url)
        dlg = page.locator(".rotation[open]")
        division = dlg.locator(".rot-top select")

        def check_open(expected, name="", override=None):
            before = page.url
            page.locator("#rotation-open").click()
            expect(division).to_be_enabled()
            expect(division).to_have_value(expected)
            expect(dlg.locator(".rot-year")).to_have_text("2027")
            if name:
                expect(dlg.locator(".lr-center")).to_contain_text(re.compile(name, re.I))
            else:
                expect(dlg.locator(".lr-tile")).to_have_count(8)
            if override is not None:
                division.select_option(override)
                expect(division).to_have_value(override)
                dlg.locator(".rot-step").last.click()
                expect(dlg.locator(".rot-year")).to_have_text("2028")
                expect(division).to_have_value(override)
            dlg.locator(".rot-close").click()
            expect(dlg).to_have_count(0)
            assert page.url == before

        def pick(token):
            page.locator("#picker-open").click()
            page.locator(f'#picker [data-pick="{token}"]').first.click()
            page.locator("#picker-done").click()

        expect(page.locator("#picker-summary")).to_have_text("Bears")
        check_open("NFC-N", "NFC North", override="AFC-E")
        check_open("NFC-N", "NFC North", override="")
        # Several picks in one division are unambiguous. Mixed picks are not.
        pick("GB")
        check_open("NFC-N", "NFC North")
        pick("MIA")
        check_open("")
        pick("all")
        check_open("")
        pick("BUF")
        check_open("AFC-E", "AFC East")
        pick("all")
        pick("AFC-W")
        check_open("AFC-W", "AFC West")
        assert not errors, errors
        print(width, "active division, override, mixed picks and clearing passed")
        page.close()
    browser.close()
