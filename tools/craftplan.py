#!/usr/bin/env python3
"""craftplan — equipment/banner crafting planner.

Usage:
  python3 craftplan.py <item-id-or-name-fragment> [--root DIR] [--no-expand]

Given a piece of battle equipment (beq), an army banner/equipment item
(aeq) or noble gear (ee), prints for every level of the item line:
  * the blueprint that unlocks it and the shards that blueprint costs
    (blueprints-resolved — shardsRequired is a plain number = EXACT);
  * the craft/upgrade recipe for that level (inputs resolved with the
    costs.py convention: plain number = EXACT, formula: values resolve to
    their rmod default and are labelled [base]);
  * a RECURSIVE raw-material expansion: any input that is itself produced
    by exactly one recipe (e.g. mat.gem.blue.2 <- 12x mat.gem.blue.1) is
    expanded through that recipe until only leaf inputs remain, with
    totals per leaf. An input produced by several recipes is NOT guessed —
    it is listed unexpanded and flagged.

Totals that include any formula-derived input are labelled [base].
Read-only, Python 3 stdlib only. Data: joined/ tables built from the
extraction (data version 49.11.0) + the extraction's loc table.
"""
import argparse, json, os, re, sys
from collections import defaultdict

DEFAULT_ROOT = os.path.expanduser("~/workspace/km-gamedata")
ITEM_FAMILIES = ("aeq", "beq", "ee")

def resolve(value):
    if isinstance(value, (int, float)): return float(value), "exact"
    if isinstance(value, str) and value.startswith("formula:"):
        m = re.search(r"(?:r?mod)\(source,'[^']+',(-?[\d.]+)\)", value)
        if m: return float(m.group(1)), "base"
        body = value[len("formula:"):].strip()
        if re.fullmatch(r"-?[\d.]+", body): return float(body), "base"
    return None, "unresolvable"

def fmt(n):
    if n is None: return "?"
    return f"{n:,.0f}" if float(n) == int(n) else f"{n:,.2f}"

