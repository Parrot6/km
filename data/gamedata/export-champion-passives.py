#!/usr/bin/env python3
"""Export champion passives from the raw KM extraction.

Sources (~/workspace/km-gamedata/extracted/):
  champions.json                       champion id + display name (203 records)
  heroes.jsonl                         per-rank records (25 per real champion);
                                       `mods` / `armyMods` keys appear at ranks
                                       5 / 10 / 15 -> passive slots 1 / 2 / 3
  loc-en-US/localization/kmdata.en-US.json   localized name + .desc per mod id
  modifiers.json                       fallback display names (locName)

Output: km-champion-passives.json — one entry per champion, three passive
slots (null where the champion has no passive in that slot), each passive
with its id, localized name + description, unlock rank, and the amount at
every rank from unlock to 25.
"""
import json
from collections import defaultdict

BASE = "/home/hatch/workspace/km-gamedata/extracted"

champions = json.load(open(f"{BASE}/champions.json"))
loc = json.load(open(f"{BASE}/loc-en-US/localization/kmdata.en-US.json"))
modifiers = {m["id"]: m for m in json.load(open(f"{BASE}/modifiers.json"))}

# bst.* records are not in modifiers.json; take their locName from bst.jsonl family if needed
bst_names = {}
try:
    for line in open(f"{BASE}/prototypes/bst.jsonl"):
        r = json.loads(line)
        if r.get("locName"):
            bst_names[r["id"]] = r["locName"]
except FileNotFoundError:
    pass

ranks_by_hero = defaultdict(list)
for line in open(f"{BASE}/heroes.jsonl"):
    r = json.loads(line)
    ranks_by_hero[r["name"]].append(r)

def loc_name(mid):
    v = loc.get(mid)
    if isinstance(v, str) and v:
        return v
    m = modifiers.get(mid)
    if m and m.get("locName"):
        return m["locName"]
    return bst_names.get(mid)

def loc_desc(mid):
    v = loc.get(mid + ".desc")
    return v if isinstance(v, str) and v else None

out = []
stats = defaultdict(int)
for c in champions:
    cid = c["id"]
    recs = sorted(ranks_by_hero.get(cid, []), key=lambda r: r["level"])
    # discover passives in first-appearance order (mods keys before armyMods keys)
    order = []          # list of mod ids in slot order
    unlock = {}         # mod id -> first rank it appears
    amounts = defaultdict(dict)  # mod id -> {rank: amount}
    for r in recs:
        rank = r["level"]
        for src in ("mods", "armyMods"):
            for k, v in (r.get(src) or {}).items():
                if k not in unlock:
                    unlock[k] = rank
                    order.append(k)
                amounts[k][rank] = v
    slots = []
    for i in range(3):
        if i < len(order):
            mid = order[i]
            slots.append({
                "slot": i + 1,
                "passiveId": mid,
                "name": loc_name(mid),
                "description": loc_desc(mid),
                "unlockRank": unlock[mid],
                "ranks": [
                    {"rank": rk, "amount": amounts[mid][rk]}
                    for rk in sorted(amounts[mid])
                ],
            })
        else:
            slots.append(None)
    stats[len(order)] += 1
    out.append({
        "championId": cid,
        "championName": c.get("displayName"),
        "passives": slots,
    })

with open("/home/hatch/workspace/your_files/km-champion-passives.json", "w") as f:
    json.dump(out, f, indent=1, ensure_ascii=False)

zulra = next(c for c in champions if c.get("displayName") == "Zulra Dreadquiver")
with open("/home/hatch/workspace/your_files/km-champion-zulra-raw.json", "w") as f:
    json.dump(zulra, f, indent=1, ensure_ascii=False)

print("champions exported:", len(out))
print("passive-count distribution:", dict(sorted(stats.items())))
missing_names = [p["passiveId"] for e in out for p in e["passives"] if p and not p["name"]]
missing_desc = [p["passiveId"] for e in out for p in e["passives"] if p and not p["description"]]
print("passives missing a localized name:", len(missing_names), missing_names[:5])
print("passives missing a localized description:", len(missing_desc), missing_desc[:5])
z = next(e for e in out if e["championName"] == "Zulra Dreadquiver")
print(json.dumps(z, indent=1)[:1200])
