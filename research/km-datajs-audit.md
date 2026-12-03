# KM Companion data.js audit — app vs extracted game data (49.11.0)

*Report-only (2026-12-03, job km-data-map-tonight). App source: Parrot6/km `main`, `scripties/data.js`, fetched fresh from raw.githubusercontent.com. Game source: `~/workspace/km-gamedata/extracted/` (dataVersion 49.11.0). Nothing in the app was modified.*

## Headline counts (for the combined report)

- **Traits (innate lines, `etr.inn.*`): 283 line×tier cells MATCH, 42 VALUE MISMATCH, 2 EMPTY IN APP (app cell blank, game has data), 15 whole lines MISSING IN APP, 15 app lines with no game counterpart.** Game innate lines: 115; app trait lines: 115 (+27 Ultras mythical-ladder lines).
- **Champions: 64 of the app's 68 curated champions match a game champion by name; 133 game champions (of 203) are absent from data.js; 4 app names have no game counterpart.** The app set is a curated playable subset — most of the 133 absent are NPC/boss/specialist/template champions, but the gap is total, not sampled.
- **Banners: app carries a 48-entry type/tier summary vs 505 individual game banner records; 4 app banner names not found in game names: ['Mud Fist Banner', 'Sand Fist Banner', 'Ice Fist Banner', 'Obsidian Fist Banner'].**
- **Units: app `unitNames` lists 27 names vs 1195 game unit records; 23 app names not found among game unit names.** Per-unit stat comparison is not reliably keyable (see Units section).

## How trait values were compared (read before treating a mismatch as an error)

