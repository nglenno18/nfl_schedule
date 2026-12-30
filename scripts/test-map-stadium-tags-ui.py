"""Round 17D. Exercise real map selections with local photo responses on port 8124."""
import os
from playwright.sync_api import sync_playwright, expect

site = "http://127.0.0.1:8124/"
venues = [("GEHA Field at Arrowhead Stadium", "Chiefs", "→ Dome", "76,416"),
          ("Empower Field at Mile High", "Broncos", "→ Retractable", "76,125")]


def check(browser, photos):
    p = browser.new_page(viewport={"width": 412, "height": 900}, has_touch=True,
                         reduced_motion="reduce")
    errors = []
    p.on("pageerror", lambda err: errors.append(str(err)))

    def handle(route):
        if route.request.url.startswith(site):
            return route.continue_()
        if photos and route.request.resource_type == "image":
            return route.fulfill(content_type="image/svg+xml",
                                 body='<svg xmlns="http://www.w3.org/2000/svg" width="600" height="350"/>')
        return route.abort()

    p.route("**/*", handle)
    p.goto(site + "#season=2027&teams=CHI&at=KC,DEN,DAL")
    cards = p.locator(".sf-picked > .sf-toggle")
    expect(cards).to_have_count(3)
    cards.last.scroll_into_view_if_needed()
    p.wait_for_load_state("networkidle")
    expect(cards.locator(".modern-venue-thumb")).to_have_count(3 if photos else 0)
    for width in (412, 390, 375, 360, 340, 320, 480, 1280):
        p.set_viewport_size({"width": width, "height": 900})
        p.evaluate("document.fonts.ready")
        # On desktop the outer grid stretches neighbors to the tallest card.
        heights = cards.locator("summary").evaluate_all("cs => cs.map(c => c.offsetHeight)")
        for i, (name, team, roof, seats) in enumerate(venues):
            summary = cards.nth(i).locator("summary")
            expect(summary).to_contain_text(team)
            expect(summary).to_contain_text(seats)
            assert name in summary.aria_snapshot()
            tags = summary.locator(".sf-tag")
            expect(tags).to_have_text(["Moving out 2031", roof])
            assert tags.evaluate_all("""ts => {
              const [a,b]=ts.map(t=>t.getBoundingClientRect());
              const more=ts[0].closest('summary').querySelector('.sf-more').getBoundingClientRect();
              return Math.abs(a.y+a.height/2-b.y-b.height/2)<1.5 && a.right<b.left &&
                b.right<=more.left && ts.every(t=>t.scrollWidth<=t.clientWidth+1)
            }"""), (width, name, photos, heights)
            assert summary.evaluate("s=>s.scrollWidth<=s.clientWidth+1")
        assert max(heights)-min(heights)<=2, (width, photos, heights)
        if photos:
            assert heights[2] <= (77 if width == 320 else 57 if width < 440 else 48), (width, heights)
        print("Map summaries", width, "photos", photos, heights)
    p.set_viewport_size({"width": 375, "height": 900})
    for i, (name, team, roof, seats) in enumerate(venues):
        summary = cards.nth(i).locator("summary")
        summary.tap()
        expect(summary.locator(".sf-toggle-name")).to_contain_text(name)
        expect(summary.locator(".sf-compact-name")).to_be_hidden()
        expect(cards.nth(i).locator(".sf-stats")).to_contain_text(seats)
        summary.press("Enter")
        expect(cards.nth(i)).not_to_have_attribute("open", "")
    assert not errors, errors
    p.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    for photos in (True, False):
        check(browser, photos)
    browser.close()
