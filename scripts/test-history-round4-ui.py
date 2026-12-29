"""Run against localhost:8124 with CHROMIUM set to a Chromium binary."""
import os
from history_fixture import mock_account
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for w in (375,1280):
        p=browser.new_page(viewport={"width":w,"height":830},has_touch=True,
            reduced_motion="reduce" if w==375 else "no-preference")
        p.set_default_timeout(6000)
        p.route("https://**",lambda r:r.abort())
        p.route("**/Milwaukee_Braves_at_Milwaukee_County_Stadium_1960.jpg",lambda r:r.fulfill(content_type="image/svg+xml",body='<svg xmlns="http://www.w3.org/2000/svg" width="90" height="50"/>'))
        errors=[]
        p.on("pageerror",lambda e:errors.append(str(e)))
        q=p.locator
        def load(year,team=""):
            p.goto(f"http://localhost:8124/#season={year}&archiveTeam={team}")
            p.wait_for_function(f"document.querySelector('#past-year')?.value==='{year}'")
            q(".season-map").wait_for()
        load(1960,"GB")
        assert q(".history-rail").evaluate("""r=>{
          let bs=[...r.querySelectorAll('button')],years=bs.map(b=>b.dataset.game?+b.dataset.game.slice(0,4):parseInt(b.querySelector('b').innerText))
          return years.every((y,i)=>!i||y>=years[i-1])&&new Set(bs.map(b=>b.getBoundingClientRect().top)).size===1
        }""")
        q(".game-return").click()
        assert q(".season-info").bounding_box()["height"]<=125
        counter=q(".game-position")
        q(".season-next").evaluate("b=>{for(let i=0;i<7;i++)b.click()}")
        q(".season-stop .venue-more summary").tap()
        photo=q(".venue-photo img:not(.pending-media)")
        photo.wait_for()
        label=q(".season-map svg text").filter(has_text="Milwaukee County Stadium").first.bounding_box()
        assert photo.bounding_box()["y"]>=label["y"]+label["height"]
        measured=counter.evaluate("n=>n.getBoundingClientRect().y+scrollY")
        views=set()
        for i,city in enumerate(["Milwaukee","Detroit","Chicago"]):
            if i:counter.press("ArrowRight")
            assert city.upper() in q(".season-map svg").first.text_content(),city
            assert q(".active-site").count()==1
            views.add(q(".season-map svg").first.get_attribute("viewBox"))
            if i==1:
                assert abs(measured-counter.evaluate("n=>n.getBoundingClientRect().y+scrollY"))<2
                assert "Briggs Stadium" in q(".season-stop").inner_text()
                q(".season-map").screenshot(path=f"/tmp/r4map{w}.png")
        assert len(views)==3
        q('[data-game="1960-11-24-GB-DET"].cell').tap()
        assert counter.inner_text().startswith("9 /")
        q(".venue-track button").filter(has_text="Milwaukee County").first.tap()
        assert "County Stadium" in q(".season-stop").inner_text()
        q(".game-return").click()
        assert "Briggs Stadium" in q(".season-stop").inner_text()
        # Adjacent games at the same facility change the score without drawing travel.
        counter.press("Home")
        first=q(".season-map").get_attribute("data-game")
        counter.press("ArrowRight")
        assert q(".season-map").get_attribute("data-game")!=first
        assert not q(".season-leg").count()
        assert "City Stadium" in q(".season-stop").inner_text()
        for year,n in [(1940,1),(1941,2),(1960,1),(1967,3),(1982,15),(1994,11),(2022,13)]:
            load(year)
            q(".season-evidence[open] > summary").wait_for()
            q(".title-game").wait_for()
            assert q(".era-match").count()==n,(year,n)
            assert q(".title-game .era-match").count()==1
            assert q(".playoff-wing:visible").count()==(1 if w==375 else 2)
            if w==375:
                q(".conference-tabs").evaluate("n=>n.scrollIntoView({block:'center'})")
                q(".conference-tabs button").last.tap()
                q(".playoff-wing").last.wait_for(state="visible")
                q(".conference-tabs button").last.press("ArrowLeft")
                q(".playoff-wing").first.wait_for(state="visible")
                if year==1994:
                    wing=q(".playoff-wing").first
                    wing.scroll_into_view_if_needed()
                    box=wing.bounding_box()
                    session=p.context.new_cdp_session(p)
                    for kind,x in [("touchStart",260),("touchMove",180),("touchMove",90),("touchEnd",None)]:
                        points=[] if x is None else [{"x":x,"y":box["y"]+60}]
                        session.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":points})
                    q(".playoff-wing").last.wait_for(state="visible")
                    session.detach()
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),year
            assert q(".era-bracket").evaluate("b=>b.scrollWidth<=b.clientWidth+2"),year
            if year in (1941,1994,2022):
                q(".era-bracket").screenshot(path=f"/tmp/r4play{w}-{year}.png")
        q(".title-game .era-match").tap()
        assert q(".season-next").is_disabled()
        # The rescheduled game keeps its old ID. The unresolved game still clears the map.
        load(1934,"DET")
        q(".cell[data-game='1934-10-21-brooklyn-DET']").tap()
        assert "University of Detroit Stadium" in q(".season-stop").inner_text()
        assert q(".active-site").count() == 1
        load(1927,"cle23")
        q(".cell[data-game='1927-10-09-yankees-cle23']").first.tap()
        assert not q(".active-site,.season-leg,.season-stop img").count()
        assert q(".season-map circle").count()<=2
        assert "Venue unknown" in q(".season-stop").inner_text()
        mock_account(p)
        p.goto("http://localhost:8124/")
        q("#history-open").wait_for()
        p.evaluate("location.hash='season=1960&historyGame=1960-11-24-GB-DET'")
        q(".season-map[data-game='1960-11-24-GB-DET']").wait_for()
        assert "Briggs Stadium" in q(".season-stop").inner_text()
        assert not errors,errors
        print("Round 4 acceptance passed",w)
        p.close()
