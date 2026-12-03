#!/usr/bin/env python3
"""xref — cross-reference lookup over the extracted Kingdom Maker prototypes.

Usage:
  python3 xref.py <id-or-name-fragment> [--root DIR] [--limit N]

Prints the matching record(s), everything each record references (outbound,
display names resolved from the en-US loc table), and everything that
references it (inbound). Read-only. Python 3 stdlib only.

The full prototype set is ~800k records; the first scan builds an id index
and an inbound map in memory (takes under a minute on this data).
"""
import argparse, json, os, sys
from collections import defaultdict

DEFAULT_ROOT = os.path.expanduser("~/workspace/km-gamedata/extracted")

def load_loc(root):
    p = os.path.join(root, "loc-en-US/localization/kmdata.en-US.json")
    try:
        with open(p, encoding="utf-8") as f: return json.load(f)
    except OSError:
        return {}

def display(loc, rid, rec=None):
    if rec and rec.get("locName"): return rec["locName"]
    for key in (rid, (rec or {}).get("name", "")):
        if key and key in loc and not loc[key].startswith("$"):
            return loc[key]
    return ""

def iter_records(root):
    pdir = os.path.join(root, "prototypes")
    for fn in sorted(os.listdir(pdir)):
        if not fn.endswith(".jsonl") or fn.startswith("_") or fn.startswith("__"):
            continue
        fam = fn[:-6]
        with open(os.path.join(pdir, fn), encoding="utf-8", errors="replace") as f:
            for line in f:
                line = line.strip()
                if not line: continue
                try: rec = json.loads(line)
                except json.JSONDecodeError: continue
                if isinstance(rec, dict) and rec.get("id"):
                    yield fam, rec

def collect_refs(value, idset, out):
    if isinstance(value, str):
        if value in idset: out.add(value)
    elif isinstance(value, dict):
        for k, v in value.items():
            if isinstance(k, str) and k in idset: out.add(k)
            collect_refs(v, idset, out)
    elif isinstance(value, list):
        for v in value: collect_refs(v, idset, out)

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("query")
    ap.add_argument("--root", default=DEFAULT_ROOT)
    ap.add_argument("--limit", type=int, default=5)
    a = ap.parse_args()
    loc = load_loc(a.root)
    print("Scanning prototypes (building id + reference index)...", file=sys.stderr)
    records, idset = {}, set()
    rows = []
    for fam, rec in iter_records(a.root):
        rows.append((fam, rec)); idset.add(rec["id"])
        records.setdefault(rec["id"], (fam, rec))
    q = a.query.lower()
    hits = [rid for rid in idset if q == rid.lower() or q in rid.lower()
            or q in display(loc, rid, records[rid][1]).lower()]
    hits.sort(key=lambda r: (r.lower() != q, r))
    if not hits:
        print(f"No record id or display name matches {a.query!r}."); return 1
    wanted = set(hits[:a.limit])
    outbound, inbound = {}, defaultdict(list)
    for fam, rec in rows:
        refs = set(); collect_refs(rec, idset, refs); refs.discard(rec["id"])
        if rec["id"] in wanted: outbound.setdefault(rec["id"], set()).update(refs)
        for r in refs:
            if r in wanted: inbound[r].append((fam, rec["id"]))
    for rid in hits[:a.limit]:
        fam, rec = records[rid]
        name = display(loc, rid, rec)
        print(f"\n=== {rid}  [{fam}]" + (f"  — {name}" if name else ""))
        print(json.dumps(rec, indent=1, ensure_ascii=False)[:3000])
        outs = sorted(outbound.get(rid, []))
        print(f"-- references ({len(outs)}):")
        for r in outs:
            n = display(loc, r, records.get(r, (None, {}))[1])
            print(f"   -> {r}" + (f"  ({n})" if n else ""))
        ins = sorted(inbound.get(rid, []))
        print(f"-- referenced by ({len(ins)}):")
        for f2, r2 in ins[:50]:
            n = display(loc, r2, records.get(r2, (None, {}))[1])
            print(f"   <- {r2} [{f2}]" + (f"  ({n})" if n else ""))
        if len(ins) > 50: print(f"   ... and {len(ins)-50} more")
    if len(hits) > a.limit:
        print(f"\n({len(hits)-a.limit} further matches not shown; refine the query or raise --limit)")
    return 0

if __name__ == "__main__":
    sys.exit(main())
