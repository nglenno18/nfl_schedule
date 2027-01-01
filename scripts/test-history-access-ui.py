"""Use a local static server on 8124. No real accounts, data writes or network."""
import os
from history_fixture import mock_account
from playwright.sync_api import sync_playwright

BASE = "http://localhost:8124/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375, 1280):
        page = browser.new_page(viewport={"width":width,"height":820})
        page.set_default_timeout(9000)
        errors, archive = [], []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("request", lambda req: archive.append(req.url) if "/data/history/" in req.url or "/js/archive-match.js" in req.url else None)
        page.route("https://**", lambda route: route.abort())
        def public():
            page.locator("#schedule .timeline").first.wait_for()
            assert page.locator("#history-nav").is_hidden()
            assert page.locator("#season option").first.get_attribute("value") == "1920"
            assert not page.locator(".tm-card-link, .season-history, .brand a, #history-dashboard > *").count()
            assert not any(k in page.url for k in ("view=history","archiveTeam","historyGame","1920"))
        page.goto(BASE+"#season=current")
        public()
        page.evaluate("location.hash='view=history&year=1920'")
        page.wait_for_function("!location.hash.includes('1920')")
        public()
        assert not archive and not errors, (archive, errors)
        page.evaluate("location.hash='season=1920&archiveTeam=CHI'")
        page.locator("#past button.cell").first.wait_for()
        assert page.locator("#past-team").input_value()=="CHI"
        assert not page.locator(".tm-card-link, .season-history, .brand a").count()
        page.locator(".season-next").click()
        assert page.locator(".season-stop").is_visible()
        assert not any("ownership.json" in u or "playback-index" in u for u in archive)
        page.close()
        print("Public schedule passed", width)
        page = browser.new_page(viewport={"width":width,"height":820})
        page.set_default_timeout(9000)
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.route("https://**", lambda route: route.abort())
        mock_account(page, "other")
        page.goto(BASE+"#view=history&year=1920")
        page.wait_for_function("!!window.testAccount")
        public()
        for identity in ("unverified","error","slow","other"):
            page.evaluate("id => window.testAccount(id)", identity)
        page.evaluate("window.finishToken()")
        public()
        page.evaluate("window.testAccount('owner')")
        page.locator("#history-open").click()
        page.locator("#tm-map svg").wait_for()
        page.get_by_role("button",name="Explore Ownership",exact=True).click()
        page.locator("#own-map svg").wait_for()
        page.evaluate("window.testAccount('other')")
        public()
        page.evaluate("window.testAccount('owner')")
        page.locator("#history-open").wait_for()
        page.evaluate("location.hash='season=2027&teams=CLE&vs=IND'")
        page.locator('#schedule .cell[data-game]').first.click(timeout=15000)
        page.locator(".matchup-dialog .game-scoreboard").wait_for()
        assert not page.locator(".matchup-dialog .tm-card-link").count()
        page.keyboard.press("Escape")
        page.evaluate("location.hash='season=2010&teams=CHI'")
        page.locator('#schedule .cell[data-game="2011-01-23-GB-CHI"]').click()
        page.locator(".matchup-dialog .game-scoreboard").wait_for()
        assert page.locator('.matchup-dialog .tm-card-link').count()==0
        page.keyboard.press("Escape")
        page.locator("#season").select_option("1920")
        page.locator(".past-game").first.wait_for(state="attached")
        page.evaluate("window.testAccount(null)")
        page.locator("#past button.cell").first.wait_for()
        assert page.locator("#history-nav").is_hidden()
        assert not page.locator(".tm-card-link, .season-history, .brand a").count()
        assert not errors, errors
        print("Account transitions passed", width)
        page.close()
    browser.close()
