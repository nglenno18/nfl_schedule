"""Run against local port 8124 with Chromium, no remote media or accounts."""
import os, sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850}, reduced_motion="reduce")
        page.route("https://**", lambda r:r.abort())
        page.set_default_timeout(8000)
        q = page.locator
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        def load(hash, selector):
            page.goto("http://127.0.0.1:8124/#"+hash)
            q(selector).first.wait_for()
        mode = sys.argv[1] if len(sys.argv)>1 else "all"
        if mode in ("planning","all"):
            load("season=2027-2036&teams=CHI", "#schedule .timeline")
            assert q("#season-pages").is_hidden(), "modern ranges must not page"
            assert q("#schedule .timeline:visible").count()==10
            pin=q('.st-map .pin[data-key="GB"]')
            count=pin.locator("title").text_content()
            assert "10 upcoming games" in count, count
            pin.press("Enter")
            expect(q(".st-results-h")).to_contain_text("10 upcoming games")
            assert q("#schedule .timeline:visible").count()==10
            assert q("#schedule .timeline:visible .cell[data-game]").count()==10
            load("season=2021-2024&teams=CHI", "#past .season-map")
            assert q("#page-season option").all_text_contents()==["2021","2022","2023–2024"], "mixed ranges need one modern range option"
            q("#page-season").select_option("2023")
            expect(q("#past")).to_be_hidden()
            assert q("#schedule .timeline:visible").count()==2
            q("#page-season").select_option("2022")
            expect(q("#past")).to_be_visible()
        if mode in ("bracket","all"):
            load("season=1994&archiveTeam=GB", ".playoff-tree")
            if width<980: q(".conference-tabs button").filter(has_text="AFC").click()
            rounds=q('.playoff-wing[aria-label="AFC"] .playoff-rounds section')
            assert rounds.first.bounding_box()["x"] > rounds.last.bounding_box()["x"], "AFC title must be left of opening round"
            if width<980: q(".conference-tabs button").filter(has_text="NFC").click()
            rounds=q('.playoff-wing[aria-label="NFC"] .playoff-rounds section')
            assert rounds.first.bounding_box()["x"] < rounds.last.bounding_box()["x"]
            load("season=2025&teams=CHI","#schedule .timeline")
            q("#playoffs-open").click()
            if width<700:
                q(".pl-seg").get_by_role("tab",name="AFC").click()
                rounds=q('.pl-conf[data-conf="AFC"] .pl-bcol')
                assert rounds.first.locator("h5").inner_text()=="Super Bowl"
                assert rounds.last.locator("h5").inner_text()=="Wild Card"
            else:
                rounds=q(".pl-bracket-full .pl-bcol")
                assert rounds.nth(2).locator("h5").inner_text()=="NFC title"
                assert rounds.nth(4).locator("h5").inner_text()=="AFC title"
            q(".pl-dialog").get_by_role("button",name="Close").click()
        if mode in ("maps","all"):
            themes=[]
            for y in (1975,1985,1995,2005):
                load(f"season={y}&archiveTeam=GB", f'.season-map[data-era="{y//10*10}"]')
                themes.append(q(".atlas-canvas").evaluate("""e=>[getComputedStyle(e,'::after').backgroundImage,
                  getComputedStyle(e.querySelector('svg > path:nth-child(2)')).strokeDasharray,
                  getComputedStyle(e.querySelector('.atlas-year')).fontFamily]"""))
                if y in (1995,2005):
                    canvas=q(".atlas-canvas")
                    land=canvas.locator("svg > path").first
                    expected="rgb(81, 168, 43)" if y==1995 else "rgb(216, 227, 212)"
                    assert land.evaluate("e=>getComputedStyle(e).fill")==expected, "turf or light silver map"
                    # The map controls occupy one toolbar, never the map or a separate title banner.
                    toolbar=q(".atlas-zoom").bounding_box()
                    atlas=canvas.locator("svg").bounding_box()
                    assert toolbar["y"]+toolbar["height"]<=atlas["y"]+1
                    assert toolbar["width"]>toolbar["height"]*3
                    assert "Stadium Map" in q(".atlas-year").text_content()
                    assert q(".atlas-year").evaluate("e=>getComputedStyle(e).fontStyle")==("normal" if y==1995 else "italic")
                    leg=q(".stadium-leg").first
                    assert leg.evaluate("e=>getComputedStyle(e).stroke")==("rgb(255, 221, 41)" if y==1995 else "rgb(223, 87, 15)")
                    scale=canvas.locator('svg g[stroke="#203e43"]')
                    assert scale.evaluate("e=>getComputedStyle(e).stroke")=="rgb(20, 36, 58)"
                    assert canvas.locator(".route-pin.selected .pin-number").is_visible()
                    before=q(".atlas-canvas svg").get_attribute("viewBox")
                    q(".atlas-zoom button").first.click()
                    page.wait_for_function("before=>document.querySelector('.atlas-canvas svg').getAttribute('viewBox')!==before",arg=before)
                    assert q(".route-pin.selected").count()==1
                    q(".atlas-league").click()
                    marker=q(".league-pin .era-marker").first
                    expect(marker).to_be_visible()
                    assert marker.get_attribute("href")==("#atlas-stadium" if y==1995 else "#atlas-jewel")
                    assert q(".league-more").bounding_box()["width"] < 120
                    q(".atlas-fit").click()
                    expect(q(".route-pin.selected")).to_be_visible()
            assert len({tuple(t) for t in themes})==4, themes
        if mode in ("cards","all"):
            load("season=1994&archiveTeam=GB", ".season-calendar")
            q(".season-calendar .cell").first.click()
            card=q(".archive-selected-game .past-game[open]")
            expect(card.locator(".game-scoreboard")).to_be_visible()
            assert card.locator(".game-scoreboard .era-mark").count()==2
            assert card.locator(".game-scoreboard .score-value").count()==2
            expect(card.get_by_role("button",name="Why They Play")).to_be_visible()
            load("season=2027&teams=CHI", "#schedule .timeline")
            q('#schedule .cell[data-game*="GB"]').first.click()
            sheet=q(".matchup-dialog")
            expect(sheet.locator(".game-scoreboard")).to_be_visible()
            expect(sheet.locator(".game-scoreboard")).to_contain_text("Projected")
            expect(sheet.locator(".star")).to_be_visible()
            page.route("https://**/*19951112*",
                lambda r:r.fulfill(content_type="image/svg+xml",body='<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"/>'))
            load("season=1995&archiveTeam=GB",".season-calendar")
            q('.season-calendar .cell[data-game="1995-11-12-CHI-GB"]').click()
            photo=q(".archive-selected-game .game-archive-media img")
            expect(photo).to_be_visible()
            assert "19951112" in photo.get_attribute("src")
            assert "David Wilson" in q(".archive-selected-game .game-archive-media").inner_text()
        assert not errors, errors
        print("Retro/modern refinement passed", mode, width)
    browser.close()
