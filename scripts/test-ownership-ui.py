"""Serve project root on port 8124; set CHROMIUM to executable as needed."""
import os
from history_fixture import mock_account
from playwright.sync_api import sync_playwright
BASE="http://localhost:8124/"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375,1280):
        page=browser.new_page(viewport={"width":width,"height":820},reduced_motion="reduce")
        page.set_default_timeout(6000)
        errors=[]; requests=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("request",lambda r:requests.append(r.url))
        page.route("https://**",lambda r:r.abort())
        mock_account(page)
        page.goto(BASE+"#season=current")
        page.locator("#schedule .timeline").first.wait_for()
        assert not any("ownership.json" in u for u in requests)
        page.locator("#history-open").click()
        page.locator("#tm-map svg").wait_for()
        assert not any("ownership.json" in u for u in requests)
        page.get_by_role("button",name="Explore Ownership",exact=True).click()
        page.locator("#own-map svg").wait_for()
        assert page.locator("#own-from").input_value()=="2026"
        assert not page.locator("#own-minority").is_checked()
        assert page.get_by_text("Packers community shareholders",exact=True).count()>0
        assert not page.get_by_text("Tom Brady",exact=True).is_visible()
        page.locator("#own-minority").check()
        page.locator("#own-owner").select_option("arctos")
        assert page.locator("#own-map .own-simultaneous").count()==6
        assert page.get_by_text("Stake unknown",exact=True).count()==4
        page.locator("#own-kind").select_option("group")
        page.locator("#own-stake").select_option("known")
        page.get_by_text("No documented holdings match",exact=False).wait_for()
        page.locator("#own-stake").select_option("all")
        page.locator("#own-kind").select_option("")
        page.get_by_role("button",name="All years",exact=True).click()
        page.locator("#own-owner").select_option("rosenbloom")
        assert page.locator("#own-map .own-successive").count()>=1
        assert page.locator(".own-connections").get_by_text("Baltimore Colts",exact=False).count()>0
        swap=page.locator(".own-transactions article").filter(has=page.get_by_role("button",name="Rams and Colts ownership exchange",exact=True))
        assert swap.count()==1
        swap.get_by_role("button",name="Rams and Colts ownership exchange",exact=True).click()
        swap.get_by_text("Sources and precision",exact=True).click()
        assert swap.get_by_role("link",name="Pro Football Hall of Fame, 1972 chronology").is_visible()
        page.locator("#own-owner").select_option("brady")
        page.locator("#own-stake").select_option("known")
        page.locator("#own-min-stake").fill("6")
        page.locator("#own-min-stake").press("Tab")
        page.get_by_text("No documented holdings match",exact=False).wait_for()
        page.locator("#own-min-stake").fill("5")
        page.locator("#own-min-stake").press("Tab")
        page.get_by_text("5% (reported 2026-03-26)",exact=True).wait_for()
        # Keyboard navigation and return from ownership to existing franchise journey.
        marker=page.locator("#own-map [role=button]").first
        marker.focus();marker.press("Enter")
        page.get_by_role("button",name="Open franchise journey",exact=True).first.click()
        page.locator("#tm-map svg").wait_for(state="visible")
        assert page.locator("#tm-mode").input_value()=="franchise"
        assert page.get_by_role("button",name="Explore franchise ownership",exact=True).is_visible()
        page.get_by_role("button",name="Explore franchise ownership",exact=True).click()
        assert page.locator("#own-franchise").input_value()=="LV"
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.get_by_role("button",name="Back to History",exact=True).click()
        assert page.locator("#tm-map svg").is_visible()
        page.get_by_role("button",name="Explore Ownership",exact=True).click()
        page.locator("#own-map svg").wait_for()
        page.get_by_role("button",name="All years",exact=True).click()
        assert not page.locator("#own-minority").is_checked()
        assert page.locator(".own-transactions").get_by_role("button",name="Bisciotti buys 49% of Ravens",exact=True).count()==0
        assert page.locator(".own-transactions").get_by_role("button",name="Gores acquires minority Chargers interest",exact=True).count()==0
        page.locator(".own-transactions").get_by_role("button",name="Arthur Blank acquires ownership",exact=True).click()
        assert page.locator("#own-map .own-marker.own-event-marker").count()==1
        page.locator("#own-from").select_option("2000")
        page.locator("#own-to").select_option("2004")
        page.locator("#own-owner").select_option("bisciotti")
        assert page.locator("#own-from").input_value()=="2000" and page.locator("#own-to").input_value()=="2004"
        assert not page.locator("#own-minority").is_checked()
        page.get_by_role("button",name="Back to History",exact=True).click()
        assert not errors,errors
        print("Ownership UI passed",width)
        page.close()
    # Failed optional data load does not disable original History.
    page=browser.new_page()
    page.route("https://**",lambda r:r.abort())
    mock_account(page)
    page.route("**/data/history/ownership.json",lambda r:r.abort())
    page.goto(BASE+"#season=current")
    page.locator("#history-open").click()
    page.locator("#tm-map svg").wait_for()
    page.get_by_role("button",name="Explore Ownership",exact=True).click()
    page.get_by_text("Ownership data unavailable",exact=False).wait_for()
    page.unroute("**/data/history/ownership.json")
    page.get_by_role("button",name="Retry ownership data",exact=True).click()
    page.locator("#own-map svg").wait_for()
    page.get_by_role("button",name="Back to History",exact=True).click()
    page.locator("#tm-map svg").wait_for(state="visible")
    browser.close()
print("Ownership data retry and return passed")
