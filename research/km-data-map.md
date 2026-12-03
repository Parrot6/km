# Kingdom Maker game-data map — connections, triage, joined tables, location data

*Built 2026-12-03 (job km-data-map-tonight) from the full extraction in `~/workspace/km-gamedata/extracted/` (214 families / 802,600 records, dataVersion 49.11.0). Builds on `km-gamedata-analysis.md` — verified join coverage from that analysis is carried forward and marked; everything else was measured in this pass. Machine-readable version: `~/workspace/km-gamedata/data-map.json`. Joined tables: `~/workspace/km-gamedata/joined/`. data.js audit: `~/workspace/your_files/km-datajs-audit.md` + `~/workspace/km-gamedata/datajs-audit.json`.*

## Method

Every family was fully scanned (except `lt`/`list`/`lb`, sampled at 20,000 records each — their inbound edges are therefore lower bounds). References were extracted from every string value matching the prototype-id pattern, from `mods`/`armyMods` keys, from `inputs`/`outputs` keys (currency keys excluded), and from quoted ids inside `formula:` strings. The `name` field was excluded — it holds the base-name stem (e.g. `hero.elf.eng.t04.treb.sp1`), not a record reference; counting it was the single largest source of false dangling refs in a first pass. Resolution = the referenced id exists as a record id somewhere in the extraction. Public-wiki vocabulary (kingdommaker.fandom.com — Nobles page: qualities Runt→Mythical, role families Enforcer/Guardian/Harbinger, Barter, exploration roles; breeding/inbreeding rules) was used only to judge which systems are player-facing; every data claim below is from the files.

## Triage summary

- **PLAYER-RELEVANT: 53 families** — describe something a player sees/uses.
- **SUPPORT: 86 families** — feed a player-facing system indirectly (loot machinery, menus, objectives, action definitions).
- **JUNK: 74 families** — appearance/portrait sprite holders, soft-deleted legacy content, extraction metadata, tiny unreferenced holders. 'Junk' means *no app value*, not corrupt: the appearance families are how the game assembles noble portraits, but they carry only sprite names (images were never extracted).

Biggest junk-by-volume findings: the entire `ea` family (372 legacy equipment records) is soft-delete-flagged yet still referenced by 93 blueprints — a dead chain that ships in the data. 263/1,146 `mat` records are `del`-flagged. Of `lt`'s 641,373 records, ~580k are `lt.ev.*` per-event prize instances — machinery noise, only usable aggregated.

## The connection map, by game system

### Nobles, traits & breeding (the KM Companion core)
- `erol` (69 noble roles) → `lt.traits.*` via `traits.lootTableByQuality[6]` + `lootTablePaid[6]` → two-level drop expansion → `etr` (900 traits; 754 innate `etr.inn.*`). **Materialised: `trait-pools-by-role-quality` (129,064 rows with ticket weights).**
- `erol.featureTalentId` → `etal` (469 elite talents); `erol.gotoData` → `re` research nodes; `etag` (65 role tags) → `etal` via `talents`; `emod` (53) carries role mod blocks inline.
- `etr.mods` values are inline; mod *definitions* resolve to `mod` (1,173) for 140/152 trait mod keys, the other 12 are `bst` boost ids (prior analysis, verified). `con.elite.trait.swap.*` / `traitroll` (gold-cost formula) hang off `con` (1,563) — the swap/reroll system the app uses in Nobles Rank.
- `family` (364 starting-noble templates, with `ofCounty`) and `elite` (377 noble lifecycle/appearance records) feed noble creation; `eq` (6) holds quality percentage tables.

### Champions, troops & armies
- `hero` (3,059 per-level rows = 203 champions) → `slot` (slot[].id, 100% resolved, 23 distinct), → `abl` (per-level abilityId, 100%), → `bp` (req[], 100%), → `level` (levelName stem → `level.hero.*`). **Materialised: `champions-with-slots-abilities-blueprints`.**
- `bp` (3,662) → unlock target (`unlocksId`: hero 2,959 / ee 379 / beq 180 / ea 93 — the ea leg is the dead chain / aeq 50 / mat 1) and → shard `mat` (`shardId`, 100%). **Materialised: `blueprints-resolved`.**
- `un` (1,195 units) carries full stat blocks inline; unit mod keys have NO `mod` definitions (644/644 undefined in prior analysis) — values are never lost, only display definitions. `army` (710 prebuilt compositions) → `slot` via `defaultSlotId`.

