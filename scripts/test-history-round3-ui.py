"""Run with the repository served on localhost:8124."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375, 1280):
        p = browser.new_page(viewport={"width":width,"height":800},has_touch=True,reduced_motion="reduce")
        p.set_default_timeout(5000)
        p.route("https://**",lambda r:r.abort())
        errors=[]
        p.on("pageerror",lambda e:errors.append(str(e)))
        q=p.locator
        def load(year,team):
            p.goto(f"http://localhost:8124/#season={year}&archiveTeam={team}")
            p.wait_for_function(f"document.querySelector('#past-year')?.value==='{year}'")
        load(1994,"GB")
        slider=q(".season-controls input")
        assert slider.count()==1 and not q(".season-play,.venue-path").count()
        assert q(".season-map + .season-calendar").count()==1
        q(".season-map").evaluate("n=>n.scrollIntoView()")
        assert q(".season-calendar .cell").first.bounding_box()["y"]<740
        top=p.evaluate("scrollY")
        q(".season-next").tap()
        assert "Milwaukee County Stadium" in q(".season-stop").inner_text()
        assert slider.input_value()=="2"
        slider_y=slider.bounding_box()["y"]
        slider.press("ArrowRight")
        assert abs(slider.bounding_box()["y"]-slider_y)<3
        assert "Veterans Stadium" in q(".season-stop").inner_text()
        assert q(".season-map .active-site").count()==1
        slider.evaluate("n=>{for(let i=1;i<=n.max;i++){n.value=i;n.dispatchEvent(new Event('input'))}}")
        assert q(".season-next").is_disabled()
        assert q(".cell.selected").first.get_attribute("data-game")==q(".season-map").get_attribute("data-game")
        assert abs(p.evaluate("scrollY")-top)<3
        q(".venue-tour").tap()
        assert q(".venue-tour").inner_text()=="Pause"
        q(".venue-tour").tap()
        q(".venue-track button").first.tap()
        assert "Hagemeister Park" in q(".season-stop").inner_text()
        assert not q(".cell.selected").count()
        step=p.get_by_role("button",name="Next stadium")
        step.press("Enter")
        assert step.evaluate("n=>n===document.activeElement")
        p.keyboard.press("Enter")
        assert "Original City Stadium" in q(".venue-track [aria-pressed=true]").inner_text()
        q(".game-return").press("Enter")
        assert slider.evaluate("n=>n===document.activeElement")
        slider.press("Home")
        assert "Lambeau Field" in q(".season-stop").inner_text()
        q(".game-return").click()
        q(".season-next").click()
        assert q(".archive-selected-game .past-game[open]").get_attribute("id")=="game-"+q(".season-map").get_attribute("data-game")
        # An independently disputed venue follows two mapped games.
        load(1950,"PHI")
        q(".season-next").tap()
        assert "Comiskey Park" in q(".season-stop").inner_text()
        slider.press("ArrowRight")
        assert "Venue unknown" in q(".season-stop").inner_text()
        assert not q(".season-stop img,.season-map .active-site,.season-leg").count()
        load(1940,"CHI")
        assert q(".season-map").get_attribute("data-era")=="1940"
        q(".game-return").click()
        assert q(".season-map text").count() and q(".season-stop .era-mark").count()==2
        assert q(".history-rail").bounding_box()["height"]<175
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        q(".season-map").screenshot(path=f"/tmp/round3-{width}.png")
        load(2022,"")
        second=q(".season-calendar .selected").last
        second.press("Enter")
        assert second.evaluate("""n=>{
          const box=n.closest('.tl-scroll').getBoundingClientRect(), rect=n.getBoundingClientRect()
          return rect.top>=box.top && rect.bottom<=box.bottom
        }""")
        load(1969,"MIN")
        q('[data-game="1969-10-05-GB-MIN"].cell').first.tap()
        assert "Memorial Stadium (Minneapolis)" in q(".season-stop").inner_text()
        assert q(".active-site").count()==1
        load(1920,"GB")
        q(".venue-track button").first.press("Enter")
        assert "Hagemeister Park" in q(".season-stop").inner_text()
        assert not slider.count()
        load(1920,"canton")
        q(".venue-track button").filter(has_text="Lakeside Park").first.tap()
        assert "unmapped" in q(".season-stop").inner_text()
        assert not q(".active-site").count()
        assert not errors,errors
        print("Shared map passed",width)
        p.close()
