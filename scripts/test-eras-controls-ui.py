"""Serve the repository at CHECK_SITE or localhost:8124. Test Eras map controls."""
import os
from playwright.sync_api import expect, sync_playwright

site = os.getenv("CHECK_SITE", "http://localhost:8124/").rstrip("/") + "/"
expect.set_options(timeout=12000)


def positions(page):
    page.evaluate("document.fonts.ready")
    return page.locator(".game-step > button, .stadium-step > button").evaluate_all("""buttons => buttons.map(button => {
        const {x, y, width, height} = button.getBoundingClientRect();
        return [x, y, width, height];
    })""")


def check_stationary(page, before, case):
    after = positions(page)
    assert len(before) == len(after) == 6, case
    for i, (old, new) in enumerate(zip(before, after)):
        assert all(abs(a-b) <= 1 for a, b in zip(old, new)), (case, i, old, new)


def check_controls(page, width):
    q = page.locator
    controls = q(".season-controls")
    era = q(".era-range")

    def activate(button, keyboard=False):
        if keyboard:
            button.press("Enter")
        elif width < 600:
            button.tap()
        else:
            button.click()

    for team, year, start, end in [
        ("CIN", 1999, "Listed 1996–1999", "Listed 2000–2021"),
        ("WAS", 1999, "Listed 1997–1999", "Listed 2000–2022"),
        ("CHI", 1977, "Home 1971–2001", "Home 2002"),
    ]:
        page.goto(f"{site}#season={year}&archiveTeam={team}")
        expect(era.locator(".era-dates")).to_contain_text(start)
        # The game controls never flank the calendar or share the stadium row.
        expect(q(".season-calendar .tl-team")).to_be_visible()
        expect(q(".season-calendar .tl-corner")).to_be_visible()
        row = q(".season-calendar .tl-scroll").bounding_box()
        games = q(".game-step").bounding_box()
        assert abs(row["y"] + row["height"] - games["y"]) < 1
        assert games["height"] == 28, games
        assert era.bounding_box()["height"] >= 44
        assert games["y"] + games["height"] <= era.bounding_box()["y"]
        # Show the lower part, then the entire map, then just fit the arrows at the bottom.
        for top in (150, 630, 835):
            controls.evaluate("(el, y) => scrollBy(0, el.getBoundingClientRect().top - y)", top)
            before = positions(page)
            steps = [("Next", end), ("Previous", start)]
            if team == "CIN" and top == 150:
                steps[1:1] = [("Next", "Listed 2016"), ("Previous", end)]
            for direction, label in steps:
                button = page.get_by_role("button", name=f"{direction} stadium", exact=True)
                activate(button, keyboard=top == 630)
                expect(era.locator(".era-dates")).to_contain_text(label)
                check_stationary(page, before, (width, team, top, direction))

    # Opening a stadium from the timeline should still bring the map into view.
    page.evaluate("scrollTo(0, 0)")
    expect(controls).not_to_be_in_viewport()
    activate(q('.venue-track button[aria-label*="2002"]').first)
    expect(era.locator(".era-dates")).to_contain_text("Home 2002")
    expect(controls).to_be_in_viewport()

    # Opening the 2002 stop changes the map theme. Jumping back to the
    # selected game restores the original theme and the smaller game canvas.
    controls.evaluate("(el) => scrollBy(0, el.getBoundingClientRect().top - 430)")
    before = positions(page)
    activate(q(".game-position"))
    expect(q('.season-map[data-game][data-era="1970"]')).to_be_visible()
    check_stationary(page, before, (width, "CHI return to game"))
    activate(era)
    check_stationary(page, before, (width, "CHI back to stadium"))
    activate(q(".season-next"))
    check_stationary(page, before, (width, "CHI next game"))

    page.goto(f"{site}#season=1999-2000&archiveTeam=CHI")
    q('.season-map[data-era="1990"] .era-range').wait_for()
    page.evaluate("scrollTo(0, 0)")
    before = positions(page)
    for direction, decade in [("Next", "2000"), ("Previous", "1990")]:
        activate(q(f'#season-pages [aria-label="{direction} season"]'))
        q(f'.season-map[data-era="{decade}"] .era-range').wait_for()
        check_stationary(page, before, (width, "CHI season", direction))


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (390, 1280, 320):
        page = browser.new_page(viewport={"width": width, "height": 900}, has_touch=width < 600)
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(site) else r.abort())
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        check_controls(page, width)
        assert not errors, errors
        print("Stationary Eras controls passed", width)
        page.close()
    browser.close()