### Equipment, crafting & economy
- `beq` (4,124 battle equipment) / `ee` (3,878 elite equipment) / `aeq` (505 banners) carry `mods` inline; `up` (8,392 recipes) is the crafting graph: inputs (14,967 material refs + 8,363 currency keys) / outputs (~100% resolved across 10 families). **Materialised: `crafting-recipes-resolved`, `battle-equipment-with-blueprints`.**
- `mat` (1,146 materials/currencies; 263 del-flagged) is the economy hub — referenced by mines, blueprints, recipes, loot. `ch` (102 chests) → contents; `store` (156) → members; only 25 store records carry `priceUSD`. **Materialised: `store-offers`.**
- `lt` (641,373) + `list` (57,033) + `lb` (13,435) are the prize machinery under events, store, chests, dungeons and leaderboards.

### Cities, buildings & research
- `bld` (1,834) → req chain: 2,193/2,270 resolve inside `bld`, rest to `ally` (50) and `re` (27). Costs are `formula:` strings — base values only. **Materialised: `buildings-with-prereqs-costs`.**
- `re` (2,082 research nodes, `treeYX` positions) → req/inputs; `esi` (10) is a small recipe sibling of `up`.

### Quests, events & dungeons
- `q` (20,618) → steps' `objectiveId` → `obj` (6,969); `ev` (5,302) → `list`/`q` per level band; `dun` (177) → waves' rewards inline (`mat` ids + currencies), `chain` (83) → `dungeonId` → `dun`. **Materialised: `dungeons-with-biomes`.**

### World & location (see dedicated section below)
- `cog` (991 county groups) holds bare county numbers; `ct` (1,862 city templates) + `cp` (135 parcels) are the placeable things; `mine` (57) → `mat` via `rssType`; `kmo` (39) → `lt` via `lootId`. **Materialised: `mines-with-resource-output`, `county-groups`, `city-templates-by-type`, `county-parcels`, `key-moments-map-pins`.**

## Location data — what exists and what does NOT

**Exists:** mine *types* (57: `rssType` → the material produced, `baseRate`/`xpRateV3` formulas, rich/mysterious variants among the tags) — joined in `mines-with-resource-output`. Dungeon *biome tags only* (`dun.map.biome`, e.g. forest) — joined in `dungeons-with-biomes`. Key-moment *pin labels* (`kmo.mapPinName`, a sprite name) — joined in `key-moments-map-pins`. Counties as *bare numbers 1–79* grouped by `cog` (incl. `cog.install.main` = counties 1–49, fun sets 50–79) — joined in `county-groups` (991 group records). City *templates* (`ct` 1,862: 57 capitals `city/cap`, 262 trade, 230 resource, 169 dungeon, 1,002 encampments, 40 player, plus small buff/gate/statue/quest/equipment-city tails) — joined in `city-templates-by-type`.

**Does NOT exist in the extraction (stated plainly):**
- **No world-map image.** Zero image files were pulled; game art lives in Unity Addressables bundles that returned 403 during extraction. Matthew has confirmed the map image is **not on the public wiki either** — neither source has it. (Per instructions, no further hunting was done.)
- **No coordinates of any kind** — no x/y for mines, dungeons, cities, capitals or pins, in any family.
- **No fixed county → template placement.** Which city templates land in which county is decided at shard world generation; the prototype data holds no placement table.
- **No county names or geometry** — counties are numbers; `world` is a single game-clock record (realMinutesPerGameDay etc.), not a map.

## Joined tables (all under `~/workspace/km-gamedata/joined/`, CSV + JSON each)