data.js stores **display text** (`+5% Army Damage & -20% Army Health`); the game stores **mod fractions** (`mod.nob.army.dmg: 0.05`). Comparison: the multiset of % numbers in the app cell vs the multiset of game mod values ×100 (mods with |value| ≤ 3 only). Equal = MATCH. A VALUE MISMATCH therefore means one of: (a) a real value error in data.js, (b) a game mod that has no % display in the app text (flat/non-% mods), or (c) tier-6/Ultras ladder alignment (app Ultras cells are the mythical upgrade ladder; compared against the game's tier-6 base record, level 5). Both sides are printed for every mismatch so each can be judged. Tier mapping: game level→tier 1→2, 2→3, 3→4, 4→5, 5+→6; the game's own `tier` field was preferred where present. Game scope: innate traits only (`etr.inn.*`, 754 of 900 etr records) — potions, status and timed traits in the game data have no data.js counterpart by design.

## Traits — EMPTY IN APP (worst: app shows nothing, game has full data)

- **Formidable tier 2** (`etr.inn.pys.formi.1`): app cell blank; game mods: `{"mod.nob.army.hp.trp": 0.05}`
- **Formidable tier 3** (`etr.inn.pys.formi.2`): app cell blank; game mods: `{"mod.nob.army.hp.trp": 0.05, "mod.nob.army.dmg.trp": 0.05}`

## Traits — MISSING IN APP (whole lines)

- **Disingenuous** — game tiers [2, 3, 4, 5], ids: `etr.inn.char.disin`, `etr.inn.char.disin.2`, `etr.inn.char.disin.3`, `etr.inn.char.disin.4`
- **Mythical Bellicose** — game tiers [6], ids: `etr.inn.char.belli.5`
- **Mythical Exacting** — game tiers [6], ids: `etr.inn.cog.exact.5`
- **Mythical Excavator (Gem)** — game tiers [6], ids: `etr.inn.cog.excav.gem.5`
- **Mythical Excavator (Metal)** — game tiers [6], ids: `etr.inn.cog.excav.met.5`
- **Mythical Excavator (Mineral)** — game tiers [6], ids: `etr.inn.cog.excav.min.5`
- **Mythical Formidable** — game tiers [6], ids: `etr.inn.pys.formi.5`
- **Mythical Intrepid** — game tiers [6], ids: `etr.inn.char.intre.5`
- **Mythical Lightfooted** — game tiers [6], ids: `etr.inn.pys.light.5`
- **Mythical Meticulous (Gem)** — game tiers [6], ids: `etr.inn.cog.metic.gem.5`
- **Mythical Meticulous (Metal)** — game tiers [6], ids: `etr.inn.cog.metic.met.5`
- **Mythical Meticulous (Mineral)** — game tiers [6], ids: `etr.inn.cog.metic.min.5`
- **Mythical Observant** — game tiers [6], ids: `etr.inn.char.obser.5`
- **Mythical Perceptive** — game tiers [6], ids: `etr.inn.char.perce.5`
- **Mythical Thrillseeking** — game tiers [6], ids: `etr.inn.char.thril.5`

## Traits — VALUE MISMATCH (both sides printed)

- **Acrophobic tier 2** (`etr.inn.phob.acrop`) — app: `-90% Dungeon Speed & -90% Mining Rate &-90% Mine Defense & -90% City Defense` → [-90, -90, -90, -90]; game mods `{"mod.nob.dung.speed": -0.9}` → [-90]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Agoraphobic tier 2** (`etr.inn.phob.agora`) — app: `-90% Trading Speed & -90% Trading Payout &-90% Trading Costs & -90% Charm Success` → [-90, -90, -90, -90]; game mods `{"mod.nob.trade.dur": -0.9}` → [-90]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Algophobic tier 2** (`etr.inn.phob.algop`) — app: `-90% Assault Success & -90% Defeat Recovery &-90% Army Deploy Cost Efficiency & -90% Army Speed` → [-90, -90, -90, -90]; game mods `{"mod.eint.assault": -0.9}` → [-90]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Bashful tier 2** (`etr.inn.char.bashf`) — app: `+5% Charm Success & -20% Threaten Success` → [-20, 5]; game mods `{"mod.eint.charm": 0.05}` → [5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Bellicose tier 4** (`etr.inn.char.belli.3`) — app: `+5% DPS (Bolt) Damage & +5% Army Speed & +6% Tank (Heavy) Health` → [5, 5, 6]; game mods `{"mod.nob.army.spd": 0.05, "mod.nob.army.tank.h.hp": 0.06, "mod.nob.army.dps.blt.dmg": 0.12}` → [5, 6, 12]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Boorish tier 2** (`etr.inn.char.boori`) — app: `+5% Threaten Success & -20% Charm Success` → [-20, 5]; game mods `{"mod.eint.threaten": 0.05}` → [5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Careless tier 2** (`etr.inn.char.carel`) — app: `-5% Dungeon Speed & -5% Mining Rate &-5% Load Protection & -5% Travel Speed` → [-5, -5, -5, -5]; game mods `{"mod.nob.dung.speed": -0.05}` → [-5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Claustrophobic tier 2** (`etr.inn.phob.claus`) — app: `-90% Charm Success & -90% Evict Success &-90% Blackmail Success & -90% Army Deploy Cost Efficiency` → [-90, -90, -90, -90]; game mods `{"mod.nob.mine.rate": -0.9}` → [-90]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Corrupt tier 2** (`etr.inn.char.corru`) — app: `-20% Charm Success & +5% Sabotage Success` → [-20, 5]; game mods `{"mod.eint.charm": -0.05, "mod.eint.sabotage": 0.05}` → [-5, 5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Cowardly tier 2** (`etr.inn.char.cowar`) — app: `-5% Threaten Success & -5% Dungeon Speed &-5% Assault Success` → [-5, -5, -5]; game mods `{"mod.eint.threaten": -0.05, "mod.nob.dung.speed": -0.05}` → [-5, -5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Cunning tier 6** (`etr.inn.cog.cunni.5`) — app: `+10% Army Deploy Cost Eff. & +11% Army Health &+11% Army Damage & +6% Army Healing Speed` → [6, 10, 11, 11]; game mods `{"mod.nob.deploycost": 0.11, "mod.nob.army.hp": 0.11, "mod.nob.army.dmg": 0.11, "mod.nob.army.heal": 0.06}` → [6, 11, 11, 11]. Basis: Ultras[0] (mythical ladder level 5) vs game tier-6 base record (level 5)
- **Dense tier 2** (`etr.inn.cog.dense`) — app: `-5% Trade Payout & -5% Blackmail Success &-5% Bribe Success` → [-5, -5, -5]; game mods `{"mod.nob.trade.payout": -0.05}` → [-5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Devious tier 2** (`etr.inn.cog.devio`) — app: `+5% Sabotage Success & +5% Open Gates Success &-20% Charm Success` → [-20, 5, 5]; game mods `{"mod.eint.sabotage": 0.05, "mod.eint.opengates": 0.05}` → [5, 5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Devoted tier 3** (`etr.inn.char.devot.2`) — app: `+5% Propose Success & +5% Charm Success` → [5, 5]; game mods `{"mod.eint.propose": 0.1, "mod.eint.charm": 0.05}` → [5, 10]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Fanatical tier 2** (`etr.inn.char.fanat`) — app: `+5% Army Damage & -20% Army Health` → [-20, 5]; game mods `{"mod.nob.army.dmg": 0.05, "mod.nob.army.hp": -0.05}` → [-5, 5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Feeble tier 2** (`etr.inn.pys.feebl`) — app: `-10% Threaten Success & -5% Assault Success &-5% Army Speed` → [-10, -5, -5]; game mods `{"mod.eint.threaten": -0.1}` → [-10]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Fertile tier 3** (`etr.inn.pys.ferti.2`) — app: `+10% Boink Success &Non-stacking Conception Chance bonus` → [10]; game mods `{"mod.eint.boink": 0.1, "mod.etr.fertility": 0.15}` → [10, 15]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Fertile tier 4** (`etr.inn.pys.ferti.3`) — app: `+10% Boink Success & +5% Charm Success &Non-stacking Conception Chance bonus` → [5, 10]; game mods `{"mod.eint.boink": 0.1, "mod.eint.charm": 0.05, "mod.etr.fertility": 0.15}` → [5, 10, 15]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Fertile tier 5** (`etr.inn.pys.ferti.4`) — app: `+20% Boink Success & +10% Charm Success &Non-stacking Conception Chance bonus` → [10, 20]; game mods `{"mod.eint.boink": 0.2, "mod.eint.charm": 0.1, "mod.etr.fertility": 0.15}` → [10, 15, 20]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Foolish tier 2** (`etr.inn.char.fooli`) — app: `-10% Bribe Defense & -5% Blackmail Defense &-10% Army Deploy Cost Efficiency` → [-10, -10, -5]; game mods `{"mod.eint.bribe.def": -0.1}` → [-10]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Foul Mouthed tier 2** (`etr.inn.char.foul`) — app: `+5% Threaten Success & -20% Charm Success` → [-20, 5]; game mods `{"mod.eint.threaten": 0.05, "mod.eint.charm": -0.05}` → [-5, 5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Gamophobic tier 2** (`etr.inn.phob.gamop`) — app: `-90% Propose Success & -90% Charm Success &-90% Kiss Success & -90% Boink Success` → [-90, -90, -90, -90]; game mods `{"mod.eint.propose": -0.9}` → [-90]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Genophobic tier 2** (`etr.inn.phob.genop`) — app: `-90% Kiss Success & -90% Kiss Success &-90% Charm Success` → [-90, -90, -90]; game mods `{"mod.eint.kiss": -0.9}` → [-90]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Glass Jawed tier 2** (`etr.inn.pys.glass`) — app: `-5% Assault Defense & -5% Army Health &-5% Defeat Recovery` → [-5, -5, -5]; game mods `{"mod.eint.assault.def": -0.05}` → [-5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Intrepid tier 4** (`etr.inn.char.intre.3`) — app: `+10% Explore Recovery (Small Dungeon) & +10% Explore Recovery (Med Dungeon) &+10% Explore Recovery (Large Dungeon)` → [10, 10, 10]; game mods `{"mod.nob.dung.recov.sm": 0.1, "mod.nob.dung.recov.med": 0.1, "mod.nob.dung.recov.lrg": 0.1, "mod.nob.dung.recov.mas": 0.1}` → [10, 10, 10, 10]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Intrepid tier 5** (`etr.inn.char.intre.4`) — app: `+20% Explore Recovery (Small Dungeon) & +20% Explore Recovery (Med Dungeon) &+20% Explore Recovery (Large Dungeon) & +20% Travel Speed (Dungeon)` → [20, 20, 20, 20]; game mods `{"mod.nob.dung.recov.sm": 0.2, "mod.nob.dung.recov.med": 0.2, "mod.nob.dung.recov.lrg": 0.2, "mod.nob.dung.recov.mas": 0.2, "mod.nob.roadspeed.dungeon": 0.2}` → [20, 20, 20, 20, 20]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Irrational tier 2** (`etr.inn.cog.irrat`) — app: `-5% Charm Success & -5% Threaten Defense &-5% Army Deploy Cost Efficiency` → [-5, -5, -5]; game mods `{"mod.eint.charm": -0.05}` → [-5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Koinoniphobic tier 2** (`etr.inn.phob.koino`) — app: `-90% Room Guarding Effectiveness & -90% Travel Speed (Dungeon) &Non-stacking penalty to Room Boosting/Room Helping` → [-90, -90]; game mods `{"mod.eint.roomboost": -0.9}` → [-90]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Melancholic tier 2** (`etr.inn.char.melan`) — app: `+5% Charm Defense & -5% Charm Success &-5% Boink Success` → [-5, -5, 5]; game mods `{"mod.eint.charm.def": 0.05, "mod.eint.charm": -0.05}` → [-5, 5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Naive tier 2** (`etr.inn.cog.naive`) — app: `-5% Charm Defense & -5% Bribe Defense &-5% Kiss Defense & -5% Boink Defense` → [-5, -5, -5, -5]; game mods `{"mod.eint.charm.def": -0.05, "mod.eint.bribe.def": -0.05}` → [-5, -5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Nervous tier 2** (`etr.inn.char.nervo`) — app: `-5% Threaten Success & -5% Travel Speed &-5% Dungeon Speed & -10% Army Deploy Cost Efficiency` → [-10, -5, -5, -5]; game mods `{"mod.eint.threaten": -0.05}` → [-5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Nyctophobic tier 2** (`etr.inn.phob.nycto`) — app: `-90% Travel Speed (Dungeon) & -90% Explore Recovery &-90% Dungeon Speed` → [-90, -90, -90]; game mods `{"mod.nob.roadspeed.dungeon": -0.9}` → [-90]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Pacifistic tier 2** (`etr.inn.char.pacif`) — app: `-5% Threaten Success & -10% Assault Success &-10% Army Damage & -10% Army Health` → [-10, -10, -10, -5]; game mods `{"mod.eint.threaten": -0.05, "mod.eint.assault": -0.1}` → [-10, -5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Pugilistic tier 2** (`etr.inn.char.pugil`) — app: `+5% Threaten Success & -20% Charm Success` → [-20, 5]; game mods `{"mod.eint.threaten": 0.1, "mod.eint.charm": -0.05}` → [-5, 10]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Scattered tier 2** (`etr.inn.cog.scatt`) — app: `-5% Bribe Defense & -5% Army Damage &-5% Army Health` → [-5, -5, -5]; game mods `{"mod.eint.bribe.def": -0.05, "mod.nob.army.dmg": -0.05}` → [-5, -5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Shady tier 2** (`etr.inn.char.shady`) — app: `-20% Charm Success & +5% Heist Success` → [-20, 5]; game mods `{"mod.eint.charm": -0.05, "mod.eint.heist": 0.05}` → [-5, 5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Sociophobic tier 2** (`etr.inn.phob.socio`) — app: `-90% Charm Success & -90% Evict Success &-90% Blackmail Success & -90% Army Deploy Cost Efficiency` → [-90, -90, -90, -90]; game mods `{"mod.eint.charm": -0.9}` → [-90]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Squeamish tier 2** (`etr.inn.cog.squea`) — app: `-5% Defeat Recovery & -5% Army Healing Speed &-5% Assault Defense` → [-5, -5, -5]; game mods `{"mod.est.defeat.rec": -0.05, "mod.nob.army.heal": -0.05}` → [-5, -5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Unfriendly tier 2** (`etr.inn.char.unfri`) — app: `-20% Charm Success & +5% Charm Defense` → [-20, 5]; game mods `{"mod.eint.charm": -0.05, "mod.eint.charm.def": 0.05}` → [-5, 5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Unreliable tier 2** (`etr.inn.char.unrel`) — app: `Non-stacking penalty to Room Boosting and Room Helping Effectiveness` → []; game mods `{"mod.eint.roomboost": -0.05, "mod.eint.roomhelp": -0.05}` → [-5, -5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Unsightly tier 2** (`etr.inn.pys.unsig`) — app: `-5% Charm Success & -5% Kiss Success &-5% Boink Success` → [-5, -5, -5]; game mods `{"mod.eint.charm": -0.05, "mod.eint.kiss": -0.05}` → [-5, -5]. Basis: app tier cell (tiers 2-6, 5 cells) vs game record of that tier (lowest level in tier)
- **Wise tier 6** (`etr.inn.cog.wise.5`) — app: `+20% Army Deploy Cost Eff. & +12% Army Health &+10% Army Damage & +6% Army Speed` → [6, 10, 12, 20]; game mods `{"mod.nob.deploycost": 0.2, "mod.nob.army.hp": 0.12, "mod.nob.army.dmg": 0.1, "mod.nob.army.spd": 0.05}` → [5, 10, 12, 20]. Basis: Ultras[0] (mythical ladder level 5) vs game tier-6 base record (level 5)

## Traits — MISSING IN GAME (app-only lines; name variants checked by exact display name)

- **Disingenious** (app list: Interaction)
- **Inbred** (app list: Other)
- **Bastard** (app list: Other)
- **Small Dungeon Cooldown** (app list: Special)
- **Med. Dungeon Cooldown** (app list: Special)
- **Large Dungeon Cooldown** (app list: Special)
- **Married** (app list: Special)
- **Heartbreak** (app list: Special)
- **Frail** (app list: Special)
- **Prisoner** (app list: Special)
- **Ransomed** (app list: Special)
- **Condemned** (app list: Special)
- **Drink Me Drink** (app list: Special)
- **Eat Me Cookie** (app list: Special)
- **Head Shrinking Powder** (app list: Special)

## Spotlight: Bellicose (the gap Matthew already knew about)

App cells (tiers 2–6): `{"2": "", "3": "", "4": "+5% DPS (Bolt) Damage & +5% Army Speed & +6% Tank (Heavy) Health", "5": "+10% Bonus Damage to Structures & +12% DPS (Bolt) Damage & +5% Army Speed & +12% Tank (Heavy) Health", "6": "+11% Bonus Damage to Structures & +14% DPS (Bolt) Damage & +5% Army Speed & +14% Tank (Heavy) Health"}`

Game records (`etr.inn.char.belli`, every level):
- `etr.inn.char.belli.10` tier 6 "Mythical Bellicose 2": mods `{"bst.elite.combat.dmg.bld": 0.16, "mod.nob.army.spd": 0.07, "mod.nob.army.tank.h.hp": 0.2, "mod.nob.army.dps.blt.dmg": 0.2}`
- `etr.inn.char.belli.11` tier 6 "Mythical Bellicose 3": mods `{"bst.elite.combat.dmg.bld": 0.17, "mod.nob.army.spd": 0.1, "mod.nob.army.tank.h.hp": 0.22, "mod.nob.army.dps.blt.dmg": 0.22}`
- `etr.inn.char.belli.12` tier 6 "Mythical Bellicose 3": mods `{"bst.elite.combat.dmg.bld": 0.18, "mod.nob.army.spd": 0.1, "mod.nob.army.tank.h.hp": 0.23, "mod.nob.army.dps.blt.dmg": 0.23}`
- `etr.inn.char.belli.13` tier 6 "Mythical Bellicose 3": mods `{"bst.elite.combat.dmg.bld": 0.2, "mod.nob.army.spd": 0.12, "mod.nob.army.tank.h.hp": 0.25, "mod.nob.army.dps.blt.dmg": 0.25}`
- `etr.inn.char.belli.3` tier 4 "Bellicose 3": mods `{"mod.nob.army.spd": 0.05, "mod.nob.army.tank.h.hp": 0.06, "mod.nob.army.dps.blt.dmg": 0.12}`
- `etr.inn.char.belli.4` tier 5 "Bellicose 4": mods `{"bst.elite.combat.dmg.bld": 0.1, "mod.nob.army.spd": 0.05, "mod.nob.army.tank.h.hp": 0.12, "mod.nob.army.dps.blt.dmg": 0.12}`
- `etr.inn.char.belli.5` tier 6 "Mythical Bellicose 1": mods `{"bst.elite.combat.dmg.bld": 0.11, "mod.nob.army.spd": 0.05, "mod.nob.army.tank.h.hp": 0.14, "mod.nob.army.dps.blt.dmg": 0.14}`
- `etr.inn.char.belli.6` tier 6 "Mythical Bellicose 1": mods `{"bst.elite.combat.dmg.bld": 0.12, "mod.nob.army.spd": 0.05, "mod.nob.army.tank.h.hp": 0.15, "mod.nob.army.dps.blt.dmg": 0.15}`
- `etr.inn.char.belli.7` tier 6 "Mythical Bellicose 1": mods `{"bst.elite.combat.dmg.bld": 0.13, "mod.nob.army.spd": 0.05, "mod.nob.army.tank.h.hp": 0.16, "mod.nob.army.dps.blt.dmg": 0.16}`
- `etr.inn.char.belli.8` tier 6 "Mythical Bellicose 2": mods `{"bst.elite.combat.dmg.bld": 0.14, "mod.nob.army.spd": 0.07, "mod.nob.army.tank.h.hp": 0.18, "mod.nob.army.dps.blt.dmg": 0.18}`
- `etr.inn.char.belli.9` tier 6 "Mythical Bellicose 2": mods `{"bst.elite.combat.dmg.bld": 0.15, "mod.nob.army.spd": 0.07, "mod.nob.army.tank.h.hp": 0.19, "mod.nob.army.dps.blt.dmg": 0.19}`

The game holds the full per-level ladder (levels 3–13, tier 6 = levels 5–13); the app's Mythical cell comes from its separate Ultras ladder. Where the app is blank at low tiers, the game records at those levels are the fill source.

## Champions

App `Champions` is a hand-curated object of 68 entries (Name/Rarity/Class/Troop/passives, wiki-sourced URLs). 64 names match game champions exactly. 4 app names have no game counterpart: AlkaztheRed, Farrah Silverstar, MeiLin, Thorvald Uronbol. 49 matched entries carry an app Class that differs from the game role — the app Class is a coarse bucket, the game role is the slot taxonomy (officer/engineer/tank/dps/titan/miner/garrison); treat as a derivation difference, not an error.

Game champions absent from data.js (133) — full list in `datajs-audit.json`; by tag, most are npc/boss/specialist/template records. The playable-looking absentees should be reviewed against champions.json before concluding the app is incomplete by design.

## Banners

App Banners is a 48-entry type/tier summary, not a per-item catalog; game has 505 individual banner records. Presence compared at display-name level only.

## Units

data.js wikiMilitaryUnits is a positional wiki scrape (stat blocks without unit-name keys), so per-unit value comparison is not reliably keyable; unitNames list compared by name. Known from MEMORY: the app Units catalog is out of sync with the game.
App names not found in game unit names: Militia Swordsmen, Swordsmen, Veteran Swordsmen, Royal Swordsmen, Militia Archers, Archers, Veteran Archers, Royal Archers, Axemen, Veteran Axemen, Royal Axemen, Crossbowmen, Veteran Crossbowmen, Royal Crossbowmen, Catapults, Heavy Catapults, Giant Catapults, Rockbreakers, Heavy Rockbreakers, Giant Rockbreakers, Trebuchets, Heavy Trebuchets, Giant Trebuchets

## Other data.js datasets with game counterparts

- **Talent tiers / promote costs** (`TalentTiers*`, `PromoteCosts*`, per-role description objects): counterpart is `etal` (469 elite talents) + `erol` (69 roles, with xpLevels/pointLevels/powerLevels arrays). The app structures these per role-class with hand text; a value-level diff needs the app's role-class → erol mapping settled first — flagged as follow-up, not silently skipped: counts here are presence-level only.
- **XPcosts**: counterpart `level`/`erol.xpLevels` + `xp` family (3 XP currencies). Presence-level only, same reason.
- **BUILDING_TYPES**: counterpart `bld` (1,834 building levels). Presence-level only.
- **wanderingMerchant**: trade tables; the game-side counterpart is the `con`/`lt` trade machinery — no single flat table exists game-side, so no honest cell-level diff is possible from the extraction alone.
- **KnownShards / map pins / newStates**: app-curated world data; the game prototype data holds NO equivalent (see the location section of km-data-map.md) — these are app-only by necessity, not gaps.

*Machine-readable full detail: `~/workspace/km-gamedata/datajs-audit.json`.*
---

## CORRECTION (2026-12-03, from the v1.202 fix build — read before citing the mismatch list)

The tier-2 comparisons in this audit were made against each line's level-less BASE record (e.g. `etr.inn.char.bashf`). The game never drops base records: loot tables reference the `.1` (level-1) records 4–40× per line and the base ids 0 times, and the `.1` records carry explicit `level: 1` / `tier: 2` fields. **Under the level-true alignment (tier 2 → `.1` record), the app matches the game in every "bucket 2" cell** — Bashful's −20% Threaten, Fanatical's −20% Army Health, Pugilistic's +5%/−20%, Melancholic's −5% Boink are all real (they live in the `.1` records). The "systematic −20% vs −5% social rebalancing" reading was an artifact of the wrong record set; there are two record sets and the audit picked the template set for tier 2 only. The same artifact explains most of bucket 1 (e.g. `acrop.1` carries all four −90% mods). Genuine errors fixed in v1.202: Bellicose t4, Devoted t3, Formidable t2/t3 (blank), Cunning t6, Wise t6, Intrepid t4/t5/t6, Perceptive t6. Level-true re-run after the fix: MATCH 336, MISMATCH 5 (Fertile ×4 by design — the fake-fertility mod displays as unquantified text — and Claustrophobic ×1 bucket-1 fan-out), EMPTY 0.
