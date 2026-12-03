# KM data insights — verified findings from the extracted Kingdom Maker data (49.11.0)

Generated 2026-12-03 (job km-data-insights-tonight) from `~/workspace/km-gamedata/extracted/`, read-only. Every number below was computed from the data in this run or cross-checked against tonight's earlier verified outputs (tools README, loot export, data.js audit + its level-true correction); each finding states its method in one line. Ranked by usefulness to a player or to the KM Companion app.

## Top findings

### 1. The true cost of maxing a champion — and how many champions there really are
- Method: summed `shardsRequired` over every level's blueprint reqs for all 203 records in `champions.json` via the `blueprints.json` map; cross-checked against the joined table and `tools/costs.py` (Kalathar: 3,600 by both pipelines).
- Only **107 of the 203 "champion" records are real, maxable champions** — they alone carry the full 25-level table. The other **96 records have only 4 levels each** (66 officer + 30 engineer role records; 27 explicitly npc/boss-tagged) and are NPC/specialist/template records, not collectable champions. Any roster count of "203 champions" is wrong for players.
- For the 107: blueprint shards to level 25 run **900–3,760, median 3,600**; maxing all 107 costs **354,880 shards** in total. Tier-5 champions are uniformly the most expensive at **3,760** each (13 records, no variance).
- Hero XP is separate from blueprint level: Kalathar's cumulative hero XP is **3,037,400 at level 25**, and hero levels run to **40**, where cumulative XP reaches **33,180,400** (method: `tools/costs.py hero-xp`, summed from the hero-level table). Level-25 power caps at **150,000** (median across the 107, independently recomputed by the viz verifier).
- Use: this is the exact dataset the v1.210 Champion Inventory already anchors on (Kalathar 300/3,600 shards, 55,500/3,037,400 XP verified there too) — the all-107 totals above are the missing "max everything" figure.

### 2. Store pack value cannot be judged from the game data — anyone claiming otherwise is guessing
- Method: field census over all 156 records in `store.json` plus the loot job's readable export (`joined/loot/store-offers-readable.csv`).
- Only **25 of 156** store records carry any price (`priceUSD` + platform SKUs), and those 25 are **bare price points with no recorded contents**. **117** are free gift-chest offers whose contents live in separate `lt.free*` loot tables, joinable by name only. **14** are noble family packs with full member records but **no price field at all**.
- Conclusion (fact, not speculation): no per-dollar value ranking of paid packs is derivable from the extraction. The honest KM Companion feature is a price/contents tracker that pairs these records with live store prices — see feature specs. Labelled OPEN: whether contents for the 25 priced SKUs exist server-side is not knowable from client data.

