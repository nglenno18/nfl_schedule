"""Run against the app on localhost:8124. No external image or account requests."""
import os
from playwright.sync_api import sync_playwright, expect

base = "http://127.0.0.1:8124/#season="
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    errors = []
    for width in (320, 375, 412, 1280):
        page = browser.new_page(viewport={"width":width, "height":900}, has_touch=True,
                                color_scheme="dark" if width == 375 else "light", reduced_motion="reduce")
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route("https://**", lambda r: r.abort())
        q = page.locator
        card = q(".season-stop .venue-more")
        flag = card.locator(".newsflag")
        headlines = card.locator(".activity-item > summary")
        page.goto(base+"1939&archiveTeam=brooklyn")
        expect(card).to_contain_text("Ebbets Field")
        expect(flag).to_have_accessible_name("News from this era · 1930–1944 · 5 stories")
        expect(card.locator(".era-news")).to_be_hidden()
        before = q(".atlas-canvas").bounding_box()
        flag.tap()
        expect(card.locator(".sf-stats")).to_be_visible()
        expect(headlines).to_have_count(5)
        expect(headlines.locator("time")).to_have_text(["1930","1933","1939","1940","1944"])
        assert q(".atlas-canvas").bounding_box()["height"] == before["height"]
        headlines.nth(2).press("Enter")
        story = card.locator(".activity-item[open]")
        expect(story).to_contain_text("23–14")
        story.locator(".news-text summary").tap()
        expect(story.locator("a")).to_have_count(3)
        assert card.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        card.locator(".venue-body").press("Enter")
        expect(headlines.first).to_be_hidden()
        q('.season-calendar [data-game="1939-10-22-PHI-brooklyn"]').first.tap()
        expect(q(".season-stop .game-story[open]")).to_be_visible()
        expect(headlines).to_have_count(4)
        expect(card.locator(".era-news")).not_to_contain_text("first televised game")
        page.goto(base+"1992&archiveTeam=GB")
        expect(card).to_contain_text("Lambeau Field")
        expect(flag).to_have_count(0)
        expect(card.locator(".era-news")).to_have_count(0)
        page.close()
    browser.close()
    assert not errors, errors
    print("Venue headlines, story sources, keyboard, touch and no-news cards passed at four widths")
