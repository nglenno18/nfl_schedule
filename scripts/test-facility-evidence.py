"""Offline browser checks for the stadium facts disclosure. Run at the repository root."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

class Server(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def check(browser, origin, width):
    page = browser.new_page(viewport={"width": width, "height": 800})
    page.set_default_timeout(2500)
    errors, requests = [], []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.route("https://**", lambda route: route.abort())
    page.on("request", lambda req: requests.append(req.url) if "facility-evidence.json" in req.url else None)
    page.goto(origin + "/js/stadium-history.js")
    page.evaluate("""async () => {
        const {venueCard} = await import('/js/stadium-history.js')
        const {sites} = await (await fetch('/data/history/sites.json')).json()
        const style = document.createElement('link')
        style.rel = 'stylesheet'
        style.href = '/css/style.css'
        document.head.append(style)
        document.body.id = 'past'
        document.body.className = 'season-stop'
        window.show = (name, season) => {
            const site = {...sites[name], name}
            document.body.replaceChildren(venueCard(site, null, {teamById:new Map()},
                season ? [{site,season}] : undefined))
        }
        show('City Stadium', 1963)
    }""")
    assert not requests
    facts = page.locator(".venue-more")
    def expand():
        page.locator(".venue-more summary").click()
    expand()
    facts.get_by_text("42,327", exact=False).first.wait_for()
    assert "1963" in facts.inner_text() and "temporary" in facts.inner_text()
    assert "1957" in facts.inner_text() and "2001" in facts.inner_text()
    assert "1 documented game here in 1963" in facts.inner_text()
    assert facts.locator('a[href*="packers.com"]').count()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.evaluate("show('Original City Stadium', 1940)")
    expand()
    facts.get_by_text("2008", exact=False).first.wait_for()
    assert "42,327" not in facts.inner_text()
    page.evaluate("show('Shibe Park')")
    expand()
    facts.get_by_text('Connie Mack Stadium', exact=False).first.wait_for()
    assert "33,166" not in facts.inner_text() or "baseball" in facts.inner_text()
    # The venue source is not permission to embed any image from that page.
    page.evaluate("""async () => {
        const original = window.fetch
        window.photoRequests = []
        window.fetch = (url, ...args) => {
            if (String(url).includes('pageimages')) window.photoRequests.push(String(url))
            return original(url, ...args)
        }
        show('Bosse Field', 1921)
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    }""")
    assert not page.evaluate("window.photoRequests")
    assert page.locator(".venue-photo img").count() == 0
    assert len(requests) == 1
    assert not errors, errors
    page.close()

    page = browser.new_page()
    page.route("https://**", lambda route: route.abort())
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.route("**/facility-evidence.json", lambda route: route.abort())
    page.goto(origin + "/js/stadium-history.js")
    page.evaluate("""async () => {
        const {venueCard} = await import('/js/stadium-history.js')
        document.body.replaceChildren(venueCard({id:'wrigley-field',name:'Wrigley Field',opened:1914},
            null, {teamById:new Map()}))
    }""")
    with page.expect_event("requestfailed", predicate=lambda req: "facility-evidence.json" in req.url):
        page.locator(".venue-more summary").click()
    assert "1914" in page.locator(".venue-more").inner_text()
    assert not errors, errors
    page.close()

with ThreadingHTTPServer(("127.0.0.1", 0), Server) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in [375, 1280]:
        check(browser, f"http://127.0.0.1:{server.server_port}", width)
    browser.close()
    server.shutdown()

data = json.loads(Path("data/history/facility-evidence.json").read_text())
for key, row in data['facilities'].items():
    assert key and row['sources'] and all(url.startswith("https://") for url in row['sources'])
    for c in row['capacity']:
        assert c['year'] and c['seats'] > 0 and c['configuration']
print("Venue facts passed on phone and desktop,", len(data['facilities']), "source-backed records")
