#!/usr/bin/env python3
"""questref — dungeon & quest reference.

Usage:
  python3 questref.py dungeon <id-or-name-fragment> [--root DIR]
  python3 questref.py quest   <id-or-name-fragment> [--root DIR]

dungeon: prints the dungeon line's levels with biome, wave count and the
summed per-wave rewards (playerReward / eliteReward from the records —
plain values, EXACT), plus leader/trait filters where recorded.

quest: resolves the quest record; a "top" quest lists its child quest
lists, a "list" quest prints every step with its objective (display name
where the loc table has one, otherwise the objective id + its trigger),
the required units, the step reward, and eventPoints where the step
carries them. Reward/input ids are named from the loc table.

Read-only, Python 3 stdlib only. Data: the extraction at
~/workspace/km-gamedata/extracted (data version 49.11.0).
"""
import argparse, json, os, sys
from collections import defaultdict

DEFAULT_ROOT = os.path.expanduser("~/workspace/km-gamedata/extracted")

def load(root, name):
    with open(os.path.join(root, name), encoding="utf-8") as f: return json.load(f)

def fmt(n):
    return f"{n:,.0f}" if float(n) == int(n) else f"{n:,.2f}"

def name_of(loc, rid, rec=None):
    if rec and rec.get("locName"): return rec["locName"]
    for k in (rid, (rec or {}).get("name")):
        if k and loc.get(k) and not loc[k].startswith("$"): return loc[k]
    return ""

def do_dungeon(root, loc, query):
    duns = load(root, "dungeons.json")
    q = query.lower()
    hits = [d for d in duns if q in d["id"].lower() or q in (name_of(loc, d["id"], d) or "").lower()
            or q in d.get("name", "").lower()]
    if not hits: print("No dungeon matches."); return 1
    lines = defaultdict(list)
    for d in hits: lines[d.get("name") or d["id"]].append(d)
    base = query if query in lines else sorted(lines)[0]
    rows = sorted(lines[base], key=lambda d: d.get("level", 0))
    if len(lines) > 1 and base != query:
        print(f"{len(lines)} dungeon lines match — showing {base}; others: "
              + ", ".join(sorted(lines)[1:6]))
    print(f"Dungeon line: {name_of(loc, base) or base} ({base}) — {len(rows)} levels")
    for d in rows:
        waves = d.get("waves") or []
        pr, er = defaultdict(float), defaultdict(float)
        for w in waves:
            for k, v in (w.get("playerReward") or {}).items():
                if isinstance(v, (int, float)): pr[k] += v
            for k, v in (w.get("eliteReward") or {}).items():
                if isinstance(v, (int, float)): er[k] += v
        biome = ((d.get("map") or {}).get("biome")) or "?"
        def agg(dd):
            return ", ".join(f"{fmt(v)} {name_of(loc, k) or k}" for k, v in sorted(dd.items(), key=lambda kv: -kv[1])) or "—"
        print(f"  L{d.get('level'):<3} tier {d.get('tier')} biome {biome} waves {len(waves)} maxElites {d.get('maxElites')}")
        print(f"      player rewards (all waves): {agg(pr)}")
        print(f"      elite rewards (all waves):  {agg(er)}")
        lf = d.get("leaderFilter") or {}
        if lf: print(f"      leader filter: {lf}")
        fl = d.get("filter") or {}
        if fl: print(f"      noble filter: {fl}")
    print("Rewards are the records' own per-wave values summed across waves — EXACT as recorded.")
    return 0

def do_quest(root, loc, query):
    quests = load(root, "quests.json")
    byid = {r["id"]: r for r in quests}
    q = query.lower()
    hits = [r for r in quests if q in r["id"].lower() or q in (r.get("locName") or "").lower()]
    if not hits: print("No quest matches."); return 1
    exact = [r for r in hits if r["id"].lower() == q]
    r0 = exact[0] if exact else hits[0]
    if len(hits) > 1 and not exact:
        print(f"{len(hits)} quests match — showing {r0['id']}; others: "
              + ", ".join(h["id"] for h in hits[1:6]))
    # objective index (only built if a list quest is shown)
    def obj_index():
        idx = {}
        p = os.path.join(root, "prototypes/obj.jsonl")
        with open(p, encoding="utf-8") as f:
            for line in f:
                r = json.loads(line)
                if r.get("id"): idx[r["id"]] = r
        return idx
    objs = {}
    def show(rec, depth=0, seen=None):
        seen = seen or set()
        if rec["id"] in seen: return
        seen.add(rec["id"])
        pad = "  " * depth
        nm = rec.get("locName") or name_of(loc, rec["id"], rec) or rec["id"]
        print(f"{pad}{rec['id']} [{rec.get('type')}] — {nm}")
        for child in rec.get("children") or []:
            if child in byid: show(byid[child], depth + 1, seen)
            else: print(f"{pad}  {child} (not in quests.json)")
        steps = rec.get("steps")
        if steps:
            if not objs: objs.update(obj_index())
            items = steps.items() if isinstance(steps, dict) else enumerate(steps)
            for key, st in items:
                if not isinstance(st, dict): continue
                oid = st.get("objectiveId", "")
                orec = objs.get(oid)
                onm = name_of(loc, oid, orec)
                trig = (orec or {}).get("trigger", "")
                label = onm if onm else f"{oid}" + (f" (trigger: {trig})" if trig else "")
                parts = [f"step {key}: {label}"]
                if st.get("units") not in (None, 1): parts.append(f"x{st['units']} units")
                elif st.get("units") == 1: parts.append("x1")
                if st.get("eventPoints") is not None: parts.append(f"{st['eventPoints']} event points")
                rew = st.get("reward") or {}
                if rew:
                    parts.append("reward: " + ", ".join(
                        f"{fmt(v) if isinstance(v, (int, float)) else v} {name_of(loc, k) or k}"
                        for k, v in rew.items()))
                if st.get("isHidden"): parts.append("[hidden]")
                print(f"{pad}  " + " · ".join(parts))
    show(r0)
    return 0

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("mode", choices=["dungeon", "quest"])
    ap.add_argument("query"); ap.add_argument("--root", default=DEFAULT_ROOT)
    a = ap.parse_args()
    loc = {}
    try: loc = load(a.root, "loc-en-US/localization/kmdata.en-US.json")
    except OSError: pass
    return {"dungeon": do_dungeon, "quest": do_quest}[a.mode](a.root, loc, a.query)

if __name__ == "__main__":
    sys.exit(main())
