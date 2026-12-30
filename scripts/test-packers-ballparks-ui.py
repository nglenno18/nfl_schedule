"""Use the localhost archive. No personal data or live external requests."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (390, 1280, 320):
        p = browser.new_page(viewport={"width": width, "height": 875},
                             has_touch=True, reduced_motion="reduce")
        p.set_default_timeout(5000)
        errors, requests = [], []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.on("request", lambda req: requests.append(req.url))
        p.route("https://**", lambda r: r.abort())
        q = p.locator
        card = q(".season-stop .venue-card")
        park = card.locator(".park-history")

        def visit(year, name):
            p.goto(f"http://127.0.0.1:8124/#season={year}&archiveTeam=GB")
            q(".venue-track button").filter(has_text=name).first.tap()
            expect(card.locator(".venue-body")).to_contain_text(name)
            card.locator(".venue-body").tap()
            expect(card.locator(".sf-stats")).to_be_visible()

        def fits():
            assert card.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")

        visit(1921, "Hagemeister Park")
        expect(park.locator("button[aria-pressed=true]")).to_have_text("1921–22")
        expect(park.locator("a")).to_have_attribute("href", "https://static.wixstatic.com/media/9213bc_82bdc5ed8cd64e308a9fab73d0ceed54~mv2.jpg")
        expect(park).to_contain_text("grandstand")
        expect(park.locator("a")).to_contain_text("1921 or 1922")
        expect(card).to_contain_text("Bellevue Park")
        expect(card.locator(".venue-source-toggle")).to_have_attribute("aria-expanded", "false")
        park.get_by_role("button", name="1920").press("Enter")
        expect(park).to_contain_text("1,500")
        expect(park.locator("a")).to_contain_text("Likely 1920")
        expect(park.locator("a")).to_have_attribute("href", "https://static.wixstatic.com/media/9213bc_7a0e9dff632d47bcbfa3bcd000125dc6~mv2.jpg")
        fits()
        park.get_by_role("button", name="1919").tap()
        expect(park).to_contain_text("open field")
        expect(park.locator("a,img")).to_have_count(0)
        expect(q(".era-dates")).to_contain_text("1921–1922")
        assert not any("wixstatic.com" in url or "/packers/yhtyn" in url or "/packers/jaklx" in url for url in requests)
        q(".stadium-step").get_by_role("button", name="Next stadium").tap()
        card.locator(".venue-body").tap()
        expect(card).to_contain_text("Bellevue Park")
        expect(card).to_contain_text("Hagemeister Park")
        expect(park).to_contain_text("1923")
        expect(park).to_contain_text("Hagemeister Brewery")
        fits()
        visit(1922, "Hagemeister Park")
        q('.season-calendar button[data-game="1922-10-08-racine-GB"]').tap()
        card.locator(".venue-body").tap()
        expect(park.locator("button[aria-pressed=true]")).to_have_text("1921–22")
        expect(card.locator(".venue-more > .archive-why:last-child")).to_be_visible()
        expect(card).to_contain_text("3,600")
        fits()
        visit(1937, "State Fair Park")
        expect(card.locator(".venue-photo img")).to_be_visible()
        card.locator(".venue-enlarge").tap()
        expect(card.locator(".venue-viewer")).to_contain_text("WX-8-728")
        p.keyboard.press("Escape")
        visit(1941, "State Fair Park")
        expect(card.locator(".venue-photo")).to_have_count(0)
        expect(card.locator(".park-archive a").first).to_contain_text("1941")
        fits()
        p.goto("http://127.0.0.1:8124/#season=2023&teams=GB")
        q('#schedule .cell[data-game="2023-REG-NO-GB"]').first.tap()
        modern = q(".modern-game-media:visible").first
        modern.locator("summary").first.tap()
        expect(modern.locator(".park-archive a")).to_contain_text("2023 · Snowy exterior")
        expect(modern.locator(".modern-venue-photo")).to_have_count(0)
        assert not any("53361385545" in url for url in requests)
        assert not errors, errors
        print("Packers eras, sources, photos and navigation passed", width)
        p.close()
    browser.close()
