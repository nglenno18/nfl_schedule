"""Offline check. ARCHIVE9_PREVIEWS can point to inspected files named by URL basename."""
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


catalog = json.loads(Path("data/history/period-photos.json").read_text())
marks = json.loads(Path("docs/historical-marks-9.json").read_text())["marks"]
cache = os.getenv("ARCHIVE9_PREVIEWS")
examples = [
    ("1925-09-27-buffalo-pottsville", "pottsville", "research-minersvillepark", 1925),
    ("1976-09-19-LAC-TB", "TB", "tampa-stadium", 1976),
    ("1984-12-02-ARI-NE", "NE", "foxboro-stadium", 1984),
    ("2001-09-23-NYJ-NE", "NE", "foxboro-stadium", 2001),
    ("2017-10-22-ARI-LAR", "LAR", "twickenham-stadium", 2017),
    ("2019-11-18-KC-LAC", "LAC", "azteca-stadium", 2019),
]


def image_url(r):
    return r.get("previewUrl", r["directUrl"])


def record(site, year):
    return next(r for r in catalog if r["id"] == site and r["year"] == year)


allowed = {image_url(record(site, year)) for _, _, site, year in examples}
allowed.update(r["directUrl"] for r in marks)


def handle(route):
    url = route.request.url
    if url not in allowed:
        return route.abort()
    if cache:
        data = (Path(cache) / Path(urlsplit(url).path).name).read_bytes()
        mime = "image/png" if data.startswith(b"\x89PNG") else "image/gif" if data.startswith(b"GIF") else "image/jpeg"
        return route.fulfill(content_type=mime, body=data)
    route.fulfill(content_type="image/svg+xml", body='<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"/>')


with ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/#season="
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850}, has_touch=True, reduced_motion="reduce")
        page.set_default_timeout(9000)
        page.route(re.compile(r"^https://"), handle)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        q = page.locator
        for game, team, site, year in examples:
            row = record(site, year)
            page.goto(f"{base}{year}&seasonMap={year}&archiveTeam={team}")
            q(f'.cell[data-game="{game}"]').first.click()
            q(f'.season-map[data-game="{game}"]').wait_for()
            card = q(".season-stop .venue-card")
            card.locator("summary").tap()
            img = card.locator(".venue-photo img")
            expect(img).to_have_attribute("src", image_url(row))
            assert img.evaluate("n=>n.complete&&n.naturalWidth>0")
            card.locator(".venue-enlarge").tap()
            dialog = page.get_by_role("dialog")
            expect(dialog.locator("b")).to_have_text(row["caption"])
            expect(dialog.get_by_role("link", name="Image record")).to_have_attribute("href", row["sourcePage"])
            if row.get("license"):
                expect(dialog.get_by_role("link", name=row["license"][0])).to_have_attribute("href", row["license"][1])
            assert dialog.evaluate("n=>n.scrollWidth<=n.clientWidth+1")
            page.keyboard.press("Escape")
        for m in marks:
            page.goto(f'{base}{m["start"]}&archiveTeam={m["id"]}')
            q(".archive-ranks > summary").click()
            logo = q(f'.archive-ranks .rank-row img[src="{m["directUrl"]}"]')
            logo.scroll_into_view_if_needed()
            expect(logo).to_be_visible()
            assert logo.evaluate("n=>n.complete&&n.naturalWidth>0")
        page.goto(base+"1952&archiveTeam=SF")
        q(".archive-game-list > summary").click()
        q(".past-game button#game-1952-12-14-GB-SF").click()
        game = q('.season-map[data-game="1952-12-14-GB-SF"] .season-stop')
        game.get_by_role("button", name="Archive links").click()
        link = game.locator('a[href*="opensfhistory.org/Display/wnp14.2833"]')
        expect(link).to_be_visible()
        assert "noreferrer" in link.get_attribute("rel")
        assert not q('img[src*="opensfhistory.org"]').count()
        assert not errors, errors
        print("Batch 9 images, dated standings marks and archive links passed", width)
        page.close()
    browser.close()
