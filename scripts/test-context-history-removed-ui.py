"""Regression: schedules never render the redundant History card. Local server on 8124."""
import os
from history_fixture import mock_account
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850}, reduced_motion="reduce")
        page.set_default_timeout(12000)
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.route("https://**", lambda route: route.abort())
        mock_account(page)
        q = page.locator
        page.goto("http://localhost:8124/#season=2026&teams=CHI")
        expect(q(".brand a")).to_be_visible()
        q("#schedule .timeline").first.wait_for()
        expect(q("#season-context summary, .season-history")).to_have_count(0)
        expect(q("#playoffs summary").first).to_be_visible()
        expect(q(".brand a")).to_have_attribute("href", "#view=history&year=2026&mode=franchise&entity=CHI")
        page.goto("http://localhost:8124/#season=2027-2036&teams=CHI")
        expect(q(".brand a")).to_be_visible()
        expect(q("#schedule .timeline:visible")).to_have_count(10)
        expect(q("#season-context summary, .season-history")).to_have_count(0)
        page.goto("http://localhost:8124/#season=1994&archiveTeam=GB")
        expect(q(".season-map")).to_be_visible()
        expect(q("#season-context summary, .season-history")).to_have_count(0)
        q(".brand a").press("Enter")
        q("#tm-map svg").wait_for()
        page.get_by_role("button", name="Schedule", exact=True).click()
        expect(q(".season-map")).to_be_visible()
        expect(q("#season-context summary, .season-history")).to_have_count(0)
        page.evaluate("window.testAccount(null)")
        expect(q(".brand a")).to_have_count(0)
        expect(q(".season-map")).to_be_visible()
        assert not errors, errors
        print("Context History removal and Time Machine return passed", width)
        page.close()
    browser.close()
