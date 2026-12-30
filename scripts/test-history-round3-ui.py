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
            p.goto(f"http://localhost:8124/#season={year}&seasonMap={year}&archiveTeam={team}")
            p.wait_for_function(f"document.querySelector('#past-year')?.value==='{year}'")
        load(1994,"GB")
        counter=q(".game-position")
        assert counter.count()==1 and not q(".season-play,.venue-path").count()
        assert q(".atlas-canvas + .season-calendar").count()==1
        q(".season-map").evaluate("n=>n.scrollIntoView()")
        assert q(".season-calendar .cell").first.bounding_box()["y"]<740
        initial_y=counter.bounding_box()["y"]
        q(".season-next").tap()
        assert abs(counter.bounding_box()["y"]-initial_y)<2
        top=p.evaluate("scrollY")
        assert "Milwaukee County Stadium" in q(".season-stop").inner_text()
        assert counter.locator(".game-counter").inner_text().startswith("Game 2 of ")
        counter_y=counter.bounding_box()["y"]
        counter.press("ArrowRight")
        assert abs(counter.bounding_box()["y"]-counter_y)<3
        assert "Veterans Stadium" in q(".season-stop").inner_text()
        assert q(".season-map .active-site").count()==1
        counter.press("End")
        assert q(".season-next").is_disabled()
        assert q(".cell.selected").first.get_attribute("data-game")==q(".season-map").get_attribute("data-game")
        assert abs(p.evaluate("scrollY")-top)<3
        q(".venue-tour").tap()
        # Switching from the 1990s frame to 1921 widens the game row.
        # Wait through the scroll-follow debounce for a false game selection.
        p.wait_for_timeout(240)
        assert q(".venue-tour").inner_text()=="Pause"
        assert not q(".season-map[data-game]").count()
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
        assert counter.evaluate("n=>n===document.activeElement")
        counter.press("Home")
        assert "Lambeau Field" in q(".season-stop").inner_text()
        q(".game-return").click()
        q(".season-next").click()
        q(".season-stop .venue-more[open] .archive-why").wait_for()
        assert q(".season-calendar .selected").first.get_attribute("data-game")==q(".season-map").get_attribute("data-game")
        # An independently disputed venue follows two mapped games.
        load(1950,"PHI")
        q(".season-next").tap()
        assert "Comiskey Park" in q(".season-stop").inner_text()
        counter.press("ArrowRight")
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
        active=second.get_attribute("data-game")
        second.press("Enter")
        assert not q(".season-calendar .selected, .season-map[data-game]").count()
        second=q(f'.season-calendar button[data-game="{active}"]').last
        second.press("Enter")
        assert q(".season-calendar .selected").count()==2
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
        assert not counter.count()
        load(1920,"canton")
        q(".venue-track button").filter(has_text="Lakeside Park").first.tap()
        assert "unmapped" in q(".season-stop").inner_text()
        assert not q(".active-site").count()
        assert not errors,errors
        print("Shared map passed",width)
        p.close()
