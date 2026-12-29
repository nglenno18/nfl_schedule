"""Serve the app on port 8124. Exercise team selection and the standings path."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (320, 390, 1280):
        page = browser.new_page(viewport={"width":width,"height":890}, reduced_motion="reduce")
        page.set_default_timeout(5000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("https://**", lambda route: route.abort())
        page.route("**/*Ebbets_Field*", lambda route: route.fulfill(
            content_type="image/svg+xml", body='<svg xmlns="http://www.w3.org/2000/svg" width="70" height="45"/>'))
        q = page.locator
        page.goto("http://localhost:8124/#season=1940&archiveTeam=WAS")
        expect(q(".route-years[data-number='4']")).to_have_text("1937–1960")
        assert not q(".franchise-heading,.franchise-intro,.franchise-event-card:visible").count()
        assert "★" not in q(".atlas-year").inner_text()
        expect(q(".rank-leader")).to_have_count(2)
        q(".archive-ranks > summary").click()
        q(".rank-outcome").filter(has_text="Champion ↗").click()
        expect(q(".era-match:focus")).to_have_count(1)
        q(".rank-row > button:first-child").filter(has_text="Brooklyn").click()
        q(".venue-track button").filter(has_text="Ebbets").first.click()
        q(".season-stop .venue-more:not([open]) .venue-thumb").wait_for()
        q(".franchise-dot").filter(has_text="Wartime partnership").first.click()
        q(".story-sources summary").click()
        q(".story-sources a").first.wait_for()
        q(".story-close").click()
        expect(q(".franchise-event-card")).to_be_hidden()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors,errors
        print("Historical team stories passed", width)
        page.close()
    browser.close()
