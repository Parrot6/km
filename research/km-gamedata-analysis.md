# Kingdom Maker extracted game data — analysis

*Source: `~/workspace/km-gamedata/` — the game's own client build (20.85.300235+rel49.2.58.171574) and the signed game-data CDN packs. Prototype database stamped version **49.11.0** (dataVersion `49.11.0+171814.14541`), export timestamp 2026-12-02T19:19:15Z, `testBuild: false`, branch `rel-49.11.0`. All counts and joins below were verified by direct inspection of the files on 2026-12-02.*

## 1. Inventory — what we have

The core asset is `extracted/prototypes/` — the complete game prototype database split by family: **214 families, 802,600 records** (sum verified against `prototypes/_index.json`). On top of that sit enriched, name-resolved datasets in `extracted/` (en-US names/descriptions resolved from the loc table), plus the raw loc tables, the signed dynamic config, and the unpacked Unity boot container.

### Enriched datasets (names resolved, ready to consume)

| File | Records | What it is | Key fields |
|---|---|---|---|
| champions.json | 203 | Every champion (hero), one row per champion | displayName, description, race, role, tier, tags, sprite name, slots[], abilityBase, levels[1–25: power, points, abilityId, blueprint reqs] |
| hero-levels.json | 6,140 | Per-champion level rows (`level.hero.*`) | level, keepLevel, power, mods{} (per-level stat modifiers) |
| units.json | 1,195 | Every troop/NPC/dragon unit with a full combat stat block (~60 fields) | hp, dps, range, rateOfFire, speed, weight, splashRadius, rpsType, elementalType, combatTags, menuCategory, sprite |
| buildings.json | 1,834 | Every building level | size, level/tier, playerBuildable, req[] (prereq chain), cost{} (formula strings), pop, power, sprite |
| battle-equipment.json | 4,124 | Weapons 1,176 / armor 884 / ammo 704 / frames 360 + more | tier, level, power, points, mods{}, maxCraft, maxEquip, sprite + spriteSmall |
| traits.json | 900 | Noble traits (`etr`) | tier, influence (pos/neg), rerollable, visibility, mods{} with real numeric values |
| banners.json | 505 | Army banners (`aeq`) | tier, level, mods{}, points, maxCraft/maxEquip |
| elite-talents.json | 469 | Noble elite talents (`etal`) | level, mods{}, power, menuOrder |
| modifiers.json | 1,173 | Modifier definitions (`mod`) | modType, type, displayType — the display/definition subset of mod keys |
| materials.json | 1,146 | Materials, tokens, gems, currencies (`mat`) | tier, goldFormula, tags; 263 records carry a `del` soft-delete flag |
| blueprints.json | 3,662 | Blueprints (`bp`) — 2,959 are champion shard blueprints | unlocksId, shardId, shardsRequired, level |
| upgrades.json | 8,392 | Crafting/upgrade recipes (`up`) | inputs{} (material ids + currencies), outputs{}, req[], time, queueName |
| army-compositions.json | 710 | Prebuilt armies (NPC, event, campaign) | level, powerValue, crestSprite |
| dungeons.json | 177 | Dungeons | level, tier, map, waves, maxElites, leaderFilter |
| quests.json | 20,618 | All quests incl. the story line tree | type, children[]; raw `q` records add steps{} with objectiveIds and rewards |
| store.json | 156 | Store offer/family-pack definitions | members, tier; only 25 carry a `priceUSD` |
| abilities.jsonl / abilities-full.jsonl | 2,674 | Every ability with per-level effect definitions | triggerType, triggerChance, chargeType/Amount, effects[] (damageFactor, radii, combat tags), sprite |
| hero-loc.json | 5,619 | en-US strings for hero/ability keys | — |

### Raw prototype families (beyond the enriched sets)

