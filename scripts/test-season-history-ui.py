"""Local Chromium with synthetic Firebase. Serve repository root on port 8124."""
import os
from history_fixture import expand_team_filters
from playwright.sync_api import sync_playwright
from history_fixture import mock_account

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375,1280):
        page = browser.new_page(viewport={"width":width,"height":820}, reduced_motion="reduce")
        page.set_default_timeout(6000)
        errors=[]
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route("https://**", lambda r:r.abort())
        mock_account(page)
        page.goto("http://localhost:8124/#season=1926")
        q=page.locator
        q("#past .archive-refine summary").wait_for()
        assert q("#past .timeline button.cell").count()==232
        assert q(".atlas-canvas svg").is_visible()
        assert "106 of 116 games mapped" in q(".season-map").inner_text()
        expand_team_filters(page)
        q("#past-team").select_option("CHI")
        q('.cell[data-game="1926-10-10-NYG-CHI"]').first.click()
        assert "Cubs Park" in q(".season-stop").inner_text()
        assert q(".active-site").count()==1
        q('.cell[data-game="1926-10-17-CHI-ARI"]').first.click()
        assert "Venue unknown" in q(".season-stop").inner_text()
        assert not q(".active-site,.season-leg").count()
        q("#past button.cell").first.click()
        assert q(".season-map[data-game] .season-stop .venue-card").count()==1
        q("#season").select_option("1921")
        q("#past .archive-refine summary").wait_for()
        assert not q("#past .season-history").count()
        page.evaluate("location.hash='season=1994&archiveTeam=CHI'")
        page.wait_for_function("document.querySelector('#past-year')?.value==='1994'")
        expand_team_filters(page)
        q("#past-team").select_option("GB")
        q(".season-next").click()
        assert "2 / " in q(".season-map").inner_text()
        assert q(".season-leg").count()==1
        page.screenshot(path=f"/tmp/season{width}.png")
        q(".season-next").click()
        assert "Veterans Stadium" in q(".season-stop").inner_text()
        assert q(".season-leg").count()==1
        assert q("#past .cell.selected").count()==1
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        q(".brand a").press("Enter")
        q("#tm-map svg").wait_for()
        assert q("#tm-year").input_value()=="1994"
        page.get_by_role("button", name="Schedule", exact=True).click()
        q("#past .archive-refine summary").wait_for()
        assert q("#past-team").input_value()=="GB"
        q("#season").select_option("2002")
        expand_team_filters(page)
        q("#past-conference").select_option("NFC")
        assert q("#past-team option").count()==17
        expand_team_filters(page)
        q("#past-division").select_option("NFC-N")
        assert q("#past-team option").count()==5
        page.evaluate("location.hash='season=2026&teams=CHI'")
        q("#schedule .timeline").first.wait_for()
        assert not q("#season-context summary,.season-history").count()
        assert "entity=CHI" in q(".brand a").get_attribute("href")
        page.evaluate("window.testAccount(null)")
        assert not q("#season-context summary,.brand a").count()
        assert not errors, errors
        print("Season history passed",width)
        page.close()
    browser.close()
