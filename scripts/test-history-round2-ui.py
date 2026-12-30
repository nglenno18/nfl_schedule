"""Local round 2 acceptance; serve repository root on 8124."""
import os
from playwright.sync_api import sync_playwright, expect
from history_fixture import expand_team_filters
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375,1280):
        page=browser.new_page(viewport={"width":width,"height":850},reduced_motion="reduce")
        page.route("https://**",lambda r:r.abort())
        # Nearby years are allowed as labeled references only.
        page.route("https://*.wikimedia.org/**", lambda r:r.fulfill(
            content_type="image/svg+xml", body='<svg xmlns="http://www.w3.org/2000/svg" width="140" height="90"/>'))
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        q=page.locator
        page.goto("http://localhost:8124/#season=1940&archiveTeam=GB")
        q(".archive-refine summary").wait_for()
        assert q(".archive-game-list").is_visible() and not q(".archive-game-list").evaluate("(n)=>n.open")
        q("#past .timeline button.cell").first.click()
        assert "11 of 11" in q(".season-map").inner_text()
        assert q(".season-map[data-game] .season-stop .venue-more:not([open])").count()==1
        assert not q(".archive-game-list").evaluate("(n)=>n.open")
        q(".season-stop .venue-more summary").click()
        expect(q(".season-stop .venue-enlarge")).to_contain_text("Reference")
        expect(q(".season-stop .venue-enlarge")).to_contain_text("1948")
        q(".season-evidence[open] > summary").wait_for()
        assert q(".era-qualifier").count()==2
        assert q(".era-match").count()==1
        assert "Western Division" in " ".join(q(".era-qualification").all_text_contents())
        assert "Eastern Division" in " ".join(q(".era-qualification").all_text_contents())
        q(".era-qualifier summary:visible").first.click()
        assert q(".qualifier-standings[open]").count()==1
        q(".era-qualifier summary:visible").first.click()
        q(".season-evidence").screenshot(path=f"/tmp/round2-1940-{width}.png")
        assert "Dec 8, 1940" in q(".era-match time").inner_text()
        q(".era-match").click()
        assert q(".season-map[data-game] .season-stop .venue-more[open]").count()==1
        assert not q(".archive-game-list").evaluate("(n)=>n.open")
        assert "Griffith Stadium" in q(".season-stop").inner_text()
        assert "56 of 56" in q(".season-map").inner_text()
        q(".season-stop .venue-more .archive-why").wait_for()
        expect(q(".season-stop .venue-enlarge")).to_contain_text("Reference")
        expect(q(".season-stop .venue-enlarge")).to_contain_text("1937")
        page.goto("http://localhost:8124/#season=1941")
        q(".season-evidence[open] > summary").wait_for()
        assert q(".era-qualifier").count()==3
        assert "Tiebreak participant" in q(".era-qualifier[data-winner=GB]").text_content()
        assert "Qualified for title game" in q(".era-qualifier[data-winner=NYG]").text_content()
        assert q(".era-match").count()==2
        assert "Dec 14, 1941" in q(".playoff-wing .era-match time").first.text_content()
        assert q(".era-bracket section > svg path").count()==4  # Three qualifiers plus the tiebreak winner.
        q(".season-evidence").screenshot(path=f"/tmp/round2-1941-{width}.png")
        page.goto("http://localhost:8124/#season=1943&archiveTeam=LAR")
        q(".inactive-reason").wait_for()
        assert "World War II" in q(".inactive-reason").inner_text()
        page.goto("http://localhost:8124/#season=1996&archiveTeam=CLE")
        q(".franchise-highlights button").first.wait_for()
        q(".franchise-highlights button").filter(has_text="1996").first.click()
        q(".franchise-event-card").get_by_role("button",name="Explore Baltimore Ravens").click()
        assert q("#past-team").input_value()=="BAL"
        q(".franchise-back").click()
        assert q("#past-team").input_value()=="CLE"
        assert q("#past-year").input_value()=="1996"
        page.goto("http://localhost:8124/#season=1940&archiveTeam=CHI")
        q(".era-track button").first.click()
        assert q(".franchise-event-card").is_visible()
        q(".era-selection").screenshot(path=f"/tmp/round2-franchise-{width}.png")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors,errors
        print("Round 2 UI passed",width)
        page.close()
    browser.close()
