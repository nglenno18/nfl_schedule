"""Round 14A–C. Serve the repository at localhost:8124. No account or remote media."""
import os
from playwright.sync_api import sync_playwright, expect

base = "http://127.0.0.1:8124/#season="
game = "1977-09-25-CHI-ARI"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (390, 1280, 320):
        page = browser.new_page(viewport={"width": width, "height": 850},
                                reduced_motion="reduce", has_touch=width < 600)
        page.route("https://**", lambda r: r.abort())
        page.set_default_timeout(9000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        q = page.locator

        def activate(locator):
            if width < 600:
                locator.tap()
            else:
                locator.click()

        page.goto(base + "1977&archiveTeam=CHI")
        panel = q(".season-map")
        stop = panel.locator(".season-stop")
        stadium = stop.locator(".venue-more")
        cell = q(f'.season-calendar button[data-game="{game}"]')
        svg = q(".atlas-canvas svg")
        activate(cell)
        expect(panel).to_have_attribute("data-game", game)
        expect(stop.locator(".season-score b")).to_have_text(["13", "16"])
        expect(stadium).to_contain_text("Civic Center Busch Memorial Stadium")
        svg.press("+")
        svg.press("ArrowLeft")
        page.wait_for_timeout(180)
        before = svg.get_attribute("viewBox")
        activate(cell)
        page.wait_for_timeout(200)  # allow any pending scroll-follow timer to fire
        assert panel.get_attribute("data-game") is None
        assert not q(".season-calendar [aria-current],.season-calendar .selected,.game-moment:visible").count()
        assert not q(".season-map .active-site,.season-leg,.season-stop .season-date,.season-stop .venue-card").count()
        assert svg.get_attribute("viewBox") == before
        expect(q(".season-calendar button.cell")).to_have_count(15)
        cell.press("Enter")
        expect(panel).to_have_attribute("data-game", game)
        assert not q(".archive-selected-game,.season-map ~ .game-scoreboard").count()
        expect(q("#past .venue-card:visible")).to_have_count(1)
        expect(stadium.locator(".archive-why")).to_be_hidden()
        activate(stadium.locator("summary"))
        why = stadium.locator(":scope > .archive-why:last-child")
        expect(why.locator(".archive-explanation")).to_contain_text("2 of 5 NFC East teams")
        expect(why).to_contain_text("unverified")
        expect(why.locator(".match-division button.dv")).to_have_text(["NFC Central", "NFC East"])
        expect(stadium.locator(".sf-stats")).to_be_visible()
        expect(why).to_be_visible()
        assert stadium.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        activate(why.locator(".match-division button.dv").first)
        expect(why.locator("strong.playing").first).to_be_visible()
        activate(stadium.locator("summary"))
        expect(why).to_be_hidden()
        activate(stop.locator(".game-return"))
        expect(why).to_be_visible()
        q(".season-next").click()
        expect(stop).to_contain_text("Saints")
        expect(why).to_contain_text("NFC West")
        assert "Cardinals" not in why.inner_text()
        q(".season-prev").click()
        expect(why).to_contain_text("NFC East")
        cell.press("Space")
        expect(stop.locator(".venue-card")).to_have_count(0)
        q(".atlas-league").click()
        q(".atlas-fit").click()
        assert not q(".season-calendar .selected,.season-map[data-game]").count()
        q(".archive-game-list > summary").click()
        q("#game-" + game).click()
        expect(why).to_be_visible()
        expect(panel).to_have_attribute("data-game", game)
        assert not q(".archive-selected-game,.past-game[open]").count()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")

        page.goto(base + "1995&archiveTeam=CHI")
        q("#past-site").select_option("soldier-field")
        q("#past-opponent").select_option("GB")
        expect(q(".season-calendar button.cell")).to_have_count(16)
        only = q(".season-calendar button.cell.filter-match")
        expect(only).to_have_count(1)
        expect(only).to_have_attribute("aria-current","true")
        activate(only)
        expect(only).not_to_have_attribute("aria-current", "true")
        expect(q("#past-site")).to_have_value("soldier-field")
        expect(q("#past-opponent")).to_have_value("GB")
        activate(only)
        expect(stop.locator(".venue-thumb")).to_be_visible()
        assert not errors, errors
        print("Eras selection, in-card divisions and filtered re-selection passed", width)
        page.close()
    browser.close()
