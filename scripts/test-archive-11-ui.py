"""Check historical game cards on mobile and desktop using live image endpoints.
Set ARCHIVE11_PREVIEWS to replay separately downloaded/verified JPEGs offline."""
import json
import os
import re
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from history_fixture import mock_account


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def batch(name):
    return json.loads(Path("docs/batch-11", name + ".json").read_text())


photos = batch("period-photos") + batch("external-photos")[:1]
by_url = {r["previewUrl"]: r for r in photos}
cache = os.getenv("ARCHIVE11_PREVIEWS")
examples = [
    ("1995-09-03-MIN-CHI", 1995, "soldier-field"),
    ("1995-09-11-GB-CHI", 1995, "soldier-field"),
    ("2002-01-19-PHI-CHI", 2001, "soldier-field"),
    ("2011-09-11-DAL-NYJ", 2011, "metlife-stadium"),
    ("2013-09-08-TB-NYJ", 2013, "metlife-stadium"),
    ("2022-09-11-BAL-NYJ", 2022, "metlife-stadium"),
    ("2022-09-08-BUF-LAR", 2022, "sofi-stadium"),
]


def image(route):
    address = route.request.url
    if address not in by_url:
        return route.abort()
    if cache:
        return route.fulfill(path=Path(cache, by_url[address]["file"].split("/")[-1]),
                             content_type="image/jpeg")
    return route.continue_()


with ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/#season="
    local_1994 = f"http://127.0.0.1:{server.server_port}/media/venues/soldier-field-1994.webp"
    proxy = os.getenv("HTTPS_PROXY")
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),
                                 **({"proxy": {"server": proxy, "bypass": "localhost,127.0.0.1"}} if proxy and not cache else {}))
    for width in (390, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850},
                                has_touch=True, reduced_motion="reduce")
        page.set_default_timeout(15000)
        page.route(re.compile(r"^https://"), image)
        mock_account(page, "deferred")
        errors = []
        statuses = {}
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("response", lambda r: statuses.update({r.url: r.status}) if r.url in by_url else None)
        q = page.locator
        for game, year, site in examples:
            row = next(r for r in photos if r["id"] == site and
                       (site == "soldier-field" or r["year"] == year))
            page.goto(f"{base}{year}&seasonMap={year}&archiveTeam={game.split('-')[-1]}")
            q(f'.cell[data-game="{game}"]').first.click()
            q(f'.season-map[data-game="{game}"]').wait_for()
            if game=="1995-09-11-GB-CHI":
                # Deliver the first account result *after* opening the venue.
                selected=q(".archive-selected-game .past-game[open]")
                selected.locator(".venue-toggle summary").tap()
                page.wait_for_function("!!window.testAccount")
                page.evaluate("window.testAccount(null)")
                photo=selected.locator(".venue-enlarge")
                photo.tap()
                page.wait_for_function("document.querySelector('.venue-viewer img')?.naturalWidth > 0")
                page.evaluate("window.testAccount('other')")
                page.evaluate("document.dispatchEvent(new Event('lists-synced'))")
                expect(q('.venue-viewer')).to_be_visible()
                expect(q('#history-nav')).to_be_hidden()
                page.keyboard.press("Escape")
                expect(photo).to_be_visible()
                print(width,"4D delayed account and enlarged Soldier Field passed",flush=True)
            card = q(".season-stop .venue-card")
            displayed = local_1994 if site == "soldier-field" else row["previewUrl"]
            expect(card.locator(".venue-thumb")).to_have_attribute("src", displayed)
            card.locator("summary").tap()
            card.locator(".venue-enlarge").tap()
            dialog = q(".venue-viewer")
            expect(card.locator(".venue-credit")).to_have_text(row["byline"])
            expect(dialog.locator("p")).to_contain_text(row["credit"])
            expect(dialog.locator("b")).to_have_text(row["caption"])
            expect(dialog.locator("img")).to_have_attribute("src", displayed)
            if site == "soldier-field":
                expect(dialog.get_by_role("link", name="Full resolution")).to_have_attribute("href", row["previewUrl"])
            expect(dialog.get_by_role("link", name="Image record")).to_have_attribute("href", row["sourcePage"])
            if row.get("license"):
                expect(dialog.get_by_role("link", name=row["license"][0])).to_have_attribute("href", row["license"][1])
            page.wait_for_function("document.querySelector('.venue-viewer img')?.naturalWidth > 0")
            assert dialog.evaluate("n=>n.scrollWidth<=n.clientWidth+1")
            print(width, game, row["caption"], statuses.get(displayed,"local"),
                  dialog.locator("img").evaluate("n=>[n.naturalWidth,n.naturalHeight]"), flush=True)
            page.keyboard.press("Escape")
        assert not errors, errors
        assert all(statuses.get(u) in (200, 304) for u in by_url if by_url[u]["id"] != "soldier-field"), statuses
        page.close()
    browser.close()
