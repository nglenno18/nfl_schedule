"""Run with the app on localhost:8124. Set ARCHIVE7_PREVIEWS to replay verified image responses."""
import json
import os
import re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

catalog = json.loads(Path("data/history/period-photos.json").read_text())
marks = json.loads(Path("docs/historical-marks-7.json").read_text())["marks"]
events = {r["gameId"]: r for r in catalog if r.get("gameId")}
cache = os.getenv("ARCHIVE7_PREVIEWS")
failed = set()


def serve(route):
    url = route.request.url
    if "wikimedia.org/" not in url or url in failed:
        return route.abort()
    if cache:
        fixture = Path(cache) / url.rsplit("/", 1)[1]
        if not fixture.is_file():
            return route.abort()
        data = fixture.read_bytes()
        return route.fulfill(content_type="image/png" if data.startswith(b"\\x89PNG") else "image/jpeg", body=data)
    route.fulfill(content_type="image/svg+xml", body='<svg xmlns="http://www.w3.org/2000/svg" width="320" height="450"/>')


def source(row):
    return row.get("previewUrl") or row["directUrl"]


def check(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 850}, has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(7000)
    page.route(re.compile(r"^https://"), serve)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    q = page.locator
    card = q(".season-stop .venue-card")
    image = card.locator(".venue-photo img")
    dialog = page.get_by_role("dialog")

    def select(year, team, game):
        page.goto(f"http://localhost:8124/#season={year}&seasonMap={year}&archiveTeam={team}")
        q(f'.cell[data-game="{game}"]').first.click()
        q(f'.season-map[data-game="{game}"]').wait_for()

    def visible(row):
        assert not card.locator("details").evaluate("d=>d.open")
        assert card.bounding_box()["height"] < 85  # Same compact limit as test-history-round7-ui.
        expect(card.locator(".venue-photo")).to_have_count(0)
        card.locator("summary").tap()
        expect(image).to_have_attribute("src", source(row))
        assert image.evaluate("i=>i.naturalWidth>0")
        expect(card.locator(".venue-credit")).to_have_text(row["byline"])
        assert card.evaluate("n=>n.scrollWidth<=n.clientWidth+1")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")

    def viewer(row):
        expect(dialog.locator("img")).to_have_attribute("alt", row["alt"])
        expect(dialog.locator("b")).to_have_text(row["caption"])
        expect(dialog.locator('a[href*="/wiki/File:"]')).to_have_attribute("href", row["sourcePage"])
        assert row["credit"] in dialog.inner_text()
        assert dialog.evaluate("n=>n.scrollWidth<=n.clientWidth+1")

    for game, team, site, year in [
        ("1925-10-10-canton-frankford", "frankford", "research-frankfordstadium", 1924),
        ("1944-11-05-GB-CHI", "CHI", "wrigley-field", 1930),
    ]:
        event = events[game]
        place = next(r for r in catalog if r["id"] == site and r["year"] == year and not r.get("gameId"))
        select(event["year"], team, game)
        visible(event)
        card.locator(".venue-enlarge").tap()
        viewer(event)
        dialog.get_by_role("button", name="Stadium view" if team == "CHI" else "Second view").tap()
        viewer(place)
        dialog.get_by_role("button", name="Game program" if team == "CHI" else "First view").tap()
        viewer(event)
        page.keyboard.press("Escape")
        q(".season-next").tap()
        expect(card.locator(f'img[alt="{event["alt"]}"]')).to_have_count(0)
    for game, team in [("1927-10-23-dayton-providence", "providence"), ("1995-11-12-CHI-GB", "GB")]:
        row = events[game]
        select(row["year"], team, game)
        visible(row)
    page.goto("http://localhost:8124/#season=1965&archiveTeam=GB")
    q(".game-position").press("End")
    q('.season-map[data-game="1966-01-02-CLE-GB"]').wait_for()
    visible(events["1966-01-02-CLE-GB"])
    select(2006, "GB", "2006-09-10-CHI-GB")
    for club in ("GB", "CHI"):
        url = next(m["directUrl"] for m in marks if m["id"] == club)
        expect(q(f'.season-score img[src="{url}"]:not(.pending-media)')).to_have_count(1)
    logo = q('[data-kind="logo"]').filter(has_text="1980")
    logo.tap()
    expect(logo.locator("img")).to_be_visible()
    expect(q(".franchise-event-card")).to_contain_text("1980–2026")
    # A failed program must leave the appropriate dated stadium image accessible.
    failed.add(source(event))
    select(1944, "CHI", "1944-11-05-GB-CHI")
    visible(place)
    failed.clear()
    # Undated gaps can show a clearly labeled venue reference, never another game.
    for year, team, game, site in [
        (1964, "DAL", "1964-10-11-NYG-DAL", "cotton-bowl"),
        (1965, "DAL", "1965-09-19-NYG-DAL", "cotton-bowl"),
        (1966, "DAL", "1966-09-18-NYG-DAL", "cotton-bowl"),
        (2005, "NO", "2005-11-06-CHI-NO", "tiger-stadium-(lsu)"),
        (2005, "NO", "2005-12-04-TB-NO", None),
        (2010, "SF", "2010-10-31-DEN-SF", "wembley-stadium"),
        (2015, "MIN", "2015-09-20-DET-MIN", "tcf-bank-stadium"),
        (2021, "LV", "2021-09-13-BAL-LV", "allegiant-stadium"),
    ]:
        select(year, team, game)
        if site is None:
            card.locator("summary").tap()
            expect(card.locator(".sf-stats")).to_be_visible()
            expect(card.locator(".venue-photo,.venue-credit")).to_have_count(0)
            continue
        capture = 1965 if site=="cotton-bowl" else year
        row = next(r for r in catalog if r["id"] == site and r["year"] == capture)
        if capture != year:
            row = {**row, "caption": "Reference · " + row["caption"]}
        visible(row)
        card.locator(".venue-enlarge").tap()
        viewer(row)
        page.keyboard.press("Escape")
    assert not errors, errors
    page.close()
    print("Batches 7–8 event, venue, program, dated logos and failure recovery passed", width)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for w in [375, 1280]:
        check(browser, w)
    browser.close()