Largest: `lt` loot tables **641,373** (of which `lt.ev.*` event loot 580,052, `lt.store.*` 38,778, `lt.day.*` 7,919, `lt.traits.*` **415**), `list` prize/item lists 57,033, `q` quests 20,618, `lb` leaderboard definitions 13,435, `up` 8,392, `obj` objectives 6,969, `level` 6,140, `ev` events 5,302, `beq` 4,124, `mnu` menus 4,040, `ee` equipment effects/items 3,878, `bp` 3,662, `hero` 3,059 (per-level champion instances), `abl` 2,674, `re` research 2,082, `ct` county structures 1,862, `bld` 1,834, `con` consumables/funds 1,563, `un` 1,195, `mod` 1,173, `mat` 1,146, `cog` counties 991, `art` art/frame definitions 918, `etr` 900, `ctr` contracts 807, `army` 710, `aeq` 505, `atr` attributes 499, `etal` 469, `tch` tech items 450, `et` 378, `elite` noble appearance options 377, `ea` legacy equipment 372 (see §4), `bst` boosts 364, `family` noble family templates 364, `icon` 358, `ptr` 199, `dun` 177, `sg` 160, `store` 156, `cp` 135, `ch` chests 102, `slot` army/unit slot definitions 88, `soc` 86, `chain` dungeon chains 83, `erol` **noble roles 69**, `etag` role tags 65, `mine` 57, `emod` role mods 53, `est` 49, `esi` recipes 10, `config` 32, `combat` 31, `power` scoring definitions 8, `xp` 3 (XP currencies: xp.int/loy/str). The remaining ~120 families are small (skins, emotes, UI, single-record globals) — all preserved.

