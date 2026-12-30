"""Run against localhost:8124. Exercise the actual Eras game entry points."""
import os, re
from playwright.sync_api import sync_playwright, expect

base = "http://127.0.0.1:8124/#season="
debut = "1921-10-23-minn-GB"
title = "1940-12-08-CHI-WAS"


def verify(page, width):
    q = page.locator
    panel = q(".season-map")
    stop = panel.locator(".season-stop")
    story = stop.locator("details.game-story[open]")

    def tap(target):
        target.tap() if width < 600 else target.click()

    def cell(key):
        return q(f'.season-calendar button.cell[data-game="{key}"]')

    def expanded(key, headline, stadium):
        expect(panel).to_have_attribute("data-game", key)
        expect(story).to_be_visible()
        expect(story.locator(":scope > summary")).to_contain_text(headline)
        expect(story.locator(".venue-more[open] .venue-body")).to_contain_text(stadium)
        expect(story.locator(".venue-more[open] > .archive-why:last-child")).to_be_visible()
        expect(story.locator(".sf-stats")).to_be_visible()
        expect(stop.locator(".venue-card")).to_have_count(1)
        expect(stop.locator(".season-score")).to_have_count(1)
        expect(stop.locator(".archive-visit")).to_have_count(1)
        expect(stop.locator(".tm-card-link")).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert story.evaluate("el=>el.scrollWidth<=el.clientWidth+1")

    page.goto(base + "1921&archiveTeam=GB")
    expect(cell(debut)).to_have_count(1)
    expect(story).to_have_count(0)
    tap(cell(debut))
    expanded(debut, "League debut", "Hagemeister Park")
    expect(story).to_contain_text("first APFA regular-season game")
    park = story.locator(".venue-more .park-history")
    expect(park.locator("button[aria-pressed=true]")).to_have_text("1921–22")
    expect(park.locator("a")).to_contain_text("1921 or 1922")
    expect(park.locator("img")).to_have_count(0)
    expect(story.locator(".venue-more")).to_contain_text("Bellevue Park")
    expect(stop.locator(".season-score b")).to_have_text(["6", "7"])
    expect(cell(debut)).to_have_accessible_name(re.compile("Game story"))
    tap(story.locator(".venue-body"))
    tap(story.locator(":scope > summary"))
    tap(stop.locator(".game-return"))
    expanded(debut, "League debut", "Hagemeister Park")
    tap(cell(debut))
    expect(stop.locator(".game-story,.venue-card,.season-score")).to_have_count(0)
    # A preselected filter result still opens on the first deliberate tap.
    q("#past-opponent").select_option("minn")
    expect(panel).to_have_attribute("data-game", debut)
    expect(story).to_have_count(0)
    cell(debut).press("Enter")
    expanded(debut, "League debut", "Hagemeister Park")
    tap(q(".season-next"))
    expect(stop.locator(".game-story")).to_have_count(0)
    expect(stop.locator(".venue-more")).not_to_have_attribute("open", "")
    tap(q(".season-prev"))
    expanded(debut, "League debut", "Hagemeister Park")

    page.goto(base + "1940&archiveTeam=CHI")
    expect(cell(title)).to_have_count(1)
    tap(cell(title))
    expanded(title, "Three weeks from 7–3 to 73–0", "Griffith Stadium")
    expect(story).to_contain_text("Washington beat Chicago")
    # The photo loads on expansion, including when the story opens it.
    photo = story.locator(".venue-more .venue-enlarge")
    expect(photo.locator(".venue-credit")).to_be_visible()
    tap(photo)
    expect(story.locator(".venue-viewer")).to_be_visible()
    page.keyboard.press("Escape")
    expect(story.locator(".game-story-sources a:visible")).to_have_count(0)
    tap(story.locator(".game-story-sources summary"))
    expect(story.locator(".game-story-sources a:visible")).to_have_count(2)
    tap(q(".archive-game-list > summary"))
    tap(q("#game-" + title))
    expanded(title, "Three weeks from 7–3 to 73–0", "Griffith Stadium")
    tap(q('.era-match[data-teams="CHI,WAS"]'))
    expanded(title, "Three weeks from 7–3 to 73–0", "Griffith Stadium")
    # The 1936 championship was hosted away from Boston's usual home park.
    page.goto(base + "1936&archiveTeam=GB")
    tap(cell("1936-12-13-GB-WAS"))
    expanded("1936-12-13-GB-WAS", "The home championship Boston never saw", "Polo Grounds")

    page.goto(base + "2000&archiveTeam=GB")
    tap(cell("2000-09-17-PHI-GB"))
    expect(stop.locator(".game-story")).to_have_count(0)
    expect(stop.locator(".season-score b")).to_have_text(["3", "6"])
    expect(stop.locator(".venue-more:not([open]) .venue-body")).to_contain_text("Lambeau Field")
    tap(stop.locator(".venue-body"))
    expect(stop.locator(".archive-why")).to_be_visible()
    expect(stop.locator(".venue-enlarge .venue-credit")).to_be_visible()
    expect(stop.locator(".park-archive a")).to_contain_text("2000 · Before reconstruction")

    # Leaving Eras must not turn a passive preview into an opened story.
    hou = "2002-09-08-DAL-HOU"
    page.goto(base + "2002-2010&teams=HOU")
    expect(cell(hou)).to_have_count(1)
    q("#page-season").select_option("2010")
    expect(q("#schedule .timeline:visible")).to_have_count(1)
    q("#page-season").select_option("2002")
    expect(cell(hou)).to_be_visible()
    expect(stop.locator(".game-story")).to_have_count(0)
    # Game details explicitly opens even when a filter selected the game.
    page.goto(base + "2002&archiveTeam=HOU")
    q("#past-opponent").select_option("DAL")
    expect(panel).to_have_attribute("data-game", hou)
    tap(stop.locator(".game-return"))
    expanded(hou, "League debut", "Reliant Stadium")
    tap(q(".atlas-league"))
    tap(q(".atlas-fit"))
    expanded(hou, "League debut", "Reliant Stadium")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (412, 320, 1280):
        page = browser.new_page(viewport={"width": width, "height": 900}, has_touch=width < 600,
                                reduced_motion="reduce")
        page.set_default_timeout(9000)
        page.route("https://**", lambda r: r.abort())
        page.route("https://*.wikimedia.org/**", lambda r: r.fulfill(
            content_type="image/svg+xml",
            body='<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"/>'))
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        verify(page, width)
        assert not errors, errors
        print("Story-linked game and nested stadium passed", width)
        page.close()
    browser.close()
