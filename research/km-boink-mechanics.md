# KM Boink / Breeding Mechanics — what the extracted client data actually contains

Source: `~/workspace/km-gamedata/extracted/prototypes/*.jsonl` (prototype DB 49.11.0) and the en-US loc table (`extracted/loc-en-US/localization/kmdata.en-US.json`). Every claim below is tied to a record id. Where the mechanism lives in game code (the interaction `scriptId`s run compiled/server logic — the client build is Unity WASM), the prototypes only hold the declarative inputs, and this document says so explicitly rather than guessing.

**Headline:** Matthew's suspicion is confirmed. The `lt.traits.*` tables are noble-generation tables (they hang off the `erol` role records), and nothing in the boink/baby path references them. Baby *quality* odds, however, ARE fully in the data — they live on the `eq` quality records. Baby *trait inheritance* is described by exactly one loc sentence and no mechanics data anywhere.

---

## 1. The boink interaction

Records: family `eint` (71 records). The boink variants:

| Record | Situation | successChance |
|---|---|---|
| `eint.m3.boink` | unmarried, at home, target NOT family | formula (below) |
| `eint.m3.boink.public` | unmarried, NOT at home (+ `est.embarrassed` on success) | same formula |
| `eint.m3.boink.family` | target IS family (`relations: ["family"]`) | same formula |
| `eint.m3.boink.married` | married, at home | **1 (always succeeds)** |
| `eint.m3.boink.married.public` | married, NOT at home (+ `est.embarrassed`) | formula with base **0.5** instead of 0.35 |
| `eint.m3.boink.married.nux*` (4 records) | tutorial variants | 1 |
| `eint.m3.boink.passion2024.*` (10 records) | Boink Berry event variants | married = 1; unmarried = same 0.35 formula |

**The success formula** (`eint.m3.boink.successChance`, verbatim):

```
clamp(0, 0.9,
  0.35
  + hastraittag(source, 'fertile') * 0.5
  + (pow(romance(source, target)/100, 2) / 100)
  + mod(source, 'actionsuccess', 0)
  − mod(target, 'actiondef', 0)
)
```

So: **base 35%**, **+50% if the source carries any `fertile`-tagged trait**, + a romance term (small on a 0–100 romance scale: max +0.01), + the source's Boink Success mods, − the target's Boink Defense mods, **hard-capped at 90%** (floor 0). `successFormulaParts` confirms the intended reading: `bonus / romance / actionsuccess / actiondef`.

**Eligibility** (both source and target, from `parts.*.filter`): player-owned elites, stage adult or elder, NOT `est.boinked` (Spent), and excluding traits `etr.pris`, `etr.inn.rpls`, `etr.inn.phob.geno`, `etr.tortured`; source also excludes trait tags `no-atr` and `exhst`. Unmarried variants additionally require the conversation state `est.kissed` on the pair and `eliteCheck: "nursery"` (nursery capacity is checked — loc `action.no.baby.full.message`: *"Your Nursery is full! Boinking is just for fun and will not produce a baby until you mature one of the babies in your Nursery."*). Location: a city. There is **no resource cost** in any boink record.

**On success** (per part, both nobles unless noted):
- `est.boinked` ("Spent") applied, `etr.virgin` removed.
- Unmarried variants: `family: formula:20 * max(0.5, abs(qualitylevel(source) − qualitylevel(target)))` — a family/bond gain that grows with the quality gap between the pair.
- Married at-home variant: `mat.elite.xp: 20` to each instead of the family gain.
- Public variants: also `est.embarrassed`.
- A baby is **not** in the interaction record at all — see §3. Loc proves success ≠ baby: `action.no.baby.message` = *"At least they had fun! No babies from your adventures this time."*

**On hard failure** (`parts.source.hardFailure`): source gains `est.rejected` ("Rejected"; its record `est.rejected` also carries `mod.eint.boink: −0.5` while it lasts) and an Intimidation "shaken" application driven by the pair's `etal.intimidation` talents. The data does not state what distinguishes a hard failure from an ordinary failure — that split is in the `boink` script, not the prototypes.