### 3. data.js trait errors that are real (after the level-true correction)
- Method: tonight's data.js audit (`km-datajs-audit.md` / `datajs-audit.json`) as corrected by the v1.202 level-true re-run appended to that audit — tier 2 must be compared against the `.1` records, not the level-less base templates. Corrected totals: **MATCH 336, MISMATCH 5, EMPTY 0**.
- Real errors the correction confirms: **Bellicose tier 4** — app says +5% DPS (Bolt) Damage, the game record (`etr.inn.char.belli.3`) says **12%**; **Formidable tiers 2–3 were blank in the app** while the game carries +5% troop HP (t2) and +5% HP / +5% damage (t3); **Cunning t6 and Wise t6** had swapped/wrong values (Wise Army Speed is 5%, not 6%); **Intrepid t4/t5** omit the game's fourth mod (Master-dungeon recovery, and at t5 a fifth: +20% dungeon travel speed).
- The 5 remaining mismatches are Fertile ×4 (by design — the game's `mod.etr.fertility` is the known fake "Conception Chance" number that nothing reads; the app correctly shows it unquantified) and Claustrophobic ×1 (a genuine fan-out difference).
- Whole line missing from the app: **Disingenuous** (game tiers 2–5, `etr.inn.char.disin*`) — the app instead carries a misspelled "Disingenious" in its Interaction list with no game counterpart under that spelling.

### 4. Crafting: one blueprint per item line, ever — plan shards accordingly
- Method: `tools/craftplan.py` over the aeq/beq/ee families and their `bp`/`up` records.
- Every equipment/banner/noble-gear line carries **exactly one blueprint — its level-1 unlock**; all later levels are recipe-only upgrades. So blueprint shards are a one-time gate per line, never a per-level cost (contrast champions, finding 1).
- Worked total (Fist Banner line, 4 levels, fully expanded): **14 shards once**, then **7,054 Banner XP, 1,320 Silver, 503 Human Banner Parts** [base values — rmod defaults before research/trait modifiers]. Medal chain example: 43 Uncommon Battle Honor expand to **195 Common Battle Honor** total (66 direct + 43×3) via the single medal recipe.
- Inputs produced by several recipes are flagged by the tool, never guessed — those are the only non-deterministic branches in the craft trees.

### 5. Endgame building costs are dominated by the last levels
- Method: `tools/costs.py building` (formula resolver; plain numbers EXACT, `formula:` values resolved to rmod defaults and labelled [base]).
- Academy (40 levels): cumulative base cost **≈1,103,851,790 stone**, of which the **final level alone is 246,169,400** — roughly 22% of the entire line in one level. Saving/ planning advice that spreads cost evenly across levels is wrong by an order of magnitude at the top end.

### 6. Loot is now fully quantified — 636,059 tables, zero unresolvable
- Method: `tools/lootexport.py` full export with 4 independent hand-checks (brute-force enumeration, raw-record read, independent breeding-semantics reimplementation, group-sum invariant) — all PASS.
- **636,059 of 641,373** loot tables resolved into **2,721,332 item rows** with exact per-item probabilities; **0** unresolvable distributions, **0** group-sum violations. The remaining **5,314 are empty placeholder records** carrying no drops (e.g. the `lt.ct.army.shards.*` line) — listed, not flattened into fake chances.
- The lt→lt graph is a DAG (0 cycles, 0 dangling refs, max depth 4), so every drop chance in the game is now a lookup, not a sample.

### 7. Research: level values are totals, and 105 of 343 nodes grant no stats
- Method: tonight's research analysis (`km-research-analysis.md`, from the `re` family: 2,082 records = 343 nodes × levels).
- A node's level-N record carries its **full bonus at that level** (it replaces, never adds to, level N−1); percentages stack **across different nodes** on the same stat, summed first, then applied once. **105 nodes are unlock-only** (no mod at all). Noble capacity: base 6, +18 from the four Noble Size nodes at max → **cap 24**. There is **no Mythical baby-quality research** (Impressive +100% / Exceptional +300% / Legendary +500% are the ceilings).

### 8. Mythical (tier-6) traits sit outside every roll table
- Method: `tools/xref.py` reference scan over ~800k prototype records.
- A Mythical trait record (e.g. `etr.inn.char.astut.5`) is referenced by **nothing except its own upgrade-token material** — no loot table points at it. Tier-6 traits are reachable only via the tome/token ladder, never by rolling. (Consistent with, and independent of, the earlier breeding-pool work.)

### 9. The definitive junk list — safe to ignore forever
- Method: classification in `data-map.json` (job km-data-map-tonight), counts summed in this run.
- **74 families, 886 records** are JUNK: 73 are noble appearance/portrait sprite-holder plumbing and tiny unreferenced sprite/currency holders, plus **`ea` — 372 records, 372/372 soft-deleted**, the legacy equipment family superseded by ee/beq. Across all 213 families, **3,634 records carry the del flag**. Full per-family list with counts and evidence: `~/workspace/km-gamedata/data-map.json` and `~/workspace/your_files/km-data-map.md`. The wiki's Junk Data section already reflects this split (140 real / 74 junk families).

## Open questions (labelled, not findings)
- Paid store pack contents/prices: not in client data (finding 2) — needs live store observation.
- Whether the "Suspiciously Good" 100% research nodes clamp at free or stack past it: the data cannot show the runtime clamp.
- Multi-recipe craft inputs: flagged branches in craftplan output; the cheapest path depends on which recipe a player has unlocked, which is account state, not game data.

## Feature specs (invited initiative)
1. **Max-Everything planner** (extends v1.210 Champion Inventory): add the all-107 totals from finding 1 (354,880 shards; per-champion XP to 25 and to 40) as a "max everything" summary row. Data already in `championCosts.js` form; no new extraction needed.
2. **Craft Planner sheet**: port `craftplan.py` semantics to a lazy wiki dataset from `crafting-recipes-resolved` (8,392 rows, already wiki-ready) — pick a target item + level, get the one-time shard gate plus the fully expanded raw-material list with [base] flags.
3. **Loot Lookup**: search any item → every table that drops it with exact `probability_pct` / `expected_count` from `joined/loot/*.csv` (2.72M rows; needs a per-item index build, not a raw dump into the app).
4. **Store tracker (honest version)**: list the 25 price points, 117 free chests (with cooldowns) and 14 noble packs from `store-offers-readable.csv`; leave value verdicts blank until live prices are observed — do not ship a "best value" ranking built on nothing.

## Joined tables — inventory and keep/drop
Wiki-ready datasets in `~/workspace/km-gamedata/joined/wiki-ready/` (manifest there has columns/row counts):
- champions-with-slots-abilities-blueprints (203 rows) — KEEP (note finding 1: label the 96 four-level records as NPC/specialist in display)
- blueprints-resolved (3,662) — KEEP
- buildings-with-prereqs-costs (1,834) — KEEP
- battle-equipment-with-blueprints (4,124) — KEEP
- crafting-recipes-resolved (8,392) — KEEP (feeds Craft Planner spec)
- mines-with-resource-output (57) — KEEP
- dungeons-with-biomes (177) — KEEP
- store-offers (156) — KEEP with finding-2 caveat displayed
- trait-pools-by-role-quality (129,064 rows) — DROP as a wiki table (already served by the Breeding Pools dataset)
- county-groups / city-templates-by-type / county-parcels / key-moments-map-pins — DROP as player tables (no fixed placement data exists in the extraction; not lookup tables)

**Wiki status: NOT added to kmtest in this run.** The Parrot6/km repo was not safely quiet: the build train's last commit (v1.212, trade data) landed 03:09 EST and its deploy ran to ~03:16 EST, under an hour before this run, with versions still moving all evening (v1.209–v1.212). Per the task's rule, the repo was left untouched; all 8 KEEP datasets sit in `joined/wiki-ready/` ready to add in the wiki's existing lazy-dataset pattern.

## Map stitch outcome
**Blocked — no map captured.** The 2026-12-02 QR session degraded: auth token expired 2026-12-03 00:57:55 UTC, the in-game auth provider errored (gwwweb, ref KAYeSPb7Tnif9D), and the only reachable player lands in the fresh-player tutorial, not Matthew's shard. The attempt stopped at the tutorial's first dialogue rather than change game state. Full notes: `~/workspace/km-gamedata/map-stitch-notes.md`. Retry needs a fresh QR login by Matthew; the ~197 MB asset cache is already downloaded, so a retry should be fast.
