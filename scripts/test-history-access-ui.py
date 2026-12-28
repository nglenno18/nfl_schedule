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
        page.on("request", lambda req: archive.append(req.url) if "/data/history/" in req.url else None)
        page.route("https://**", lambda route: route.abort())
        def public():
            page.locator("#schedule .timeline").first.wait_for()
            assert page.locator("#history-nav").is_hidden()
            assert page.locator("#season option").first.get_attribute("value") == "2023"
            assert not page.locator(".tm-card-link, #past > *, #history-dashboard > *").count()
            assert not any(k in page.url for k in ("view=history","archiveTeam","historyGame","1920"))
        page.goto(BASE+"#season=current")
        public()
        for link in ("#view=history&year=1920", "#season=1920&archiveTeam=CHI", "#season=1920-2023&historyGame=abc"):
            page.evaluate("hash => location.hash=hash", link)
            page.wait_for_function("!location.hash.includes('1920')")
            public()
        assert not archive and not errors, (archive, errors)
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
        page.locator("#season").select_option("1920")
        page.locator(".past-game").first.wait_for()
        page.evaluate("window.testAccount(null)")
        public()
        assert not errors, errors
        print("Account transitions passed", width)
        page.close()
    browser.close()