**Spent / cooldown:** `est.boinked` (loc name "Spent", desc *"You need to cool off before you can be romantic again!"*) blocks kiss/boink actions (`actionBlockTags: ["kiss","boink"]`) and removes `est.charmed`/`est.kissed` on apply. **Its duration is NOT in the prototype data** — the `est` family (49 records) has no time/duration field on any record; the duration is assigned by the interaction script at runtime. The Boink Berry items (`con.pot.passion2024.*`) swap in named shorter Spent states instead: `est.passion2024.boinked.0min` (loc desc for the Epic berry: recovery *"only 3 seconds!"*), `.2min`, `.5min`, `.5min.common` — granted when the target carries the berry's `boinkberry` trait tag (see the `est.boinked: formula:1−hastraittag(target,'boinkberry')` reward split in the passion2024 records). A deleted older state, `est.boinked.married` (`del: true`), carried `mod.eint.boink: −0.75` and is not live content.

---

## 2. Baby quality — base odds

**The base odds live on the `eq` family** — `eq.1`…`eq.6`, one record per noble quality (1 Runt · 2 Normal · 3 Impressive · 4 Exceptional · 5 Legendary · 6 Mythical). Each record's `qualityPercentages` is a 7-slot array: index 0 is `null`, indices 1–6 are the values for baby qualities Runt→Mythical **for a parent of that record's quality**. Entries at/below the parent's own quality are mostly the literal `1`; entries above are formulas whose `mod(source,'bbbXX',DEFAULT)` default is the base value (the `+ mod(source,'bbbXX100',0)` term is where guarantee potions add in — §2b):

| Parent quality (record) | Runt | Normal (`bbbno`) | Impressive (`bbbim`) | Exceptional (`bbbex`) | Legendary (`bbble`) | Mythical (`bbbmy`) |
|---|---|---|---|---|---|---|
| 1 Runt (`eq.1`) | 1 | 0.4 | 0.025 | 0 | 0 | 0 |
| 2 Normal (`eq.2`) | 1 | 0.98 | 0.2 | 0.0125 | 0 | 0 |
| 3 Impressive (`eq.3`) | 1 | 1 | 0.35 | 0.025 | 0.002 | 0 |
| 4 Exceptional (`eq.4`) | 1 | 1 | 0.5 | 0.15 | 0.005 | 0.0001 |
| 5 Legendary (`eq.5`) | 1 | 1 | 0.5 | 0.2 | 0.075 | 0.0007 |
| 6 Mythical (`eq.6`) | 1 | 1 | 0.9 | 0.34 | 0.15 | 0.001 |

**How these numbers become a probability is NOT stated in the prototype data** — `qualityPercentages` is referenced by no other prototype family (grep across all 214 families: only `eq.jsonl`), so the picker is engine/script code. Two readings fit the stored values, and they give materially different distributions:

- **Reading A — normalized weights** (the array is a weight vector, divided by its sum). E.g. `eq.6` → Runt 29.5% / Normal 29.5% / Impressive 26.5% / Exceptional 10.0% / Legendary 4.4% / Mythical 0.03%. `eq.1` → 70.2% / 28.1% / 1.75% / 0 / 0 / 0.
- **Reading B — top-down cascade** (each entry is the chance of that quality given all higher qualities failed; literal `1` = certain fallback). E.g. `eq.6` → Mythical 0.10%, Legendary 14.98%, Exceptional 28.87%, Impressive 50.44%, Normal 5.60%, Runt 0%. `eq.1` → Runt 58.5% / Normal 39.0% / Impressive 2.5%.

Reading B is the one consistent with the guarantee potions (§2b): their +10/−10 pattern only produces the loc-promised *"Guarantees the birth of a baby of the X Quality"* if the higher entries act as gates that can be zeroed and the target entry can exceed 1. Under Reading A the same potion tops out around ~85%. This is evidence, not proof — the client data does not contain the picker.

**Which parent's `eq` record is used is also not in the data.** Each noble has exactly one quality, hence one `eq` record; whether a baby rolls on the mother's table, the source's table, or some combination is decided by the `boink` script. The prototypes contain no second table and no combining formula.

### 2a. Rate adjustments (`.rate` mods — multiply/adjust the `bbbXX` base values)

