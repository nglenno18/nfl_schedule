"""Serve repository root on localhost:8124."""
import os
from history_fixture import expand_team_filters
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375,1280):
        page=browser.new_page(viewport={"width":width,"height":850},
                              reduced_motion="reduce" if width==375 else "no-preference")
        page.set_default_timeout(6000)
        page.route("https://**",lambda r:r.abort())
        errors=[]
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.goto("http://localhost:8124/#season=2026&teams=GB")
        q=page.locator
        q("#season").select_option("1920")
        assert q("#past-team").input_value()=="GB"
        assert "Joined the league in 1921" in q(".era-selection").inner_text()
        assert not q(".past-banner,.era-selection .era-track").count()
        q(".season-evidence > summary").click()
        q(".era-trophy img:not(.pending-media)").wait_for()
        assert "league vote" in q(".season-evidence").inner_text()
        assert not q(".era-match").count()
        q("#past").screenshot(path=f"/tmp/era{width}.png")
        page.get_by_text("Go to 1921",exact=True).click()
        page.wait_for_function("document.querySelector('#past-year')?.value==='1921'")
        assert q("#past-team").input_value()=="GB"
        expand_team_filters(page)
        q("#past-compare").select_option("akron")
        page.get_by_text("View 1921–1926",exact=True).click()
        page.wait_for_function("document.querySelectorAll('#past-year option').length===6")
        assert q("#past-opponent").input_value()=="akron"
        assert "No recorded meetings" in q("#past-total").inner_text()
        expand_team_filters(page)
        q("#past-team").select_option("akron")
        q("#past-compare").select_option("MIA")
        assert "No shared league seasons" in q("#past-total").inner_text()
        q('#chosen-teams [data-opponent="MIA"]').click()
        assert not q("#past-opponent").input_value()
        expand_team_filters(page)
        q("#past-team").select_option("CHI")
        assert q(".era-track li").count()==3
        q("#season").select_option("1994")
        expand_team_filters(page)
        q("#past-team").select_option("GB")
        assert q('#past-opponent optgroup').first.get_attribute('label')=="Played in 1994"
        assert q("#past-site option").count()>1
        svg=q(".atlas-canvas svg")
        page.wait_for_timeout(550)
        box=svg.get_attribute("viewBox")
        q(".season-next").click()
        page.wait_for_timeout(550)
        assert box!=svg.get_attribute("viewBox")
        q(".season-evidence[open] > summary").wait_for()
        assert q(".era-match").count()==11
        assert q(".era-bracket section > svg path").count()==14  # Ten winners and four byes feed the next game.
        q(".era-bracket").screenshot(path=f"/tmp/bracket{width}.png")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors,errors
        print("Era UI passed",width)
        page.close()
    browser.close()
