"""Run from repo root with the same nflverse games.csv as build-past-games.js."""
import csv
import json
import sys
from pathlib import Path

data = Path("data")
seasons = json.loads((data / "seasons/index.json").read_text())["seasons"]
first = min(s["season"] for s in seasons)
through = max(s["season"] for s in seasons if s["status"] == "final")
aliases = {"LA": "LAR", "STL": "LAR", "SD": "LAC", "OAK": "LV"}
games = []
with open(sys.argv[1], encoding="utf8") as source:
    for row in csv.DictReader(source):
        year, kind = int(row["season"]), row["game_type"]
        if year > through or (year >= first and kind == "REG"):
            continue
        if kind not in ("REG", "WC", "DIV", "CON", "SB"):
            continue
        if not all(row[s + "_score"].isdigit() for s in ("home", "away")):
            continue
        away, home = (row[s + "_team"] for s in ("away", "home"))
        games.append([year, row["gameday"], kind, aliases.get(away, away),
                      int(row["away_score"]), aliases.get(home, home), int(row["home_score"]),
                      row["stadium"], int(row["overtime"] or 0)])
header = {"source": "https://github.com/nflverse/nfldata/blob/master/data/games.csv",
          "through": through}
lines = [json.dumps(g, separators=(",", ":")) for g in games]
(data / "matchup-history.json").write_text(json.dumps(header)[:-1] + ', "games": [\n'
    + ",\n".join(lines) + "\n]}\n", encoding="utf8")
