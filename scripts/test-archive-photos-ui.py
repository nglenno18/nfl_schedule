"""Run from repo root with the app served on 8124. Optional local Commons preview cache."""
import json
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

rows = json.loads(Path("data/history/period-photos.json").read_text())
cache = os.getenv("PERIOD_TEST_IMAGES")
examples = {r["year"]: r for r in rows if r.get("kind") != "program" and (r["id"], r["year"]) in {
    ("wrigley-field", 1954), ("soldier-field", 1988), ("lambeau-field", 1998),
    ("cleveland-stadium", 1950)}}
fixtures = {r["previewUrl"]: r for r in examples.values()}


def serve(route):
    row = fixtures.get(route.request.url)
    if not row:
        return route.abort()
    if cache:
        return route.fulfill(content_type="image/jpeg", path=Path(cache) / row["file"].split("/")[-1])
    route.fulfill(content_type="image/svg+xml", body='<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600"/>')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850}, has_touch=True, reduced_motion="reduce")
        page.set_default_timeout(6000)
        page.route(re.compile(r"^https://"), serve)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        q = page.locator
        card = q(".season-stop .venue-card")
        for year, team, site in [(1954, "CHI", "Wrigley Field"), (1988, "CHI", "Soldier Field"),
                                 (1998, "GB", "Lambeau Field"), (1950, "CLE", None)]:
            row = examples[year]
            page.goto(f"http://localhost:8124/#season={year}&archiveTeam={team}")
            page.wait_for_function("year=>document.querySelector('#past-year')?.value===year", arg=str(year))
            q(".history-rail").wait_for()
            if site:
                q(".venue-track button").filter(has_text=site).first.tap()
            else:
                q(".game-position").press("End")
                q('.season-map[data-game="1950-12-24-LAR-CLE"]').wait_for()
                assert not card.locator("details").evaluate("d=>d.open")
            card.locator("summary").click()
            image = card.locator(".venue-photo img")
            image.wait_for()
            displayed = "http://localhost:8124/media/venues/soldier-field-1988.webp" if year == 1988 else row["previewUrl"]
            assert image.get_attribute("src") == displayed
            assert image.get_attribute("alt") == row["alt"] and image.evaluate("i=>i.naturalWidth>0")
            assert card.evaluate("n=>n.scrollWidth<=n.clientWidth+1")
            assert card.locator(".venue-credit").inner_text() == row["byline"]
            card.locator(".venue-enlarge").tap()
            dialog = page.get_by_role("dialog")
            assert row["credit"] in dialog.inner_text()
            assert dialog.locator('a[href*="/wiki/File:"]').get_attribute("href") == row["sourcePage"]
            if row.get("license"):
                assert dialog.get_by_role("link", name=row["license"][0]).get_attribute("href") == row["license"][1]
            page.keyboard.press("Escape")
            if not site:
                q(".game-position").press("ArrowLeft")
                assert not card.locator(".venue-photo,.venue-credit").count()
        assert not errors, errors
        page.close()
        print("Preview, credit, game selection and dismissal passed", width)
    browser.close()
