# KM game-data extraction package

The raw Kingdom Maker game-data extraction, packaged 2026-12-10 so it lives
with the KM Companion code instead of only on a local machine.

- **Extraction date:** 2026-12-02
- **Source:** Kingdom Maker prototype DB **v49.11.0** (802,600 records,
  214 families) plus the en-US localization table (549,229 strings).
- **Branch contents:** this folder, `data/gamedata/` in Parrot6/km.
- **Bulk data:** GitHub release
  [`gamedata-2026-12-10`](https://github.com/Parrot6/km/releases/tag/gamedata-2026-12-10)
  (asset `km-gamedata-2026-12-10.zip`). The zip is a release asset only —
  it is not committed to the repo.

## 2026-12-16 refresh: v49.12.1 (Season 5)

The committed family files were updated from the live game's client data
packs, **v49.12.1+172447.14644** (published 2026-12-11). Only records that
are new or whose values changed were rewritten; every other record is
byte-identical to the v49.11.0 extraction. The release zip below is still
the v49.11.0 package.

- `battle-equipment.json`: 48 new records (the three Wraithfrost tier-5
  pieces), 372 changed (Season 4 gear moved to tier 5, Fear bonuses became
  Burning bonuses on bp32/33 gear, stat rebalances, new English names).
- `upgrades.json`: 60 new, 513 changed. Season 2–5 upgrade costs now use
  the shared Power Rune (`mat.gen.powerrune`) with
  `formula:ceil(N*ifshardtag(...))` discounts in later seasons, plus new
  `.promo.b` recipes.
- `materials.json`: 21 new, 22 changed. `blueprints.json`: 37 new.
- `heroes.jsonl` (25), `hero-levels.json` (40), `levels.jsonl` (40),
  `champions.json` and `champion-passives.json`: the new mythic champion
  Skorvald Icemaw (`hero.und.off.t05.axem.gen2`, Freezing Blow).
- `abilities-full.jsonl`: 25 new (Freezing Blow), 100 changed.

## 2026-12-16 refresh: v49.13.0 traits (Ruthless)

Trait data checked against the live client packs **v49.13.0+172545.14683**
(decoded with `tools/bifdecode0.py`). All 900 existing trait records are
unchanged; the only new traits are the 13 levels of **Ruthless**
(`etr.inn.char.ruthl.1`–`.13`: Troop Damage, Machine Damage, DPS (Boulder)
Damage, Tank (Light) Health; levels 5–13 Mythical). Added:

- `traits.json`: the 13 Ruthless records.
- `materials.json`: `mat.etr.inn.char.ruthl` (Ruthless Mythical Token).
- `modifiers.json`: `mod.nob.army.mac.dmg`, `mod.nob.army.dps.bldr.dmg`,
  `mod.nob.army.tank.l.hp` (the three mods Ruthless introduced).

Ruthless is not in any `lt.traits` breeding table (it comes from swap coins
and the trait shop); the trait loot tables and noble roles are unchanged.

## 2026-12-19 refresh: v49.13.0 units (Frostspire Dragon)

`units.json` checked against the live client packs **v49.13.0+172545.14683**
(`client-loot`, decoded with `tools/bifdecode0.py`). All 1,195 existing unit
records are unchanged; the only new units are the four levels of the
Winterholm 2026 event boss **Frostspire Dragon**
(`un.dragon.npc.frst.boss10/20/30/40.wh26.1`). `scripties/enemyData.js` was
regenerated (`screenshot-tests/gen-enemy-data.mjs`) against the v49.13.0
`ct`/`cp` prototypes, which place it at Frostspire Barrow, levels 10-40.

## In this folder (committed)

Enriched per-family files, generated from the raw prototype DB with names
and descriptions resolved from the en-US localization table:

| File | Contents |
| --- | --- |
| `champions.json` | All 203 champion records (id, name, description, ability, per-rank levels) |
| `champion-passives.json` | Per-champion passive slots 1–3 with localized name/description and per-rank modifier amounts |
| `export-champion-passives.py` | Generator for `champion-passives.json` (see Rebuild) |
| `abilities-full.jsonl` | Every ability record, one JSON object per line |
| `heroes.jsonl` | Per-rank hero records (the `mods`/`armyMods` streams are the passives) |
| `hero-levels.json` | Per-level hero records (`level.hero.*`, levels 1–40) |
| `levels.jsonl` | Level records |
| `units.json` | All unit records |
| `buildings.json` | All building records |
| `battle-equipment.json` | All battle-equipment records |
| `blueprints.json` | All blueprint records |
| `upgrades.json` | All upgrade records |
| `traits.json` | All trait records |
| `modifiers.json` | All modifier records (`mod.*`) |
| `banners.json` | All banner records |
| `materials.json` | All material records |
| `dungeons.json` | All dungeon records |
| `elite-talents.json` | Elite talent records |
| `army-compositions.json` | Army composition records |
| `store.json` | Store records |
| `icon-name-maps.json` | Captured icon filename → game icon mapping |
| `icon-names-ordered.json` | Icon names in capture order |
| `research-tree.json` | Research tree dataset (296 nodes / 1,835 levels) |
| `player-city.json` | Player city records `ct.plc.1`–`40` (from the release zip's `prototypes/ct.jsonl`): 125x125 grid, wall length limits, and per-Keep-level building caps (`max`) |

## In the release zip (`km-gamedata-2026-12-10.zip`)

Too large or too raw for the repo; kept as a release asset:

- `extracted/quests.json` — the full quest dataset (~53 MB uncompressed).
- `extracted/loc-en-US/` — the complete en-US localization table
  (549,229 strings).
- `extracted/prototypes/` — the raw prototype DB: one `.jsonl` file per
  family (214 families, 802,600 records) plus `_index.json`.
- `joined/` — joined analysis sets (JSON + CSV): champions with slots,
  abilities and blueprints; buildings with prerequisites and costs;
  battle equipment with blueprints; resolved blueprints and crafting
  recipes; city templates; county groups and parcels; dungeons with
  biomes; mines with resource output; store offers; trait pools by role
  and quality; loot tables; wiki-ready cuts.

## Rebuild

- The enriched family files in this folder are generated from the raw
  prototype DB + en-US localization table in the release zip: resolve each
  record's name/description keys against the loc table and emit one file
  per family.
- `champion-passives.json` is regenerated by `export-champion-passives.py`:
  run it against `champions.json`, `heroes.jsonl` and the en-US loc table
  (paths are set at the top of the script). Passives are the mod streams on
  the per-rank hero records — a new modifier key appearing at rank 5, 10
  or 15 is passive slot 1, 2 or 3, and its amount is read at every rank
  from unlock to 25.

## Exclusions

No session or login material, no relay or network-capture data, no raw
client dumps, and no player data (e.g. recorded-babies exports with real
player names) is included in this folder or in the release zip.
