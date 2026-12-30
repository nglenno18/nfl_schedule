"""Reconcile a single bulk nfldata schedule to the checked-in seasons. No team-to-stadium fallback."""
import collections
import csv
import hashlib
import json
import sys
from pathlib import Path

def read(file):
    return json.loads(Path(file + '.json').read_text())

source = Path(sys.argv[1]).read_bytes()
sha = hashlib.sha256(source).hexdigest()
mapping = read('docs/modern-names-6')
registry = read('data/history/sites')['sites']
review = {r['gameId']: r for r in read('docs/batch-10/modern-audit')['records']}
teams = {'LA': 'LAR'}
seasons = {y: read('data/seasons/' + str(y)) for y in range(2023,2027)}
rows = {}
for year,s in seasons.items():
    for game in s['games'] + s.get('playoffs', []):
        key = (year, game.get('round','REG'),game['away'],game['home'])
        assert key not in rows
        rows[key] = game

groups = collections.defaultdict(list)
checks = collections.Counter()
for r in csv.DictReader(source.decode('utf-8-sig').splitlines()):
    year = int(r['season'])
    if year not in seasons:
        continue
    away,home = [teams.get(r[t],r[t]) for t in ('away_team','home_team')]
    stage = r['game_type']
    g = rows.pop((year,stage,away,home))
    date = r['gameday']
    key = g.get('id', '-'.join((date,away,home)))
    if stage == 'REG':
        assert g['week'] == int(r['week'])
        if 'date' not in g:
            assert 'result' not in g
            checks['weekOnly'] += 1
        elif date != g['date']:
            assert (key,date,g['date']) == ('2026-REG-SF-LAR','2026-09-10','2026-09-11'), (key,date,g['date'])
            checks['localDate'] += 1
    if 'result' in g:
        for side in ['home','away']:
            assert str(g['result'][side]) == r[side+'_score'], (key,g['result'],r[side+'_score'])
        checks['scoresChecked'] += 1
    else:
        checks['scheduledOnly'] += 1
    label = r['stadium']
    if g.get('venue'):
        name = g['venue']['name']
        assert review[key]['venue'] == name
        site = review[key]['photoSiteId']
        checks['explicitOverrides'] += 1
    else:
        name = label
        site = registry[label]['id']
        for dates,(building,corrected,_) in mapping.get(r['stadium_id'],{}).items():
            bounds = list(map(int,dates.split('-')))
            if bounds[0] <= year <= bounds[-1]:
                name = corrected
                site = 'orchard-park-2026' if building == 'research-newhighmarkstadium' else building
        if key in review:
            assert review[key]['photoSiteId'] == site, (key,site,review[key])
            checks['agreesWithReview'] += 1
        else:
            checks['bulkScheduleOnly'] += 1
    if stage != 'REG':
        assert key in review and review[key]['round']==stage
    groups[(year,site,name)].append((key,stage,'result' in g,r['location']=='Neutral',r['stadium_id'],label))
assert not rows
summary = []
for (year,site,name),group in sorted(groups.items()):
    summary.append(dict(season=year,id=site,name=name,vendor=sorted({g[4] for g in group}),
                        feedLabels=sorted({g[5] for g in group}),games=len(group),
                        completed=sum(g[2] for g in group),playoffs=sum(g[1]!='REG' for g in group),
                        neutral=sum(g[3] for g in group),
                        selectorIds=sorted(g[0] for g in group if g[0] in review or site=='orchard-park-2026')))
report = dict(source='https://github.com/nflverse/nfldata/blob/master/data/games.csv',sha256=sha,
              scope='2023–26 recorded fixtures. Grouped research observations only. Venue overrides precede feed labels. Reviewed IDs and the remaining 2026 Orchard Park fixture preserve modern photo restrictions. No inferred hosts.',checks=checks,groups=summary)
path = Path('docs/batch-13/modern.json')
if '--write' in sys.argv:
    path.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
else:
    assert json.loads(path.read_text()) == report
print(sha,checks,len(summary))
