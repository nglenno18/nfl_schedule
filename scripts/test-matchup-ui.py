"""Run with Python Playwright and Chromium against a local static server on port 8124."""
import os
from playwright.sync_api import sync_playwright


def swipe(page, control, delta):
    box = control.bounding_box()
    y = box["y"] + box["height"] / 2
    session = page.context.new_cdp_session(page)
    for kind, pos in [("touchStart", y), ("touchMove", y + delta), ("touchEnd", None)]:
        session.send("Input.dispatchTouchEvent", {
            "type": kind, "touchPoints": [{"x": 150, "y": pos}] if pos else []
        })
    session.detach()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in [375, 1280]:
        mobile = width < 600
        page = browser.new_page(viewport={"width": width, "height": 800},
                                has_touch=mobile, reduced_motion="reduce")
        page.set_default_timeout(5000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route("https://**", lambda route: route.abort())
        page.goto("http://localhost:8124/#season=2027&teams=CHI")
        cell = page.locator('.cell[data-game*="GB"]').first
        cell.click()
        dialog = page.locator(".matchup-dialog")
        assert not page.locator(".tm-card-link").count()
        toggle = dialog.locator(".match-action").first
        assert toggle.get_attribute("aria-expanded") == "false"
        initial = page.evaluate("[scrollY, location.hash]")
        star = dialog.locator(".star")
        star.click()
        if mobile:
            swipe(page, toggle, -90)
        else:
            toggle.press("Enter")
        page.wait_for_selector(".match-history")
        assert page.locator(".match-row.current").count() == 2
        assert not page.locator(".match-history").evaluate("n=>n.open")
        assert dialog.evaluate("d=>d.scrollWidth<=d.clientWidth")
        page.locator(".match-history summary").click()
        page.wait_for_selector(".meeting")
        assert page.locator(".meeting").count() == 5
        page.get_by_text("View full matchup history").click()
        assert page.locator(".meeting").count() > 5
        row = page.locator(".meeting").nth(5)
        scroll = page.locator(".match-scroll")
        top = scroll.evaluate("n=>n.scrollTop")
        assert top > 0
        row.click()
        page.wait_for_selector(".match-detail .game")
        if mobile:
            page.go_back()
        else:
            page.keyboard.press("Escape")
        row.wait_for()
        assert row.evaluate("n=>document.activeElement===n")
        assert abs(scroll.evaluate("n=>n.scrollTop") - top) < 2
        assert page.evaluate("[scrollY, location.hash]") == initial
        assert star.get_attribute("aria-pressed") == "true"
        if mobile:
            swipe(page, dialog.locator(".match-grip"), 90)
        else:
            toggle.click()
        assert toggle.get_attribute("aria-expanded") == "false"
        page.keyboard.press("Escape")
        dialog.wait_for(state="detached")
        cell.click()
        assert toggle.get_attribute("aria-expanded") == "false"
        assert star.get_attribute("aria-pressed") == "true"
        toggle.click()
        page.wait_for_selector(".match-history")
        assert not page.locator(".match-history").evaluate("n=>n.open")
        dialog.locator(".tile-close").click()
        for opponent, divisions in [("SEA", ["NFC North", "NFC West"]),
                                    ("KC", ["NFC North", "AFC West"])]:
            page.locator(f'.cell[data-game*="{opponent}"]').first.click()
            toggle.click()
            page.wait_for_selector(".match-slot")
            assert sorted(dialog.locator(".match-rotation .dv").all_text_contents()) == sorted(divisions)
            assert "2027" in dialog.locator(".match-row.current").inner_text()
            assert not dialog.locator(".match-history").evaluate("n=>n.open")
            dialog.locator(".tile-close").click()
        # The selected game comes before the full rotation even for a
        # conditional slot. Later years keep the host without current odds.
        for season, filters, key, host in [
            (2027, "CLE&vs=IND", "AFC-S-same-CLE", "Cleveland hosts"),
            (2027, "CHI&at=CLE", "CHI-AFC-N-same", "Cleveland hosts"),
            (2031, "CLE&vs=CHI", "CLE-NFC-N-same", "Chicago hosts"),
            (2025, "KC", "KC-LAC", "Chargers designated home · Neutral site"),
        ]:
            page.goto(f"http://localhost:8124/?check={key}#season={season}&teams={filters}")
            page.locator(f'.cell[data-game="{season}-REG-{key}"]').click(timeout=15000)
            dialog.locator(".match-action").first.click()
            selected = dialog.locator(".match-selected")
            selected.wait_for(timeout=15000)
            assert host in selected.inner_text()
            assert dialog.locator(".match-rotation .match-row").first.evaluate(
                "row => row.classList.contains('match-selected')")
            assert selected.evaluate("row => row.scrollWidth <= row.clientWidth")
            if season == 2031:
                assert "%" not in selected.inner_text()
            if season == 2025:
                assert "Arena Corinthians" in selected.inner_text()
            dialog.locator(".tile-close").click()
        assert not errors, errors
        page.close()
        print("Matchup interaction checks passed at", width)
    browser.close()
