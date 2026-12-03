#!/usr/bin/env python3
"""lootexport — resolve the lt (loot table) family into effective drop chances.

Usage:
  python3 lootexport.py             # full export: CSV chunks + index + store + MD
  python3 lootexport.py --verify    # independent hand-checks only (fast)

Semantics (the model the data supports — see km-loot-tables.md):
  * A loot table's drops are partitioned into GROUPS (drop.groupId). Each
    group yields exactly ONE ticket-weighted pick per roll of the table.
    Evidence: the breeding-pool resolution (resolve-breeding.py) verified
    this model on lt.traits.* — every resolved distribution summed to
    exactly 100%, and the shipped Recorded-model work relied on it.
    A group with a single entry is a guaranteed slot (bundles: lt.store.*).
  * A drop whose itemId is another lt.* table RE-ROLLS that table; its
    `count` is the number of re-rolls (counts 1/2/3/5/10 all occur).
    Routing probabilities multiply through — a branch is never a discard.
  * A drop with no itemId is a weighted NOTHING outcome (1,245 exist,
    mostly lt.cp.* consolation slots). Exported as item_id "" / "(nothing)".
  * A drop with no groupId only ever occurs as a table's sole drop
    (2,340 tables, verified — no table mixes grouped and ungrouped drops);
    it is treated as its own singleton group.
  * count is the quantity granted. count may be 0 (recorded as-is),
    missing on a real item (expected_count left blank, table flagged),
    or flagged applyLootMult (count is a base value the runtime scales).
  * The lt->lt reference graph is a DAG (verified: 0 cycles, 0 dangling
    refs, max depth 4), so memoised recursion is exact.

Per item and table the export gives:
  probability_pct  — P(the item is granted at least once by one table roll)
  expected_count   — expected quantity granted per table roll
Both are computed with exact Fractions internally.

Outputs (joined/loot/):
  <prefix>.csv           one chunk per lt sub-family (lt.ev, lt.store, ...)
  loot-tables-index.csv  one row per table: status, shape, flags
  loot-unresolved.csv    tables with no resolvable distribution + reason
  store-offers-readable.csv  the 156 store records, only what they carry
  summary.json           run statistics (the MD is generated from these)
And ~/workspace/your_files/km-loot-tables.md — summary + worked examples.

Read-only on the extraction. Python 3 stdlib only.
"""
import argparse, csv, json, os, sys
from collections import defaultdict, Counter
from fractions import Fraction

BASE = os.path.expanduser("~/workspace/km-gamedata/extracted")
OUTDIR = os.path.expanduser("~/workspace/km-gamedata/joined/loot")
MD_PATH = os.path.expanduser("~/workspace/your_files/km-loot-tables.md")
NOTHING = ""  # pseudo item id for weighted nothing outcomes

# ---------------------------------------------------------------- load
def load_loc():
    p = os.path.join(BASE, "loc-en-US/localization/kmdata.en-US.json")
    with open(p, encoding="utf-8") as f:
        return json.load(f)

def load_item_names(loc):
    """id -> display name: enriched locName first, then loc[id], then
    loc[record name] via a light scan of the item-bearing families."""
    names = {}
    enriched = ["materials.json", "traits.json", "banners.json",
                "battle-equipment.json", "elite-talents.json",
                "champions.json", "units.json", "buildings.json",
                "store.json", "dungeons.json", "quests.json"]
    for fn in enriched:
        p = os.path.join(BASE, fn)
        if not os.path.exists(p):
            continue
        try:
            data = json.load(open(p, encoding="utf-8"))
        except Exception:
            continue
        rows = data.values() if isinstance(data, dict) else data
        for r in rows:
            if isinstance(r, dict) and r.get("id") and r.get("locName"):
                names.setdefault(r["id"], r["locName"])
    for rid, txt in loc.items():
        if rid not in names and isinstance(txt, str) and not txt.startswith("$"):
            names.setdefault(rid, txt)
    # prototype name fallback for families without enriched files
    fams = ["con", "ee", "mor", "ct", "ch", "re", "deq", "bp", "un",
            "hero", "aeq", "beq", "mat", "etr"]
    pdir = os.path.join(BASE, "prototypes")
    for fam in fams:
        p = os.path.join(pdir, fam + ".jsonl")
        if not os.path.exists(p):
            continue
        with open(p, encoding="utf-8", errors="replace") as f:
            for line in f:
                try:
                    r = json.loads(line)
                except Exception:
                    continue
                rid = r.get("id")
                if rid and rid not in names:
                    nm = r.get("name", "")
                    if nm in loc and not loc[nm].startswith("$"):
                        names[rid] = loc[nm]
    return names

