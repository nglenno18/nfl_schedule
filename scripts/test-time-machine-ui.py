"""Serve root on port 8124; CHROMIUM points to a Chromium executable."""
import os
from history_fixture import mock_account
from playwright.sync_api import sync_playwright, expect

BASE="http://localhost:8124/"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (375,1280):
        page=browser.new_page(viewport={"width":width,"height":820},reduced_motion="reduce")
        page.set_default_timeout(8000)
        errors=[]; history_requests=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("request",lambda r:history_requests.append(r.url) if "/data/history/" in r.url else None)
        page.route("https://**",lambda r:r.abort())
        mock_account(page)
        page.goto(BASE+"#season=current")
        page.locator("#schedule .timeline").first.wait_for()
        assert not history_requests
        page.locator("#history-open").click()
        page.locator("#tm-map svg").wait_for()
        assert any("/data/history/playback-index.json?v=" in url for url in history_requests)
        assert page.locator("#tm-year").input_value()=="2026"
        # Shared venue has a chooser; keyboard is equivalent to a pin tap.
        marker=page.locator('#tm-map [role=button][aria-label="MetLife Stadium documented venue"]')
        marker.wait_for()
        marker.focus();marker.press("Enter")
        page.locator(".tm-selected").get_by_role("button",name="New York Giants",exact=True).wait_for()
        page.locator(".tm-selected").get_by_role("button",name="New York Jets",exact=True).wait_for()
        page.get_by_role("button",name="Explore a Franchise",exact=True).click()
        page.locator("#tm-search").fill("Staleys")
        page.get_by_role("button",name="Decatur Staleys · 1920",exact=True).click()
        assert page.locator("#tm-year").input_value()=="1920"
        page.locator("#tm-auto").uncheck()
        page.get_by_role("button",name="Next event").click()
        assert page.locator("#tm-year").input_value()=="1921"
        page.get_by_text("Decatur → Chicago",exact=True).first.wait_for()
        assert page.locator("#tm-map .tm-move").count()>=1
        page.get_by_role("button",name="Zoom in").click()
        bounds=page.locator("#tm-map svg").get_attribute("viewBox")
        page.get_by_role("button",name="View season schedule").click()
        page.locator("#past .archive-refine summary").wait_for()
        assert page.locator("#past-team").input_value()=="CHI"
        page.locator("#history-return").click()
        page.get_by_text("Decatur → Chicago",exact=True).first.wait_for()
        assert page.locator("#tm-year").input_value()=="1921"
        assert page.locator("#tm-map svg").get_attribute("viewBox")==bounds
        assert not page.locator("#tm-auto").is_checked()
        page.locator("#tm-mode").select_option("full")
        page.locator("#tm-mode").select_option("custom")
        page.locator("#tm-from").select_option("1995")
        page.locator("#tm-to").select_option("1998")
        for chk in page.locator(".tm-categories input").all():
            if chk.get_attribute("value")!="move":chk.uncheck()
        assert all("1995" in text or "1996" in text or "1997" in text or "1998" in text for text in page.locator(".tm-upcoming button").all_text_contents())
        page.locator("#tm-mode").select_option("city")
        page.locator("#tm-search").fill("Chicago")
        page.get_by_role("button",name="Chicago",exact=True).first.click()
        assert page.locator("#tm-mode").input_value()=="city"
        # Scrub several seasons at once; only the final selection may render.
        page.evaluate("""()=>{const y=document.querySelector('#tm-year');for(const v of [2025,1920,2026,1932]){y.value=v;y.dispatchEvent(new Event('input'));}y.dispatchEvent(new Event('change'));}""")
        page.get_by_role("button",name="Chicago Stadium · observed",exact=False).wait_for()
        assert page.locator(".tm-map-header h3").inner_text()=="NFL · 1932"
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.locator('#tm-map [role=button][aria-label="Chicago Stadium documented venue"]').focus()
        page.locator('#tm-map [role=button][aria-label="Chicago Stadium documented venue"]').press("Enter")
        page.get_by_role("button",name="Open documented game 1932-12-18").click()
        card=page.locator('#past .season-map[data-game="1932-12-18-DET-CHI"] .season-stop .venue-more[open]')
        card.wait_for()
        links=card.locator(".tm-card-links a")
        expect(links).to_have_count(2)
        for team in ("DET","CHI"):
            expect(card.locator(f'.tm-card-links a[href*="year=1932"][href*="entity={team}"]')).to_be_visible()
        card.get_by_text("Why They Play",exact=True).click()
        card.locator(".archive-explanation").filter(has_text="Portsmouth Spartans").wait_for()
        page.go_back()
        page.locator("#tm-map svg").wait_for()
        assert page.locator("#tm-year").input_value()=="1932"
        page.reload()
        page.locator("#tm-map svg").wait_for()
        assert page.locator("#tm-year").input_value()=="1932"
        if width==1280:
            page.locator("#tm-auto").check()
            page.locator("#tm-speed").select_option("3")
            page.get_by_role("button",name="Play NFL History",exact=True).click()
            assert page.locator("#tm-year").input_value()=="1920"
            page.wait_for_function("document.querySelector('#tm-year').value === '1921'")
            page.get_by_role("button",name="Pause",exact=True).click()
            assert page.locator("#tm-year").input_value()=="1921"
            page.get_by_role("button",name="Schedule",exact=True).click()
            page.locator("#history-open").click()
            page.get_by_role("button",name="Resume",exact=True).click()
            assert page.locator("#tm-year").input_value()=="1921"
            assert page.get_by_role("button",name="Play",exact=True).is_visible()
            # Turning off event cards must not pause the active tour.
            page.get_by_role("button",name="Play",exact=True).click()
            page.get_by_text("Event cards",exact=True).click()
            page.wait_for_function("Number(document.querySelector('#tm-year').value)>1921")
            assert page.get_by_role("button",name="Pause",exact=True).is_visible()
            page.get_by_role("button",name="Pause",exact=True).click()
            page.get_by_role("button",name="Clear saved exploration",exact=True).click()
            page.get_by_role("button",name="Schedule",exact=True).click()
            assert page.evaluate("localStorage.getItem('stadium-season:history-resume:v1')")==None
        assert not errors,errors
        page.close()
    # Simulate a missing manifest; retry succeeds, schedule remains usable.
    page=browser.new_page()
    page.route("https://**",lambda r:r.abort())
    mock_account(page)
    page.route("**/data/history/manifest.json",lambda r:r.fulfill(status=503,body="unavailable"))
    page.goto(BASE+"#view=history&year=1920")
    page.get_by_text("History could not load.",exact=False).wait_for()
    page.unroute("**/data/history/manifest.json")
    page.get_by_role("button",name="Retry",exact=True).click()
    page.locator("#tm-map svg").wait_for()
    assert page.locator("#tm-year").input_value()=="1920"
    # Missing selected modern season file leaves retry present after a mode change.
    page.route("**/data/seasons/2025.json",lambda r:r.fulfill(status=503,body="unavailable"))
    page.get_by_role("spinbutton",name="Jump to year").fill("2025")
    page.get_by_role("spinbutton",name="Jump to year").dispatch_event("change")
    page.get_by_text("Season venues unavailable.",exact=False).wait_for()
    page.locator("#tm-mode").select_option("full")
    page.get_by_role("button",name="Retry",exact=True).wait_for()
    page.unroute("**/data/seasons/2025.json")
    page.get_by_role("button",name="Retry",exact=True).click()
    page.wait_for_function("!document.querySelector('.tm-map-status').textContent.includes('unavailable')")
    page.get_by_role("button",name="Schedule",exact=True).click()
    page.locator("#schedule .timeline").first.wait_for()
    page.close()
    # Resume falls back to memory when only history storage is denied.
    page=browser.new_page()
    page.route("https://**",lambda r:r.abort())
    mock_account(page)
    page.add_init_script("""(()=>{const key='stadium-season:history-resume:v1';for(const method of ['getItem','setItem','removeItem']){const old=Storage.prototype[method];Storage.prototype[method]=function(k,...a){if(k===key)throw new Error('disabled');return old.call(this,k,...a);};}})()""")
    page.goto(BASE+"#view=history&year=1920")
    page.locator("#tm-map svg").wait_for()
    page.get_by_role("button",name="Next event").click()
    saved=page.locator("#tm-year").input_value()
    page.get_by_role("button",name="Schedule",exact=True).click()
    page.locator("#history-open").click()
    page.get_by_role("button",name="Resume",exact=True).click()
    assert page.locator("#tm-year").input_value()==saved
    page.close()
    browser.close()
print("History desktop/mobile, keyboard, map, return, playback, resume, rapid scrubbing and retry passed")
