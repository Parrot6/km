#!/usr/bin/env python3
"""gamediff — snapshot diff between two Kingdom Maker extraction roots.

Usage:
  python3 gamediff.py <rootA> <rootB> [--family FAM] [--max-changed N]

Compares prototypes/*.jsonl in both roots by record id and reports, per
family: added / removed / changed ids, with a field-level diff for changed
records. Read-only on both roots. Python 3 stdlib only.
"""
import argparse, json, os, sys

def load_family(path):
    out = {}
    if not os.path.exists(path): return out
    with open(path, encoding="utf-8", errors="replace") as f:
        for line in f:
            line = line.strip()
            if not line: continue
            try: rec = json.loads(line)
            except json.JSONDecodeError: continue
            if isinstance(rec, dict) and rec.get("id"): out[rec["id"]] = rec
    return out

def field_diff(a, b, prefix=""):
    diffs = []
    keys = sorted(set(a) | set(b))
    for k in keys:
        va, vb = a.get(k, "<absent>"), b.get(k, "<absent>")
        if isinstance(va, dict) and isinstance(vb, dict):
            diffs += field_diff(va, vb, prefix + k + ".")
        elif va != vb:
            diffs.append(f"{prefix}{k}: {json.dumps(va, ensure_ascii=False)[:120]} -> {json.dumps(vb, ensure_ascii=False)[:120]}")
    return diffs

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("root_a"); ap.add_argument("root_b")
    ap.add_argument("--family", default=None)
    ap.add_argument("--max-changed", type=int, default=20)
    a = ap.parse_args()
    def fams(root):
        d = os.path.join(root, "prototypes")
        return sorted(f[:-6] for f in os.listdir(d) if f.endswith(".jsonl") and not f.startswith("_"))
    allf = sorted(set(fams(a.root_a)) | set(fams(a.root_b)))
    if a.family: allf = [f for f in allf if f == a.family]
    tot = [0, 0, 0]
    for fam in allf:
        A = load_family(os.path.join(a.root_a, "prototypes", fam + ".jsonl"))
        B = load_family(os.path.join(a.root_b, "prototypes", fam + ".jsonl"))
        added = sorted(set(B) - set(A)); removed = sorted(set(A) - set(B))
        changed = [rid for rid in sorted(set(A) & set(B)) if A[rid] != B[rid]]
        if not (added or removed or changed): continue
        tot[0] += len(added); tot[1] += len(removed); tot[2] += len(changed)
        print(f"\n## {fam}: +{len(added)} added, -{len(removed)} removed, ~{len(changed)} changed")
        for rid in added: print(f"  + {rid}")
        for rid in removed: print(f"  - {rid}")
        for rid in changed[:a.max_changed]:
            print(f"  ~ {rid}")
            for d in field_diff(A[rid], B[rid]): print(f"      {d}")
        if len(changed) > a.max_changed: print(f"      ... and {len(changed)-a.max_changed} more changed")
    print(f"\nTOTAL: +{tot[0]} added, -{tot[1]} removed, ~{tot[2]} changed across {len(allf)} families")
    return 0

if __name__ == "__main__":
    sys.exit(main())
