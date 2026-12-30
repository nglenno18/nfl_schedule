"""Optional UI probes in the temporary research projection. Only fetch reviewed previews."""
import json
import os
import re
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def batch(name):
    return json.loads(Path("docs/batch-12", name + ".json").read_text())


photos = batch("period-photos") + batch("external-photos")
allowed = {item["previewUrl"] for item in photos}
games = batch("coverage")["matchedGameIds"]
media = batch("poster-links")
assert len(allowed) == 7


with ThreadingHTTPServer(("127.0.0.1", 0), Quiet) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    proxy = os.getenv("HTTPS_PROXY")
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), **(
        {"proxy": {"server": proxy, "bypass": "localhost,127.0.0.1"}} if proxy else {}))
    for width in (375, 1280):
        page = browser.new_page(viewport={"width": width, "height": 850},
                                has_touch=True, reduced_motion="reduce")
        page.set_default_timeout(9000)
        errors, requests = [], []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("request", lambda req: requests.append(req.url))
        page.route(re.compile("^https://"), lambda route:
                   route.continue_() if route.request.url in allowed else route.abort())
        q = page.locator

        def choose(year, game):
            page.goto(f"http://127.0.0.1:{server.server_port}/#season={year}&seasonMap={year}&archiveTeam={game.split('-')[-1]}")
            q(f'.cell[data-game="{game}"]').first.click()
            q(f'.season-map[data-game="{game}"]').wait_for()

        for row in photos:
            game = games[row["id"]][0]
            choose(row["year"], game)
            card = q(".season-stop .venue-card")
            expect(card.locator(".venue-thumb")).to_have_attribute("src", row["previewUrl"])
            card.locator(".venue-more > summary").tap()
            card.locator(".venue-enlarge").tap()
            dialog = q(".venue-viewer")
            expect(dialog.locator("b")).to_have_text(row["caption"])
            expect(dialog.locator("p")).to_contain_text(row["credit"])
            expect(dialog.get_by_role("link", name="Image record")).to_have_attribute("href", row["sourcePage"])
            if row.get("license"):
                name, url = row["license"]
                expect(dialog.get_by_role("link", name=name)).to_have_attribute("href", url)
            img = dialog.locator("img")
            expect(img).to_have_attribute("src", row["previewUrl"])
            img.evaluate("e=>e.decode()")
            assert img.evaluate("e=>[e.naturalWidth,e.naturalHeight]") == row["availability"]["browser"]["preview"]
            assert dialog.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            page.keyboard.press("Escape")
            print(width, row["caption"], flush=True)

        for link in [media[0], media[7], media[8], media[-1]]:
            choose(link["start"], link["gameId"])
            card = q(".season-map[data-game] .season-stop")
            card.locator(".venue-more > summary").tap()
            card.get_by_role("button", name="Archive links").click()
            ref = card.locator(".archive-media-links a", has_text=link["label"])
            expect(ref).to_have_attribute("href", link["source"])
            expect(ref).to_contain_text(link["period"])
            expect(card.locator(".archive-media-links")).to_contain_text(link["credit"])
            assert not card.locator(".archive-media-links img").count()
            print(width, link["gameId"], "source link only", flush=True)
        assert not errors, errors
        assert not any("static.clubs.nfl.com" in url for url in requests)
        page.close()
    browser.close()
    server.shutdown()
