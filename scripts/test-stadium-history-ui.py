"""Run against localhost:8124. Never show a later photo as 1994 evidence."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375,1280):
        page=browser.new_page(viewport={"width":width,"height":850},
                              reduced_motion="reduce" if width==375 else "no-preference")
        page.set_default_timeout(7000)
        page.route("https://**",lambda r:r.abort())
        requests=[]
        page.on("request",lambda r:requests.append(r.url))
        errors=[]
        page.on("pageerror",lambda err:errors.append(str(err)))
        q=page.locator
        page.goto("http://localhost:8124/#season=1994-1995")
        q("#past .archive-refine summary").wait_for()
        q("#picker-open").click()
        q("#team-search").fill("packers")
        q("#archive-picks .team:visible").click()
        assert q("#past-team").input_value()=="GB"
        assert not q(".era-track").count()
        assert q(".venue-track [aria-current]").count()==2
        q(".venue-track button").nth(6).click()
        assert "County Stadium" in q(".season-stop").inner_text()
        page.get_by_role("button",name="Next stadium").click()
        assert q(".season-map svg path[stroke-dasharray]").count()>=1
        assert "1957" in q(".season-stop").inner_text()
        page.screenshot(path=f"/tmp/stadium-{width}.png")
        q(".archive-game-list > summary").click()
        q(".archive-game-list .past-game summary").first.click()
        q(".season-stop .venue-more summary").click()
        assert not q(".venue-photo").count()
        assert not q(".venue-path").count()
        assert "Lambeau Field" in q(".season-stop").inner_text()
        q(".archive-game-list .past-game summary").first.click()
        q(".season-stop").get_by_text("Milwaukee County Stadium").wait_for()
        assert not q(".season-stop img:not(.pending-media)").count()
        page.get_by_role("button",name="Next season",exact=True).click()
        assert q("#past-team").input_value()=="GB" and q("#past-year").input_value()=="1995"
        q("#page-season").select_option("1994")
        q("#chosen-teams .removable").first.click()
        q(".archive-game-list > summary").click()
        q(".archive-game-list .past-game summary").filter(has_text="Lambeau Field").first.click()
        q(".season-stop .venue-more summary").click()
        assert not q(".venue-photo").count()
        assert not any("LambeaufieldGreenbay" in url for url in requests)
        assert q(".season-map svg").get_attribute("viewBox")!="0 0 960 600"
        q(".season-evidence[open] > summary").wait_for()
        assert q(".era-match time").count()==11
        q('.era-match[data-teams="DET,GB"]').click()
        q(".season-stop").get_by_text("Lambeau Field",exact=True).wait_for()
        # A second playoff game changes venue and clears the prior selection.
        assert q(".playoff-wing:visible").count()==2
        q('.era-match[data-teams="KC,MIA"]').click()
        q(".season-stop").get_by_text("Joe Robbie Stadium",exact=False).wait_for()
        assert not q(".season-stop img:not(.pending-media)").count()
        page.goto("http://localhost:8124/#season=2009-2011&teams=CHI")
        page.wait_for_function("document.querySelector('#past-year')?.value==='2009'")
        assert q("#page-season option").all_text_contents()==["2009","2010–2011"]
        q("#season-pages input").press("ArrowRight")
        q('#schedule [data-season-page="2010"].timeline').wait_for()
        assert q("#past").is_hidden()
        assert q('#schedule [data-season-page="2011"].timeline').is_visible()
        q("#page-season").select_option("2009")
        assert q("#past-team").input_value()=="CHI"
        assert q(".era-track li").count()==3
        q("#picker-open").click()
        q("#team-search").fill("packers")
        q("#archive-picks .team:visible").click()
        q("#page-season").select_option("2010")
        q('#schedule [data-season-page="2010"].timeline').wait_for()
        assert "Packers" in q("#picker-summary").inner_text()
        q("#page-season").select_option("2009")
        assert q("#past-team").input_value()=="GB"
        page.evaluate("location.hash='season=1920&archiveTeam=akron'")
        q(".era-track").get_by_text("Akron Pros",exact=False).first.wait_for()
        q(".season-stop").get_by_text("Akron League Park",exact=True).wait_for()
        q(".season-stop .venue-more summary").click()
        # Undated reference capacity must not become a 1920 seating claim.
        assert "5,000" not in q(".season-stop").inner_text()
        assert "1906" in q(".season-stop").inner_text()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors,errors
        print("Stadium journey passed",width)
        page.close()
    browser.close()
