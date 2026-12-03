#!/usr/bin/env python3
"""costs — formula resolver for Kingdom Maker progression costs.

Usage:
  python3 costs.py champion <champion-id-or-name-fragment> [--root DIR]
  python3 costs.py building <building-name e.g. bld.acad> [--root DIR]
  python3 costs.py hero-xp  <champion-id-or-name-fragment> [--root DIR]

EXACT vs ESTIMATED: a cost stored as a plain number is EXACT. A cost stored
as "formula:ceil(rmod(source,'buildcost',290))" (or mod(...) likewise)
resolves to its DEFAULT argument (290) — that is the un-modified base value
the game ships; runtime modifiers (research, traits, events) can scale it,
so formula-derived figures are labelled BASE (formula default), not exact.
goldFormula-style expressions with quantity/pow() are not progression costs
and are reported as unresolvable rather than guessed.
"""
import argparse, json, os, re, sys

DEFAULT_ROOT = os.path.expanduser("~/workspace/km-gamedata/extracted")
RMOD = re.compile(r"^(?:ceil\(|floor\(|round\()?\(?(?:r)?mod\(source,\s*'[^']+',\s*(-?[\d.]+)\)\)?\)?$")

def resolve(value):
    """-> (number|None, kind) kind in exact|base|unresolvable"""
    if isinstance(value, (int, float)): return value, "exact"
    if isinstance(value, str) and value.startswith("formula:"):
        body = value[len("formula:"):].strip()
        m = RMOD.match(body.replace(" ", ""))
        # retry without space-stripping quirks: extract last numeric arg of mod/rmod
        m2 = re.search(r"(?:r?mod)\(source,'[^']+',(-?[\d.]+)\)", body)
        if m2: return float(m2.group(1)), "base"
        if re.fullmatch(r"-?[\d.]+", body): return float(body), "base"
        return None, "unresolvable"
    return None, "unresolvable"

def fmt(n):
    if n is None: return "?"
    return f"{n:,.0f}" if float(n) == int(n) else f"{n:,.2f}"

def load(root, name):
    with open(os.path.join(root, name), encoding="utf-8") as f: return json.load(f)

def res_name(loc, rid):
    return loc.get(rid) or rid

def do_champion(root, loc, query):
    champs = load(root, "champions.json"); bps = {b["id"]: b for b in load(root, "blueprints.json")}
    q = query.lower()
    hits = [c for c in champs if q in c["id"].lower() or q in c.get("displayName", "").lower()]
    if not hits: print("No champion matches."); return 1
    c = hits[0]
    print(f"Champion: {c['displayName']} ({c['id']}) — blueprint shard cost per level")
    print("Shards are EXACT (blueprints.json shardsRequired). Points/power are the champion's own level table.")
    tot = 0; print(f"{'Lvl':>4} {'Shards':>8} {'CumShards':>10} {'Points':>8} {'Power':>9}")
    for lv in c["levels"]:
        shards = 0
        for req in lv.get("req", []):
            bp = bps.get(req)
            if bp: shards += bp.get("shardsRequired", 0)
        tot += shards
        print(f"{lv['level']:>4} {shards:>8} {tot:>10} {lv.get('points',0):>8,} {lv.get('power',0):>9,}")
    print(f"TOTAL shards to max (level {c['levels'][-1]['level']}): {tot:,}")
    return 0

def do_hero_xp(root, loc, query):
    champs = load(root, "champions.json"); hl = load(root, "hero-levels.json")
    q = query.lower()
    hits = [c for c in champs if q in c["id"].lower() or q in c.get("displayName", "").lower()]
    if not hits: print("No champion matches."); return 1
    c = hits[0]; name = "level." + c["id"]
    rows = sorted([r for r in hl if r.get("name") == name], key=lambda r: r["level"])
    if not rows: print(f"No hero-levels rows named {name}."); return 1
    print(f"Hero XP: {c['displayName']} ({c['id']}) — cost per level from hero-levels.json (plain numbers = EXACT)")
    tot = 0
    for r in rows:
        cost = (r.get("cost") or {}).get("mat.hero.xp", 0); tot += cost
        print(f"  Level {r['level']:>2}: {fmt(cost):>10} XP   cumulative {fmt(tot):>12}   power {fmt(r.get('power'))}")
    print(f"TOTAL XP to level {rows[-1]['level']}: {fmt(tot)}")
    return 0

def do_building(root, loc, query):
    blds = load(root, "buildings.json")
    rows = sorted([b for b in blds if b.get("name") == query or b["id"].startswith(query)],
                  key=lambda b: b.get("level", 0))
    if not rows: print("No building matches (use the name, e.g. bld.acad)."); return 1
    print(f"Building line: {query} — {rows[0].get('locName','')} ({len(rows)} levels)")
    print("Plain numbers = EXACT; formula: values = BASE (rmod/mod default argument, before runtime modifiers).")
    totals, kinds = {}, {}
    for b in rows:
        parts = []
        for res, v in sorted((b.get("cost") or {}).items()):
            n, kind = resolve(v)
            label = loc.get(res) or loc.get("mat." + res) or res
            parts.append(f"{fmt(n)} {label}" + ("" if kind == "exact" else f" [{kind}]"))
            if n is not None:
                totals[res] = totals.get(res, 0) + n; kinds[res] = kind
        print(f"  Level {b.get('level'):>2}: " + (", ".join(parts) if parts else "(no cost)"))
    print("CUMULATIVE:")
    for res, t in sorted(totals.items()):
        print(f"  {res}: {fmt(t)} [{kinds[res]}]")
    return 0

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("mode", choices=["champion", "building", "hero-xp"])
    ap.add_argument("query"); ap.add_argument("--root", default=DEFAULT_ROOT)
    a = ap.parse_args()
    loc = {}
    try: loc = load(a.root, "loc-en-US/localization/kmdata.en-US.json")
    except OSError: pass
    return {"champion": do_champion, "building": do_building, "hero-xp": do_hero_xp}[a.mode](a.root, loc, a.query)

if __name__ == "__main__":
    sys.exit(main())
