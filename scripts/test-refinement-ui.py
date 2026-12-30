"""Serve at 8124. Confirm filtered years and card interactions without real account writes."""
import json,os,re,sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

# Respect concurrent catalog work. A pictured 1995 game needs a registered
# season interval, with its original event caption visible in the card.
catalog=json.loads(Path("data/history/period-photos.json").read_text())
soldier=[row for row in catalog if row["id"]=="soldier-field" and row.get("kind")!="program"
         and row.get("gameId","1995-09-11-GB-CHI")=="1995-09-11-GB-CHI"
         and row["year"]<=1995<=row.get("endYear",row["year"])]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    for w in (375,1280,320,390):
        p=browser.new_page(viewport={"width":w,"height":850},has_touch=w<600,reduced_motion="reduce")
        errors=[]
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.route(re.compile(r"^https://"),lambda r:r.fulfill(content_type="image/svg+xml",
            body='<svg xmlns="http://www.w3.org/2000/svg" width="600" height="350"/>') if r.request.resource_type=="image" else r.abort())
        p.set_default_timeout(5500)
        q=p.locator
        def load(query,selector):
            p.goto("http://127.0.0.1:8124/#"+query)
            q(selector).first.wait_for()
        def run(key):
            return len(sys.argv)==1 or key in sys.argv
        if run("pills"):
            load("season=2027&teams=CHI&at=DEN",".sf-picked .sf-tag")
            summary=q(".sf-picked .sf-toggle summary").first
            # Also exercise thumbnail layout when a remote host is unavailable.
            summary.evaluate("""s=>{if(!s.querySelector('img')) {
                const img=new Image(); img.className="modern-venue-thumb"; s.prepend(img);
            }}""")
            pills=summary.locator(".sf-tag")
            expect(pills).to_have_text(["Moving out 2031","→ Retractable"])
            assert pills.evaluate_all("""es=>es.every(e=>{
              const r=document.createRange();r.selectNodeContents(e);
              return e.clientWidth <= r.getBoundingClientRect().width+20 && e.scrollWidth<=e.clientWidth+1
            })"""), "badges stretched beyond text"
        if w in (375,1280) and run("years"):
            load("season=2027-2036&teams=CHI&at=BUF",".st-results-h")
            expect(q("#schedule .season-head h2")).to_have_text(["2032 season","2034 season","2036 season"],timeout=1800)
            assert "2027-2036" in p.url
            expect(q("#schedule .cell[data-game]")).to_have_count(3)
            q(".st-results-h").click()
            q(".st-results .game-open").nth(1).click()
            expect(q(".matchup-dialog .score-status")).to_contain_text("Projected")
            p.keyboard.press("Escape")
            load("season=2027&teams=CHI&at=BUF",".st-results-h")
            expect(q("#schedule .timeline")).to_have_count(0)
            expect(q("#schedule")).to_contain_text("No games match")
        if w in (375,1280) and run("ranks"):
            load("season=1995&archiveTeam=CHI",".archive-ranks")
            assert not q(".archive-ranks").evaluate("e=>e.open"),"standings default open"
            q(".archive-ranks > summary").click()
            expect(q(".rank-row").first).to_be_visible()
            expect(q(".rank-toggle")).to_have_count(0)
            load("season=1920&archiveTeam=CHI",".season-map[data-era='1920']")
            expect(q(".archive-ranks")).to_have_attribute("open","")
            load("season=2025&teams=CHI","#schedule .timeline")
            q("#playoffs-open").click()
            expect(q(".pl-ranks")).to_have_count(2)
            assert not q(".pl-row:visible").count()
            q(".pl-ranks:visible summary").first.click()
            q(".pl-row:visible").first.wait_for()
            q(".pl-bg:not(.bye):visible").first.press("Enter")
            expect(q(".matchup-dialog .why")).to_contain_text("Postseason")
            expect(q(".matchup-dialog .venue-toggle")).to_be_visible()
            p.keyboard.press("Escape")
            expect(q(".pl-dialog")).to_be_visible()
            p.keyboard.press("Escape")
        if run("archive"):
            load("season=1995&archiveTeam=CHI",".season-calendar")
            q('.season-calendar [data-game="1995-09-11-GB-CHI"]').click()
            card=q('.season-map[data-game="1995-09-11-GB-CHI"] .season-stop')
            expect(card.locator(".season-date")).to_have_attribute("aria-label",re.compile("Final"))
            expect(card.locator(".venue-body")).to_contain_text("Soldier Field")
            if soldier:
                thumb=card.locator(".venue-thumb")
                expect(thumb).to_be_visible()
                def expected(row):
                    if row["file"]=="clinton-library/42-WHPO-P16964-05A.jpg":
                        return "/media/venues/soldier-field-1994.webp"
                    return row.get("previewUrl",row["file"])
                preview=next(row for row in soldier if thumb.get_attribute("src").endswith(expected(row)))
                expect(thumb).to_have_attribute("alt",preview["caption"])
            else:
                expect(card.locator(".venue-thumb")).to_have_count(0)
                expect(card.locator(".venue-card")).to_contain_text("No verified stadium photo for 1995")
            card.locator(".venue-more > summary").click()
            card.locator(".venue-evidence dl").wait_for()
            expect(card.locator(".archive-stage")).to_have_text("Final · 1995 · Regular season")
            if soldier:
                expect(card.locator(".venue-enlarge")).to_contain_text(preview["caption"])
                expect(card.locator(".venue-credit")).to_have_text(preview["byline"])
            card.get_by_role("button",name="Why They Play").click()
            expect(card.locator(".archive-why .match-division")).to_contain_text("NFC Central")
            card.get_by_text("Nearby seasons").click()
            expect(card.locator(".match-rotation")).to_contain_text("1996")
            card.get_by_role("button",name="Save visit",exact=True).click()
            card.get_by_role("button",name="Remove visit",exact=True).click()
            assert card.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        if run("modern"):
            load("season=2026&teams=CHI",'#schedule [data-game="2026-REG-CHI-BUF"]')
            q('#schedule [data-game="2026-REG-CHI-BUF"]').click()
            card=q(".matchup-dialog")
            expect(card.locator(".score-value")).to_have_text(["28","34"])
            expect(card.locator(".when")).to_contain_text("Dec 19")
            expect(card.locator(".venue-toggle")).to_contain_text("Highmark Stadium")
            card.locator(".venue-toggle summary").click()
            card.locator(".sf-card").wait_for()
            card.locator(".venue-toggle summary").click()
            card.get_by_role("button",name="Why They Play",exact=True).click()
            for text in ["NFC North","AFC East","2030","2034","Conditional"]:
                expect(card.locator(".match-rotation")).to_contain_text(text)
            assert card.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            card.locator(".star").click()
            p.keyboard.press("Escape")
            q(".int-box > summary").click()
            q(".int-matchup").first.click()
            expect(card.locator(".score-value")).to_have_text(["28","34"])
            card.locator(".star").click()
            p.keyboard.press("Escape")
            load("season=2025&teams=BAL",'#schedule [data-game="2025-REG-BAL-BUF"]')
            q('#schedule [data-game="2025-REG-BAL-BUF"]').click()
            card.locator(".venue-toggle summary").click()
            expect(card.locator(".venue-toggle .sf-stats")).to_contain_text("1973")
            expect(card.locator(".venue-toggle .sf-stats")).not_to_contain_text("2026")
            p.keyboard.press("Escape")
        if w in (375,1280) and run("entries"):
            # Private browser context with two disposable saved visits. The
            # older meeting and Visits must use the season's own division.
            load("season=2027&teams=CHI","#schedule .cell[data-game]")
            p.evaluate("""()=>localStorage.setItem("nfl-schedule:visits",JSON.stringify({
                GB:["2001-12-09"],BUF:["2026-12-19"]}))""")
            p.reload()
            q(".st-visits > summary").click()
            expect(q(".st-visit-game.game-open")).to_have_count(2)
            q(".st-visit-game.game-open").first.click()
            card=q(".matchup-dialog")
            expect(card.locator(".score-value")).to_have_text(["7","17"])
            card.get_by_role("button",name="Save visit",exact=True).click()
            assert p.evaluate('JSON.parse(localStorage.getItem("stadium-season:historical-visits:v1"))[0].year') == 2001
            card.get_by_role("button",name="Remove visit",exact=True).click()
            card.get_by_role("button",name="Why They Play").click()
            expect(card.locator(".archive-why .match-division")).to_contain_text("NFC Central")
            p.keyboard.press("Escape")
            q(".st-visit-game.game-open").last.click()
            expect(card.locator(".score-value")).to_have_text(["28","34"])
            p.keyboard.press("Escape")
            for _ in range(2):
                q(".st-visit-del").first.click()
            expect(q(".st-visit")).to_have_count(0)
            q('#schedule .cell[data-game="2027-REG-CHI-GB"]').click()
            card.locator(".match-action").first.click()
            card.locator(".match-history summary").click()
            card.locator(".meeting").first.click()
            expect(card.locator(".match-detail .why-preview .match-division")).to_contain_text("NFC North")
            p.keyboard.press("Escape")
            card.get_by_text("View full matchup history").click()
            meeting=card.locator(".meeting").filter(has_text="2001-12-09")
            meeting.click()
            prior=card.locator(".match-detail")
            expect(prior.locator(".score-value")).to_have_text(["7","17"])
            prior.get_by_role("button",name="Why They Play").click()
            expect(prior.locator(".archive-why .match-division")).to_contain_text("NFC Central")
            p.keyboard.press("Escape")
            expect(meeting).to_be_focused()
            p.keyboard.press("Escape")
            p.clock.set_fixed_time("2026-12-29T18:00:00Z")
            q("#game-day-shortcut > summary").click()
            q(".gd-game").first.click()
            expect(card.locator(".game-scoreboard")).to_be_visible()
            expect(card.locator(".star")).to_be_visible()
            expect(card.locator(".venue-toggle")).to_be_visible()
            card.locator(".match-action").first.click()
            expect(card.locator(".match-rotation")).to_be_visible()
            p.keyboard.press("Escape")
        assert not errors,errors
        if len(sys.argv)==1 or w in (375,1280) or any(run(k) for k in ("archive","modern","pills")):
            print("Refinement checks passed",sys.argv[1:] or "all",w,flush=True)
        p.close()
    browser.close()
