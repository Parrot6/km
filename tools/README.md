# KM game-data tools

Offline tools over the extracted Kingdom Maker build data
(`~/workspace/km-gamedata/extracted/`, data version 49.11.0). Python 3
stdlib only, read-only on the extraction. Built 2026-12-03
(job km-data-tools-tonight); committed into the KM repo under `tools/`
at Matthew's order (2026-12-03). This folder is excluded from the site
deploy (same treatment as `screenshot-tests/`).

Pointing the tools at the data: most take `--root <extraction dir>`
(default `~/workspace/km-gamedata/extracted`; `craftplan.py` defaults to
the `~/workspace/km-gamedata` parent, `lootexport.py` also takes
`--out <dir>`). `resolve-breeding.py` reads the extraction from
`$KM_EXTRACTED_DIR` and writes its outputs to `$KM_OUT_DIR` (defaults:
`~/workspace/km-gamedata/extracted` and `~/workspace/your_files`). The 01:00 data map was present
(`~/workspace/km-gamedata/data-map.json`, `~/workspace/your_files/km-data-map.md`,
joined tables in `~/workspace/km-gamedata/joined/`), so no fallback was needed;
tools target the PLAYER-RELEVANT / SUPPORT families from that map's triage.

## 1. xref.py — cross-reference lookup

Given any record id or name fragment, prints the record, everything it
references, and everything that references it, with en-US display names.

    python3 xref.py etr.inn.char.astut.5
    python3 xref.py bp.hero.elf.eng.t04.treb.sp1.1
    python3 xref.py hero.elf.eng.t04.treb.sp1        # champion id (fragment match)
    python3 xref.py astute --limit 10

Real output excerpt (etr.inn.char.astut.5):

    === etr.inn.char.astut.5  [etr]  — Mythical Astute 1
    -- references (6):
       -> etr.inn.char.astut  (Astute)
       -> mat.etr.inn.char.astut  (Astute Mythical Token)
       -> mod.nob.dung.payout  (Dungeon Payout)  ... (+ dung.speed, trade.dur, trade.payout)
    -- referenced by (1):
       <- mat.etr.inn.char.astut [mat]  (Astute Mythical Token)

Full scan of ~800k prototype records takes ~35 s. **Revealed immediately:**
the Mythical trait record is referenced by *nothing* except its own upgrade
token material — no loot table points at `etr.inn.char.astut.5` directly,
independent confirmation that tier-6 traits sit outside the roll tables.
Also: every champion blueprint level (`bp.…sp1.1` through `.25`) carries
`unlocksId` pointing at the same level-1 hero record (`hero.…sp1.1`); only
`shardsRequired` varies per level.

## 2. gamediff.py — snapshot diff

    python3 gamediff.py <extractionRootA> <extractionRootB> [--family bp]

Per family: added / removed / changed record ids, with field-level diffs for
changed records. Smoke test (real extraction copied to /tmp, three edits
planted in the copy only — the real extraction was never touched):

    ## bp: +1 added, -1 removed, ~1 changed
      + bp.test.planted.1
      - bp.aeq.ban.hum.t03.lava.1
      ~ bp.aeq.ban.hum.t01.1
          shardsRequired: 14 -> 999
    TOTAL: +1 added, -1 removed, ~1 changed across 2 families

All three planted edits (one add, one delete, one single-field change) were
isolated exactly, and the untouched `etr` family reported zero differences.
**Revealed immediately:** a full-family comparison is cheap enough to run on
every future extraction — any silent balance change in a new build will show
up as a named field diff, not a haystack.

## 3. costs.py — formula resolver

    python3 costs.py champion kalathar     # blueprint shards per level (EXACT)
    python3 costs.py hero-xp kalathar      # hero XP per level (EXACT)
    python3 costs.py building bld.acad     # per-level + cumulative build costs

Exact vs estimated, stated in the tool itself: plain numbers are EXACT;
`formula:ceil(rmod(source,'buildcost',290))`-style values resolve to the
rmod/mod **default argument** and are labelled `[base]` — the shipped base
value before runtime modifiers (research/traits/events), not a guarantee of
the in-game charged amount. `goldFormula` quantity/pow expressions are
reported unresolvable rather than guessed.

Real output excerpts:

    Champion: Kalathar Duskweaver — TOTAL shards to max (level 25): 3,600
    Hero XP:  Kalathar — Level 25 cumulative 3,037,400 XP (levels run to 40)
    Building: bld.acad (Academy, 40 levels) CUMULATIVE: stone: 1,103,851,790 [base]

**Revealed immediately:** the Academy line's cumulative base cost is
~1.1 **billion** stone, and its final level alone is 246,169,400 stone —
endgame building costs are dominated by the last few levels. Cross-check:
costs.py's 3,600-shard total for Kalathar exactly matches the independent
joined table (`champions-with-slots-abilities-blueprints.total_shards_to_max`),
validating both pipelines against each other.

