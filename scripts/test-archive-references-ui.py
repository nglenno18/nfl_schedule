"""Exercise both real local Soldier Field previews on the Eras game card with external requests disabled."""
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with ThreadingHTTPServer(("127.0.0.1", 0), Quiet) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    root = f"http://127.0.0.1:{server.server_port}/#season="
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in [390, 1280]:
        page = browser.new_page(viewport={"width": width, "height": 860}, has_touch=True, reduced_motion="reduce")
        page.set_default_timeout(20000)
        page.route("https://**", lambda route: route.abort())
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        q = page.locator
        for game, capture, author in [
            ("1981-09-06-GB-CHI", 1988, "Dale Fisher"),
            ("1991-09-01-MIN-CHI", 1988, "Dale Fisher"),
            ("1992-09-06-DET-CHI", 1994, "Bob McNeely"),
            ("1995-09-11-GB-CHI", 1994, "Bob McNeely"),
            ("1999-09-12-KC-CHI", 1994, "Bob McNeely"),
        ]:
            year = int(game[:4])
            page.goto(f"{root}{year}&archiveTeam=CHI")
            q(f'.cell[data-game="{game}"]').first.click()
            expect(q(".season-map")).to_have_attribute("data-game",game)
            expect(q("#past .venue-card")).to_have_count(1)
            card = q(".season-stop .venue-card")
            thumb = card.locator(".venue-thumb")
            thumb.scroll_into_view_if_needed()
            expect(thumb).to_be_visible()
            assert thumb.get_attribute("src").endswith(f"media/venues/soldier-field-{capture}.webp")
            assert thumb.evaluate("async i=>{await i.decode();return i.naturalWidth===960}")
            assert ("Ref." in card.inner_text()) == (year<1994), card.inner_text()
            if year<1994:
                assert str(capture) in card.inner_text()
            card.locator("summary").tap()
            expect(card.locator(".sf-stats")).to_be_visible()
            expect(card.locator(".venue-more > .archive-why:last-child")).to_be_visible()
            expect(card.locator(".venue-enlarge")).to_contain_text(str(capture))
            assert ("Reference" in card.locator(".venue-enlarge").inner_text()) == (year<1994)
            assert card.locator(".venue-photo").evaluate("e=>e.clientWidth>=e.parentElement.clientWidth-1")
            card.locator(".venue-enlarge").tap()
            viewer = card.locator(".venue-viewer")
            expect(viewer).to_contain_text(author)
            assert ("from another year" in viewer.inner_text())==(year<1994)
            expect(viewer).to_contain_text("World Cup" if capture==1994 else "Aerial")
            expect(viewer.get_by_role("link",name="Full resolution")).to_have_count(1)
            assert viewer.evaluate("d=>d.scrollWidth<=d.clientWidth+1")
            page.keyboard.press("Escape")
            assert card.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            card.locator("summary").tap()
            expect(card.locator(".archive-why")).to_be_hidden()
            expect(thumb).to_be_visible()
        # The dated expansion source replaces the misleading 1998 exterior.
        page.goto(f"{root}1981&archiveTeam=CHI")
        q('.cell[data-game="1981-11-15-CHI-GB"]').first.click()
        venue = q('.season-map[data-game="1981-11-15-CHI-GB"] .venue-card')
        venue.scroll_into_view_if_needed()
        expect(venue.locator(".venue-thumb")).to_have_count(0)
        venue.locator("summary").tap()
        expect(venue.locator(".park-archive a")).to_contain_text("1974 · Expanded seating")
        # An unavailable preview must not leave a misleading credit.
        page.goto(f"{root}1995&archiveTeam=CHI")
        q('.cell[data-game="1995-11-12-CHI-GB"]').first.click()
        venue = q('.season-map[data-game="1995-11-12-CHI-GB"] .venue-card')
        venue.scroll_into_view_if_needed()
        expect(venue).to_contain_text("Stadium photo unavailable")
        expect(venue.locator(".venue-thumb")).to_have_count(0)
        venue.locator("summary").tap()
        expect(venue.locator(".sf-stats")).to_be_visible()
        expect(venue.locator(".venue-credit")).to_have_count(0)
        assert not errors, errors
        print("Soldier Field references, precise coverage, credit and failed image handling passed", width)
        page.close()
    browser.close()
    server.shutdown()
