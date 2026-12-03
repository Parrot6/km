# How research bonuses work in Kingdom Maker's formulas

Generated 2026-12-03 from the build extraction at `~/workspace/km-gamedata/extracted/` (data version 49.11.0). Per-record notes for every research record are in `~/workspace/km-gamedata/research-notes.json`; the prerequisite graph is in `~/workspace/km-gamedata/research-tree.json`.

## The research population

- Research lives entirely in the `re` prototype family: **2,082 records = 343 nodes × their levels**. No research nodes exist in any other family (the one-record `research` family is just the research queue's definition; a few `bst` consumables carry a "tech" coding tag but are boost items, not tree nodes).
- The 343 nodes sit in five real trees — City 78, Combat 109, Siege 67, Noble 73, Titan 12 — plus a 3-node dummy test tree and one hidden treeless node (`re.hidden.explorer2`). Every node record carries its tree id and its `treeYX` grid position in that tree's UI.
- **105 of the 343 nodes grant no stat mod at all** (212 records). They are unlock nodes (unit unlocks, training unlocks…): their effect is existing — later research requires them by id.
- The other 238 nodes grant **146 distinct mod keys**. Each key has a definition in the `mod` family giving a `modType` (`add`, `mult`, or `tmult`) and a `type` — and **formulas consume mods by `type`, never by key**. E.g. every building-cost formula in the game reads the stat `buildcost`, and any owned mod whose definition has `type: buildcost` feeds it, subject to the definition's prototype/entity filters (which is how "building" vs "defence building" cost research stay separate).
- **Level values are totals, not increments.** A node's level-N record carries the node's full bonus at that level (Build Cost: 1%, 2%, 4%, …, 25% at level 10). You hold one level record per node, so the level-10 value *replaces* the level-1 value; bonuses stack **across different nodes** granting the same stat, never across levels of one node.

## The three combination rules (plus one special case)

Every formula in the game reads a modded stat through one of two functions, `mod(source,'<type>',DEFAULT)` or `rmod(source,'<type>',DEFAULT)`. The split is perfectly clean across all 7,017 distinct formulas in the build:

- `mod()` is used for **rates, stats and caps** (production rates, unit HP/DPS, baby-quality gates, XP rates, mine rates, capacities…).
- `rmod()` is used for **costs and times** (build/tech/craft/unit/promotion/deploy/heal costs; build/research/train/craft/heal times; unit setup time). 3,101 of its 3,524 formulas are wrapped in `ceil(…)` — costs and times come out as whole numbers, rounded up.

Against that split, the modTypes combine as follows.

### `add` — value = DEFAULT + Σ adds · **proven from the data**

Flat addition onto the formula's default. Proof case (trait reroll, `eq.1`):

```
paidRerollCost = min( mod(source,'traitpaidrerollmax',4000),
                      ceil( 20 × 1.2^rollcount / (mod(source,'traitpaidreroll',1) > 1 ? 1.5 : 1) ) )
```

The research node *Suspiciously Good Offspring* (`re.nob.dbl.quality2`) grants `traitpaidrerollmax: −2000` (`add`), and its mod's own loc text says "Reduce max reroll cost by 2000" — 4000 + (−2000) = 2000, exactly the loc wording. Caps work the same way: noble capacity is `mod(source,'elitemax',6)`, and the four Noble Size research nodes add +18 in total at max level → **cap 24**.

### `mult` under `mod()` — value = DEFAULT × (1 + Σ mults) · **strongly indicated**

All percentage bonuses on a stat are **added together first**, then applied once to the base. Every research `mult` value is a positive fraction with `displayType: "%"`, the loc wording is "increases likelihood / rate", and the defaults behave as bases (baby-quality gates below). Two +25% nodes give ×1.50, not ×1.5625. Nothing in the data contradicts this reading; the largest research-only sum on any `mod()` stat is +150% (troop HP, all-resources rate), which stays sane under it.

### `mult` under `rmod()` — value = ceil( DEFAULT × (1 − Σ mults) ) · **strongly indicated**

Research grants **positive** values on cost/time stats while its own text says "lower the costs of construction" — so inside `rmod()` the summed percentage works as a discount: base × (1 − Σ). Supporting evidence:

- With regular research only, the summed discount per key never exceeds 0.90 (Research Time keys: 0.35 + 0.25 + 0.30), i.e. the designers kept Σ < 1 so the factor stays positive.
- The only values that would break it are the joke **"Suspiciously Good"** one-level nodes granting exactly **1** (100%) on a cost/time key. Under (1 − Σ) one of those alone zeroes its cost/time — which is precisely what the name jokes about. If they are ever combined with regular nodes on the same key, the raw sum exceeds 1 and the engine must clamp at 0; the data alone can't show the clamp.
- The one alternative the data cannot formally exclude is Π(1 − v) per source (each source multiplying separately). It agrees with (1 − Σ) whenever a single source applies and differs only in multi-source stacking, which no formula exposes. The summed reading is preferred because it matches how `mult` behaves under `mod()` and how `add` stacks.

### `tmult` — a separate per-source multiplier · **proven pattern for costs**

`tmult` ("true mult") mods multiply the result **on their own**, outside the summed percentage. The proof is the `ctr.deflate.*` city traits: the record named `ctr.deflate.bld.res.100` grants five cost/time `tmult` mods at value **1**, `.82` grants 0.82, `.10` grants 0.1. Only a factor of (1 − v) makes "deflate 100" mean 100% off (×0 = free); ×(1 + v) would double the cost and ÷(1 + v) would make "100" mean 50%. So on cost/time stats, each `tmult` source multiplies by (1 − v). On bonus stats the direction flips with the stat: research's single `tmult` (special mining, below) multiplies its rate by (1 + v).

## Per system

### Baby quality gates — `mult` under `mod()` — closes the question this task started from

Each parent-quality record (`eq.1`–`eq.6`) holds gate values like:

```
formula:mod(source,'bbbim',0.35) + mod(source,'bbbim100',0)
```

The first term is the quality gate with the research/gear percentage applied; the second is the guarantee-potion term (`add` mods, zero research carriers — no research node grants any `*.guarantee` mod, although the definitions exist). Research grants exactly three rate mods here: **Impressive up to +100%** (`re.nob.quality1`, 3 levels: 11% / 44% / 100%), **Exceptional up to +300%** (`re.nob.quality2`, 5 levels → +3.0), **Legendary up to +500%** (`re.nob.quality3`, 5 levels → +5.0). There is **no Mythical research** — no research node grants a `bbbmy` rate mod.

Worked examples (gate value before the cascade picker runs):

| Gate | Base | Research maxed | Result |
|---|---|---|---|
| Impressive, Impressive-quality parent (eq.3) | 0.35 | ×(1 + 1.0) | **0.70** |
| Exceptional, Legendary-quality parent (eq.5) | 0.20 | ×(1 + 3.0) | **0.80** |
| Legendary, Mythical-quality parent (eq.6) | 0.15 | ×(1 + 5.0) | **0.90** |
| Mythical, Mythical-quality parent (eq.6) | 0.001 | no research exists | **0.001** (1 in 1,000) |

So the answer to the original open question: a `mult` research mod is **neither added as percentage points nor multiplied against a running total — all percentage bonuses on the stat are summed, and the base gate is multiplied by (1 + that sum)**. Research +100% doubles the gate; the underwear `mult` mods on the same stats (same `type`s, e.g. Impressive +25% at underwear level 4) enter the **same sum**, so research 100% + underwear 25% gives ×2.25, not ×2 × 1.25.

### Trait reroll cost — the proven worked example

From the `eq.1` formula above, first paid reroll (rollcount 0): without research, min(4000, ceil(20 / 1)) = **20 gold**. With *Suspiciously Good Offspring*: the `mult` mod `traitpaidreroll` becomes 1 × (1 + 0.33) = 1.33, which passes the formula's `> 1` test, so the divisor becomes 1.5 → ceil(20 / 1.5) = **14 gold**; and the `add` mod cuts the cost cap from 4000 to **2000**. (The loc text for the mult mod is literally "Reduce trait reroll cost" — the formula shows the reduction is a threshold switch, not a 33% scaling.)

### Interaction success — `add` under `mod()`

Research grants flat `add` bonuses to the `actionsuccess` stat for specific noble interactions (bribe, capture, evict, heist, jailbreak, sabotage — each mod definition is filtered to its interaction). The consuming formulas are of the shape `clamp(0, 0.9, … + mod(source,'actionsuccess',0) − mod(target,'actiondef',0) …)`: the research value (e.g. +0.10 at max) is **added as percentage points** to the success chance. Note research grants **no boink bonus** — boink reads the same `actionsuccess` stat but its own mod (`mod.eint.boink`) is filter-scoped to boink-tagged interactions, and no research mod is.

### Costs — `mult` under `rmod()`

One discount sum per cost stat, applied as ceil(base × (1 − Σ)):

- **Building cost** (`buildcost`, 385 formulas): both Build Cost nodes maxed → Σ = 0.50 → a 10,000 base cost becomes **5,000**. Defence buildings have their own key feeding the same stat via a separate mod definition, so the two lines stack on defence buildings only.
- **Research cost** (`techcost`, 314 formulas — this is what research itself costs): Research Cost nodes maxed → Σ = 0.65 → **35% of base**.
- **Crafting cost** (`craftcost`, 1,213 formulas — the most-consumed cost stat): city + equipment lines total Σ = 0.35 + 0.25 = 0.60 on their filtered subsets.
- Unit training, promotion, deploy and heal costs work identically (training Σ = 0.52, promotion Σ = 0.52, deploy Σ = 0.25, heal Σ = 0.41 at max).

### Times — `mult` under `rmod()`

Same discount shape on durations. Worked example: the Academy's own level-10 build time is `ceil(rmod(source,'queuerate',18180))`; the three regular Build Speed nodes sum to Σ = 0.65 → ceil(18180 × 0.35) = **6,363** (from 18,180). Research Speed on research jobs: Σ = 0.90 → research takes **10% of base time** at full research. Training, crafting and healing times follow the same rule (healing via the `healrate` stat). Trebuchet setup time (`unitsetup`) is the same pattern at Σ = 0.50.

### Production and yields — `mult` under `mod()`

Resource formulas chain two modded stats, e.g. a wood field: `mod(source,'genratewood',0.01064) × mod(source,'genrateall',1)`. Wood-specific research sums to +75% and the all-resources line to +150%, so at full research that field yields 0.01064 × 1.75 × 2.5 = **0.0466/s — 4.4× base**. Food/population/stone/silver rates and crop yield (`cropyield`) work the same way, each with its own specific line plus the shared `genrateall` factor where the formula includes it.

### Army stats — `mult` under `mod()`

Unit HP and DPS are per-unit formulas — Veteran Cavalry: `hp = mod(source,'unithp',5940)`, `dps = mod(source,'unitdps',55.8)`. Research feeds them through class-filtered keys (infantry/mounted/ranged/troop-wide, plus siege lines for machines): the troop-wide HP line alone sums to +150%, so that cavalry's HP becomes 5940 × 2.5 = **14,850** before its class line (mounted HP, +…% with its own filter) is added into the same sum. Building HP (`buildhp`: keep/wall/gate), platform & turret attack (`builddmg`) and range (`buildrng`), unit speed (`unitspd`), catapult AoE (`unitaoe`), trebuchet range (`unitrng`) and army carry/mine capacity (`unitload`) all follow the identical summed-percentage rule.

### Mining rates — `mult` under `mod()`, plus research's only `tmult`

Army mining reads `mod(source,'armyminerate',0.0277778)` (1/36 per second base). Ore/metal/gem/general lines add into the sum as ordinary `mult`s. The one-level node *Suspiciously Good Special Mining Multiplier* grants two mods on special mines: `spec.rate` +100% (`mult` → enters the sum) **and** `spec.rate.true` +25% (`tmult` → multiplies separately): combined effect on a special mine's rate from that node alone is ×(1 + 1.0) × 1.25 = **×2.5**.

### XP and speed — `mult` under `mod()`

Noble XP rate (`xprate`, 68 formulas), activity XP outputs for trading/mining/dungeons (`tradexp`, `minexp`, `dunxpout`) and noble road/reinforcement speed (`roadspd`) are all base × (1 + Σ) (the noble XP line totals +33% across its nodes; see the notes file for per-node values).

### Caps — `add` under `mod()`

Capacities are flat adds onto formula defaults: nobles `elitemax` 6 + 18 = **24**; nursery `nurserymax` 5 + 2 = **7**; role caps `rolemax` default 0 + per-role adds; armies per noble `armymax`; staged armies `stagedmax`/`stagedarmymax`. Battle size is the odd one: the formula is `10 + floor(mod(self,'armybattsize',0) / 5)`, and the two Battle Size nodes add 200 + 500 = 700 → **10 + 140 = 150**. Garrison size is the exception among caps — it is a `mult` (`garrmax`), so it scales the building's base capacity by (1 + Σ) (research Σ totals +75% across its nodes) instead of adding flat numbers.

## What the data cannot prove

- **Garrison defence (`garrdef`)** — granted by the Platform/Turret Defence lines (Σ = 0.30 / 0.25), consumed via `rmod()` on platform buildings whose base is a fraction below 1 (`rmod(source,'garrdef',0.26)`). It is the one `rmod()` stat that is not a cost or a time. If it follows the discount pattern, the stat is a damage-taken factor and research lowers it; if it is a mitigation fraction, research should raise it. The prototype data does not say which. **Unprovable from the data.**
- **Four stats no formula ever reads**: `unitdmg` (City Defence Attack line), `armymineprot` (Mine Protection line), `grddetectsuccess` (Guard Detection line), `staterec` (the Defeat Recovery / "Spent" cooldown lines, three keys). No `mod()`/`rmod()` call anywhere in the 214 families references them. If these bonuses work in game, engine code outside the prototype data applies them (combat and noble-state systems are the plausible homes); their combination rule **cannot be verified from the data**. The Mine Protection joke node granting exactly 1 (100%) hints at a percentage-of-loot-protected reading, nothing more.
- **Five mod keys with no definition at all**: the "Damage vs Buildings" combat lines and the PvE/PvP joke nodes grant `bst.re.*` keys that appear in no `mod` record — there is no `modType` or `type` for them anywhere in the extraction, so their effect and combination rule are **entirely unverifiable from the data** (legacy or boost-system keys are the likely explanations).
- **Multi-source `mult` stacking under `rmod()`**: (1 − Σ) vs Π(1 − v) is indistinguishable in every formula present, as discussed above; (1 − Σ) is the better-supported reading, not a proven one.
- Whether the "Suspiciously Good" nodes (all one level, low Academy requirements, joke names — PvE/PvP damage, build/research/training/healing speed at 100%, the reroll node) are actually obtainable in the live game cannot be told from the data; they sit in the real trees with real prerequisites.

## Method, briefly

All 2,082 `re` records were grouped into their 343 nodes; every granted key was resolved through the `mod` family's definitions; all 7,017 distinct `formula:` strings in the extraction were harvested and every `mod()`/`rmod()` call indexed by stat type, so each research stat's consumption (function, formula count, example shapes) is traced exhaustively rather than sampled. Loc names/descriptions were used as evidence for intended direction (discount vs bonus) throughout.