## 4. craftplan.py — equipment/banner crafting planner (added 2026-12-03, viz+tools job)

    python3 craftplan.py "Fist Banner"     # banner line (aeq)
    python3 craftplan.py beq.t01.arm.lit1  # battle equipment line (beq)
    python3 craftplan.py <fragment>        # noble gear lines (ee) work too

For every level of an item line: the blueprint and its shard cost (EXACT),
the craft/upgrade recipe with inputs resolved (plain = EXACT, formula =
[base] rmod default), and a recursive raw-material expansion — any input
produced by exactly one recipe is expanded through it (inputs produced by
several recipes are flagged, never guessed). Verified design fact the tool
surfaces: every aeq/beq/ee line carries exactly ONE blueprint (its level-1
unlock); later levels upgrade recipe-only.

Real output excerpts:

    Fist Banner (aeq.ban.hum.t01) — 4 levels
    Level 1 — aeq.ban.hum.t01.1  [blueprint bp.aeq.ban.hum.t01.1: 14x Fist Banner shards]
      recipe up.aeq.ban.hum.t01.1 (queue instantcraft, 0s): 23 Human Banner Parts [base], 321 Banner XP [base], 60 Silver [base]
    TOTALS: 7,054 Banner XP [base] · 1,320 Silver [base] · 503 Human Banner Parts [base]

    Light Armor (beq.t01.arm.lit1): RAW-MATERIAL EXPANSION —
      expands: Uncommon Battle Honor via up.mat.mdl.trp.xp.2
      195 Common Battle Honor total (66 direct + 43 Uncommon x 3)

## 5. questref.py — dungeon & quest reference (added 2026-12-03, viz+tools job)

    python3 questref.py dungeon dun.config.saga
    python3 questref.py quest q.ally.prest
    python3 questref.py quest q.ev.1        # event quest: steps carry eventPoints

