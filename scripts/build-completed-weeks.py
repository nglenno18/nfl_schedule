"""Add scheduling fields to existing 2010–22 results and 2023–25 playoffs, using nflverse's games.csv.

Run at repo root with the same CSV as build-matchup-history.py. Pass --check
to compare with the committed metadata. No network or archive writes.
"""
import argparse
import csv
import json
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("games",type=Path)
parser.add_argument("--check",action="store_true")
args=parser.parse_args()
source=json.loads(Path("data/matchup-history.json").read_text())
def covered(year,kind):
    return 2010<=year<=2022 or (2023<=year<=2025 and kind!="REG")
records={tuple(row[:7]) for row in source["games"] if covered(row[0],row[2])}
aliases={"LA":"LAR","STL":"LAR","SD":"LAC","OAK":"LV"}
eastern=ZoneInfo("America/New_York")
weeks={}
with args.games.open(encoding="utf8") as f:
    for row in csv.DictReader(f):
        year=int(row["season"])
        if not covered(year,row["game_type"]) or row["game_type"] not in ("REG","WC","DIV","CON","SB"):
            continue
        if not all(row[side+"_score"].isdigit() for side in ("away","home")):
            continue
        away,home=(aliases.get(k,k) for k in (row["away_team"],row["home_team"]))
        day=row["gameday"]
        key=(year,day,row["game_type"],away,int(row["away_score"]),home,int(row["home_score"]))
        if key not in records:
            raise ValueError(f"Unmatched or repeated game {key}")
        records.remove(key)
        time=datetime.fromisoformat(day+"T"+row["gametime"]).replace(tzinfo=eastern)
        game=f"{day}-{away}-{home}"
        weeks[game]=[int(row["week"]),time.isoformat(timespec="minutes")[11:],int(row["location"]=="Neutral")]
if records or len(weeks)!=3547:
    raise ValueError(f"{len(records)} unmatched records, {len(weeks)} indexed")
out=Path("data/completed-weeks.json")
lines=[json.dumps(k)+":"+json.dumps(v,separators=(",",":")) for k,v in sorted(weeks.items())]
text='{"source":'+json.dumps(source["source"])+',"fields":["week","easternTime","neutral"],"games":{\n'+',\n'.join(lines)+'\n}}\n'
if args.check:
    if out.read_text()!=text:
        raise SystemExit("Schedule metadata differs")
else:
    out.write_text(text)
print(len(lines),"games verified")
