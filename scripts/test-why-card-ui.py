"""Stadium Season checks 10A–B. Serve the project on port 8124."""
import os
import re
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (390, 320, 1280):
        page = browser.new_page(viewport={"width": width, "height": 860},
                                reduced_motion="reduce", has_touch=width < 600)
        page.route(re.compile(r"^https:"), lambda route: route.abort())
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(6500)
        q = page.locator
        base = "http://127.0.0.1:8124/#season="
        page.goto(base+"1981&archiveTeam=CHI")
        q('.season-calendar [data-game="1981-09-06-GB-CHI"]').click()
        card = q(".season-map[data-game] .season-stop")
        summary = card.locator(".venue-more > summary.venue-body")
        why = card.locator(".venue-more > .archive-why:last-child")
        summary.click()
        why.locator(".match-division button").first.click()
        members=why.locator(".archive-members > div")
        assert members.count()==5
        for index in (0,1,3):
            assert sorted(members.nth(index).locator("strong.playing").all_text_contents())==["Chicago Bears","Green Bay Packers"]
        for index in (2,4):
            assert members.nth(index).locator(".playing").count()==0
            expect(members.nth(index).locator(".realigned")).to_have_text("Tampa Bay Buccaneers")
        page.goto(base+"2000&archiveTeam=CHI")
        q('.season-calendar [data-game="2000-09-03-CHI-MIN"]').click()
        expect(why).to_be_hidden()
        summary.click()
        expect(why.get_by_role("button", name="Why They Play")).to_have_attribute("aria-expanded", "false")
        # The series and alignment appear as soon as stadium stats open.
        expect(why.get_by_role("button", name="NFC Central teams in 2000")).to_be_visible()
        expect(why.get_by_text("Game 1 of 2")).to_be_visible()
        expect(why.get_by_role("button", name="Why They Play")).to_have_accessible_description("Game 1 of 2")
        expect(why.locator(".archive-explanation")).to_contain_text("8 of 16")
        for text in ["Oct 15", "Soldier Field", "28", "16"]:
            assert text in why.inner_text()
        expect(why.locator(".era-mark:visible")).to_have_count(5)
        group = why.get_by_role("button", name="NFC Central teams in 2000")
        group.click()
        for text in ["Tampa Bay Buccaneers", "2002", "NFC North", "NFC South", "Atlanta Falcons"]:
            assert text in why.inner_text()
        group.click()
        assert not card.get_by_text("Game evidence").count()
        assert not card.get_by_text("Matchup totals").count()
        assert card.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        summary.click()
        expect(why).to_be_hidden()
        visit = card.get_by_role("button", name="Save visit", exact=True)
        area = visit.bounding_box()
        stadium = summary.bounding_box()
        assert 43 <= area["height"] <= 48 and 43 <= area["width"] <= 48
        assert stadium["y"] <= area["y"] + area["height"]/2 <= stadium["y"]+stadium["height"]
        visit.click()
        assert not card.locator(".sf-toggle").evaluate("e=>e.open")
        expect(q(".past-visit")).to_have_count(1)
        summary.click()
        expect(why.get_by_text("Game 1 of 2")).to_be_visible()
        q('.season-calendar [data-game="2000-10-15-MIN-CHI"]').click()
        expect(why.get_by_text("Game 2 of 2")).to_be_visible()
        assert "Sep 3" in why.inner_text() and "Metrodome" in why.inner_text()
        q('.season-calendar [data-game="2000-09-03-CHI-MIN"]').click()
        card.get_by_role("button", name="Remove visit", exact=True).click()
        expect(q(".past-visit")).to_have_count(0)
        if width != 320:
            page.goto(base+"1923&archiveTeam=columbus")
            q('.season-calendar [data-game="1923-10-28-columbus-toledo"]').click()
            summary.click()
            expect(card.get_by_text("Home designation disputed", exact=True)).to_be_visible()
            expect(why.locator(".era-mark")).to_have_count(0)
            expect(card.locator(".venue-more a[href*=nflskybox]").first).to_be_hidden()
            card.locator(".venue-source-toggle").click()
            expect(card.locator(".venue-more a[href*=nflskybox]").first).to_be_visible()
            page.goto(base+"2026&teams=CHI")
            q('#schedule [data-game="2026-REG-CHI-BUF"]').click()
            modern = q(".matchup-dialog .why")
            for group in ("NFC North", "AFC East"):
                assert group in modern.inner_text()
            expect(modern.locator(".era-mark:visible")).to_have_count(8)
            page.keyboard.press("Escape")
            q('#schedule [data-game="2026-REG-CHI-GB"]').click()
            expect(modern.locator(".series-other")).to_contain_text("Dec 25")
            expect(modern.locator(".series-other")).to_contain_text("Packers 19–21 Bears")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors, errors
        page.close()
        print("Why They Play, stadium and visit checks passed", width, flush=True)
    browser.close()
