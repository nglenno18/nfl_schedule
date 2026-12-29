"""Local archive checks. Serve the project on port 8124, or set ARCHIVE_URL."""
import os
from playwright.sync_api import sync_playwright

base = os.environ.get("ARCHIVE_URL", "http://localhost:8124")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    for width in (375, 1280):
        errors = []
        page = browser.new_page(viewport={"width":width, "height":850}, reduced_motion="reduce")
        page.set_default_timeout(5000)
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.route("https://**", lambda r: r.abort())
        q = page.locator
        def select(year, team):
            page.goto(f"{base}/#season={year}&archiveTeam={team}")
            page.wait_for_function("(id)=>document.querySelector('#past-team')?.value===id",arg=team)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        for year, team, phrase in [(1925, "louisville", "unknown"),(1943, "LAR","World War II"),
                                   (1951,"colts50","January 18, 1951"),(1945,"brooklyn","both cities")]:
            select(year,team)
            assert phrase in q(".inactive-reason").inner_text()
            assert q(".inactive-reason a[href^='https://']").count()
        select(1935,"reds")
        assert "November 6, 1934" in q(".inactive-reason").inner_text()
        assert q(".franchise-highlights button").filter(has_text="1935").count()==0
        q(".franchise-highlights button").filter(has_text="1934").click()
        assert "1934-11-06" in q(".franchise-event-card").inner_text()
        select(1944,"joint44")
        assert q(".franchise-highlights button:not([data-kind]) > span:last-child").all_text_contents()==["Wartime partnership","Partnership ends"]
        q(".franchise-highlights button").filter(has_text="Wartime partnership").click()
        assert q(".franchise-event-card .franchise-branch").count()==2
        select(1921,"GB")
        dates=q(".franchise-highlights button").filter(has_text="1921").all_text_contents()
        assert "Joined the APFA" in dates[0] and "League debut" in dates[1]
        select(1996,"CLE")
        q(".franchise-highlights button").filter(has_text="1996").click()
        q(".franchise-event-card").get_by_role("button",name="Explore Baltimore Ravens").click()
        assert q("#past-team").input_value()=="BAL"
        q(".franchise-back").click()
        assert q("#past-team").input_value()=="CLE"
        select(1970,"NE")
        card=q(".franchise-event-card")
        grant=q(".franchise-highlights button").filter(has_text="1959")
        grant.click()
        assert "November 23" in card.inner_text()
        assert card.locator("a[href*='patriots-official-born']").count()==1
        assert not card.locator("img").count()
        grant.click()
        assert card.is_hidden()
        select(1920,"akron")
        q(".franchise-highlights button").filter(has_text="First league title").click()
        assert "1921-04-30" in card.inner_text()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.route("**/franchise-evidence.json", lambda r: r.abort())
        page.goto("about:blank")
        select(1997,"CLE")
        assert "hiatus" in q(".inactive-reason").inner_text()
        assert not errors,errors
        print("Franchise evidence passed",width)
        page.close()
    browser.close()
