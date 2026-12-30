"""Read-only live Pages smoke test. No account or third-party images."""
from pathlib import Path
import os
import json
from playwright.sync_api import sync_playwright, expect

ROOT = 'https://nglenno18.github.io/nfl_schedule/'
def season_rows(year):
    path = 'data/history/results/%s.json' % year if year<1999 else 'data/matchup-history.json'
    data = json.loads(Path(path).read_text())
    return data if year<1999 else [g for g in data['games'] if g[0]==year]

with sync_playwright() as pw:
    proxy = {'server':os.environ['HTTPS_PROXY']} if os.getenv('HTTPS_PROXY') else None
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),proxy=proxy)
    page = browser.new_page(ignore_https_errors=os.getenv('WORKSPACE_PROXY_CERT')=='1',
        is_mobile=True, has_touch=True, viewport={'width':390,'height':844},
        device_scale_factor=2, reduced_motion='reduce',service_workers='block')
    page.set_default_timeout(45000)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(ROOT) else r.abort())
    responses = {}
    page.on('response', lambda r:responses.update({r.url:r.status}))
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    events = json.loads(Path('data/history/sites.json').read_text())['events']
    for year in [1981,1988,*range(1990,2000)]:
        row = next(r for r in season_rows(year) if r[2]=='REG' and r[5]=='CHI'
            and events.get('-'.join([r[1],r[3],r[5]]),r[7])=='Soldier Field')
        game = '-'.join([row[1],row[3],row[5]])
        assert year!=1981 or game=='1981-09-06-GB-CHI'
        fragment = f'season={year}&archiveTeam=CHI'
        if year==1981:
            response=page.goto(ROOT+'#'+fragment,wait_until='domcontentloaded')
            assert response.body()==Path('index.html').read_bytes()
        else:
            page.evaluate('fragment=>location.hash=fragment',fragment)
        page.locator(f'.cell[data-game="{game}"]').first.tap()
        page.locator(f'.season-map[data-game="{game}"]').wait_for()
        capture=1988 if year<=1991 else 1994
        reference=year<1994 and year!=1988
        card=page.locator('.season-map[data-game] .season-stop .venue-card')
        expect(page.locator('#past .venue-card')).to_have_count(1)
        expect(page.locator('.archive-selected-game')).to_have_count(0)
        img=card.locator('.venue-thumb')
        img.scroll_into_view_if_needed()
        expect(img).to_be_visible()
        url=ROOT+f'media/venues/soldier-field-{capture}.webp'
        assert img.get_attribute('src')==url
        dims=img.evaluate('async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight]}')
        assert dims[0]==960 and responses[url]==200
        assert ('Ref.' in card.inner_text())==reference
        card.locator('summary').tap()
        why=card.locator('.venue-more > .archive-why:last-child')
        expect(why).to_be_visible()
        card.locator('.venue-enlarge').tap()
        dialog=card.locator('.venue-viewer')
        expect(dialog).to_contain_text(str(capture))
        expect(dialog).to_contain_text('Dale Fisher' if capture==1988 else 'Bob McNeely')
        assert ('from another year' in dialog.inner_text())==reference
        assert dialog.locator('img').evaluate('async i=>{await i.decode();return i.naturalWidth}')==960
        assert dialog.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        page.keyboard.press('Escape')
        card.locator('summary').tap()
        expect(why).to_be_hidden()
        print(game,capture,'reference' if reference else 'approved',responses[url],dims,'single map card',flush=True)
    assert not errors,errors
    browser.close()
