"""Start python -m http.server 8124 from repo root first."""
import os
from history_fixture import expand_team_filters
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375,1280):
        page = browser.new_page(viewport={"width":width,"height":820})
        page.set_default_timeout(5000)
        page.route("https://**", lambda route: route.abort())
        errors=[]
        page.on("pageerror", lambda err: errors.append(str(err)))
        base="http://localhost:8124/"
        page.goto(base+"#season=1920")
        page.locator(".season-evidence > summary").click()
        page.get_by_text("No official standings",exact=False).first.wait_for()
        page.locator("#season").select_option("1932")
        page.locator(".archive-game-list > summary").click()
        page.locator(".past-game").get_by_text("Chicago Stadium",exact=False).first.wait_for()
        page.locator(".past-game").last.locator(":scope > summary").click()
        page.locator(".archive-selected-game .past-game").get_by_role("button",name="Save visit",exact=True).click()
        page.reload()
        page.get_by_text("My historical visits",exact=False).first.click()
        page.locator(".past-visit").first.click()
        page.get_by_role("button",name="Remove visit",exact=True).first.wait_for()
        page.locator("#season").select_option("1994")
        expand_team_filters(page)
        page.locator("#past-team").select_option("GB")
        page.locator("#past .archive-game-list").wait_for()
        page.get_by_text("My historical visits",exact=False).first.click()
        page.locator(".past-visit").first.click()
        page.get_by_role("button",name="Remove visit",exact=True).first.click()
        page.locator("#season").select_option("1994")
        expand_team_filters(page)
        page.locator("#past-team").select_option("GB")
        page.locator(".archive-game-list > summary").click()
        page.locator(".past-game").get_by_text("Milwaukee County Stadium",exact=False).first.wait_for()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.locator("#through").select_option("1995")
        page.locator("#past-opponent").select_option("CHI")
        page.locator("#past-total").get_by_text("4 meetings",exact=False).wait_for()
        page.locator("#season").select_option("1982")
        page.locator("#page-season").select_option("1982")
        page.get_by_text("Playoff bracket",exact=False).first.wait_for()
        page.get_by_text("First round",exact=True).first.wait_for()
        page.locator("#season").select_option("2009")
        page.locator("#through").select_option("2010")
        page.locator("#past .archive-refine summary").wait_for()
        page.locator("#picker-open").wait_for()
        expand_team_filters(page)
        page.locator("#past-division").select_option("NFC-N")
        assert page.locator("#past-team option").count()==5
        page.locator("#this-season").click()
        page.locator("#picker-open").wait_for()
        assert not errors,errors
        page.close()
    browser.close()
print("Historical and modern navigation passed")