| Table | Rows | Join / coverage |
|---|---|---|
| `champions-with-slots-abilities-blueprints` | 203 | champions.json × slot names (loc) × bp.shardsRequired summed over level reqs. Coverage: 203/203 champions have level tables; slot refs 100% (prior analysis); blueprint req refs 100%. |
| `blueprints-resolved` | 3662 | bp.unlocksId + bp.shardId resolved. Coverage: unlocks resolved 3662/3662; shard refs 100% (prior analysis). |
| `trait-pools-by-role-quality` | 129064 | erol.traits tables -> lt.traits.* (two-level: role tables drop sub-tables, sub-tables drop etr ids; tickets multiplied through). 818 top-level pool tables materialised. |
| `mines-with-resource-output` | 57 | mine.rssType -> mat (resource produced); mine.xpIdV3 -> mat (elite XP). All 57 mines; NO coordinates exist — mines are types, placement is shard-generated. |
| `county-groups` | 991 | cog.counties[] verbatim. Counties are bare numbers 1-79 — no names, no geometry, no per-county contents in the prototype data. |
| `city-templates-by-type` | 1862 | ct full dump with type split from coding[1]. Which templates land in which county is decided at shard generation — no fixed placement table exists. |
| `county-parcels` | 135 | cp (county parcels) full dump — the other location-like family; same no-fixed-placement caveat. |
| `dungeons-with-biomes` | 177 | dun.map.biome is the ONLY location attribute on dungeons — a biome tag, no coordinates. |
| `crafting-recipes-resolved` | 8392 | up inputs/outputs verbatim (material ids + currency keys); outputs resolve ~100% across equipment/banner/trait/research families (prior analysis union check). |
| `buildings-with-prereqs-costs` | 1834 | bld req chain: 2,193/2,270 resolve inside bld, rest to ally/re (prior analysis). Costs are formula: strings — base values only. |
| `battle-equipment-with-blueprints` | 4124 | beq × bp.unlocksId. 180 beq blueprints exist (prior analysis). |
| `key-moments-map-pins` | 39 | kmo.mapPinName is a pin LABEL (sprite name), not a coordinate; kmo.lootId -> lt. |
| `store-offers` | 156 | store dump; only 25/156 carry priceUSD — store value analysis is not supported by this data. |

## Family classification table (all 214)

