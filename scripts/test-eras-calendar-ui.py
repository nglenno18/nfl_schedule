"""Rounds 15–17. Serve the repository at localhost:8124. No third-party requests."""
import os
from playwright.sync_api import expect, sync_playwright

site = "http://127.0.0.1:8124/"
milwaukee = ["1992-11-15-PHI-GB", "1992-11-29-TB-GB", "1992-12-06-DET-GB"]


def check_calendar(page, width):
    q = page.locator
    panel = q(".season-map")
    rail = panel.locator(".season-calendar .tl-scroll")
    games = rail.locator("button.cell")
    matches = rail.locator("button.cell.filter-match")
    venue = q("#past-site")
    counter = q(".game-position")
    previous, following = q(".season-prev"), q(".season-next")
    era = q(".stadium-step .era-range")

    def activate(button):
        button.tap() if width < 600 else button.click()

    def check_game(number, game):
        expect(panel).to_have_attribute("data-game", game)
        expect(counter).to_contain_text(f"Game {number} of 16")
        expect(games.nth(number - 1)).to_have_attribute("aria-current", "true")
        expect(venue).to_have_value("milwaukee-county-stadium")
        assert matches.evaluate_all("xs=>xs.map(x=>x.dataset.game)") == milwaukee

    def check_row():
        # The club and Game date share the same fixed column, even at the far end.
        bounds = rail.bounding_box()
        for label in (rail.locator(".tl-corner"), rail.locator(".tl-team")):
            expect(label).to_be_visible()
            assert abs(label.bounding_box()["x"] - bounds["x"]) < 2
        expect(rail.locator(".tl-team")).to_have_text("Green Bay Packers")
        expect(rail.locator(".tl-corner")).to_have_text("Game date")
        # Restore the 4.75rem mobile and 5.3rem desktop date widths.
        assert abs(games.first.bounding_box()["width"] - (76 if width <= 650 else 84.8)) < 1
        assert bounds["width"] >= panel.bounding_box()["width"] - 10
        assert abs(bounds["y"] - panel.locator(".season-calendar").bounding_box()["y"]) <= 1
        assert not panel.locator(".season-calendar > small").count()

    page.goto(site + "#season=1992&archiveTeam=GB")
    expect(games).to_have_count(16)
    check_row()
    venue.select_option("milwaukee-county-stadium")
    expect(games).to_have_count(16)
    check_game(10, milwaukee[0])
    check_row()
    expect(counter.locator(".calendar-matches")).to_have_text("3 matches")
    expect(era).to_contain_text("Milwaukee County Stadium")
    expect(era).to_contain_text("1953–1994")
    # Fit should use the filtered home period even when the two tenures overlap.
    activate(q(".atlas-league"))
    activate(q(".atlas-fit"))
    expect(era).to_contain_text("Milwaukee County Stadium")
    expect(panel.locator(".season-stop .venue-body")).to_contain_text("Milwaukee County Stadium")
    activate(counter)
    check_game(10, milwaukee[0])
    assert rail.evaluate("s=>s.scrollWidth>s.clientWidth")
    row = rail.bounding_box()
    stadium = era.bounding_box()
    for button in (previous, counter, following):
        box = button.bounding_box()
        assert row["y"] + row["height"] <= box["y"]
        assert box["y"] + box["height"] <= stadium["y"]
        assert box["width"] >= 44 and 24 <= box["height"] <= 28
    assert stadium["height"] >= 44

    # The game arrows move through the entire schedule, including Chicago between matches.
    activate(following)
    check_game(11, "1992-11-22-GB-CHI")
    activate(games.nth(10))
    expect(panel).not_to_have_attribute("data-game", "1992-11-22-GB-CHI")
    expect(matches).to_have_count(3)
    activate(games.nth(10))
    check_game(11, "1992-11-22-GB-CHI")
    activate(following)
    check_game(12, milwaukee[1])
    activate(following)
    check_game(13, milwaukee[2])
    activate(page.get_by_role("button", name="Next stadium", exact=True))
    expect(era).to_contain_text("City Stadium")
    expect(era).to_contain_text("1957–1964")
    activate(counter)
    check_game(13, milwaukee[2])
    activate(previous)
    check_game(12, milwaukee[1])

    # End-to-end scroll still selects the first and last game and keeps the venue filter.
    rail.evaluate("s=>s.scrollLeft=0")
    check_game(1, "1992-09-06-MIN-GB")
    check_row()
    expect(previous).to_be_disabled()
    rail.evaluate("s=>s.scrollLeft=s.scrollWidth")
    check_game(16, "1992-12-27-GB-MIN")
    check_row()
    expect(following).to_be_disabled()
    q("#past-opponent").select_option("DET")
    expect(games).to_have_count(16)
    expect(matches).to_have_count(1)
    expect(matches).to_have_attribute("data-game", milwaukee[-1])
    expect(q("#past-total")).to_contain_text("1 meeting · 1992")
    expect(q("#past-total")).to_contain_text("1 win, 0 losses, 0 ties")
    expect(q(".season-map .calendar-matches")).to_have_text("1 match")
    expect(page.get_by_text("Browse game list · 1 game (calendar above)", exact=True)).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")

    # One known home period still has a useful description and no false moves.
    page.goto(site + "#season=1920&archiveTeam=rock")
    expect(era).to_contain_text("Douglas Park")
    expect(era).to_contain_text("1920–1925")
    for direction in ("Previous", "Next"):
        expect(page.get_by_role("button", name=direction+" stadium", exact=True)).to_be_disabled()
    activate(era)
    expect(panel.locator(".season-stop .venue-body")).to_contain_text("Douglas Park")


def check_range(page):
    q = page.locator
    cells = q(".atlas-canvas + .season-calendar button.cell")
    page.goto(site + "#season=1925-1927&teams=GB")
    q("#page-season").select_option("1926")
    expect(q("#past-year")).to_have_value("1926")
    expect(cells).to_have_count(13)
    assert not q(".season-calendar > small,.season-map + .season-calendar").count()
    expect(q(".season-calendar + .season-controls .stadium-step")).to_be_visible()
    expect(cells.first).to_contain_text("vs ")
    assert "Designated home" in cells.first.get_attribute("aria-label")
    assert "Neutral status unknown" in cells.first.get_attribute("aria-label")
    expect(cells.nth(6)).to_contain_text("@ ")
    assert "Designated away" in cells.nth(6).get_attribute("aria-label")
    expect(cells.last).to_contain_text("? ")
    assert "Home designation disputed" in cells.last.get_attribute("aria-label")
    # Range filters still constrain the row, unlike single-year highlights.
    q("#past-opponent").select_option("CHI")
    expect(cells).to_have_count(3)
    q(".game-position").press("End")
    expect(q(".season-map")).to_have_attribute("data-game", "1926-12-19-CHI-GB")
    expect(q(".game-counter")).to_have_text("Game 3 of 3")
    page.goto(site + "#season=1939&archiveTeam=PHI")
    neutral = q('.season-calendar button.cell[data-game="1939-12-03-PHI-LAR"]')
    expect(neutral).to_contain_text("N ")
    assert "Neutral site" in neutral.get_attribute("aria-label")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (412, 320, 1280):
        page = browser.new_page(viewport={"width": width, "height": 900}, has_touch=width < 600,
                                reduced_motion="reduce")
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(site) else r.abort())
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        check_calendar(page, width)
        check_range(page)
        assert not errors, errors
        print("Milwaukee full calendar, filtered highlights and stadium controls passed", width)
        page.close()
    browser.close()