Mod definitions (`mod` family): `mod.ee.quality.<q>.rate` (equipment-sourced, modType `mult`, type `bbbXX`) and `mod.re.nob.quality.<q>.rate` (research-sourced, modType `mult`). Guarantee defs: `mod.con.quality.<q>.guarantee` and `mod.re.nob.quality.<q>.guarantee` (modType `add`, types `bbbXX100`). Actual carriers found:

- **Underwear equipment** (`ee.uw.t02.*`, slot `underwear`, upgradable levels 1–4 via `up.bbb.t02.*` recipes):
  - Impressive line: rate 0.10 / 0.15 / 0.20 / 0.25; also `mod.etr.fertility` 0.02 / 0.04 / 0.07 / 0.10
  - Exceptional line: rate 0.20 / 0.35 / 0.50 / 0.75; fertility 0.07 (L3) / 0.15 (L4)
  - Legendary line: rate 0.25 / 0.50 / 0.75 / 1.0
  - Mythical line: mythical rate 0.25 / 0.50 / 0.75 / 1.0 **and** legendary rate at the same values
- **Research** (`re` family, tree `mnu.tree.noble`, sprites `researchicon_breeding_*`):
  - `re.nob.quality1.1–.3` "Baby Quality Chance: Impressive": impressive rate 0.11 / 0.44 / 1
  - `re.nob.quality2.1–.5`: exceptional rate 0.12 / 0.48 / 1.08 / 1.92 / 3
  - `re.nob.quality3.1–.5`: legendary rate 0.2 / 0.8 / 1.8 / 3.2 / 5
  - No mythical-rate research and **no research carries a `.guarantee` mod** — the `mod.re.nob.quality.*.guarantee` definitions exist but have zero carriers in the data.

How `mult` rate mods combine with the base default inside `mod(source,'bbbXX',…)` (additive percentage points vs multiplicative factor) is engine behaviour, not stated in the prototypes.

### 2b. The `etr.bbb.100.eq.*` items — "100% Potions"

Four timed buff traits (`etr` family, tags `babypotion, buff`, `time: 1800` s = 30 min):

| Trait | Grants |
|---|---|
| `etr.bbb.100.eq.3` | `mod.etr.fertility: 1`, impressive.guarantee **+10**, exceptional.guarantee **−10**, legendary.guarantee **−10** |
| `etr.bbb.100.eq.4` | fertility 1, exceptional.guarantee **+10**, legendary **−10**, mythical **−10** |
| `etr.bbb.100.eq.5` | fertility 1, legendary.guarantee **+10**, mythical **−10** |
| `etr.bbb.100.eq.6` | fertility 1, mythical.guarantee **+10** (nothing above it to suppress) |

Mechanics as stored: the guarantee value is *added* to that quality's `qualityPercentages` entry (the `bbbXX100` term) — +10 dwarfs every base value in the table (max 1) while −10 drives every higher quality's entry to ≤0. Loc name: *"100% Potion: Impressive"*; desc: *"Guarantees the next baby born to be an Impressive Quality Baby"*.