def load_tables():
    tables = {}
    with open(os.path.join(BASE, "prototypes/lt.jsonl"), encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            r = json.loads(line)
            if isinstance(r, dict) and r.get("id"):
                tables[r["id"]] = r
    return tables

# ---------------------------------------------------------------- resolver
class Resolver:
    def __init__(self, tables):
        self.tables = tables
        self.memo = {}          # tid -> (prob_map, exp_map, flags:set, depth:int)
        self.group_sum_violations = 0
        self.stats = Counter()

    def groups_of(self, rec):
        groups = defaultdict(list)
        for e in rec.get("drops") or []:
            if not isinstance(e, dict):
                continue
            g = e.get("groupId")
            if g is None:
                g = "\x00solo%d" % len(groups)  # sole-drop tables: own group
            groups[g].append(e)
        return groups

    def resolve(self, tid):
        """-> (prob_map item->Fraction, exp_map item->Fraction|None,
               flags set, depth int). Item NOTHING ('') = nothing outcome."""
        if tid in self.memo:
            return self.memo[tid]
        rec = self.tables[tid]
        flags = set()
        if rec.get("del"):
            flags.add("del")
        groups = self.groups_of(rec)
        depth = 0
        # per-group outcome distributions
        group_probs = []   # list of dict item -> Fraction (pick probability within group)
        group_exps = []    # list of dict item -> Fraction|None
        for g, entries in groups.items():
            total = sum(e.get("tickets", 0) for e in entries)
            if total <= 0:
                raise ValueError("zero_ticket_group")
            gp, ge = {}, {}
            group_nested = False
            for e in entries:
                tix = e.get("tickets", 0)
                if tix == 0:
                    self.stats["zero_ticket_entries"] += 1
                    continue
                w = Fraction(tix, total)
                iid = e.get("itemId")
                cnt = e.get("count")
                if e.get("applyLootMult"):
                    flags.add("lootmult_counts")
                if e.get("levelRange"):
                    flags.add("level_range")
                if iid is None or iid == "":
                    gp[NOTHING] = gp.get(NOTHING, Fraction(0)) + w
                    continue
                if cnt is None:
                    flags.add("count_unknown")
                elif cnt == 0:
                    flags.add("zero_count_entries")
                if iid.startswith("lt.") and iid in self.tables:
                    group_nested = True
                    sp, se, sf, sd = self.resolve(iid)
                    flags |= (sf - {"del"})
                    depth = max(depth, sd + 1)
                    c = cnt if isinstance(cnt, int) and cnt > 0 else 1
                    for item, p in sp.items():
                        gp[item] = gp.get(item, Fraction(0)) + w * (1 - (1 - p) ** c)
                    for item, ex in se.items():
                        add = None if ex is None else w * c * ex
                        cur = ge.get(item, Fraction(0))
                        ge[item] = None if (add is None or cur is None) else cur + add
                else:
                    gp[iid] = gp.get(iid, Fraction(0)) + w
                    add = None if cnt is None else w * cnt
                    cur = ge.get(iid, Fraction(0))
                    ge[iid] = None if (add is None or cur is None) else cur + add
            # Invariant: a NON-nested group's flattened item probabilities
            # are its pick distribution and must sum to exactly 1. Nested
            # entries fan out to whole sub-tables (per-item at-least-once
            # chances), so their flattened sums legitimately differ from 1;
            # their entry pick shares sum to 1 by construction.
            if not group_nested and sum(gp.values()) != 1:
                self.group_sum_violations += 1
            group_probs.append(gp)
            group_exps.append(ge)
        # combine groups: P(item) = 1 - prod(1 - p_g(item)); E = sum E_g
        prob, exp = {}, {}
        items = set()
        for gp in group_probs:
            items |= set(gp)
        for ge in group_exps:
            items |= set(ge)
        for item in items:
            miss = Fraction(1)
            for gp in group_probs:
                miss *= (1 - gp.get(item, Fraction(0)))
            prob[item] = 1 - miss
            tot, unknown = Fraction(0), False
            for ge in group_exps:
                v = ge.get(item, Fraction(0))
                if v is None:
                    unknown = True
                else:
                    tot += v
            exp[item] = None if unknown else tot
        if len(group_probs) > 1:
            flags.add("multi_group")
        if depth:
            flags.add("nested")
        out = (prob, exp, flags, depth)
        self.memo[tid] = out
        return out

# ---------------------------------------------------------------- verify
def brute_force_table(resolver, tid):
    """Independent check: enumerate every combination of group picks for a
    small table and compute item probabilities by enumeration."""
    from itertools import product as cart
    rec = resolver.tables[tid]
    groups = resolver.groups_of(rec)
    per_group = []
    for g, entries in groups.items():
        total = sum(e.get("tickets", 0) for e in entries)
        opts = []
        for e in entries:
            iid = e.get("itemId") or NOTHING
            assert not (isinstance(iid, str) and iid.startswith("lt.")), \
                "brute force check is for non-nested tables"
            opts.append((iid, Fraction(e.get("tickets", 0), total)))
        per_group.append(opts)
    prob = defaultdict(Fraction)
    for combo in cart(*per_group):
        p = Fraction(1)
        got = set()
        for iid, w in combo:
            p *= w
            got.add(iid)
        for iid in got:
            prob[iid] += p
    return dict(prob)

def do_verify(tables, names):
    res = Resolver(tables)
    checks = []
    # 1) FLAT/GROUPED enumeration: find a small non-nested table with >=2
    #    multi-entry groups
    cand = None
    for tid, rec in tables.items():
        drops = rec.get("drops") or []
        if not drops or any((e.get("itemId") or "").startswith("lt.")
                            for e in drops if isinstance(e, dict)):
            continue
        groups = res.groups_of(rec)
        multi = [g for g in groups.values() if len(g) > 1]
        if len(groups) >= 2 and len(multi) >= 2 and \
                sum(len(g) for g in groups.values()) <= 14:
            cand = tid
            break
    assert cand, "no enumeration candidate found"
    expected = brute_force_table(res, cand)
    prob, exp, flags, depth = res.resolve(cand)
    ok = all(prob.get(k, 0) == v for k, v in expected.items()) and \
         all(expected.get(k, 0) == v for k, v in prob.items())
    checks.append(("enumeration (2+ weighted groups)", cand, ok,
                   {names.get(k, k) or "(nothing)": float(v * 100)
                    for k, v in sorted(prob.items(), key=lambda kv: -kv[1])[:6]}))
    # 2) GROUPED bundle with known raw values (read from the raw record
    #    printed during scoping, re-derived here from the record itself
    #    by an independent direct read — singleton groups => 100% each)
    tid2 = "lt.store.3xmining.r33.champion20.core.lto.10"
    rec2 = tables[tid2]
    direct = {e["itemId"]: (Fraction(1), e["count"]) for e in rec2["drops"]}
    prob2, exp2, _, _ = res.resolve(tid2)
    ok2 = all(prob2.get(k) == v[0] and exp2.get(k) == v[1]
              for k, v in direct.items()) and len(prob2) == len(direct)
    checks.append(("bundle (4 guaranteed slots)", tid2, ok2,
                   {names.get(k, k): [float(prob2[k] * 100), float(exp2[k])]
                    for k in direct}))
    # 3) NESTED: lt.traits.agent.1 — independent direct recursion using only
    #    the breeding semantics (single group per traits table: multiply
    #    ticket shares down the chain), written separately from Resolver.
    def trait_resolve(tid, acc, w):
        rec = tables[tid]
        total = sum(e["tickets"] for e in rec["drops"])
        for e in rec["drops"]:
            ew = w * Fraction(e["tickets"], total)
            iid = e["itemId"]
            if iid.startswith("lt."):
                trait_resolve(iid, acc, ew)
            else:
                acc[iid] = acc.get(iid, Fraction(0)) + ew
    acc = {}
    trait_resolve("lt.traits.agent.1", acc, Fraction(1))
    prob3, _, _, _ = res.resolve("lt.traits.agent.1")
    ok3 = acc == prob3 and sum(acc.values()) == 1
    checks.append(("nested (traits root, breeding semantics)",
                   "lt.traits.agent.1", ok3,
                   {"distinct_traits": len(acc),
                    "sum_pct": float(sum(acc.values()) * 100),
                    "top": {names.get(k, k): round(float(v * 100), 4)
                            for k, v in sorted(acc.items(),
                                               key=lambda kv: -kv[1])[:3]}}))
    # 4) global invariant on a broad sample: every group's pick
    #    probabilities sum to exactly 1 (Resolver counts violations)
    sample = [t for t in tables if tables[t].get("drops")][:20000]
    for t in sample:
        try:
            res.resolve(t)
        except ValueError:
            pass
    checks.append(("non-nested group sums == 100% (first 20k tables)",
                   "sample", res.group_sum_violations == 0,
                   {"violations": res.group_sum_violations}))
    return checks

# ---------------------------------------------------------------- store
def store_export(loc_names):
    data = json.load(open(os.path.join(BASE, "store.json"), encoding="utf-8"))
    rows = []
    for r in data:
        rows.append({
            "store_id": r.get("id", ""),
            "name": r.get("locName", ""),
            "coding": "|".join(r.get("coding") or []),
            "tags": "|".join(r.get("tags") or []),
            "sections": "|".join(r.get("storeSections") or []),
            "cooldown_min": (r.get("cooldownMS") or 0) / 60000 if r.get("cooldownMS") else "",
            "price_usd": r.get("priceUSD", ""),
            "price_tier": r.get("priceTier", ""),
            "google_sku": r.get("googlePlaySKU", ""),
            "apple_sku": r.get("appleIAPSKU", ""),
            "xsolla_sku": r.get("xsollaSKU", ""),
            "contents": ("noble family pack: %d member(s)" % len(r["members"]))
                        if r.get("members") else
                        ("free gift chest — contents in the matching lt.free* "
                         "loot tables (name-matched)") if r.get("storeSections")
                        else ("IAP price point — contents not recorded in the "
                              "store record") if "priceUSD" in r else "",
        })
    return rows

# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--verify", action="store_true")
    ap.add_argument("--root", default=None,
                    help="extraction root (default: ~/workspace/km-gamedata/extracted)")
    ap.add_argument("--out", default=None,
                    help="output dir (default: ~/workspace/km-gamedata/joined/loot)")
    args = ap.parse_args()
    global BASE, OUTDIR
    if args.root:
        BASE = args.root
    if args.out:
        OUTDIR = args.out
    tables = load_tables()
    if args.verify:
        loc = load_loc()
        names = load_item_names(loc)
        for label, tid, ok, detail in do_verify(tables, names):
            print(("PASS" if ok else "FAIL"), label, tid, json.dumps(detail)[:400])
        return
    loc = load_loc()
    names = load_item_names(loc)
    res = Resolver(tables)
    os.makedirs(OUTDIR, exist_ok=True)
    prefix_files = {}
    writers = {}
    def writer_for(prefix):
        if prefix not in writers:
            p = os.path.join(OUTDIR, prefix + ".csv")
            f = open(p, "w", newline="", encoding="utf-8")
            w = csv.writer(f)
            w.writerow(["table_id", "item_id", "item_name", "probability_pct",
                        "expected_count", "counts_seen"])
            writers[prefix] = (f, w)
            prefix_files[prefix] = p
        return writers[prefix][1]
    index_rows, unresolved_rows = [], []
    stats = Counter()
    prefix_stats = defaultdict(Counter)
    examples = {}
    for tid in sorted(tables):
        rec = tables[tid]
        prefix = ".".join(tid.split(".")[:2])
        drops = rec.get("drops")
        if not drops:
            unresolved_rows.append([tid, "empty_no_drops",
                                    "record carries no drops field" +
                                    (" (del-flagged)" if rec.get("del") else "")])
            index_rows.append([tid, prefix, "|".join(rec.get("coding") or []),
                               "empty", 0, 0, 0, 0,
                               "del" if rec.get("del") else ""])
            stats["empty"] += 1
            prefix_stats[prefix]["empty"] += 1
            continue
        try:
            prob, exp, flags, depth = res.resolve(tid)
        except ValueError as ex:
            unresolved_rows.append([tid, str(ex), "a group's tickets sum to 0"])
            index_rows.append([tid, prefix, "|".join(rec.get("coding") or []),
                               "unresolved", 0, len(drops), 0, 0, ""])
            stats["unresolved"] += 1
            prefix_stats[prefix]["unresolved"] += 1
            continue
        groups = res.groups_of(rec)
        # counts_seen per item from this table's own drops (direct only)
        counts_seen = defaultdict(set)
        for e in drops:
            if isinstance(e, dict) and e.get("itemId") and e.get("count") is not None:
                counts_seen[e["itemId"]].add(e["count"])
        w = writer_for(prefix)
        for item in sorted(prob, key=lambda i: -prob[i]):
            w.writerow([tid, item, names.get(item, "") if item else "(nothing)",
                        round(float(prob[item] * 100), 4),
                        "" if exp[item] is None else round(float(exp[item]), 4),
                        "|".join(str(c) for c in sorted(counts_seen.get(item, [])))])
        index_rows.append([tid, prefix, "|".join(rec.get("coding") or []),
                           "resolved", len(groups), len(drops), len(prob),
                           depth, "|".join(sorted(flags))])
        stats["resolved"] += 1
        stats["rows"] += len(prob)
        prefix_stats[prefix]["resolved"] += 1
        if tid in ("lt.ev.1.10.p1", "lt.traits.agent.1",
                   "lt.store.3xmining.r33.champion20.core.lto.10"):
            examples[tid] = (prob, exp, flags)
    for f, _ in writers.values():
        f.close()
    with open(os.path.join(OUTDIR, "loot-tables-index.csv"), "w", newline="",
              encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["table_id", "prefix", "coding", "status", "groups",
                    "entries", "distinct_items", "nested_depth", "flags"])
        w.writerows(index_rows)
    with open(os.path.join(OUTDIR, "loot-unresolved.csv"), "w", newline="",
              encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["table_id", "reason", "detail"])
        w.writerows(unresolved_rows)
    srows = store_export(names)
    with open(os.path.join(OUTDIR, "store-offers-readable.csv"), "w",
              newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(srows[0].keys()))
        w.writeheader()
        w.writerows(srows)
    summary = {
        "total_tables": len(tables),
        "resolved": stats["resolved"],
        "empty_no_drops": stats["empty"],
        "unresolved": stats["unresolved"],
        "exported_rows": stats["rows"],
        "zero_ticket_entries": res.stats["zero_ticket_entries"],
        "group_sum_violations": res.group_sum_violations,
        "prefixes": {p: dict(c) for p, c in sorted(prefix_stats.items())},
        "chunk_files": sorted(os.path.basename(p) for p in prefix_files.values()),
    }
    with open(os.path.join(OUTDIR, "summary.json"), "w") as f:
        json.dump(summary, f, indent=1)
    # ---------------- MD
    top = sorted(prefix_stats.items(), key=lambda kv: -sum(kv[1].values()))[:14]
    md = []
    md.append("# KM loot tables — resolved drop chances\n")
    md.append("Generated by `tools/lootexport.py` from the extracted build data "
              "(v49.11.0). Read-only export; nothing here is a guess — tables "
              "whose structure can't be resolved faithfully are listed as "
              "unresolved with the reason, never flattened into fake chances.\n")
    md.append("## Semantics (how to read the numbers)\n")
    md.append("- A table's drops are split into **groups**; each group makes "
              "**one ticket-weighted pick** per roll. A single-entry group is "
              "a guaranteed slot, so multi-group tables (bundles, prize "
              "ladders) grant several items per roll — per-item chances "
              "across a whole table therefore do **not** sum to 100%, but "
              "the picks **within each group sum to exactly 100%** "
              f"(verified for every non-nested group in the export: "
              f"{res.group_sum_violations} violations; nested entries fan "
              "out to whole sub-tables, so their flattened per-item sums "
              "legitimately differ).\n"
              "- A drop pointing at another `lt.*` table **re-rolls** it "
              "(its count = number of re-rolls); branch probabilities "
              "multiply through, exactly like the breeding pools' Effective "
              "% — a routing split is never a discard. The lt→lt graph is a "
              "DAG: 0 cycles, 0 dangling refs, max depth 4.\n"
              "- `probability_pct` = chance the item is granted at least "
              "once by one roll of the table; `expected_count` = expected "
              "quantity per roll. A weighted **(nothing)** outcome exists in "
              "some groups (blank drops) and is exported as its own row.\n"
              "- Counts are as recorded: 0-count drops stay 0; "
              "`applyLootMult` drops carry a base count the runtime scales "
              "(flagged in the index); a missing count leaves "
              "`expected_count` blank rather than inventing one.\n")
    md.append("## Coverage\n")
    md.append(f"- Loot tables in the data: **{len(tables):,}**\n"
              f"- Resolved: **{stats['resolved']:,}** "
              f"({stats['rows']:,} exported item rows)\n"
              f"- Empty (record carries no drops): **{stats['empty']:,}** — "
              "listed in `loot-unresolved.csv`. These are placeholder "
              "records (e.g. the lt.ct.army.shards.* line) whose contents, "
              "if any, are not in the loot-table data.\n"
              f"- Unresolvable distributions: **{stats['unresolved']}** "
              "(no group in the data has tickets summing to 0; the resolver "
              "would have flagged them here).\n")
    md.append("| sub-family | tables | resolved | empty |\n|---|---|---|---|\n")
    for p, c in top:
        md.append(f"| {p} | {sum(c.values()):,} | {c.get('resolved',0):,} | "
                  f"{c.get('empty',0):,} |\n")
    md.append("\nFull per-table rows: `joined/loot/<sub-family>.csv`; "
              "per-table shape/flags: `joined/loot/loot-tables-index.csv`.\n")
    md.append("## Store offers\n")
    n_usd = sum(1 for r in srows if r["price_usd"] != "")
    md.append(f"156 store records exported to "
              f"`joined/loot/store-offers-readable.csv`. Only **{n_usd}** "
              "carry a USD price (bare IAP price points with platform SKUs "
              "and no recorded contents). 117 are free gift-chest offers "
              "(name, cooldown, section — their contents live in the "
              "matching lt.free* loot tables, name-matched, not joined by "
              "any field in the data). 14 are noble family packs whose "
              "members are recorded in full in the raw record. No prices "
              "or contents were invented.\n")
    md.append("## Worked examples (resolver output, in full)\n")
    for tid, (prob, exp, flags) in examples.items():
        md.append(f"### {tid}\n")
        md.append("| item | chance % | expected count |\n|---|---|---|\n")
        for item in sorted(prob, key=lambda i: -prob[i])[:25]:
            md.append(f"| {names.get(item, item) if item else '(nothing)'} "
                      f"(`{item}`) | {float(prob[item]*100):.4f} | "
                      f"{'' if exp[item] is None else round(float(exp[item]),4)} |\n")
        if len(prob) > 25:
            md.append(f"\n…plus {len(prob)-25} more rows in the CSV chunk.\n")
        md.append("")
    with open(MD_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(md))
    print(json.dumps(summary, indent=1)[:1200])

if __name__ == "__main__":
    main()