Dungeons: per level — biome, wave count, player/elite rewards summed
across waves (records' own values, EXACT), leader/noble filters. Quests:
walks top → list → steps with objective id + trigger (most objectives have
no loc name — the tool says so by showing the id), units, rewards, event
points, hidden flags.

Real output excerpts:

    Dungeon line: dun.config.saga — 40 levels
      L1  tier 1 biome forest waves 8 maxElites 1
          player rewards (all waves): 88 Silver, 8 Noble Equip. XP
          elite rewards (all waves):  40 Noble XP

    q.ally.prest.main [list] — Alliance Prestige Objecives
      step trb: obj.ally.tribute (trigger: tributesend) · x1 · reward: 50 Prestige
      step cq3: obj.ally.conq.cap.t3 (trigger: cityconquer) · x1 · reward: 10,000 Prestige

## 6. lootexport.py — loot & store drop-rate export (added 2026-12-03, standalone pass)

    python3 lootexport.py             # full export (~6 min) into joined/loot/
    python3 lootexport.py --verify    # 4 independent hand-checks, ~20 s

Resolves the whole lt family (641,373 tables) through the group/sub-table
machinery generalised from resolve-breeding.py. Semantics: each drop
**group** makes one ticket-weighted pick per roll (a single-entry group is
a guaranteed slot); a drop pointing at another lt table **re-rolls** it
(its count = number of re-rolls); branch probabilities multiply through —
a routing split is never a discard; blank drops are weighted **(nothing)**
outcomes, exported as their own rows. Per item per table: `probability_pct`
(P granted at least once per roll) and `expected_count`, computed with
exact Fractions. The lt→lt graph is a DAG (0 cycles, 0 dangling refs, max
depth 4). Outputs: `joined/loot/<sub-family>.csv` (136 chunks),
`loot-tables-index.csv` (per-table status/shape/flags),
`loot-unresolved.csv`, `store-offers-readable.csv`, `summary.json`, and
`~/workspace/your_files/km-loot-tables.md`.

Result: **636,059 tables resolved, 2,721,332 item rows; 5,314 tables are
empty records with no drops (listed as unresolved-with-reason); 0
unresolvable distributions; 0 group-sum violations** (every non-nested
group's picks sum to exactly 100%). Store side: all 156 store records with
only what they carry — 25 bare IAP price points (USD + platform SKUs, no
recorded contents), 117 free gift-chest offers (contents live in the
lt.free* tables, name-matched only), 14 noble family packs.

Real output excerpt (joined/loot/lt.cp.csv — a camp table with weighted
blank slots; hand-verified by brute-force enumeration of all group picks):

    lt.cp.redt.orc.camp.fc.11,food,Food,100.0,109.0,109
    lt.cp.redt.orc.camp.fc.11,,(nothing),90.0,0.0,
    lt.cp.redt.orc.camp.fc.11,mat.hero.xp,Champion XP,50.0,150.0,300
    lt.cp.redt.orc.camp.fc.11,mat.bp.hero.hum.off.t03.inf.o3.fire,Krugar,19.0,0.19,1
    lt.cp.redt.orc.camp.fc.11,mat.bp.hero.hum.off.t04.arch.o1,Khamsin,1.0,0.02,2

Verification (`--verify`, all PASS): (1) brute-force enumeration of every
group-pick combination for lt.cp.redt.orc.camp.fc.11 vs the resolver —
exact match; (2) a 4-slot lt.store bundle (each item 100%, counts
54/69/81/43,100) vs a direct read of the raw record; (3) the nested
lt.traits.agent.1 root vs an independent reimplementation of the breeding
semantics — identical distribution, sums to exactly 100% over 120 traits;
(4) group-sum invariant over the first 20k tables — 0 violations (and 0
across the full export run).

## Still unbuilt

The loot & store export (tool idea c) was built as the standalone pass
above. Store offers also still exist as the earlier joined table
(`~/workspace/km-gamedata/joined/store-offers.csv`, 156 offers, only 25
with a USD price).

## Smoke-test record

- xref: run on `etr.inn.char.astut.5`, a champion id fragment, and a
  blueprint id — outputs above.
- gamediff: planted-edit test above (temp copies in /tmp only).
- costs: champion / hero-xp / building runs above; champion total
  cross-validated against the joined table.
- craftplan: "Fist Banner" and beq.t01.arm.lit1 runs above, including the
  medal-recipe expansion (43 Uncommon → 195 Common Battle Honor).
- questref: dun.config.saga (40 levels), q.ally.prest (13 steps) and
  q.ev.1 (event-points step) runs above.

## Also delivered by this job

- Wiki-ready datasets: `~/workspace/km-gamedata/joined/wiki-ready/`
  (8 reference tables as lazy JS datasets + `manifest.json` with columns and
  row counts; trait-pools and the no-fixed-placement county/city tables
  excluded, reasons in the manifest).
- Visualisations: `~/workspace/your_files/km-data-viz.html` — one
  self-contained page, 6 inline-SVG charts, no external dependencies;
  numbers verified against the extraction (e.g. median champion level-25
  power 150,000 recomputed independently). No effective-inheritance chart,
  per Matthew's redirect of that visualisation to the KM wiki.
- Visualisations extension (2026-12-03, viz+tools job): five more charts
  appended to the same page (12 sections total) — research marathon
  (cumulative time/materials per tree), building stone growth (log scale),
  trait-pool sizes by role × quality (heatmap), champion growth split by
  role (power/points medians), event ladders (ev.1/ev.2 thresholds by
  level band). Generator: `gen_viz2.py` (chart data + SVG + anchors);
  independent verifier: `verify_viz2.py` — different code paths per chart
  (raw lt.jsonl drop parsing vs the joined table, costs.py CLI for
  buildings, hand-rolled medians via the `coding` field, substring del
  detection for research): **146/146 checks passed**. Two chart claims
  were caught and corrected by that verification before shipping:
  Sentinel's flat-100-ticket pin is 40 trait records / 17 lines (not the
  102 the combined-pool rows suggest), and Explorer2's pools equal
  Explorer's because its role records point at the same tables.

## Live game data: bifdecode.py / bifdecode0.py / client-sprites.py

Added 2026-12-16 so the next data refresh doesn't need the decoder rebuilt
again. The web client loads its game data from versioned CDN packs:

    https://global-cdn.km.globalworldwide.com/game-data/<major>/<minor>/<patch>/<change>/<build>/<pack>.zip

(v49.13.0 is `game-data/49/13/0/172545/14683`). The current path and the
current client build version are both in the game's dynamic config, which
the client fetches from `config.km.globalworldwide.com` (visible in the
page's network requests). Packs: `client-opt.zip`, `client-loot.zip`,
`client-loot1.zip`, `loc.en-US.zip` (plain JSON loc table), `bloc.en-US.zip`.

The prototype records are in a binary "BiF" format inside the client packs:

    python3 -I tools/bifdecode.py  prototypes-client-opt.bin  <outdir>   # byte 4 != 0
    python3 -I tools/bifdecode0.py prototypes-client-loot.bin <outdir>   # byte 4 == 0 (inline keys)

Each writes one `<family>.jsonl` per prototype family in the same shape as
`extracted/prototypes/` in the release zip. Check (v49.13.0): all 900
trait records from the v49.11.0 extraction decode byte-for-byte equal.
`client-loot` holds the superset (214 families, incl. `lt`, `con`, `erol`).

The events themselves are NOT in `prototypes-client-loot.bin` (its `ev`
family has only 11 test events). `client-loot1.zip` holds one BiF file per
event (`loot1/ev.<id>.bin`, 5,362 at v49.13.0, each with that event's `ev`,
`lt`, `list` and `lb` records); `bifdecode0.py` reads them too. Decode each,
merge by id with the client-loot output, and point
`screenshot-tests/gen-wiki-events.mjs` at the result (it also wants
`materials.json` = `mat` records with `locName` from the loc table, and
`loc-en-US/localization/kmdata.en-US.json`).

`client-sprites.py` pulls named sprites (trait icons etc.) from the live web
client build's asset bundles; its docstring says how to find the build URL
and data file name. New trait icons can ship in a liveops bundle rather than
`ui_core_lvls` (Ruthless is in `ui_liveops_images_persistent_2`).