Delivery items (`con` family, consumable potions, applied for **1,800,000 ms = 30 min** per `activateArgs.traits`, matching the trait's own `time: 1800`):
- `con.pot.elite.baby.eq.3` — "Impressive Quality Potion" (storeTier 2)
- `con.pot.elite.baby.eq.4` — "Exceptional Quality Potion" (storeTier 3)
- `con.pot.elite.baby.eq.5` — "Legendary Quality Potion" (storeTier 4)
- **There is no `con.pot.elite.baby.eq.6`** — the Mythical buff trait `etr.bbb.100.eq.6` exists but no consumable in `con` grants it.

Loc desc (all three potions): *"Guarantees the birth of a baby of the X Quality (Potion will last for 30 minutes, but removed upon birth of a baby.)"* — so the buff is consumed by the first birth, a behaviour the trait record itself doesn't encode (script-side). No USD/currency price for these potions appears in the extracted store data (`store.json` holds family packs, not the potion shop list).

---

## 3. Baby traits at birth — the inheritance question

**No mechanics data exists.** Concretely, everything that was checked:

- **Nothing in the boink path references `lt.traits.*`.** Across all 214 prototype families, the string `lt.traits` appears in exactly three files: `lt.jsonl` (the tables themselves), `erol.jsonl` (role records — see below), and `family.jsonl` (scripted starter-family templates — see below). No `eint`, `ev`, `con`, `list`, `eq`, `est` or `bld` record references them.
- **The word "inherit" appears in zero prototype records** (grep across all families). The only inheritance text anywhere is loc:
  - `trait.inherited.summary` = *"Traits that a Noble inherits from their parents. These traits are based on the roles and quality of both the parents, and is given before a role is assigned to a noble."*
  - `elitebaby.details.inheritedtraits.empty` = *"This Noble did not inherit any traits."* / `traits.inherited.empty` = *"This noble has no inherited Traits."*
  - No counts, no chances, no per-trait rules accompany these strings anywhere in the data.
- **What `lt.traits.*` actually hangs off:** the `erol` role records. E.g. `erol.agent.1`: `traits.lootTableByQuality = [lt.traits.agent.1 … lt.traits.agent.6]`, `traits.lootTablePaid = [lt.traits.agent.paid.1 … .6]`. That is a *role × quality* generation table — the natural consumer is rolling a noble's innate traits when a role is assigned. Loc supports exactly that reading for the baby flow: `elitebaby.details.innatetraits.unassignedrole` = *"Assign a role first."* — a baby's innate traits wait for role assignment at maturation, while inherited traits are a separate, earlier category.
- **Trait counts by quality do exist — for innate generation, on the same `eq` records:** `eq.<q>.traits.innateCount` = **1 / 2 / 2 / 3 / 3 / 4** for qualities 1–6 (alongside `freeRerolls` 1–6 and the paid-reroll cost formula). No equivalent "inheritedCount" field exists anywhere.
- **The one baby record that touches `lt.traits`:** `family.baby.first.v2` — the scripted tutorial first-baby template, whose baby is *defined* with `traitIds: [lt.traits.merchant.nux.1, lt.traits.generic.nux.1, etr.virgin]`. The `.nux` tables are among the orphaned tables identified in the breeding-pool resolution (no live role references them), and this is a fixed new-player-experience template, not the general boink baby path. The general path's baby creation is in the `boink` script and leaves no prototype trace: the baby confirm UI loc (`baby.confirm.parents` = *"Parents:"*, baby type strings `baby.confirm.typ.*` — Bastard/Lord/Noble/Peasant/Royal × boy/girl) is presentation only.

**Verdict for Q3:** the client data describes *that* inherited traits exist and are based on both parents' roles and quality — and nothing else. No table, formula, count, or reference describes how they are chosen. If the game implements the loc sentence, it does so in code that ships no readable data.

---

## 4. Conception and `mod.etr.fertility`

- Definition (`mod` family): `mod.etr.fertility` — modType **`mult`**, type **`fakefertilitymod`**, displayType `%`, loc name/desc: *"Non-stacking Conception Chance bonus"*.
- **No prototype record consumes it.** Grep for `fakefertilitymod` / `concep` across all 214 families hits only `mod.jsonl` (the definition itself). No formula in any record — including every boink variant and the `eq` records — reads a fertility/conception value. The only fertility input to any boink formula is the **`fertile` trait tag** in the success chance (+0.5, §1).
- Carriers of `mod.etr.fertility` (15 records):
  - `etr.inn.pys.ferti.1–.4` (the Fertile trait line): **0.15** at every level (the line's real boink effect is via its `fertile` tag + its `mod.eint.boink` values, §6)
  - `etr.bbb.100.eq.3–.6` (the 100% potions): **1** each
  - Underwear: `ee.uw.t02.impressive01.1–.4` 0.02/0.04/0.07/0.10; `ee.uw.t02.exceptional01.3/.4` 0.07/0.15 (loc for the underwear line: *"…also receives a non-stacking increased chance of conceiving a baby"*)
  - `etr.lord.prot` (Lord Protector item trait): **0.15**
- `fertile`-tag carriers (what the boink formula actually reads): the Fertile line `etr.inn.pys.ferti` (base + .1–.4), `etr.lord.prot`, and the four Boink Berry traits `etr.pot.passion2024.*boinkcd.*`.

**Answer:** there is **no conception-chance number anywhere in the client data** — no base rate, no roll, no consumer of the fertility mod. The mod's own type name (`fakefertilitymod`) and "non-stacking" display text are consistent with it being a display/stat-sheet value only. Whether a successful boink produces a baby is decided inside the `boink` script (loc `action.no.baby.*` proves a no-baby outcome exists; its probability is not in the data).

---

## 5. Ultra / Mythical trait acquisition

**`mat.elite.trait.ultra`** = "Mythical Trait Tome" (loc: *"Used to upgrade Noble Mythical Traits."*; material record `mat.elite.trait.ultra`, tier 5, found in the noble trait shop menus `mnu.store.currency.nobletrait` / `mnu.store.game.noble.traitshop`, requires `bld.kp.21`). It is consumed by exactly one thing: **`upgradeCost` on tier-6 trait records** (`etr` family). The pattern is perfectly uniform across all **27** trait lines that reach tier 6. Reading the costs as "cost to upgrade INTO that level" — confirmed by the material loc descs (`mat.etr.inn.char.astut`: *"Used to upgrade the Noble Trait Astute 4 to the first Mythical level"*; `mat.elite.trait.legend`: *"Used to upgrade specific traits from Exceptional to Legendary"*):

| Upgrade step | Cost (all 27 lines) |
|---|---|
| → level 4 (Legendary) | 30 × `mat.elite.trait.legend` (Legendary Trait Tome) |
| → level 5 (Mythical 1) | 1 × `mat.etr.<trait line>` — the line's own Mythical Token (e.g. `mat.etr.inn.char.astut`, "Astute Mythical Token", `traitDisplay: etr.inn.char.astut.5`, sold in the same trait shop) |
| → level 6 | 10 × ultra |
| → level 7 | 10 × ultra |
| → level 8 | 15 × ultra |
| → level 9 | 15 × ultra |
| → level 10 | 15 × ultra |
| → level 11 | 20 × ultra |
| → level 12 | 20 × ultra |
| → level 13 | 20 × ultra |

**Total: 125 Mythical Trait Tomes** to climb one trait from Mythical 1 (level 5) to level 13, plus the 1 line token to enter tier 6 and 30 Legendary Tomes for the step into Legendary. Six of the 27 lines continue past 13 — levels 14–19 at 20 ultra each (+120 more for those lines). Worked example, Astute (`etr.inn.char.astut.4/.5/.6…/.13`): 30 legend → token ×1 → 10/10/15/15/15/20/20/20 ultra. Levels 1–4 records otherwise carry no upgradeCost except the level-4 legend cost; levels 1–3 are free of material costs in the data.

Other ultra sources in the data: loot tables `lt.mining.jun26.mat.elite.trait.ultra` and `lt.passionfaire26.mat.elite.trait.ultra` (event/store loot, 1 tome per drop). No USD or currency price for tomes/tokens appears in the extracted store data.

Consistent with §3: **no loot table drops a tier-6 trait** — tier 6 is reached only by this upgrade ladder, never rolled.

---

## 6. Boink Success / Defense — complete source table

**Formula shape** (from `eint.m3.boink`, §1): `success = clamp(0, 0.9, 0.35 + 0.5·fertile(source) + romance-term + Σ source actionsuccess − Σ target actiondef)`. The two mod pools are generic engine types filtered to boink:

- `mod.eint.boink` — type `actionsuccess`, modType `add`, prototypeFilter: interactions tagged `boink`. Loc: *"Boink Success — Modifies the success chance of boink."*
- `mod.etr.boink` — same type/filter, trait-sourced. Loc: *"Increase Boink success."*
- `mod.eint.boink.def` — type `actiondef`, same filter. Loc: *"Boink Defense — Modifies the success chance to resist incoming boink attempts."* **Defense belongs to the TARGET**: the formula subtracts `mod(target,'actiondef',0)`, so a noble's Boink Defense makes boinks *against them* less likely.

**Every carrier in the prototype data:**

*Boink Success — traits (`etr`, via `mod.eint.boink` unless noted):*

| Trait | Values by level |
|---|---|
| Affectionate `etr.inn.char.affec.3/.4` | +0.05 / +0.10 |
| Chivalrous `etr.inn.char.chiva.2/.3/.4` | +0.05 / +0.10 / +0.10 |
| Likeable `etr.inn.char.likea.4` and tier-6 levels `.5–.13` | +0.20 at L4, then +0.21/+0.22/+0.23/+0.24/+0.25/+0.26/+0.27/+0.28/+0.30 (levels 5–13) |
| Beguiling `etr.inn.pys.begui.3/.4` | +0.05 / +0.10 |
| Enticing `etr.inn.pys.entic` (base) + `.1–.4` | +0.05 / +0.05 / +0.05 / +0.10 / +0.10 |
| Fertile `etr.inn.pys.ferti` (base) + `.1–.4` | +0.05 / +0.05 / +0.10 / +0.10 / +0.20 — plus the `fertile` tag's flat +0.50 in the formula |
| Vigorous `etr.inn.pys.vigor` (base) + `.1–.4` | +0.05 ×4, +0.10 at .4 |
| Well-Endowed(?) `etr.inn.pys.well` (base) + `.1–.4` | +0.20 at every level |
| Melancholy `etr.inn.char.melan.1/.3/.4` | **−0.05 / −0.05 / −0.10** |
| Unsightly `etr.inn.pys.unsig.1/.3/.4` | **−0.05 / −0.05 / −0.10** |
| Gamophobia `etr.inn.phob.gamop.1/.4` | **−0.90** |
| Genophobia `etr.inn.phob.genop.1–.4` | **−0.90** (levels .1 and .4 also −0.90 to propose) |

*Boink Success — talents (`etal`, via `mod.eint.boink`):*
- `etal.boink.1–.4`: +0.025 / +0.05 / +0.10 / +0.20
- `etal.adv.boink.1–.4`: +0.225 / +0.25 / +0.275 / +0.30

*Boink Success — other:*
- `etr.pot.valentines` ("Love Potion", 24 h timed trait): **+0.69** via `mod.etr.boink` — the only carrier of that mod id (loc desc: *"Boinking is improved by 69% - Nice."*)
- `est.rejected` state: **−0.50** while Rejected lasts
- `ee.m3.hn.club.seduction.1`: **+500** — but the record is `del: true` with `maxEquip: 0`; dead content, not a real source.

*Boink Defense (`mod.eint.boink.def`) — the complete list is one trait line, and it is negative:*
- Naive `etr.inn.cog.naive.1`: **−0.05** (live); `.3`: −0.05 and `.4`: −0.10 (both `del: true`)

A negative defense *raises* the attacker's success (the formula subtracts it) — Naive makes a noble easier to boink, which fits the trait. **There is no positive Boink Defense source anywhere in the client data**: no trait, talent, equipment, research, or state grants +actiondef against boink. (Generic `.def` mods exist for other interactions — charm/bribe/kiss — but their prototypeFilter restricts each to its own interaction tag.)

---

## What this means for the Pool Rolls model

- **The lt.traits tables are not breeding data.** They are attached to `erol` role records as `lootTableByQuality` / `lootTablePaid` — the generation roll for a noble's innate traits by role × quality. In the baby flow, the one loc clue (`elitebaby.details.innatetraits.unassignedrole`: *"Assign a role first."*) puts that roll at **role assignment when a baby matures**, not at birth. Matthew's reclassification is correct, and the app's wiki should label those tables accordingly.
- **Inheritance at birth remains undescribed in client data.** The totality of what ships is: inherited traits exist, they are *"based on the roles and quality of both the parents"*, and they are *"given before a role is assigned"* (`trait.inherited.summary`). No table, weight, count, formula, or cross-reference to any parent's actual traits exists in any of the 214 families. The Pool Rolls model in the app is therefore **not contradicted by the data, but it is not supported by it either** — its core assumptions (rolls = parents' total trait entries, picks restricted to the parents' trait union, removal after pick) have no counterpart anywhere in the extracted data, and neither does the Classic model's flat per-trait roll. If inheritance is implemented as the loc describes, it is implemented entirely in game code with no data footprint.
- **What IS now hard data the app can use:** the boink success formula (35% base, +50% fertile tag, 90% cap, married-at-home = 100%), and the baby-quality tables on `eq.1–eq.6` (with the picker-semantics caveat in §2 — normalized-weights vs top-down cascade is genuinely undecidable from the client data alone, and which parent's table applies is likewise script-side). Baby quality in the game is a property rolled off a parent's quality record — notably, it is **not** derived from the parents' traits at all in any data that ships.
