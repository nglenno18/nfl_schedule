"""From the repo root run python docs/why-audit.py > docs/why-seasons.json."""
from collections import Counter, defaultdict
from itertools import combinations
import json
import sys
from pathlib import Path


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def pair(a, b):
    return tuple(sorted((a, b)))


rules = read("docs/why-eras.json")
archive = defaultdict(list)
for row in read("data/matchup-history.json")["games"]:
    archive[row[0]].append(row)
alignment = read("data/history/alignments.json")
report = {}
emit = sys.argv[1:] == ["--games"]
for year in range(1920, 2027):
    for phase in ("regular", "postseason"):
        era, = [e for e in rules[phase] if e["start"] <= year < e["end"]]
        assert era["sources"] and set(era["sources"]) <= rules["sources"].keys()
    rows = read(f"data/history/results/{year}.json") if year < 1999 else archive[year]
    games = [(r[3], r[5]) for r in rows if r[2] == "REG"]
    if year >= 2023:
        current = read(f"data/seasons/{year}.json")["games"]
        games = [(r["away"], r["home"]) for r in current if r["type"] == "REG"]
    assert games
    teams = set().union(*games)
    freq = Counter(pair(*g) for g in games)
    counts = Counter(t for game in games for t in game)
    summary = report[year] = dict(regular=len(games), postseason=None if year == 2026
                                  else sum(r[2]!="REG" for r in rows), teamGames=[min(counts.values()), max(counts.values())])
    if year < 1933:
        continue
    groups, = [r["groups"] for r in alignment if r["start"] <= year < r["end"]]
    group = {t: name for name, ids in groups.items() for t in ids if t in teams}
    assert teams == group.keys()
    within = [pair(a,b) for a,b in combinations(teams,2) if group[a] == group[b]]
    summary["groupPairsByMeetings"] = dict(sorted(Counter(freq[p] for p in within).items()))
    if year in (1960,1966,1976,1977):
        for t in {1960:["DAL"],1966:["ATL"],1976:["SEA","TB"],1977:["SEA","TB"]}[year]:
            peers = {u for u in teams-{t} if year < 1976 or group[u][:3]==group[t][:3] or u in ("SEA","TB")}
            assert all(freq[pair(t,u)] == 1 for u in peers) and len(peers)==counts[t]
    if 1995 <= year <= 1998:
        assert all(sum(group[a][:3]!=group[b][:3] for a,b in games if t in (a,b))==4 for t in teams)
    if year < 2002:
        continue
    # Use full division pair coverage. In 2022 the canceled fixture counts only
    # toward identifying the planned block, never toward played game totals.
    planned = games + ([("BUF","CIN")] if year == 2022 else [])
    blocks = defaultdict(set)
    for a,b in planned:
        if group[a]!=group[b]:
            blocks[pair(group[a],group[b])].add(pair(a,b))
    assert all(len(p) in (4,16) for p in blocks.values())
    labels = Counter()
    slots = defaultdict(Counter)
    for a,b in planned:
        x,y = group[a],group[b]
        same = x[:3]==y[:3]
        if x==y:
            reason = "division"
        elif len(blocks[pair(x,y)])==16:
            reason = "conference_rotation" if same else "interconference_rotation"
        else:
            reason = "conference_standings" if same else "interconference_17th"
        if year>=2023:
            assert next(r["matchup"] for r in current if (r["away"],r["home"])==(a,b))==reason
        slots[a][reason]+=1
        slots[b][reason]+=1
        if year==2022 and (a,b)==("BUF","CIN"):
            assert reason=="conference_rotation" and not freq[pair(a,b)]
            continue
        if emit:
            print(json.dumps(dict(season=year, phase="REG", away=a, home=b,
                                  matchup=reason, confidence="medium" if year==2002 and
                                  reason=="conference_standings" else "high")))
        labels[reason]+=1
    expected = Counter(division=6,conference_rotation=4,interconference_rotation=4,conference_standings=2)
    if year>=2021:
        expected["interconference_17th"]=1
    assert len(slots)==32 and all(v==expected for v in slots.values()), year
    assert sum(labels.values())==len(games)
    summary["formulaSlots"]=dict(sorted(labels.items()))
if not emit:
    print(json.dumps(report, indent=2))
