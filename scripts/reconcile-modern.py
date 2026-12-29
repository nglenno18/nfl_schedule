"""Read-only check against a private research games directory and nflverse games.csv.

Usage from project root with the December 28 schedule snapshot
    python scripts/reconcile-modern.py /path/to/games /path/to/games.csv FEED_BLOB_SHA > docs/modern-review-6.json
The register keys below are vendor stadium IDs, not a home-club mapping.
"""
import csv
import json
import sys
from collections import Counter
from pathlib import Path


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def require(ok, item):
    if not ok:
        raise ValueError(item)


def club(code):
    return "LAR" if code == "LA" else code


names = read("docs/modern-names-6.json")


def facility(proposal, row, year):
    for span, (site, label, source) in names.get(row["stadium_id"], {}).items():
        bounds = [int(y) for y in span.split("-")]
        if bounds[0] <= year <= bounds[-1]:
            require(source.startswith("https://"), source)
            return site, label
    return proposal["siteId"], row["stadium"]


def reconcile(folder, csv_path, feed_blob):
    with open(csv_path, encoding="utf-8-sig", newline="") as stream:
        feed = {r["game_id"]: r for r in csv.DictReader(stream) if 2023 <= int(r["season"]) <= 2026}
    report = {"scope": "2023–26 completed games at f4551e6. Research only. Count each candidate once.",
              "source": "https://github.com/nflverse/nfldata/blob/master/data/games.csv",
              "feedBlob": feed_blob,
              "names": "modern-names-6.json", "bySeason": {}, "totals": Counter(),
              "regularNameCorrections": {}, "postseasonNameCorrections": {}, "existingDifferences": {},
              "feedOnlyCompleted": []}
    used = set()
    for year in range(2023, 2027):
        season = read(f"data/seasons/{year}.json")
        games = {g["id"]: g for g in season["games"] if g.get("result")}
        post = {(g["round"], g["away"], g["home"]): g for g in season.get("playoffs", [])}
        counts = Counter()
        for p in read(folder / f"{year}.json"):
            key = p["id"]
            regular = p["round"] == "REG"
            g = games.pop(key) if regular else post.pop((p["round"], p["away"], p["home"]))
            require(p["season"] == year and p["away"] == g["away"] and p["home"] == g["home"], key)
            if regular:
                require((g["date"], g["type"]) == (p["date"], "REG"), key)
            else:
                require(key == "-".join([p["date"], g["away"], g["home"]]), key)
            locator = p.get("locator") or ({"2026-REG-SF-LAR": "2026_01_SF_LA"}[key])
            require(locator not in used, key)
            used.add(locator)
            row = feed[locator]
            require((int(row["season"]), row["game_type"]) == (year, p["round"]), key)
            for side in ("away", "home"):
                require(club(row[side+"_team"]) == g[side] and
                        int(row[side+"_score"]) == g["result"][side], key)
            if regular:
                require(int(row["week"]) == g["week"], key)
            if row["gameday"] != p["date"]:
                require((key, row["gameday"], g["date"], g["venue"]["timezone"]) ==
                        ("2026-REG-SF-LAR", "2026-09-10", "2026-09-11", "Australia/Melbourne"), key)
                counts["localDateExceptions"] += 1
            counts["scoresMatched"] += 1
            if regular and "venue" in g:
                require(p["status"] == "existing", key)
                counts["existingOverridesPreserved"] += 1
                if g["venue"]["name"] != row["stadium"]:
                    report["existingDifferences"][key] = [g["venue"]["name"], row["stadium"]]
                continue
            site, label = facility(p, row, year)
            if not regular:
                require(p["status"] == "existing", key)
                counts["postseason"] += 1
                if label != p["historicalName"]:
                    report["postseasonNameCorrections"][key] = label
                continue
            require(p["status"] == "candidate" and row["location"] == "Home", key)
            require(site == p["siteId"] and label and p["sources"], key)
            counts["candidates"] += 1
            if p["historicalName"] != label:
                report["regularNameCorrections"][key] = label
                counts["proposalNameCorrected"] += 1
            elif row["stadium"] != label:
                counts["proposalPreferredToFeed"] += 1
            else:
                counts["matchingLabels"] += 1
            if site == "research-newhighmarkstadium":
                counts["newBuffaloBuilding"] += 1
        require(not games and not post, f"uncompared games in {year}")
        report["bySeason"][year] = counts
        report["totals"].update(counts)
    report["feedOnlyCompleted"] = sorted(k for k, v in feed.items() if k not in used and v["home_score"])
    return report


if __name__ == "__main__":
    print(json.dumps(reconcile(Path(sys.argv[1]), sys.argv[2], sys.argv[3]), ensure_ascii=False, indent=2))
