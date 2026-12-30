"""Run against localhost:8124 with CHROMIUM set to a Chromium binary."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375, 1280):
        page = browser.new_page(viewport={"width":width,"height":850},has_touch=True,
            color_scheme="light" if width==375 else "dark",reduced_motion="reduce")
        page.set_default_timeout(4500)
        page.route("https://**",lambda r:r.abort())
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        q=page.locator
        def load(year,team):
            page.goto(f"http://localhost:8124/#season={year}&seasonMap={year}&archiveTeam={team}")
            page.wait_for_function(f"document.querySelector('#past-year')?.value==='{year}'")
            q(".season-map").wait_for()
        def moment(game):
            page.wait_for_function("""id=>{
              const dot=document.querySelector('.game-moment'), rail=dot?.closest('.history-rail')
              if(!dot||dot.dataset.game!==id||!rail)return false
              const r=rail.getBoundingClientRect(),d=dot.getBoundingClientRect()
              return Math.abs(d.x+d.width/2-r.x-r.width/2)<2
            }""",arg=game)
            assert q(".season-map").get_attribute("data-game")==game
            assert not q(".franchise-event-card:visible").count()
        def box():
            return list(map(float,q(".atlas-canvas svg").get_attribute("viewBox").split()))
        load(1960,"GB")
        assert not q(".franchise-heading,.franchise-intro,.franchise-event-card:visible").count()
        assert "★" not in q(".atlas-year").inner_text()
        assert "Timeline" in q(".rail-bar").inner_text()
        q(".game-return").click()
        moment("1960-09-25-CHI-GB")
        cal=q(".season-calendar")
        assert cal.locator(".cell.home").count()==6
        assert cal.locator(".cell.away").count()>=6
        assert not cal.locator(".cell:is(.r-W,.r-L,.r-T)").count()
        colors=cal.locator("button.cell").evaluate_all("cells=>cells.map(c=>getComputedStyle(c).backgroundColor)")
        assert colors[0]==colors[1] and colors[0]!=colors[4] and colors[4]==colors[5]
        assert "L 14–17" in cal.inner_text()
        q(".venue-tour").click()
        q(".season-stop .venue-more summary").click()
        assert q(".venue-tour").inner_text()=="Stadium tour"
        q(".game-return").click()
        q(".franchise-dot").first.click()
        assert q(".franchise-event-card").bounding_box()["y"]<q(".rail-bar").bounding_box()["y"]
        counter=q(".game-position")
        q(".season-next").evaluate("b=>{for(let i=0;i<7;i++)b.click()}")
        moment("1960-11-20-LAR-GB")
        base=box()
        q(".atlas-zoom button").first.tap()
        page.wait_for_function("w=>+document.querySelector('.atlas-canvas svg').getAttribute('viewBox').split(' ')[2]<w",arg=base[2])
        closer=box()
        assert closer[2]<base[2]
        q(".history-rail").evaluate("n=>n.scrollLeft=0")
        q(".season-next").tap()
        moment("1960-11-24-GB-DET")
        assert box()[2]==closer[2] and box()[0]!=closer[0]
        q(".atlas-canvas svg").focus()
        page.keyboard.press("ArrowRight")
        assert box()[2]==closer[2]
        page.keyboard.press("Home")
        page.wait_for_function("w=>+document.querySelector('.atlas-canvas svg').getAttribute('viewBox').split(' ')[2]===w",arg=base[2])
        assert box()[2]==base[2]
        if width==375:
            # Two-finger pinch followed by a one-finger drag on the real atlas.
            svg=q(".atlas-canvas svg")
            svg.scroll_into_view_if_needed()
            rect=svg.bounding_box()
            cdp=page.context.new_cdp_session(page)
            def touch(kind,points):
                cdp.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":[
                    {"x":rect["x"]+x,"y":rect["y"]+y,"id":i} for i,(x,y) in enumerate(points)]})
            touch("touchStart",[(118,158),(195,158)])
            touch("touchMove",[(78,158),(235,158)])
            touch("touchEnd",[])
            page.wait_for_function("w=>+document.querySelector('.atlas-canvas svg').getAttribute('viewBox').split(' ')[2]<w",arg=base[2])
            before=box()
            touch("touchStart",[(95,170)])
            touch("touchMove",[(122,150)])
            touch("touchEnd",[])
            page.wait_for_function("x=>+document.querySelector('.atlas-canvas svg').getAttribute('viewBox').split(' ')[0]!==x",arg=before[0])
            assert box()[2]==before[2]
            cdp.detach()
            q(".atlas-fit").tap()
        q(".venue-track button").filter(has_text="Milwaukee County").tap()
        pins=q(".route-pin")
        assert pins.count()>=2
        assert q(".route-pin.selected").get_attribute("data-number")=="7"
        assert q(".stadium-leg").count()>=1
        assert q(".season-stop .sf-stats").count()
        q(".franchise-dot").first.tap()
        q(".franchise-dot").first.tap()
        assert "Milwaukee" in q(".venue-track [aria-pressed=true]").inner_text()
        if width==375:
            svg.scroll_into_view_if_needed()
            rect=svg.bounding_box()
            cdp=page.context.new_cdp_session(page)
            previous=box()
            initial=q(".active-site").bounding_box()["y"]
            touch("touchStart",[(40,115),(270,115)])
            touch("touchMove",[(35,115),(275,115)])
            touch("touchEnd",[])
            page.wait_for_function("w=>+document.querySelector('.atlas-canvas svg').getAttribute('viewBox').split(' ')[2]<w",arg=previous[2])
            assert abs(q(".active-site").bounding_box()["y"]-initial)<10
            pinched=box()[2]
            q(".atlas-zoom button").first.tap()
            page.wait_for_function("w=>+document.querySelector('.atlas-canvas svg').getAttribute('viewBox').split(' ')[2]<w/1.24",arg=pinched)
            cdp.detach()
        q(".atlas-fit").tap()
        page.wait_for_function("""document.querySelectorAll('.route-pin').length===2 && document.querySelector('.route-pin[data-number="1"]')""")
        # Zoom first, then choose between grounds sharing a point.
        q(".route-pin:not(.selected)").tap()
        assert "Milwaukee County Stadium" in q(".season-stop").inner_text()
        shared=q('.route-pin[data-group="1,3"]')
        shared.tap()
        q(".league-choice").filter(has_text="Hagemeister Park").tap()
        assert "Hagemeister Park" in q(".season-stop").inner_text()
        shared.press("Enter")
        q(".league-choice").filter(has_text="Original City Stadium").press("Enter")
        assert "Original City Stadium" in q(".season-stop").inner_text()
        q(".atlas-fit").tap()
        page.wait_for_function("document.querySelectorAll('.route-pin').length===2")
        q(".route-pin.selected").press("Enter")
        assert "Original City Stadium" in q(".season-stop").inner_text()
        q(".venue-track button").filter(has_text="Lambeau Field").tap()
        assert q(".route-pin.selected").get_attribute("data-number")=="8"
        q(".atlas-zoom button").first.tap()
        q(".atlas-fit").tap()
        page.wait_for_function("""()=>{
          const pins=[...document.querySelectorAll('.route-pin')]
          return pins.length===2&&pins.every(p=>{
            const a=p.getBoundingClientRect(),b=p.closest('svg').getBoundingClientRect()
            return a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1
          })
        }""")
        assert q(".game-return").evaluate("b=>b.getBoundingClientRect().right<=b.closest('.season-map').getBoundingClientRect().right")
        q(".game-return").tap()
        moment("1960-11-24-GB-DET")
        assert not q(".season-map-heading span").get_attribute("title")
        q(".history-rail").evaluate("n=>n.scrollLeft=0")
        q('[data-game="1960-12-04-GB-CHI"].cell').first.tap()
        moment("1960-12-04-GB-CHI")
        q(".season-next").click()
        q(".atlas-fit").click()
        page.wait_for_function("""()=>{
          const leg=document.querySelector('.season-leg').getBoundingClientRect()
          const map=document.querySelector('.atlas-canvas').getBoundingClientRect()
          return leg.x>=map.x&&leg.right<=map.right&&leg.top>=map.top&&leg.bottom<=map.bottom
        }""")
        q(".history-rail").evaluate("n=>n.scrollLeft=0")
        counter.press("Home")
        counter.press("ArrowRight")
        moment("1960-10-02-DET-GB")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        load(1920,"GB")
        assert not q(".game-moment:visible").count()
        q(".venue-track button").first.click()
        assert q(".route-pin.selected").count()==1
        load(1920,"canton")
        q(".venue-track button").filter(has_text="Lakeside Park").first.tap()
        assert not q(".active-site").count()
        load(1936,"PHI")
        q('.cell.disputed[data-game="1936-11-05-PIT-PHI"]').tap()
        assert "disputed" in counter.get_attribute("aria-label")
        load(1939,"PHI")
        q('.cell.neutral[data-game="1939-12-03-PHI-LAR"]').tap()
        assert "Neutral site" in counter.get_attribute("aria-label")
        load(1920,"ARI")
        q(".venue-track button").filter(has_text="Cubs Park").first.click()
        q(".season-stop .venue-more summary").click()
        q(".season-stop .sf-stat").filter(has_text="Opened").first.wait_for()
        assert "Renamed" not in q(".season-stop .sf-stats").inner_text()
        load(2020,"WAS")
        assert "Eagles at Washington" in q(".game-moment").inner_text()
        assert not errors,errors
        print("History 98–105 passed",width)
        page.close()
    browser.close()