Also on disk: the full en-US loc table (`loc-en-US/localization/kmdata.en-US.json`, **549,229 keys**, 35 MB), a binary building-loc pack (`bloc-en-US`), `client-opt-extra/` (player-names list, tiering/rules, building-placement templates, a realm blacklist map, tutorial replay files), 2× 5,292 raw binary loot files (`loot-bins/`), the IL2CPP string dump (`global-metadata-strings.txt`, 4.8 MB — the game's full class/field vocabulary), the unpacked Unity boot container (`webdata/` — boot assets only, no gameplay tables), and `dynamic-config.json` (the signed server config: client versions, feature toggles, service endpoints, and the game-data pack index).

### Champion sub-populations (from tags, verified)

- Roles: officer 66, engineer 41, tank 35, dps 34, titan 13, miner 9, garrison 5. Races: human 146, undead 19, orc 17, titan 12, elf 7, none recorded 2.
- **NPC 27, boss 10, specialist (sp/sp1/sp2) 10, gen1 9, gen2 5** — the unreleased/specialist split Matthew spotted is exactly these tags.
- Two level-table shapes: **107 champions have full 25-level tables; 96 have only 4 level rows** (mostly officers/engineers, incl. most NPCs).
- The 5 garrison champions have no army slots; 6 champions still reference legacy `.old` slot variants.

## 2. How it connects — the join map (all sample-verified)

Records reference each other by dotted prototype id. Coverage measured, not assumed:

| Join | Coverage | Notes |
|---|---|---|
| champions → army slots (`slot`) | **198/198 refs, 23 distinct slot ids, 100%** | Slot family has 88 records; champions use 23 (hum troop/machine/tank/dps/miner/treb/cav/xbow/arc/swd/axe/cat + titan race slots). This is the picker-filter data. |
| champions levels → abilities (`abl`) | **2,572/2,572 per-level ability ids, 100%** | `abilityBase` (130 distinct) is a prefix, not a record id — it resolves 130/130 as the stem of the per-level `abl.*` records. |
| champions levels → blueprints (`bp`) | **2,943/2,943 req refs, 100%** | Every level-up's required blueprint exists. |
| blueprints → unlock target | **100% in every family checked** | hero 2,959, ee 379, beq 180, ea 93, aeq 50, mat 1; ee/ea subset verified 472/472. |
| blueprints → shard material (`mat`) | **3,254/3,254, 100%** | With `shardsRequired`, this is exact champion level-up shard cost. |
| traits → modifier values | **inline, complete** | Trait/equipment/banner/talent/level records carry `mods{}` dicts of real numbers keyed by mod id — no join needed for the values. |
| trait mod keys → definitions | **152/152 accounted for** | 140 keys are defined in the `mod` family; the other 12 are `bst.*` boost ids, all present in the `bst` family. |
| equipment/unit/level mod keys → `mod` family | **partial — by design** | e.g. battle-equipment: 5,056 of 10,144 mod-key refs have no `mod` record; units: 644/644 have none. The `mod` family is a *display-definition subset* (mostly mod.nob/ee/re/hero/etal), not a registry. Values are never lost (they're inline); what can be missing is a human-readable definition for an internal key. |
| buildings → prereqs | **2,193/2,270 (97%) resolve inside `bld`** | The rest point at `ally` (50) and `re` research (27) — cross-family prereq chains. |
| upgrades (recipes) → inputs/outputs | **inputs: 14,967 material-id refs + 8,363 bare currency keys** (silver, etc.); **outputs resolve ~100%** across the equipment/banner/trait/research families (verified by union check over 10 families). | This is the complete crafting graph. |
| noble roles (`erol`) → trait loot tables (`lt.traits`) → traits (`etr`) | **verified chain** | Each role lists `lootTableByQuality` (6 quality tiers) + paid tables. Sub-tables drop actual `etr.*` ids with **ticket weights** (e.g. `lt.traits.agent.11`: weights 25/75/175/225 by trait tier). 415 `lt.traits.*` records in total — exact trait-pool composition and odds per role/quality. |
| events (`ev`) → prize lists (`list`) + quests (`q`) | pattern-verified on samples | Event groups carry `prizeListId` and `questId` per level band. |
| quests → objectives (`obj`) | pattern-verified on samples | Quest steps carry `objectiveId` + concrete rewards (e.g. prestige amounts). |

**Costs are formulas, not literals.** Building costs, recipe inputs, research times etc. are strings like `formula:ceil(rmod(source,'buildcost',290))`. The trailing number is the base value; the true in-game cost is modified by the player's own modifiers (`rmod`). Base-cost tooling is exact; true-cost tooling would have to model the modifier stack — treat any such number as an estimate.

**Localization coverage (en-US):** names resolve 100% for units, buildings, battle-equipment, banners, elite-talents, modifiers; traits 880/900; materials 1,030/1,146; store 131/156; champion display names 203/203 but descriptions only 136/203.

## 3. What we could build with it

1. **Champion picker slot wiring** — *Data:* champions.json `slots` (23 slot ids, 100% resolved) + role + the slot family's own filters. *What:* finish the v1.174 picker filter with real assignments (…dps…→DPS, …tank…→TANK, mnr→MINER, titan slots→TITAN, engineer by role) instead of the current Class-only approximation where DPS/Tank/Titan match nothing. **Effort: small. Value: high** — fixes a known, user-reported gap.
2. **Catalog resync for the app (Units + Traits)** — *Data:* units.json (1,195 units, full stat blocks) and traits.json (900 traits with tiers and real mod values). *What:* replace the app's hand-maintained catalogs — the Units catalog is known to be out of sync with the game — with generated data from the extraction, and diff trait values against data.js. **Effort: small–medium. Value: high** — removes a standing correctness problem everywhere the catalogs are used (army templates, nursery, ranking).
3. **Trait-pool ground truth for breeding math** — *Data:* `erol` role tables → 415 `lt.traits.*` tables with ticket weights → `etr` traits. *What:* the exact trait pool and odds per noble role and quality tier, to verify (or correct) the app's breeding/simulator assumptions and to show real pool contents per role instead of inferred ones. **Effort: medium. Value: high** — the simulator is only as good as these numbers.
4. **Champion leveling planner** — *Data:* champions.json levels (power + Champion Points per level, 1–25), blueprints (shardId + shardsRequired per level), hero-levels mods. *What:* "take champion X from L_a to L_b" → exact shards, exact points, power at each level, ability at each level. All figures are literals, no formulas involved. **Effort: small–medium. Value: high.**
5. **Army planner / template validation with real unit stats** — *Data:* units.json stat blocks, `slot` definitions (filters, weight), `army` compositions (maxArmyWeight, typeLimits, 710 prebuilt armies with powerValue). *What:* build armies against real unit stats and slot rules; sanity-check imported templates against the game's own caps; browse the game's own NPC/event army compositions. **Effort: medium. Value: medium–high.**
6. **Equipment / banner / elite-talent reference + craft planner** — *Data:* beq 4,124 + ee 3,878 + aeq 505 + etal 469 (mods, power, points), joined to bp + up craft chains (shards, inputs, time). *What:* searchable reference with real stats, and "what does it cost to craft X" from the recipe graph. **Effort: medium. Value: medium.**
7. **Building + research planner (base costs)** — *Data:* bld 1,834 levels with prereq chains, re 2,082 research nodes with tree positions (`treeYX`), up 8,392 recipes. *What:* unlock-path and base-cost planning for a city. Caveat: costs are formula base values (§2), so totals are base costs, not a specific player's modified costs. **Effort: medium–large. Value: medium.**
8. **Dungeon / quest / event reference** — *Data:* dun 177 (waves, maps), q 20,618 (steps, objectives, rewards, story tree), ev 5,302 (level bands → prize lists/quests). *What:* wiki sections and "what does event X drop / require" lookups. The 580k `lt.ev.*` records are the prize-pool detail underneath — usable but needs aggregation before it's presentable. **Effort: medium. Value: medium.**
9. **Loot & store drop-rate tables** — *Data:* lt 641,373 + list 57,033 + lb 13,435. *What:* exact drop odds for packs, chests, daily and event loot. Store *value* analysis is **not** supported well: only 25/156 store records carry a USD price. **Effort: medium (aggregation-heavy). Value: medium.**
10. **Game-update diff watcher** — *Data:* the whole pipeline is re-runnable — the CDN pack URLs are static and the pack index is versioned (dataVersion in the signed config); `__metaData.flags` is effectively an accumulated feature changelog. *What:* on each new dataVersion, re-download, diff prototypes family-by-family, and turn the diff into app updates / "what changed in the game" notes automatically instead of by hand. **Effort: small–medium. Value: high over time** — it's what stops items 2–9 from going stale.
11. **Noble roles/appearance ground truth** — *Data:* erol 69 roles (with per-role limits as formulas), etag 65, emod 53, family.* starting-noble templates, elite appearance options 377. *What:* reference data for the app's noble taxonomy; niche next to item 3. **Effort: small. Value: low–medium.**

## 4. Gaps and limits

- **No images.** Records carry sprite *names* only (e.g. `championportrait_61-e_kalatharduskweaver_1x`). Coverage of the names themselves: units 1,195/1,195, traits 899/900, banners 505/505, elite-talents 469/469, battle-equipment 4,108/4,124, buildings 867/1,834, materials 456/1,146, champions 146/203. The actual image files live in Unity Addressables bundles (`StreamingAssets/aa`), which return **403** from the CDN — re-probed 2026-12-02, still closed. The names remain a matching key if the bundles ever open or art is sourced elsewhere.
- **No player/account data, by design.** This is the client prototype database — definitions, not state. Nothing about Matthew's (or anyone's) account, nobles, inventory, or progress. (The only player-adjacent files are a name list and tutorial replays in client-opt.)
- **No server-side logic.** Combat resolution, matchmaking, drop RNG execution, live event scheduling and the store's live offer rotation are server-side; the config's toggles/kvstore give partial visibility only. Loot *tables* are here; live *outcomes* are not.
- **Formula-based numbers.** Costs/times/limits are `formula:` strings (§2). Base values are exact; player-specific values are not derivable without modelling the modifier system.
- **Dead/legacy content ships in the data.** The entire `ea` family (372 records) is soft-delete-flagged, yet 93 blueprints still unlock `ea` items — a dead chain. 263/1,146 materials are `del`-flagged. Champions include 57 records with no sprite and generic names ("Ballista Hero", "Machine Fire Hero A dmg") that read as internal templates, plus the `.old` slot references. Any consumer needs a liveness filter (tags + `del` flags), not a raw dump.
- **Snapshot staleness.** This is dataVersion 49.11.0. The game will move on; without the diff watcher (item 10) every derived feature decays silently. Other locales (ara/fr/de/it/es loc + bloc packs are listed in the signed config) were not downloaded — same keys, other languages, fetchable from the same static CDN if ever wanted.
- **Data quality otherwise clean:** zero duplicate ids in every enriched family checked; the big joins (slots, abilities, blueprints, shards) resolve at 100%.

## 5. Prioritised recommendations

1. **Wire the champion picker slots** (item 1) — smallest effort, closes a gap Matthew already hit in v1.174, data verified 100%.
2. **Resync the app's Units and Traits catalogs from the extraction** (item 2) — kills the known out-of-sync Units catalog and hand-maintained trait values in one pass.
3. **Build the update-diff watcher** (item 10) — do it while the pipeline is fresh; it's the only thing that keeps 1, 2 and everything below true after the next game patch.
4. **Verify breeding math against the real trait pools** (item 3) — 415 weighted loot tables are the ground truth the Multi-Simulator currently approximates.
5. **Champion leveling planner** (item 4) — exact shard/point/power numbers, no formula caveats, directly player-facing.
