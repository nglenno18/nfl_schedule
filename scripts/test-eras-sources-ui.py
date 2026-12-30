"""Round 15A. Serve localhost:8124. Local account and image fixtures only."""
import os
from history_fixture import mock_account
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (412, 320, 1280):
        p = browser.new_page(viewport={"width": width, "height": 880},
                             has_touch=True, reduced_motion="reduce")
        p.set_default_timeout(8000)
        p.route("https://**", lambda r: r.abort())
        p.route("**/960px-County_Stadium_*24031694709*.jpg",
                lambda r: r.fulfill(content_type="image/svg+xml",
                    body='<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"/>'))
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        owner = width != 320
        if owner:
            mock_account(p)
        q = p.locator
        p.goto("http://localhost:8124/#season=1992&archiveTeam=GB")
        if owner:
            expect(q("#history-open")).to_be_visible()
        q("#past-site").select_option("milwaukee-county-stadium")
        game = "1992-11-15-PHI-GB"
        if q(".season-map").get_attribute("data-game") != game:
            q(f'.season-calendar button[data-game="{game}"]').tap()
        card = q(f'.season-map[data-game="{game}"] .season-stop .venue-card')
        card.locator(".venue-body").tap()
        why = card.locator(".venue-more > .archive-why:last-child")
        expect(why).to_be_visible()
        toggle = card.get_by_role("button", name="Sources (6)", exact=True)
        expect(toggle).to_have_attribute("aria-expanded", "false")
        expect(card.locator(".venue-sources a:visible")).to_have_count(0)
        expect(card.get_by_text("Alternate home venue", exact=True)).to_be_visible()
        expect(card).to_contain_text("Club accounts disagree")
        expect(card.locator(".park-archive a")).to_contain_text("1992 · August exterior")
        expect(card.locator(".sf-stat").filter(has_text="All games").locator("dd")).to_have_text("3")
        assert "3 documented games" not in card.inner_text()
        photo = card.locator(".venue-enlarge")
        expect(photo).to_contain_text("Reference · Baseball · Aug 1988")
        credit = photo.locator(".venue-credit")
        expect(credit).to_have_text("Joel Dinda · CC BY 2.0")
        credit.tap()
        viewer = card.locator(".venue-viewer")
        expect(viewer).to_contain_text("Thumbnail cropped to fit")
        expect(viewer.get_by_role("link", name="CC BY 2.0")).to_be_visible()
        expect(viewer.get_by_role("link", name="Image record")).to_be_visible()
        p.keyboard.press("Escape")
        expect(card.locator(".tm-card-link")).to_have_count(2 if owner else 0)
        if owner:
            links = card.locator(".tm-card-links")
            expect(links.get_by_role("link", name="Philadelphia Eagles history")).to_be_visible()
            expect(links.get_by_role("link", name="Green Bay Packers history")).to_be_visible()
            assert abs(toggle.bounding_box()["y"] - links.bounding_box()["y"]) < 10
        toggle.press("Enter")
        expect(toggle).to_have_attribute("aria-expanded", "true")
        refs = card.locator(".venue-sources a:visible")
        expect(refs).to_have_count(6)
        for label in ("Venue record · high confidence", "Alternate home record",
                      "Milwaukee history", "Earlier account"):
            expect(refs.filter(has_text=label)).to_be_visible()
        assert refs.evaluate_all("links=>links.every(a=>a.rel.includes('noreferrer'))")
        assert card.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        toggle.tap()
        expect(refs).to_have_count(0)
        expect(why).to_be_visible()
        # The smaller stadium timeline photo shares a credit row with Sources.
        q(".stadium-step .era-range").tap()
        timeline = q(".season-map[data-route] .season-stop .venue-card")
        timeline.locator(".venue-body").tap()
        expect(timeline.locator(".venue-credit")).to_be_visible()
        expect(timeline.locator(".venue-support .venue-credit")).to_have_text("Joel Dinda · CC BY 2.0")
        timeline.get_by_role("button", name="Sources (3)", exact=True).tap()
        expect(timeline.locator(".venue-sources a:visible")).to_have_count(3)
        assert timeline.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        assert not errors, errors
        p.close()
        print("Eras credits, sources and team history passed", width)
    browser.close()
