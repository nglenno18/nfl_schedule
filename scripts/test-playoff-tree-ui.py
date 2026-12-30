"""Public, signed-out checks. Serve this project on localhost:8124."""
import json
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

def check_tree(root, games, byes, conferences=True):
    # A tabbed or duplicate bracket hides one conference or repeats the title game.
    assert root.locator(".playoff-wing:visible").count() == 2, "Both championship paths must be visible"
    assert root.locator(".conference-tabs,.pl-seg").count() == 0
    assert root.locator(".title-game").count() == 1
    assert root.locator(".era-match:visible").count() == games
    assert root.locator(".era-bye:visible").count() == byes
    assert root.locator(".title-game .super-bowl-mark").count() == int(conferences)
    assert root.locator(".title-game a").count()==0
    title = root.locator(".title-game").bounding_box()
    wings = root.locator(".playoff-wing")
    for i, label in enumerate(("AFC", "NFC")):
        wing = wings.nth(i)
        if conferences:
            assert wing.get_attribute("aria-label") == label
        area = wing.bounding_box()
        if i == 0:
            assert area["y"] + area["height"] <= title["y"]
        else:
            assert title["y"] + title["height"] <= area["y"]
        sizes = wing.locator(".playoff-rounds section").evaluate_all(
            "rs=>rs.map(r=>r.querySelectorAll('.era-match,.era-bye,.era-qualifier').length)")
        assert sizes == sorted(sizes, reverse=i == 0), sizes
    assert root.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    assert root.locator(".era-match").evaluate_all("""games=>games.every(g=>
        g.clientWidth >= 44 && g.clientHeight >= 44 && g.scrollWidth<=g.clientWidth+1)""")
    # Every connector should lead to the next game that actually involved its winner.
    paths = root.locator(".playoff-rounds path")
    qualifiers = root.locator(".era-qualifier").count()
    assert paths.count() == games - 1 + byes + qualifiers
    assert paths.evaluate_all("""paths=>paths.every(path=>{
        const {club, target}=path.dataset;
        const game=path.closest('.playoff-tree').querySelector('[data-teams="'+target+'"]');
        return game && target.split(',').includes(club) && path.getTotalLength()>0;
    })""")

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (320, 390, 1280):
        page = browser.new_page(viewport={"width":width, "height":900}, has_touch=True,
                                reduced_motion="reduce", color_scheme="dark" if width==390 else "light")
        page.route(re.compile(r"^https:"), lambda r:r.abort())
        page.set_default_timeout(8500)
        errors=[]
        page.on("pageerror", lambda e:errors.append(str(e)))
        q=page.locator
        for year, games, byes in [(1941,2,0), (1969,3,0), (1970,7,0), (1978,9,6), (1981,9,6), (1982,15,0), (1994,11,4)]:
            page.goto(f"http://localhost:8124/#season={year}&archiveTeam=GB")
            page.wait_for_function(f"document.querySelector('#past-year')?.value==='{year}'")
            q(".season-evidence[open] .title-game").wait_for()
            check_tree(q(".era-bracket"),games,byes,year>=1970)
            if year==1981:
                mark=q(".super-bowl-mark")
                expect(mark).to_have_accessible_name("Super Bowl XVI")
                logo=mark.locator("img")
                expect(logo).to_be_visible()
                logo.evaluate("img=>img.decode()")
                box=logo.bounding_box()
                title=q(".title-game").bounding_box()
                assert abs((box["x"]+box["width"]/2)-(title["x"]+title["width"]/2))<1
                assert box["width"]>=90 and box["height"]>=38
                # A missing asset must restore the readable title without an error icon.
                logo.evaluate("img=>img.src='data:image/svg+xml,invalid'")
                expect(logo).to_have_count(0)
                expect(mark.locator("strong")).to_be_visible()
                assert mark.locator("strong").bounding_box()["width"]>45
            if year==1994:
                # Wild card #4 Green Bay advanced to play Dallas, not the other NFC game.
                assert q('.playoff-rounds path[data-club="GB"][data-target="GB,DAL"]').count()==1
                assert not q(".archive-ranks").evaluate("el=>el.open")
        for year,edition,spots in [(2010,"XLV",6),(2011,"XLVI",6),(2012,"XLVII",6),(2015,"50",6),(2020,"LV",7),(2025,"LX",7)]:
            page.goto(f"http://localhost:8124/#season={year}&teams=CHI")
            q(f'#schedule .timeline[data-season-page="{year}"]').first.wait_for()
            q("#playoffs-open").click()
            q(f'.pl-dialog .playoff-tree[data-season="{year}"]').wait_for()
            check_tree(q(".pl-dialog .rot-body"),spots*2-1,2*(8-spots))
            expect(q(".super-bowl-mark strong")).to_have_text("Super Bowl "+edition)
            expect(q(".super-bowl-mark")).to_have_accessible_name("Super Bowl "+edition)
            if year in (2011,2012):
                expect(q(".super-bowl-mark img")).to_be_visible()
                q(".super-bowl-mark img").evaluate("img=>img.decode()")
            else:
                assert q(".super-bowl-mark img").count()==0
            assert not q(".pl-ranks[open]").count()
            assert not q(".pl-row:visible").count()
            q(".pl-dialog .title-game .era-match").press("Enter")
            expect(q(".matchup-dialog")).to_be_visible()
            expect(q(".matchup-dialog .venue-toggle")).to_be_visible()
            page.keyboard.press("Escape")
            expect(q(".pl-dialog")).to_be_visible()
            for rank in q(".pl-ranks").all():
                rank.locator("summary").click()
                assert rank.locator(".pl-list").first.locator(".pl-row").count()==spots
                assert rank.locator(".pl-row:visible").count()==16
            page.keyboard.press("Escape")
            expect(q(".pl-dialog")).to_have_count(0)
        if width==390:
            # Replay a partial update after one divisional game has finished.
            partial=json.loads(Path("data/seasons/2025.json").read_text())
            partial["playoffs"]=partial["playoffs"][:7]
            page.route("**/seasons/2025.json",lambda r:r.fulfill(json=partial))
            page.reload()
            q("#playoffs-open").click()
            expect(q(".playoff-pending")).to_be_visible()
            assert q(".title-game .era-match").count()==0
            assert q(".era-match:visible").count()==7
            assert q(".era-bye:visible").count()==2
            assert q(".playoff-rounds path").count()==2
            assert not q(".pl-ranks[open]").count()
        assert not errors,errors
        page.close()
        print("Unified playoff tree passed",width)
    browser.close()