| Family | Records | Class | Del-flagged | Refs out (resolved %) | Inbound refs | Evidence |
|---|---|---|---|---|---|---|
| `lt` | 641373 | SUPPORT | 96 | 61642 (100%) | 290165 | loot tables: 641k records are the prize-pool machinery under events/store/traits/dungeons; only lt.traits.* (415) and lt.kmo.* are directly player-meaningful, the bulk (lt.ev.* 580k) is per-event-instance noise best consumed aggregated |
| `list` | 57033 | SUPPORT | 0 | 182199 (100%) | 65692 | prize/item lists feeding loot tables and events; machinery, not directly browsed by players |
| `q` | 20618 | PLAYER-RELEVANT | 43 | 490463 (94%) | 103497 | quests incl. the story tree: steps, objectives, rewards — player-facing content |
| `lb` | 13435 | SUPPORT | 0 | 93053 (100%) | 25459 | leaderboard prize definitions (13,435) — per-board/per-rank prize machinery under the player-facing leaderboards |
| `up` | 8392 | PLAYER-RELEVANT | 478 | 33188 (100%) | 0 | matches a player-facing system (see system grouping in map doc) |
| `obj` | 6969 | SUPPORT | 0 | 4730 (95%) | 223756 | quest objective definitions referenced by q steps |
| `level` | 6140 | PLAYER-RELEVANT | 0 | 11800 (100%) | 0 | per-level stat/cost rows for champions (level.hero.*) and other leveled entities |
| `ev` | 5302 | PLAYER-RELEVANT | 0 | 195791 (100%) | 1157 | event definitions (5,302) — player-facing events; prize detail lives in lt/list |
| `beq` | 4124 | PLAYER-RELEVANT | 304 | 27028 (69%) | 11787 | matches a player-facing system (see system grouping in map doc) |
| `mnu` | 4040 | SUPPORT | 157 | 5541 (75%) | 149116 | menu/UI tree definitions (4,040) — navigation plumbing; also the foundIn source for where items surface |
| `ee` | 3878 | PLAYER-RELEVANT | 705 | 22189 (100%) | 7346 | elite (noble) equipment items (3,878) — player-crafted/worn gear |
| `bp` | 3662 | PLAYER-RELEVANT | 463 | 11019 (100%) | 3278 | matches a player-facing system (see system grouping in map doc) |
| `hero` | 3059 | PLAYER-RELEVANT | 268 | 17742 (83%) | 3114 | champion per-level instances (3,059 rows = 203 champions × levels); the champion system core |
| `abl` | 2674 | PLAYER-RELEVANT | 0 | 154 (0%) | 2715 | matches a player-facing system (see system grouping in map doc) |
| `re` | 2082 | PLAYER-RELEVANT | 241 | 10935 (100%) | 5460 | matches a player-facing system (see system grouping in map doc) |
| `ct` | 1862 | PLAYER-RELEVANT | 0 | 6076 (74%) | 70298 | matches a player-facing system (see system grouping in map doc) |
| `bld` | 1834 | PLAYER-RELEVANT | 1 | 3840 (65%) | 6650 | matches a player-facing system (see system grouping in map doc) |
| `con` | 1563 | PLAYER-RELEVANT | 16 | 1759 (85%) | 7758 | matches a player-facing system (see system grouping in map doc) |
| `un` | 1195 | PLAYER-RELEVANT | 26 | 6251 (96%) | 3761 | matches a player-facing system (see system grouping in map doc) |
| `mod` | 1173 | PLAYER-RELEVANT | 9 | 350 (80%) | 34691 | modifier definitions — the human-readable names/display types behind every stat number on traits, equipment, talents and levels |
| `mat` | 1146 | PLAYER-RELEVANT | 263 | 3697 (79%) | 64124 | matches a player-facing system (see system grouping in map doc) |
| `cog` | 991 | PLAYER-RELEVANT | 0 | 0 (—) | 3521 | matches a player-facing system (see system grouping in map doc) |
| `art` | 918 | SUPPORT | 0 | 2 (0%) | 17087 | art/frame definitions referenced by equipment and portraits (sprite names only; images not extracted) |
| `etr` | 900 | PLAYER-RELEVANT | 102 | 2834 (79%) | 334 | matches a player-facing system (see system grouping in map doc) |
| `ctr` | 807 | PLAYER-RELEVANT | 23 | 2587 (100%) | 4874 | matches a player-facing system (see system grouping in map doc) |
| `army` | 710 | PLAYER-RELEVANT | 0 | 5 (100%) | 2 | matches a player-facing system (see system grouping in map doc) |
| `aeq` | 505 | PLAYER-RELEVANT | 0 | 1828 (100%) | 1005 | matches a player-facing system (see system grouping in map doc) |
| `atr` | 499 | PLAYER-RELEVANT | 18 | 1590 (100%) | 20 | matches a player-facing system (see system grouping in map doc) |
| `etal` | 469 | PLAYER-RELEVANT | 0 | 1710 (52%) | 20 | matches a player-facing system (see system grouping in map doc) |
| `tch` | 450 | PLAYER-RELEVANT | 0 | 450 (100%) | 848 | matches a player-facing system (see system grouping in map doc) |
| `et` | 378 | PLAYER-RELEVANT | 8 | 906 (42%) | 0 | matches a player-facing system (see system grouping in map doc) |
| `elite` | 377 | PLAYER-RELEVANT | 0 | 360 (67%) | 613 | matches a player-facing system (see system grouping in map doc) |
| `ea` | 372 | JUNK | 372 | 1960 (100%) | 744 | legacy equipment family, 372/372 soft-deleted (del); superseded by ee/beq — yet still referenced by blueprints (dead chain) |
| `bst` | 364 | PLAYER-RELEVANT | 0 | 4 (50%) | 14565 | matches a player-facing system (see system grouping in map doc) |
| `family` | 364 | PLAYER-RELEVANT | 0 | 1843 (54%) | 334 | matches a player-facing system (see system grouping in map doc) |
| `icon` | 358 | PLAYER-RELEVANT | 0 | 0 (—) | 11528 | icon prototypes referenced by city templates and UI (parcel/banner icons) |
| `ptr` | 199 | PLAYER-RELEVANT | 0 | 429 (100%) | 0 | matches a player-facing system (see system grouping in map doc) |
| `dun` | 177 | PLAYER-RELEVANT | 0 | 222 (0%) | 261 | matches a player-facing system (see system grouping in map doc) |
| `sg` | 160 | PLAYER-RELEVANT | 0 | 0 (—) | 0 | matches a player-facing system (see system grouping in map doc) |
| `store` | 156 | PLAYER-RELEVANT | 0 | 198 (100%) | 1 | matches a player-facing system (see system grouping in map doc) |
| `cp` | 135 | PLAYER-RELEVANT | 0 | 473 (100%) | 3329 | matches a player-facing system (see system grouping in map doc) |
| `ch` | 102 | PLAYER-RELEVANT | 2 | 0 (—) | 5 | matches a player-facing system (see system grouping in map doc) |
| `slot` | 88 | PLAYER-RELEVANT | 0 | 341 (62%) | 4607 | matches a player-facing system (see system grouping in map doc) |
| `soc` | 86 | JUNK | 0 | 0 (—) | 4 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `chain` | 83 | PLAYER-RELEVANT | 0 | 269 (100%) | 0 | matches a player-facing system (see system grouping in map doc) |
| `eint` | 71 | PLAYER-RELEVANT | 5 | 486 (15%) | 6 | matches a player-facing system (see system grouping in map doc) |
| `erol` | 69 | PLAYER-RELEVANT | 0 | 2790 (98%) | 862 | matches a player-facing system (see system grouping in map doc) |
| `etag` | 65 | PLAYER-RELEVANT | 0 | 0 (—) | 185 | matches a player-facing system (see system grouping in map doc) |
| `mine` | 57 | PLAYER-RELEVANT | 0 | 309 (74%) | 93 | matches a player-facing system (see system grouping in map doc) |
| `com` | 54 | JUNK | 0 | 0 (—) | 200 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `emod` | 53 | PLAYER-RELEVANT | 0 | 140 (100%) | 69 | matches a player-facing system (see system grouping in map doc) |
| `comb` | 52 | JUNK | 0 | 0 (—) | 16 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `est` | 49 | PLAYER-RELEVANT | 11 | 53 (100%) | 112 | matches a player-facing system (see system grouping in map doc) |
| `obv` | 47 | SUPPORT | 0 | 46 (100%) | 13612 | feeds a player-facing system indirectly |
| `tra` | 44 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `mor` | 43 | SUPPORT | 0 | 0 (—) | 419 | unclassified by rule; has data references — treated as support pending manual review |
| `goto` | 40 | SUPPORT | 0 | 78 (49%) | 80 | feeds a player-facing system indirectly |
| `loot` | 40 | SUPPORT | 0 | 64 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `sp` | 40 | PLAYER-RELEVANT | 5 | 85 (82%) | 40 | matches a player-facing system (see system grouping in map doc) |
| `kmo` | 39 | PLAYER-RELEVANT | 0 | 39 (100%) | 39 | matches a player-facing system (see system grouping in map doc) |
| `int` | 38 | JUNK | 0 | 0 (—) | 16 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `config` | 32 | SUPPORT | 0 | 921 (98%) | 0 | global config records (feature/kv settings) |
| `heal` | 32 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `combat` | 31 | SUPPORT | 0 | 11 (100%) | 1326 | feeds a player-facing system indirectly |
| `foundin` | 27 | SUPPORT | 0 | 4 (100%) | 32 | feeds a player-facing system indirectly |
| `cogt` | 23 | PLAYER-RELEVANT | 0 | 9 (100%) | 0 | matches a player-facing system (see system grouping in map doc) |
| `deq` | 19 | SUPPORT | 9 | 0 (—) | 347 | dragon/unit skin definitions |
| `gut` | 19 | SUPPORT | 0 | 10 (10%) | 0 | feeds a player-facing system indirectly |
| `pl` | 19 | PLAYER-RELEVANT | 0 | 12 (100%) | 261 | matches a player-facing system (see system grouping in map doc) |
| `fgt` | 16 | JUNK | 0 | 0 (—) | 52 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `pro` | 16 | JUNK | 0 | 0 (—) | 16 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `rm` | 16 | PLAYER-RELEVANT | 0 | 41 (100%) | 1 | matches a player-facing system (see system grouping in map doc) |
| `marching` | 15 | SUPPORT | 0 | 29 (48%) | 3 | feeds a player-facing system indirectly |
| `lang` | 14 | SUPPORT | 6 | 0 (—) | 0 | feeds a player-facing system indirectly |
| `def` | 13 | JUNK | 0 | 2 (100%) | 16 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `ally` | 12 | SUPPORT | 1 | 64 (86%) | 65 | feeds a player-facing system indirectly |
| `tram` | 12 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `royd` | 11 | JUNK | 0 | 0 (—) | 4 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `esi` | 10 | PLAYER-RELEVANT | 0 | 46 (78%) | 0 | matches a player-facing system (see system grouping in map doc) |
| `crp` | 9 | PLAYER-RELEVANT | 0 | 9 (0%) | 0 | matches a player-facing system (see system grouping in map doc) |
| `power` | 8 | PLAYER-RELEVANT | 0 | 0 (—) | 0 | matches a player-facing system (see system grouping in map doc) |
| `eq` | 6 | SUPPORT | 0 | 0 (—) | 773 | unclassified by rule; has data references — treated as support pending manual review |
| `layout` | 6 | SUPPORT | 0 | 6 (100%) | 20 | feeds a player-facing system indirectly |
| `bg` | 5 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `chasbelt` | 4 | JUNK | 0 | 0 (—) | 12 | tiny sprite/currency holder family with no data references |
| `com02` | 4 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `commin` | 4 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `commin02` | 4 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `comred` | 4 | JUNK | 0 | 0 (—) | 1 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `conmin` | 4 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `defmin` | 4 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `dunmas` | 4 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `dunmas02` | 4 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `heal02` | 4 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `hof` | 4 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `int02` | 4 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `marsh` | 4 | JUNK | 0 | 0 (—) | 1 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `merk` | 4 | JUNK | 0 | 0 (—) | 12 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `promin` | 4 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `tramin` | 4 | JUNK | 0 | 0 (—) | 16 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `tramin02` | 4 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `ui` | 4 | SUPPORT | 0 | 12 (0%) | 3 | feeds a player-facing system indirectly |
| `uw` | 4 | JUNK | 0 | 0 (—) | 12 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `warmin` | 4 | JUNK | 0 | 0 (—) | 16 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `wor` | 4 | JUNK | 0 | 0 (—) | 1 | tiny sprite/currency holder family with no data references |
| `wormin` | 4 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `wormin02` | 4 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `era` | 3 | SUPPORT | 0 | 6 (17%) | 1 | feeds a player-facing system indirectly |
| `gud` | 3 | JUNK | 0 | 0 (—) | 1 | tiny sprite/currency holder family with no data references |
| `qa` | 3 | SUPPORT | 0 | 6 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `tip` | 3 | SUPPORT | 0 | 4 (25%) | 0 | feeds a player-facing system indirectly |
| `tribute` | 3 | PLAYER-RELEVANT | 0 | 0 (—) | 0 | matches a player-facing system (see system grouping in map doc) |
| `xp` | 3 | PLAYER-RELEVANT | 0 | 3 (100%) | 0 | matches a player-facing system (see system grouping in map doc) |
| `body` | 2 | JUNK | 0 | 4 (100%) | 33 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `daily` | 2 | SUPPORT | 2 | 2 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `dungeon` | 2 | SUPPORT | 0 | 6 (100%) | 7 | unclassified by rule; has data references — treated as support pending manual review |
| `event` | 2 | SUPPORT | 0 | 24 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `food` | 2 | SUPPORT | 0 | 7 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `gold` | 2 | SUPPORT | 0 | 5 (100%) | 3 | unclassified by rule; has data references — treated as support pending manual review |
| `hand` | 2 | JUNK | 0 | 4 (100%) | 90 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `head` | 2 | JUNK | 0 | 4 (100%) | 30 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `mmf` | 2 | JUNK | 0 | 2 (0%) | 4 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `pri` | 2 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `silver` | 2 | SUPPORT | 0 | 7 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `stone` | 2 | SUPPORT | 0 | 9 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `tag` | 2 | JUNK | 0 | 0 (—) | 0 | tiny sprite/currency holder family with no data references |
| `tkn` | 2 | SUPPORT | 0 | 2 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `wood` | 2 | SUPPORT | 0 | 9 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `armyattack` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `armyreinforce` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `armystage` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `armyunstage` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `baby_01` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `baby_02` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `basdef` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `basicservant` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `cfor` | 1 | JUNK | 0 | 0 (—) | 0 | tiny sprite/currency holder family with no data references |
| `charge` | 1 | SUPPORT | 0 | 1 (100%) | 0 | feeds a player-facing system indirectly |
| `closed_eyes` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `combat_1` | 1 | JUNK | 0 | 0 (—) | 0 | tiny sprite/currency holder family with no data references |
| `combat_2` | 1 | JUNK | 0 | 0 (—) | 0 | tiny sprite/currency holder family with no data references |
| `combat_3` | 1 | JUNK | 0 | 0 (—) | 0 | tiny sprite/currency holder family with no data references |
| `construction` | 1 | SUPPORT | 0 | 0 (—) | 0 | feeds a player-facing system indirectly |
| `coronet` | 1 | SUPPORT | 0 | 2 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `crafting` | 1 | SUPPORT | 0 | 1 (100%) | 0 | feeds a player-facing system indirectly |
| `crown` | 1 | SUPPORT | 0 | 2 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `crown_1` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `crown_2` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `crown_3` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `diamond` | 1 | SUPPORT | 0 | 1 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `dragonhatch` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `dragonlevel` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `dragonsummon` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `eliteadvancerole` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `eliteattack` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `eliteboost` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `elitecrawl` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `elitelearntalent` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `elitelevel` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `elitemove` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `elitepromoterole` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `eliteransom` | 1 | SUPPORT | 0 | 2 (100%) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `elitereinforce` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `elitereversestork` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `eliteskilllearn` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `elitetrade` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `elitetraitreroll` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `elitetribute` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `excited` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `eye_role_1` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `eye_role_2` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `healing` | 1 | SUPPORT | 0 | 0 (—) | 0 | feeds a player-facing system indirectly |
| `housing` | 1 | SUPPORT | 0 | 0 (—) | 0 | feeds a player-facing system indirectly |
| `hud_owl` | 1 | JUNK | 0 | 0 (—) | 0 | tiny sprite/currency holder family with no data references |
| `infantry` | 1 | SUPPORT | 0 | 1 (100%) | 0 | feeds a player-facing system indirectly |
| `instantcraft` | 1 | SUPPORT | 0 | 1 (100%) | 0 | feeds a player-facing system indirectly |
| `key` | 1 | SUPPORT | 0 | 1 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `looking_away` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `looking_up_1` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `looking_up_2` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `machines` | 1 | SUPPORT | 0 | 1 (100%) | 0 | feeds a player-facing system indirectly |
| `mineautoreturn` | 1 | SUPPORT | 0 | 0 (—) | 0 | single-record action/filter definition for a player-facing noble/army action |
| `morale` | 1 | SUPPORT | 0 | 36 (100%) | 0 | feeds a player-facing system indirectly |
| `mounted` | 1 | SUPPORT | 0 | 1 (100%) | 0 | feeds a player-facing system indirectly |
| `normal` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `nux` | 1 | SUPPORT | 0 | 2 (100%) | 0 | feeds a player-facing system indirectly |
| `pal` | 1 | JUNK | 0 | 0 (—) | 2 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `panicked` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `pondering` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `pop` | 1 | SUPPORT | 0 | 2 (100%) | 130 | unclassified by rule; has data references — treated as support pending manual review |
| `prestige` | 1 | SUPPORT | 0 | 1 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `proud` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `ranged` | 1 | SUPPORT | 0 | 1 (100%) | 0 | feeds a player-facing system indirectly |
| `rapport` | 1 | SUPPORT | 0 | 0 (—) | 0 | feeds a player-facing system indirectly |
| `relocation` | 1 | SUPPORT | 0 | 0 (—) | 0 | feeds a player-facing system indirectly |
| `research` | 1 | SUPPORT | 0 | 1 (100%) | 0 | feeds a player-facing system indirectly |
| `romance` | 1 | SUPPORT | 0 | 0 (—) | 0 | feeds a player-facing system indirectly |
| `sl` | 1 | SUPPORT | 0 | 0 (—) | 0 | feeds a player-facing system indirectly |
| `souls` | 1 | SUPPORT | 0 | 1 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `spirit` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `surprised_1` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `surprised_2` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `surprised_3` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `time` | 1 | SUPPORT | 0 | 1 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `timed-chest` | 1 | SUPPORT | 0 | 1 (100%) | 0 | feeds a player-facing system indirectly |
| `titans` | 1 | SUPPORT | 0 | 1 (100%) | 0 | feeds a player-facing system indirectly |
| `traitroll` | 1 | SUPPORT | 0 | 1 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `underwear` | 1 | SUPPORT | 0 | 3 (100%) | 0 | unclassified by rule; has data references — treated as support pending manual review |
| `wide_eyed` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `with_food` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `with_stone` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `with_wood` | 1 | JUNK | 0 | 0 (—) | 0 | noble appearance/portrait sprite-holder family (cosmetic plumbing; art assets themselves not extracted) |
| `world` | 1 | SUPPORT | 0 | 0 (—) | 0 | single game-clock record (realMinutesPerGameDay etc.) — global tuning, no map geometry |

