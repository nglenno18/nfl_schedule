"""Run against the local application. All third-party requests blocked."""
import os
from playwright.sync_api import sync_playwright, expect

base = os.getenv("TEST_URL", "http://localhost:8124")
first = "1927-10-09-yankees-cle23"
second = "1934-10-21-brooklyn-DET"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for w in (375, 1280):
        p=browser.new_page(viewport={"width":w,"height":800},reduced_motion="reduce")
        p.set_default_timeout(4000)
        p.route("https://**",lambda r:r.abort())
        # An older cached venue registry lacks the October 22 annotation.
        p.route("**/data/history/sites.json",lambda r:r.fulfill(json={"events":{},"sites":{}}))
        requests=[]
        p.on("request",lambda r:requests.append(r.url))
        errors=[]
        p.on("pageerror",lambda e:errors.append(str(e)))
        q=p.locator
        def load(scope):
            p.goto(base+"/#season="+scope)
            p.reload()
            q("#past-year").wait_for(state="attached")
        load("1926-1935")
        for file in ("sites","stadium-history"):
            assert any("/data/history/"+file+".json?v=" in url for url in requests),file
        box=q(".archive-record-notes")
        expect(box).to_have_count(1, timeout=1500)
        expect(box.locator("button")).to_have_count(2)
        for key,needle in [(first,"Briggs Stadium"),(second,"October 22")]:
            box.locator('summary').click()
            expect(box).to_contain_text(needle)
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            box.locator('button[data-game="'+key+'"]').click()
            expect(q(".season-map")).to_have_attribute("data-game",key)
            card=q(".season-map .season-stop")
            note=card.locator(".record-evidence")
            expect(note).to_be_visible()
            expect(note).to_contain_text(needle)
            expect(note.locator("a")).to_have_count(2)
            expect(card.locator(".venue-more[open] .archive-why")).to_be_visible()
            if key==second:
                expect(card).to_contain_text("October 21")
                expect(card).to_contain_text("Weather postponed")
                expect(card.locator(".season-date")).to_contain_text("Oct 22")
                expect(card.locator(".venue-body")).to_contain_text("University of Detroit Stadium")
                expect(q(".season-map .active-site")).to_have_count(1)
                expect(card.get_by_role("button", name="Save visit")).to_be_visible()
            else:
                expect(card.get_by_role("button", name="Save visit")).to_have_count(0)
                expect(q(".season-map .active-site")).to_have_count(0)
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        load("1934&archiveTeam=DET&archiveOpponent=brooklyn")
        expect(box.locator("button")).to_have_count(1)
        q("#past-site").select_option("university-of-detroit-stadium")
        expect(box.locator("button")).to_have_count(1)
        q("#past-site").select_option("")
        q("#past-opponent").select_option("CHI")
        expect(box).to_have_count(1)  # Brooklyn is still in the multi-selection.
        q('#chosen-teams [data-opponent="brooklyn"]').click()
        expect(box).to_have_count(0)
        load("1926-1935&archiveTeam=cle23&archiveOpponent=yankees")
        expect(box.locator("button")).to_have_count(1)
        load("1926-1940")
        q("#page-season").select_option("1940")
        expect(box.locator("button")).to_have_count(2)
        q("#past-site").select_option("wrigley-field")
        expect(box).to_have_count(0)
        q("#past-site").select_option("")
        expect(box.locator("button")).to_have_count(2)
        load("1928-1933")
        expect(box).to_have_count(0)
        assert not errors,errors
        p.close()
    browser.close()
    print("Historical record notices passed at both widths")
