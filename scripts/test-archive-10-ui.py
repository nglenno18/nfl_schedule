"""Offline browser check. Set ARCHIVE10_PREVIEWS to use inspected image files."""
import json
import os
import re
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def batch(name):
    return json.loads(Path("docs/batch-10", name + ".json").read_text())


def url(row):
    return row.get("previewUrl", row["directUrl"])


photos = batch("period-photos") + batch("external-photos")
mark = batch("historical-marks-10")["marks"][0]
allowed = {url(r) for r in photos + [mark]}
cache = os.getenv("ARCHIVE10_PREVIEWS")


def image(route):
    address = route.request.url
    if address not in allowed:
        return route.abort()
    if cache:
        name = "nj1985.jpg" if urlsplit(address).hostname == "img.nj.gov" else Path(urlsplit(address).path).name
        return route.fulfill(path=Path(cache, name))
    return route.fulfill(content_type="image/svg+xml",
                         body='<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"/>')


examples = [
    ("1955-09-25-LAR-SF", 1955, "kezar-stadium"),
    ("1985-09-08-PHI-NYG", 1985, "giants-stadium"),
    ("2002-09-05-SF-NYG", 2002, "giants-stadium"),
    ("2003-09-29-GB-CHI", 2003, "soldier-field"),
    ("2007-09-09-DEN-BUF", 2007, "orchard-park-1973"),
    ("2016-12-11-SEA-GB", 2016, "lambeau-field"),
    ("2023-01-01-DEN-KC", 2022, "geha-field-at-arrowhead-stadium"),
]

with ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/#season="
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850}, has_touch=True, reduced_motion="reduce")
        page.set_default_timeout(12000)
        page.route(re.compile(r"^https://"), image)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        q = page.locator
        for game, year, site in examples:
            event = next((r for r in photos if r.get("gameId") == game), None)
            row = event or next(r for r in photos if r["id"] == site and r["year"] == year)
            page.goto(f"{base}{year}&seasonMap={year}&archiveTeam={game.split('-')[-1]}")
            q(f'.cell[data-game="{game}"]').first.click()
            q(f'.season-map[data-game="{game}"]').wait_for()
            card = q(".season-stop .venue-card")
            expect(card.locator(".venue-thumb")).to_have_attribute("src", url(row))
            card.locator("summary").tap()
            card.locator(".venue-enlarge").tap()
            dialog = q(".venue-viewer")
            expect(dialog.locator("b")).to_have_text(row["caption"])
            expect(dialog.locator("img")).to_have_attribute("src", url(row))
            expect(dialog.get_by_role("link", name="Image record")).to_have_attribute("href", row["sourcePage"])
            if row.get("license"):
                expect(dialog.get_by_role("link", name=row["license"][0])).to_have_attribute("href", row["license"][1])
            assert dialog.evaluate("n=>n.scrollWidth<=n.clientWidth+1")
            if site == "lambeau-field":
                dialog.get_by_role("button", name="Second view").tap()
                expect(dialog.locator("b")).to_have_text("Atrium · Oct 2016")
            page.keyboard.press("Escape")
            print(width, game, row["caption"], flush=True)
        for year in (1921, 1922, 1923):
            page.goto(f"{base}{year}&seasonMap={year}&archiveTeam=dayton")
            dayton = q(".archive-ranks .rank-row").filter(has_text="Dayton Triangles").first
            dayton.scroll_into_view_if_needed()
            badge = dayton.locator(f'img[src="{url(mark)}"]')
            if year == 1922:
                expect(badge).to_be_visible()
                expect(dayton.locator('[title*="Program graphic"]')).to_be_visible()
            else:
                expect(badge).to_have_count(0)
        assert not errors, errors
        print(width, "Dayton 1921–23 passed", flush=True)
        page.close()
    browser.close()