## Dangling references & orphans

Dangling refs concentrate in known, explainable classes: (1) mod keys with no `mod` display definition (values inline, by design — the largest class, e.g. unit mods 644/644); (2) stems/prefixes that are not record ids (`abilityBase`-style stems, `levelName`); (3) genuinely dead targets — the `ea` chain (93 blueprints unlock soft-deleted legacy equipment) and `del`-flagged materials still referenced by live tables. Per-family dangling counts and examples are in `data-map.json` (`families.<fam>.dangling_instances` / `dangling_examples`).

**Orphan families (86 — no inbound refs measured and no resolved outbound refs):** `armyattack`, `armyreinforce`, `armystage`, `armyunstage`, `baby_01`, `baby_02`, `basdef`, `basicservant`, `bg`, `cfor`, `closed_eyes`, `com02`, `combat_1`, `combat_2`, `combat_3`, `commin`, `commin02`, `conmin`, `construction`, `crown_1`, `crown_2`, `crown_3`, `crp`, `defmin`, `dragonhatch`, `dragonlevel`, `dragonsummon`, `dunmas`, `dunmas02`, `eliteadvancerole`, `eliteattack`, `eliteboost`, `elitecrawl`, `elitelearntalent`, `elitelevel`, `elitemove`, `elitepromoterole`, `elitereinforce`, `elitereversestork`, `eliteskilllearn`, `elitetrade`, `elitetraitreroll`, `elitetribute`, `excited`, `eye_role_1`, `eye_role_2`, `heal`, `heal02`, `healing`, `hof`, `housing`, `hud_owl`, `int02`, `lang`, `looking_away`, `looking_up_1`, `looking_up_2`, `mineautoreturn`, `normal`, `panicked`, `pondering`, `power`, `pri`, `promin`, `proud`, `rapport`, `relocation`, `romance`, `sg`, `sl`, `spirit`, `surprised_1`, `surprised_2`, `surprised_3`, `tag`, `tra`, `tram`, `tramin02`, `tribute`, `wide_eyed`, `with_food`, `with_stone`, `with_wood`, `world`, `wormin`, `wormin02`. Almost all are appearance sprite holders, single-record action definitions (which are invoked by code, not by data references — e.g. `eliteattack`, `dragonsummon`), and global tuning singletons (`world`, `relocation`, `romance`, `rapport`). Orphan here means *not data-referenced*, not unused by the game client. Caveat: inbound from the sampled families (`lt`/`list`/`lb`) is a lower bound.

## data.js audit — headline

Traits: 283 match / 42 value mismatch / 2 empty-in-app / 15 lines missing in app / 15 app-only. Champions: 64 matched, 133 game champions absent from the app's 68-entry curated set. Full report: `~/workspace/your_files/km-datajs-audit.md`; machine-readable: `~/workspace/km-gamedata/datajs-audit.json`.