def load_json(path):
    with open(path, encoding="utf-8") as f: return json.load(f)

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("query")
    ap.add_argument("--root", default=DEFAULT_ROOT)
    ap.add_argument("--no-expand", action="store_true")
    a = ap.parse_args()
    ext = os.path.join(a.root, "extracted")
    joined = os.path.join(a.root, "joined")
    loc = {}
    try: loc = load_json(os.path.join(ext, "loc-en-US/localization/kmdata.en-US.json"))
    except OSError: pass

    def name_of(rid, base=None):
        for k in (rid, base):
            if k and loc.get(k) and not loc[k].startswith("$"): return loc[k]
        return rid

    # ---- item lines from the prototype families
    items = {}   # item id -> record
    for fam in ITEM_FAMILIES:
        p = os.path.join(ext, "prototypes", fam + ".jsonl")
        with open(p, encoding="utf-8") as f:
            for line in f:
                r = json.loads(line)
                if r.get("id"): items[r["id"]] = r
    q = a.query.lower()
    lines = {}
    for iid, r in items.items():
        base = r.get("name") or iid
        disp = name_of(iid, base)
        if q in iid.lower() or q in disp.lower():
            lines.setdefault(base, []).append(r)
    if not lines:
        print(f"No equipment/banner/gear line matches {a.query!r}."); return 1
    if len(lines) > 1:
        print(f"{len(lines)} lines match — showing the first; be more specific to pick another:")
        for base in sorted(lines): print(f"  {base} — {name_of(base)}")
        print()
    base = sorted(lines)[0]
    lv_items = sorted(lines[base], key=lambda r: r.get("level", 0))
    disp = name_of(base)

    bps = load_json(os.path.join(joined, "blueprints-resolved.json"))
    bp_by_unlock = {b["unlocks_id"]: b for b in bps}
    recipes = load_json(os.path.join(joined, "crafting-recipes-resolved.json"))
    rec_by_req = defaultdict(list)
    rec_by_output = defaultdict(list)
    for r in recipes:
        for req in r.get("req") or []: rec_by_req[req].append(r)
        for out in (r.get("outputs") or {}): rec_by_output[out].append(r)

    print(f"{disp} ({base}) — {len(lv_items)} levels")
    print("Shards are EXACT. Recipe inputs: plain = EXACT, formula = [base] (rmod default, pre-modifier).")

    grand_inputs = defaultdict(float)
    grand_kinds = {}
    total_shards = 0
    total_time = 0.0
    time_kind = "exact"
    # every aeq/beq/ee line carries exactly ONE blueprint (its level-1
    # unlock); upgrade recipes for later levels have no blueprint req.
    line_bp = next((bp_by_unlock[it["id"]] for it in lv_items if it["id"] in bp_by_unlock), None)
    for it in lv_items:
        iid = it["id"]; lv = it.get("level")
        bp = bp_by_unlock.get(iid)
        shard_txt = ""
        if bp:
            total_shards += bp.get("shards_required") or 0
            sname = name_of(bp["shard_id"])
            if sname == bp["shard_id"] and bp.get("shard_name"): sname = bp["shard_name"]
            if sname == bp["shard_id"]: sname = f"blueprint shards ({bp['shard_id']})"
            else: sname += " shards"
            shard_txt = f"blueprint {bp['blueprint_id']}: {bp.get('shards_required')}x {sname}"
        elif line_bp:
            shard_txt = f"no separate blueprint — line unlocks via {line_bp['blueprint_id']}"
        recs = rec_by_req.get(bp["blueprint_id"], []) if bp else []
        if not recs: recs = rec_by_output.get(iid, [])
        print(f"\nLevel {lv} — {iid}" + (f"  [{shard_txt}]" if shard_txt else "  [no blueprint found]"))
        if not recs:
            print("  no craft/upgrade recipe found for this level")
            continue
        for r in recs:
            tval, tkind = resolve(r.get("time"))
            total_time += tval or 0
            if tkind == "base": time_kind = "base"
            parts = []
            for inp, v in sorted((r.get("inputs") or {}).items()):
                n, kind = resolve(v)
                parts.append(f"{fmt(n)} {name_of(inp)}" + ("" if kind == "exact" else f" [{kind}]"))
                if n is not None:
                    grand_inputs[inp] += n
                    grand_kinds[inp] = kind if grand_kinds.get(inp) != "base" else "base"
            print(f"  recipe {r['recipe_id']} (queue {r.get('queue')}, {fmt(tval)}s"
                  + ("" if tkind == "exact" else f" [{tkind}]") + "): "
                  + (", ".join(parts) if parts else "(no inputs)"))

    print(f"\nTOTALS across all {len(lv_items)} levels:")
    print(f"  blueprint shards: {total_shards:,} (exact)")
    print(f"  recipe time: {total_time:,.0f}s (sum of recipe times" + ("" if time_kind == "exact" else ", includes [base] formula defaults") + ")")
    for inp, n in sorted(grand_inputs.items(), key=lambda kv: -kv[1]):
        print(f"  {fmt(n)} {name_of(inp)}" + ("" if grand_kinds[inp] == "exact" else " [base]"))

    if not a.no_expand:
        # recursive expansion of produced inputs
        producers = {}
        ambiguous = set()
        for out, rs in rec_by_output.items():
            if len(rs) == 1: producers[out] = rs[0]
            else: ambiguous.add(out)
        def expand(iid, qty, depth, seen):
            """-> (leaf dict, kinds dict, notes)"""
            if depth > 10 or iid in seen or iid not in producers:
                return {iid: qty}, {}, []
            r = producers[iid]
            per = (r.get("outputs") or {}).get(iid) or 1
            leaves, kinds, notes = {}, {}, [f"{name_of(iid)} via {r['recipe_id']}"]
            for inp, v in (r.get("inputs") or {}).items():
                n, kind = resolve(v)
                if n is None: continue
                sub, sk, sn = expand(inp, qty * n / per, depth + 1, seen | {iid})
                for k, val in sub.items():
                    leaves[k] = leaves.get(k, 0) + val
                    if kind == "base" or sk.get(k) == "base": kinds[k] = "base"
                notes += sn
            return leaves, kinds, notes
        leaves, kinds, notes = defaultdict(float), {}, []
        for inp, n in list(grand_inputs.items()):
            sub, sk, sn = expand(inp, n, 0, set())
            for k, val in sub.items():
                leaves[k] += val
                if grand_kinds.get(inp) == "base" or sk.get(k) == "base": kinds[k] = "base"
            notes += sn
        if notes:
            print("\nRAW-MATERIAL EXPANSION (produced inputs expanded through their single producer recipe):")
            for note in sorted(set(notes)): print(f"  expands: {note}")
            for k, val in sorted(leaves.items(), key=lambda kv: -kv[1]):
                flag = "" if kinds.get(k) != "base" else " [base]"
                amb = "  [NOT expanded: multiple producer recipes]" if k in ambiguous else ""
                print(f"  {fmt(val)} {name_of(k)}{flag}{amb}")
    return 0

if __name__ == "__main__":
    sys.exit(main())
