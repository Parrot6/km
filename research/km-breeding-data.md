# Kingdom Maker — Breeding Trait Pools (resolved from game data)

## How the pool system works

- Every noble **role** has its own trait pools. The 69 `erol` records in the data are 17 real roles × 4 era variants (the variants reference identical tables) plus a `none` role — so there are **18 distinct roles** below.
- For each role there is one loot table per **noble quality level 1–6**. The quality labels come from the game's own localisation (`icon.noble.quality.banner.N`): **1 Runt · 2 Normal · 3 Impressive · 4 Exceptional · 5 Legendary · 6 Mythical**.
- A roll works in two steps. The quality table picks between the **role sub-table** and the shared **generic sub-table** with equal tickets (1 vs 1 → **50/50**). The chosen sub-table then makes **one ticket-weighted pick** among its trait drops: a trait's chance inside the sub-table is its tickets ÷ the sub-table's total tickets. Effective % in this document = the two steps multiplied together.
- **groupId:** every drop in all 415 trait tables carries `groupId: "a"` and `count: 1` — there is only ever one group, so a roll yields exactly **one trait**, picked by ticket weight within the group. A sub-table drop that points at another loot table is re-rolled in place of a trait.
- **Fall-through:** each role sub-table also contains a 1-ticket drop pointing at the matching generic sub-table (1 ticket out of ~3,000–3,300, ≈0.03%). So generic-pool traits can also surface via the role branch, at a tiny extra chance — this is included in every Effective % below.
- **Tickets are weights, not counts of anything.** Within a sub-table, a trait's tickets are set almost entirely by its **tier** and the **quality level** (see the weight matrix below) — roles differ mainly in *which* traits are in their sub-table, not in the weights.
- All 311 distinct traits that can drop are **innate** traits (`etr.inn.*`), all flagged positive influence. There are **no negative traits in the breeding pools**. The four numbered levels of each trait line (…`.1`–`.4`) correspond to game **tiers 2–5**; no tier-1 or tier-6 trait appears in any pool.

### Paid tables

Every role also has a parallel set of **paid** tables (`lt.traits.<role>.paid.N`). They are *not* bigger pools — they are **smaller, curated subsets** (e.g. Agent quality 1: 36 paid vs 120 free) with their own weights, so a paid roll concentrates on fewer traits. Paid and free membership differ in 102 of 103 role/quality combinations. Across the whole game only **two** traits ever appear in a paid pool where the same role's free pool lacks them: **Fanatical 3** and **Fanatical 4**. Paid pools are listed separately throughout this document and in the CSV (`paid` column).

### Name coverage

Trait display names resolved from the en-US localisation table for **311 / 311 distinct pool traits (100%)** — no raw ids remain. Role display names also come from localisation; note three roles display differently from their internal keys: `executioner` → **Conqueror**, `rogue` → **Subjugator**, `explorer2` → **Adventurer**.

### Weight matrix (tickets by quality × trait tier, free sub-tables)

| Quality | Tier 2 | Tier 3 | Tier 4 | Tier 5 |
|---|---|---|---|---|
| 1 Runt | 175 | 225 | 75 | 25 |
| 2 Normal | 125 | 200 | 125 | 50 |
| 3 Impressive | 100 | 175 | 150 | 75 |
| 4 Exceptional | 75 | 150 | 175 | 100 |
| 5 Legendary | 50 | 150 | 175 | 125 |
| 6 Mythical | 25 | 125 | 200 | 150 |

As quality rises, weight shifts from low tiers to high tiers: at Runt a tier-3 trait is the most likely single pick (225); at Mythical a tier-2 trait is down to 25 while tier-4 peaks at 200. One exception: in **Sentinel's** own sub-tables, a signature set of ~30 traits (Cunning, Devoted, Fanatical, Chivalrous, Inspiring, Martial, Staunch, Tough, Wise, …) is pinned at a flat **100 tickets** at every quality, off-matrix.

## Role index

| Role | Display name | Free pool sizes Q1–Q6 | Paid pool sizes Q1–Q6 |
|---|---|---|---|
| agent | Agent | 120 / 137 / 136 / 146 / 98 / 103 | 36 / 53 / 53 / 63 / 42 / 47 |
| captain | Captain | 130 / 144 / 143 / 155 / 100 / 102 | 39 / 54 / 54 / 66 / 45 / 47 |
| collier | Collier | 135 / 158 / 157 / 175 / 125 / 127 | 35 / 59 / 59 / 77 / 55 / 57 |
| executioner | Conqueror | 134 / 147 / 146 / 157 / 100 / 102 | 39 / 54 / 54 / 66 / 45 / 47 |
| explorer | Explorer | 134 / 155 / 153 / 162 / 95 / 98 | 38 / 60 / 60 / 69 / 42 / 45 |
| explorer2 | Adventurer | 134 / 155 / 153 / 162 / 95 / 98 | 38 / 60 / 60 / 69 / 42 / 45 |
| justicar | Justicar | 131 / 145 / 144 / 156 / 100 / 102 | 39 / 54 / 54 / 66 / 45 / 47 |
| knight | Knight | 130 / 144 / 143 / 155 / 100 / 102 | 39 / 54 / 54 / 66 / 45 / 47 |
| marshal | Marshal | 132 / 146 / 145 / 157 / 100 / 102 | 39 / 54 / 54 / 66 / 45 / 47 |
| merchant | Merchant | 120 / 137 / 136 / 146 / 98 / 103 | 36 / 53 / 53 / 63 / 42 / 47 |
| paladin | Paladin | 130 / 144 / 143 / 155 / 100 / 102 | 39 / 54 / 54 / 66 / 45 / 47 |
| prospector | Prospector | 135 / 158 / 157 / 175 / 125 / 127 | 35 / 59 / 59 / 77 / 55 / 57 |
| ranger | Ranger | 136 / 157 / 155 / 164 / 95 / 98 | 38 / 60 / 60 / 69 / 42 / 45 |
| rogue | Subjugator | 133 / 146 / 145 / 156 / 100 / 102 | 39 / 54 / 54 / 66 / 45 / 47 |
| sentinel | Sentinel | 131 / 145 / 144 / 156 / 98 / 100 | 39 / 54 / 54 / 66 / 45 / 47 |
| surveyor | Surveyor | 138 / 161 / 160 / 175 / 125 / 127 | 38 / 61 / 61 / 76 / 55 / 57 |
| vanquisher | Vanquisher | 134 / 147 / 146 / 157 / 100 / 102 | 39 / 54 / 54 / 66 / 45 / 47 |

The `none` role (role-less nobles) has a single quality-1 table whose only drop is empty — it rolls no trait from this system.

---
## Agent (`agent`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 120 | Astute 2 (3.49%), Charismatic 2 (3.49%), Engrossing 2 (3.49%) | 36 | Charismatic 3 (8.80%) |
| 2 Normal | 137 | Astute 2 (2.78%), Charismatic 2 (2.78%), Engrossing 2 (2.78%) | 53 | Astute 3 (5.00%) |
| 3 Impressive | 136 | Astute 2 (2.45%), Charismatic 2 (2.45%), Engrossing 2 (2.45%) | 53 | Astute 3 (4.76%) |
| 4 Exceptional | 146 | Astute 3 (2.29%), Charismatic 3 (2.29%), Engaging 3 (2.29%) | 63 | Astute 3 (4.02%) |
| 5 Legendary | 98 | Astute 3 (2.32%), Charismatic 3 (2.32%), Engaging 3 (2.32%) | 42 | Astute 3 (3.76%) |
| 6 Mythical | 103 | Astute 3 (2.34%), Charismatic 3 (2.34%), Engaging 3 (2.34%) | 47 | Astute 3 (3.17%) |

### Agent — Q1 Runt — FREE (120 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 225 | 3.4873 |
| Charismatic 2 | 3 | 225 | 3.4873 |
| Engrossing 2 | 3 | 225 | 3.4873 |
| Likeable 2 | 3 | 225 | 3.4873 |
| Persuasive 2 | 3 | 225 | 3.4873 |
| Shrewd 2 | 3 | 225 | 3.4873 |
| Silver-tongued 2 | 3 | 225 | 3.4873 |
| Astute | 2 | 175 | 2.7123 |
| Engrossing | 2 | 175 | 2.7123 |
| Shrewd | 2 | 175 | 2.7123 |
| Silver-tongued | 2 | 175 | 2.7123 |
| Brilliant | 2 | 175 | 2.7123 |
| Dense | 2 | 175 | 2.7123 |
| Agoraphobic | 2 | 175 | 2.7123 |
| Charismatic 3 | 4 | 75 | 1.1624 |
| Engaging 3 | 4 | 75 | 1.1624 |
| Likeable 3 | 4 | 75 | 1.1624 |
| Shrewd 3 | 4 | 75 | 1.1624 |
| Silver-tongued 3 | 4 | 75 | 1.1624 |
| Affectionate 2 | 3 | 225 | 0.7343 |
| Aggressive 2 | 3 | 225 | 0.7343 |
| Bashful 2 | 3 | 225 | 0.7343 |
| Boorish 2 | 3 | 225 | 0.7343 |
| Chivalrous 2 | 3 | 225 | 0.7343 |
| Corrupt 2 | 3 | 225 | 0.7343 |
| Devoted 2 | 3 | 225 | 0.7343 |
| Disingenuous 2 | 3 | 225 | 0.7343 |
| Engaging 2 | 3 | 225 | 0.7343 |
| Foul Mouthed 2 | 3 | 225 | 0.7343 |
| Intimidating 2 | 3 | 225 | 0.7343 |
| Lawful 2 | 3 | 225 | 0.7343 |
| Protective 2 | 3 | 225 | 0.7343 |
| Pugilistic 2 | 3 | 225 | 0.7343 |
| Shady 2 | 3 | 225 | 0.7343 |
| Sincere 2 | 3 | 225 | 0.7343 |
| Suave 2 | 3 | 225 | 0.7343 |
| Traitorous 2 | 3 | 225 | 0.7343 |
| Underhanded 2 | 3 | 225 | 0.7343 |
| Unfriendly 2 | 3 | 225 | 0.7343 |
| Bright 2 | 3 | 225 | 0.7343 |
| Devious 2 | 3 | 225 | 0.7343 |
| Alluring 2 | 3 | 225 | 0.7343 |
| Beguiling 2 | 3 | 225 | 0.7343 |
| Enticing 2 | 3 | 225 | 0.7343 |
| Fertile 2 | 3 | 225 | 0.7343 |
| Hardy 2 | 3 | 225 | 0.7343 |
| Vigorous 2 | 3 | 225 | 0.7343 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Charismatic 4 | 5 | 25 | 0.3875 |
| Engaging 4 | 5 | 25 | 0.3875 |
| Affectionate 3 | 4 | 75 | 0.2448 |
| Aggressive 3 | 4 | 75 | 0.2448 |
| Bashful 3 | 4 | 75 | 0.2448 |
| Boorish 3 | 4 | 75 | 0.2448 |
| Corrupt 3 | 4 | 75 | 0.2448 |
| Disingenuous 3 | 4 | 75 | 0.2448 |
| Foul Mouthed 3 | 4 | 75 | 0.2448 |
| Lawful 3 | 4 | 75 | 0.2448 |
| Pugilistic 3 | 4 | 75 | 0.2448 |
| Shady 3 | 4 | 75 | 0.2448 |
| Sincere 3 | 4 | 75 | 0.2448 |
| Underhanded 3 | 4 | 75 | 0.2448 |
| Unfriendly 3 | 4 | 75 | 0.2448 |
| Bright 3 | 4 | 75 | 0.2448 |
| Devious 3 | 4 | 75 | 0.2448 |
| Alluring 3 | 4 | 75 | 0.2448 |
| Beguiling 3 | 4 | 75 | 0.2448 |
| Fertile 3 | 4 | 75 | 0.2448 |
| Hardy 3 | 4 | 75 | 0.2448 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Agent — Q1 Runt — PAID (36 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Charismatic 3 | 4 | 75 | 8.8028 |
| Engaging 3 | 4 | 75 | 8.8028 |
| Likeable 3 | 4 | 75 | 8.8028 |
| Shrewd 3 | 4 | 75 | 8.8028 |
| Silver-tongued 3 | 4 | 75 | 8.8028 |
| Charismatic 4 | 5 | 25 | 2.9343 |
| Engaging 4 | 5 | 25 | 2.9343 |
| Affectionate 3 | 4 | 75 | 2.2441 |
| Aggressive 3 | 4 | 75 | 2.2441 |
| Bashful 3 | 4 | 75 | 2.2441 |
| Boorish 3 | 4 | 75 | 2.2441 |
| Corrupt 3 | 4 | 75 | 2.2441 |
| Disingenuous 3 | 4 | 75 | 2.2441 |
| Foul Mouthed 3 | 4 | 75 | 2.2441 |
| Lawful 3 | 4 | 75 | 2.2441 |
| Pugilistic 3 | 4 | 75 | 2.2441 |
| Shady 3 | 4 | 75 | 2.2441 |
| Sincere 3 | 4 | 75 | 2.2441 |
| Underhanded 3 | 4 | 75 | 2.2441 |
| Unfriendly 3 | 4 | 75 | 2.2441 |
| Bright 3 | 4 | 75 | 2.2441 |
| Devious 3 | 4 | 75 | 2.2441 |
| Alluring 3 | 4 | 75 | 2.2441 |
| Beguiling 3 | 4 | 75 | 2.2441 |
| Fertile 3 | 4 | 75 | 2.2441 |
| Hardy 3 | 4 | 75 | 2.2441 |
| Affectionate 4 | 5 | 25 | 0.7480 |
| Aggressive 4 | 5 | 25 | 0.7480 |
| Bashful 4 | 5 | 25 | 0.7480 |
| Boorish 4 | 5 | 25 | 0.7480 |
| Disingenuous 4 | 5 | 25 | 0.7480 |
| Foul Mouthed 4 | 5 | 25 | 0.7480 |
| Pugilistic 4 | 5 | 25 | 0.7480 |
| Underhanded 4 | 5 | 25 | 0.7480 |
| Unfriendly 4 | 5 | 25 | 0.7480 |
| Alluring 4 | 5 | 25 | 0.7480 |

### Agent — Q2 Normal — FREE (137 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 200 | 2.7770 |
| Charismatic 2 | 3 | 200 | 2.7770 |
| Engrossing 2 | 3 | 200 | 2.7770 |
| Likeable 2 | 3 | 200 | 2.7770 |
| Persuasive 2 | 3 | 200 | 2.7770 |
| Shrewd 2 | 3 | 200 | 2.7770 |
| Silver-tongued 2 | 3 | 200 | 2.7770 |
| Brilliant 2 | 3 | 200 | 2.7770 |
| Astute | 2 | 125 | 1.7356 |
| Astute 3 | 4 | 125 | 1.7356 |
| Charismatic 3 | 4 | 125 | 1.7356 |
| Engaging 3 | 4 | 125 | 1.7356 |
| Engrossing | 2 | 125 | 1.7356 |
| Engrossing 3 | 4 | 125 | 1.7356 |
| Likeable 3 | 4 | 125 | 1.7356 |
| Persuasive 3 | 4 | 125 | 1.7356 |
| Shrewd | 2 | 125 | 1.7356 |
| Shrewd 3 | 4 | 125 | 1.7356 |
| Silver-tongued | 2 | 125 | 1.7356 |
| Silver-tongued 3 | 4 | 125 | 1.7356 |
| Brilliant | 2 | 125 | 1.7356 |
| Dense | 2 | 125 | 1.7356 |
| Charismatic 4 | 5 | 50 | 0.6943 |
| Engaging 4 | 5 | 50 | 0.6943 |
| Engrossing 4 | 5 | 50 | 0.6943 |
| Shrewd 4 | 5 | 50 | 0.6943 |
| Silver-tongued 4 | 5 | 50 | 0.6943 |
| Affectionate 2 | 3 | 200 | 0.6793 |
| Aggressive 2 | 3 | 200 | 0.6793 |
| Bashful 2 | 3 | 200 | 0.6793 |
| Boorish 2 | 3 | 200 | 0.6793 |
| Chivalrous 2 | 3 | 200 | 0.6793 |
| Corrupt 2 | 3 | 200 | 0.6793 |
| Devoted 2 | 3 | 200 | 0.6793 |
| Disingenuous 2 | 3 | 200 | 0.6793 |
| Engaging 2 | 3 | 200 | 0.6793 |
| Foul Mouthed 2 | 3 | 200 | 0.6793 |
| Intimidating 2 | 3 | 200 | 0.6793 |
| Lawful 2 | 3 | 200 | 0.6793 |
| Protective 2 | 3 | 200 | 0.6793 |
| Pugilistic 2 | 3 | 200 | 0.6793 |
| Shady 2 | 3 | 200 | 0.6793 |
| Sincere 2 | 3 | 200 | 0.6793 |
| Suave 2 | 3 | 200 | 0.6793 |
| Traitorous 2 | 3 | 200 | 0.6793 |
| Underhanded 2 | 3 | 200 | 0.6793 |
| Unfriendly 2 | 3 | 200 | 0.6793 |
| Bright 2 | 3 | 200 | 0.6793 |
| Devious 2 | 3 | 200 | 0.6793 |
| Alluring 2 | 3 | 200 | 0.6793 |
| Beguiling 2 | 3 | 200 | 0.6793 |
| Enticing 2 | 3 | 200 | 0.6793 |
| Fertile 2 | 3 | 200 | 0.6793 |
| Hardy 2 | 3 | 200 | 0.6793 |
| Vigorous 2 | 3 | 200 | 0.6793 |
| Well Endowed 2 | 3 | 200 | 0.6793 |
| Affectionate | 2 | 125 | 0.4246 |
| Affectionate 3 | 4 | 125 | 0.4246 |
| Aggressive | 2 | 125 | 0.4246 |
| Aggressive 3 | 4 | 125 | 0.4246 |
| Bashful | 2 | 125 | 0.4246 |
| Bashful 3 | 4 | 125 | 0.4246 |
| Boorish | 2 | 125 | 0.4246 |
| Boorish 3 | 4 | 125 | 0.4246 |
| Charismatic | 2 | 125 | 0.4246 |
| Chivalrous | 2 | 125 | 0.4246 |
| Corrupt | 2 | 125 | 0.4246 |
| Corrupt 3 | 4 | 125 | 0.4246 |
| Devoted | 2 | 125 | 0.4246 |
| Disingenuous | 2 | 125 | 0.4246 |
| Disingenuous 3 | 4 | 125 | 0.4246 |
| Engaging | 2 | 125 | 0.4246 |
| Foul Mouthed | 2 | 125 | 0.4246 |
| Foul Mouthed 3 | 4 | 125 | 0.4246 |
| Greedy | 2 | 125 | 0.4246 |
| Intimidating | 2 | 125 | 0.4246 |
| Intimidating 3 | 4 | 125 | 0.4246 |
| Lawful | 2 | 125 | 0.4246 |
| Lawful 3 | 4 | 125 | 0.4246 |
| Likeable | 2 | 125 | 0.4246 |
| Melancholic | 2 | 125 | 0.4246 |
| Persuasive | 2 | 125 | 0.4246 |
| Protective | 2 | 125 | 0.4246 |
| Protective 3 | 4 | 125 | 0.4246 |
| Pugilistic | 2 | 125 | 0.4246 |
| Pugilistic 3 | 4 | 125 | 0.4246 |
| Shady | 2 | 125 | 0.4246 |
| Shady 3 | 4 | 125 | 0.4246 |
| Sincere | 2 | 125 | 0.4246 |
| Sincere 3 | 4 | 125 | 0.4246 |
| Suave | 2 | 125 | 0.4246 |
| Suave 3 | 4 | 125 | 0.4246 |
| Traitorous | 2 | 125 | 0.4246 |
| Traitorous 3 | 4 | 125 | 0.4246 |
| Underhanded | 2 | 125 | 0.4246 |
| Underhanded 3 | 4 | 125 | 0.4246 |
| Unfriendly | 2 | 125 | 0.4246 |
| Unfriendly 3 | 4 | 125 | 0.4246 |
| Unreliable | 2 | 125 | 0.4246 |
| Bright | 2 | 125 | 0.4246 |
| Bright 3 | 4 | 125 | 0.4246 |
| Devious | 2 | 125 | 0.4246 |
| Devious 3 | 4 | 125 | 0.4246 |
| Impressionable | 2 | 125 | 0.4246 |
| Naive | 2 | 125 | 0.4246 |
| Genophobic | 2 | 125 | 0.4246 |
| Alluring | 2 | 125 | 0.4246 |
| Alluring 3 | 4 | 125 | 0.4246 |
| Beguiling | 2 | 125 | 0.4246 |
| Beguiling 3 | 4 | 125 | 0.4246 |
| Enticing | 2 | 125 | 0.4246 |
| Fertile | 2 | 125 | 0.4246 |
| Fertile 3 | 4 | 125 | 0.4246 |
| Hardy | 2 | 125 | 0.4246 |
| Hardy 3 | 4 | 125 | 0.4246 |
| Hemophilic | 2 | 125 | 0.4246 |
| Repulsive | 2 | 125 | 0.4246 |
| Unsightly | 2 | 125 | 0.4246 |
| Vigorous | 2 | 125 | 0.4246 |
| Vigorous 3 | 4 | 125 | 0.4246 |
| Well Endowed | 2 | 125 | 0.4246 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Agent — Q2 Normal — PAID (53 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 125 | 4.9960 |
| Charismatic 3 | 4 | 125 | 4.9960 |
| Engaging 3 | 4 | 125 | 4.9960 |
| Engrossing 3 | 4 | 125 | 4.9960 |
| Likeable 3 | 4 | 125 | 4.9960 |
| Persuasive 3 | 4 | 125 | 4.9960 |
| Shrewd 3 | 4 | 125 | 4.9960 |
| Silver-tongued 3 | 4 | 125 | 4.9960 |
| Charismatic 4 | 5 | 50 | 1.9984 |
| Engaging 4 | 5 | 50 | 1.9984 |
| Engrossing 4 | 5 | 50 | 1.9984 |
| Shrewd 4 | 5 | 50 | 1.9984 |
| Silver-tongued 4 | 5 | 50 | 1.9984 |
| Affectionate 3 | 4 | 125 | 1.6461 |
| Aggressive 3 | 4 | 125 | 1.6461 |
| Bashful 3 | 4 | 125 | 1.6461 |
| Boorish 3 | 4 | 125 | 1.6461 |
| Corrupt 3 | 4 | 125 | 1.6461 |
| Disingenuous 3 | 4 | 125 | 1.6461 |
| Foul Mouthed 3 | 4 | 125 | 1.6461 |
| Intimidating 3 | 4 | 125 | 1.6461 |
| Lawful 3 | 4 | 125 | 1.6461 |
| Protective 3 | 4 | 125 | 1.6461 |
| Pugilistic 3 | 4 | 125 | 1.6461 |
| Shady 3 | 4 | 125 | 1.6461 |
| Sincere 3 | 4 | 125 | 1.6461 |
| Suave 3 | 4 | 125 | 1.6461 |
| Traitorous 3 | 4 | 125 | 1.6461 |
| Underhanded 3 | 4 | 125 | 1.6461 |
| Unfriendly 3 | 4 | 125 | 1.6461 |
| Bright 3 | 4 | 125 | 1.6461 |
| Devious 3 | 4 | 125 | 1.6461 |
| Alluring 3 | 4 | 125 | 1.6461 |
| Beguiling 3 | 4 | 125 | 1.6461 |
| Fertile 3 | 4 | 125 | 1.6461 |
| Hardy 3 | 4 | 125 | 1.6461 |
| Vigorous 3 | 4 | 125 | 1.6461 |
| Affectionate 4 | 5 | 50 | 0.6584 |
| Aggressive 4 | 5 | 50 | 0.6584 |
| Bashful 4 | 5 | 50 | 0.6584 |
| Boorish 4 | 5 | 50 | 0.6584 |
| Disingenuous 4 | 5 | 50 | 0.6584 |
| Foul Mouthed 4 | 5 | 50 | 0.6584 |
| Pugilistic 4 | 5 | 50 | 0.6584 |
| Sincere 4 | 5 | 50 | 0.6584 |
| Underhanded 4 | 5 | 50 | 0.6584 |
| Unfriendly 4 | 5 | 50 | 0.6584 |
| Bright 4 | 5 | 50 | 0.6584 |
| Devious 4 | 5 | 50 | 0.6584 |
| Alluring 4 | 5 | 50 | 0.6584 |
| Beguiling 4 | 5 | 50 | 0.6584 |
| Fertile 4 | 5 | 50 | 0.6584 |
| Hardy 4 | 5 | 50 | 0.6584 |

### Agent — Q3 Impressive — FREE (136 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 175 | 2.4469 |
| Charismatic 2 | 3 | 175 | 2.4469 |
| Engrossing 2 | 3 | 175 | 2.4469 |
| Likeable 2 | 3 | 175 | 2.4469 |
| Persuasive 2 | 3 | 175 | 2.4469 |
| Shrewd 2 | 3 | 175 | 2.4469 |
| Silver-tongued 2 | 3 | 175 | 2.4469 |
| Brilliant 2 | 3 | 175 | 2.4469 |
| Astute 3 | 4 | 150 | 2.0973 |
| Charismatic 3 | 4 | 150 | 2.0973 |
| Engaging 3 | 4 | 150 | 2.0973 |
| Engrossing 3 | 4 | 150 | 2.0973 |
| Likeable 3 | 4 | 150 | 2.0973 |
| Persuasive 3 | 4 | 150 | 2.0973 |
| Shrewd 3 | 4 | 150 | 2.0973 |
| Silver-tongued 3 | 4 | 150 | 2.0973 |
| Astute | 2 | 100 | 1.3982 |
| Engrossing | 2 | 100 | 1.3982 |
| Shrewd | 2 | 100 | 1.3982 |
| Silver-tongued | 2 | 100 | 1.3982 |
| Brilliant | 2 | 100 | 1.3982 |
| Dense | 2 | 100 | 1.3982 |
| Charismatic 4 | 5 | 75 | 1.0487 |
| Engaging 4 | 5 | 75 | 1.0487 |
| Engrossing 4 | 5 | 75 | 1.0487 |
| Shrewd 4 | 5 | 75 | 1.0487 |
| Silver-tongued 4 | 5 | 75 | 1.0487 |
| Affectionate 2 | 3 | 175 | 0.6308 |
| Aggressive 2 | 3 | 175 | 0.6308 |
| Bashful 2 | 3 | 175 | 0.6308 |
| Boorish 2 | 3 | 175 | 0.6308 |
| Chivalrous 2 | 3 | 175 | 0.6308 |
| Corrupt 2 | 3 | 175 | 0.6308 |
| Devoted 2 | 3 | 175 | 0.6308 |
| Disingenuous 2 | 3 | 175 | 0.6308 |
| Engaging 2 | 3 | 175 | 0.6308 |
| Foul Mouthed 2 | 3 | 175 | 0.6308 |
| Intimidating 2 | 3 | 175 | 0.6308 |
| Lawful 2 | 3 | 175 | 0.6308 |
| Protective 2 | 3 | 175 | 0.6308 |
| Pugilistic 2 | 3 | 175 | 0.6308 |
| Shady 2 | 3 | 175 | 0.6308 |
| Sincere 2 | 3 | 175 | 0.6308 |
| Suave 2 | 3 | 175 | 0.6308 |
| Traitorous 2 | 3 | 175 | 0.6308 |
| Underhanded 2 | 3 | 175 | 0.6308 |
| Unfriendly 2 | 3 | 175 | 0.6308 |
| Bright 2 | 3 | 175 | 0.6308 |
| Devious 2 | 3 | 175 | 0.6308 |
| Alluring 2 | 3 | 175 | 0.6308 |
| Beguiling 2 | 3 | 175 | 0.6308 |
| Enticing 2 | 3 | 175 | 0.6308 |
| Fertile 2 | 3 | 175 | 0.6308 |
| Hardy 2 | 3 | 175 | 0.6308 |
| Vigorous 2 | 3 | 175 | 0.6308 |
| Well Endowed 2 | 3 | 175 | 0.6308 |
| Affectionate 3 | 4 | 150 | 0.5407 |
| Aggressive 3 | 4 | 150 | 0.5407 |
| Bashful 3 | 4 | 150 | 0.5407 |
| Boorish 3 | 4 | 150 | 0.5407 |
| Corrupt 3 | 4 | 150 | 0.5407 |
| Disingenuous 3 | 4 | 150 | 0.5407 |
| Foul Mouthed 3 | 4 | 150 | 0.5407 |
| Intimidating 3 | 4 | 150 | 0.5407 |
| Lawful 3 | 4 | 150 | 0.5407 |
| Protective 3 | 4 | 150 | 0.5407 |
| Pugilistic 3 | 4 | 150 | 0.5407 |
| Shady 3 | 4 | 150 | 0.5407 |
| Sincere 3 | 4 | 150 | 0.5407 |
| Suave 3 | 4 | 150 | 0.5407 |
| Traitorous 3 | 4 | 150 | 0.5407 |
| Underhanded 3 | 4 | 150 | 0.5407 |
| Unfriendly 3 | 4 | 150 | 0.5407 |
| Bright 3 | 4 | 150 | 0.5407 |
| Devious 3 | 4 | 150 | 0.5407 |
| Alluring 3 | 4 | 150 | 0.5407 |
| Beguiling 3 | 4 | 150 | 0.5407 |
| Fertile 3 | 4 | 150 | 0.5407 |
| Hardy 3 | 4 | 150 | 0.5407 |
| Vigorous 3 | 4 | 150 | 0.5407 |
| Affectionate | 2 | 100 | 0.3605 |
| Aggressive | 2 | 100 | 0.3605 |
| Bashful | 2 | 100 | 0.3605 |
| Boorish | 2 | 100 | 0.3605 |
| Charismatic | 2 | 100 | 0.3605 |
| Chivalrous | 2 | 100 | 0.3605 |
| Corrupt | 2 | 100 | 0.3605 |
| Devoted | 2 | 100 | 0.3605 |
| Disingenuous | 2 | 100 | 0.3605 |
| Engaging | 2 | 100 | 0.3605 |
| Foul Mouthed | 2 | 100 | 0.3605 |
| Greedy | 2 | 100 | 0.3605 |
| Intimidating | 2 | 100 | 0.3605 |
| Lawful | 2 | 100 | 0.3605 |
| Likeable | 2 | 100 | 0.3605 |
| Melancholic | 2 | 100 | 0.3605 |
| Persuasive | 2 | 100 | 0.3605 |
| Protective | 2 | 100 | 0.3605 |
| Pugilistic | 2 | 100 | 0.3605 |
| Shady | 2 | 100 | 0.3605 |
| Sincere | 2 | 100 | 0.3605 |
| Suave | 2 | 100 | 0.3605 |
| Traitorous | 2 | 100 | 0.3605 |
| Underhanded | 2 | 100 | 0.3605 |
| Unfriendly | 2 | 100 | 0.3605 |
| Unreliable | 2 | 100 | 0.3605 |
| Bright | 2 | 100 | 0.3605 |
| Devious | 2 | 100 | 0.3605 |
| Impressionable | 2 | 100 | 0.3605 |
| Naive | 2 | 100 | 0.3605 |
| Alluring | 2 | 100 | 0.3605 |
| Beguiling | 2 | 100 | 0.3605 |
| Enticing | 2 | 100 | 0.3605 |
| Fertile | 2 | 100 | 0.3605 |
| Hardy | 2 | 100 | 0.3605 |
| Hemophilic | 2 | 100 | 0.3605 |
| Repulsive | 2 | 100 | 0.3605 |
| Unsightly | 2 | 100 | 0.3605 |
| Vigorous | 2 | 100 | 0.3605 |
| Well Endowed | 2 | 100 | 0.3605 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Agent — Q3 Impressive — PAID (53 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 150 | 4.7589 |
| Charismatic 3 | 4 | 150 | 4.7589 |
| Engaging 3 | 4 | 150 | 4.7589 |
| Engrossing 3 | 4 | 150 | 4.7589 |
| Likeable 3 | 4 | 150 | 4.7589 |
| Persuasive 3 | 4 | 150 | 4.7589 |
| Shrewd 3 | 4 | 150 | 4.7589 |
| Silver-tongued 3 | 4 | 150 | 4.7589 |
| Charismatic 4 | 5 | 75 | 2.3794 |
| Engaging 4 | 5 | 75 | 2.3794 |
| Engrossing 4 | 5 | 75 | 2.3794 |
| Shrewd 4 | 5 | 75 | 2.3794 |
| Silver-tongued 4 | 5 | 75 | 2.3794 |
| Affectionate 3 | 4 | 150 | 1.5635 |
| Aggressive 3 | 4 | 150 | 1.5635 |
| Bashful 3 | 4 | 150 | 1.5635 |
| Boorish 3 | 4 | 150 | 1.5635 |
| Corrupt 3 | 4 | 150 | 1.5635 |
| Disingenuous 3 | 4 | 150 | 1.5635 |
| Foul Mouthed 3 | 4 | 150 | 1.5635 |
| Intimidating 3 | 4 | 150 | 1.5635 |
| Lawful 3 | 4 | 150 | 1.5635 |
| Protective 3 | 4 | 150 | 1.5635 |
| Pugilistic 3 | 4 | 150 | 1.5635 |
| Shady 3 | 4 | 150 | 1.5635 |
| Sincere 3 | 4 | 150 | 1.5635 |
| Suave 3 | 4 | 150 | 1.5635 |
| Traitorous 3 | 4 | 150 | 1.5635 |
| Underhanded 3 | 4 | 150 | 1.5635 |
| Unfriendly 3 | 4 | 150 | 1.5635 |
| Bright 3 | 4 | 150 | 1.5635 |
| Devious 3 | 4 | 150 | 1.5635 |
| Alluring 3 | 4 | 150 | 1.5635 |
| Beguiling 3 | 4 | 150 | 1.5635 |
| Fertile 3 | 4 | 150 | 1.5635 |
| Hardy 3 | 4 | 150 | 1.5635 |
| Vigorous 3 | 4 | 150 | 1.5635 |
| Affectionate 4 | 5 | 75 | 0.7817 |
| Aggressive 4 | 5 | 75 | 0.7817 |
| Bashful 4 | 5 | 75 | 0.7817 |
| Boorish 4 | 5 | 75 | 0.7817 |
| Disingenuous 4 | 5 | 75 | 0.7817 |
| Foul Mouthed 4 | 5 | 75 | 0.7817 |
| Pugilistic 4 | 5 | 75 | 0.7817 |
| Sincere 4 | 5 | 75 | 0.7817 |
| Underhanded 4 | 5 | 75 | 0.7817 |
| Unfriendly 4 | 5 | 75 | 0.7817 |
| Bright 4 | 5 | 75 | 0.7817 |
| Devious 4 | 5 | 75 | 0.7817 |
| Alluring 4 | 5 | 75 | 0.7817 |
| Beguiling 4 | 5 | 75 | 0.7817 |
| Fertile 4 | 5 | 75 | 0.7817 |
| Hardy 4 | 5 | 75 | 0.7817 |

### Agent — Q4 Exceptional — FREE (146 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 2.2870 |
| Charismatic 3 | 4 | 175 | 2.2870 |
| Engaging 3 | 4 | 175 | 2.2870 |
| Engrossing 3 | 4 | 175 | 2.2870 |
| Likeable 3 | 4 | 175 | 2.2870 |
| Persuasive 3 | 4 | 175 | 2.2870 |
| Shrewd 3 | 4 | 175 | 2.2870 |
| Silver-tongued 3 | 4 | 175 | 2.2870 |
| Brilliant 3 | 4 | 175 | 2.2870 |
| Astute 2 | 3 | 150 | 1.9603 |
| Charismatic 2 | 3 | 150 | 1.9603 |
| Engrossing 2 | 3 | 150 | 1.9603 |
| Likeable 2 | 3 | 150 | 1.9603 |
| Persuasive 2 | 3 | 150 | 1.9603 |
| Shrewd 2 | 3 | 150 | 1.9603 |
| Silver-tongued 2 | 3 | 150 | 1.9603 |
| Brilliant 2 | 3 | 150 | 1.9603 |
| Astute 4 | 5 | 100 | 1.3068 |
| Charismatic 4 | 5 | 100 | 1.3068 |
| Engaging 4 | 5 | 100 | 1.3068 |
| Engrossing 4 | 5 | 100 | 1.3068 |
| Shrewd 4 | 5 | 100 | 1.3068 |
| Silver-tongued 4 | 5 | 100 | 1.3068 |
| Astute | 2 | 75 | 0.9801 |
| Engrossing | 2 | 75 | 0.9801 |
| Shrewd | 2 | 75 | 0.9801 |
| Silver-tongued | 2 | 75 | 0.9801 |
| Brilliant | 2 | 75 | 0.9801 |
| Dense | 2 | 75 | 0.9801 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5321 |
| Aggressive 2 | 3 | 150 | 0.5321 |
| Bashful 2 | 3 | 150 | 0.5321 |
| Boorish 2 | 3 | 150 | 0.5321 |
| Chivalrous 2 | 3 | 150 | 0.5321 |
| Corrupt 2 | 3 | 150 | 0.5321 |
| Devoted 2 | 3 | 150 | 0.5321 |
| Disingenuous 2 | 3 | 150 | 0.5321 |
| Engaging 2 | 3 | 150 | 0.5321 |
| Foul Mouthed 2 | 3 | 150 | 0.5321 |
| Intimidating 2 | 3 | 150 | 0.5321 |
| Lawful 2 | 3 | 150 | 0.5321 |
| Protective 2 | 3 | 150 | 0.5321 |
| Pugilistic 2 | 3 | 150 | 0.5321 |
| Shady 2 | 3 | 150 | 0.5321 |
| Sincere 2 | 3 | 150 | 0.5321 |
| Suave 2 | 3 | 150 | 0.5321 |
| Traitorous 2 | 3 | 150 | 0.5321 |
| Underhanded 2 | 3 | 150 | 0.5321 |
| Unfriendly 2 | 3 | 150 | 0.5321 |
| Bright 2 | 3 | 150 | 0.5321 |
| Devious 2 | 3 | 150 | 0.5321 |
| Alluring 2 | 3 | 150 | 0.5321 |
| Beguiling 2 | 3 | 150 | 0.5321 |
| Enticing 2 | 3 | 150 | 0.5321 |
| Fertile 2 | 3 | 150 | 0.5321 |
| Hardy 2 | 3 | 150 | 0.5321 |
| Vigorous 2 | 3 | 150 | 0.5321 |
| Well Endowed 2 | 3 | 150 | 0.5321 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Agent — Q4 Exceptional — PAID (63 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 4.0211 |
| Charismatic 3 | 4 | 175 | 4.0211 |
| Engaging 3 | 4 | 175 | 4.0211 |
| Engrossing 3 | 4 | 175 | 4.0211 |
| Likeable 3 | 4 | 175 | 4.0211 |
| Persuasive 3 | 4 | 175 | 4.0211 |
| Shrewd 3 | 4 | 175 | 4.0211 |
| Silver-tongued 3 | 4 | 175 | 4.0211 |
| Brilliant 3 | 4 | 175 | 4.0211 |
| Astute 4 | 5 | 100 | 2.2978 |
| Charismatic 4 | 5 | 100 | 2.2978 |
| Engaging 4 | 5 | 100 | 2.2978 |
| Engrossing 4 | 5 | 100 | 2.2978 |
| Shrewd 4 | 5 | 100 | 2.2978 |
| Silver-tongued 4 | 5 | 100 | 2.2978 |
| Affectionate 3 | 4 | 175 | 1.2969 |
| Aggressive 3 | 4 | 175 | 1.2969 |
| Bashful 3 | 4 | 175 | 1.2969 |
| Boorish 3 | 4 | 175 | 1.2969 |
| Corrupt 3 | 4 | 175 | 1.2969 |
| Disingenuous 3 | 4 | 175 | 1.2969 |
| Foul Mouthed 3 | 4 | 175 | 1.2969 |
| Intimidating 3 | 4 | 175 | 1.2969 |
| Lawful 3 | 4 | 175 | 1.2969 |
| Protective 3 | 4 | 175 | 1.2969 |
| Pugilistic 3 | 4 | 175 | 1.2969 |
| Shady 3 | 4 | 175 | 1.2969 |
| Sincere 3 | 4 | 175 | 1.2969 |
| Suave 3 | 4 | 175 | 1.2969 |
| Traitorous 3 | 4 | 175 | 1.2969 |
| Underhanded 3 | 4 | 175 | 1.2969 |
| Unfriendly 3 | 4 | 175 | 1.2969 |
| Bright 3 | 4 | 175 | 1.2969 |
| Devious 3 | 4 | 175 | 1.2969 |
| Alluring 3 | 4 | 175 | 1.2969 |
| Beguiling 3 | 4 | 175 | 1.2969 |
| Enticing 3 | 4 | 175 | 1.2969 |
| Fertile 3 | 4 | 175 | 1.2969 |
| Hardy 3 | 4 | 175 | 1.2969 |
| Vigorous 3 | 4 | 175 | 1.2969 |
| Well Endowed 3 | 4 | 175 | 1.2969 |
| Affectionate 4 | 5 | 100 | 0.7411 |
| Aggressive 4 | 5 | 100 | 0.7411 |
| Bashful 4 | 5 | 100 | 0.7411 |
| Boorish 4 | 5 | 100 | 0.7411 |
| Disingenuous 4 | 5 | 100 | 0.7411 |
| Foul Mouthed 4 | 5 | 100 | 0.7411 |
| Intimidating 4 | 5 | 100 | 0.7411 |
| Lawful 4 | 5 | 100 | 0.7411 |
| Pugilistic 4 | 5 | 100 | 0.7411 |
| Shady 4 | 5 | 100 | 0.7411 |
| Sincere 4 | 5 | 100 | 0.7411 |
| Suave 4 | 5 | 100 | 0.7411 |
| Underhanded 4 | 5 | 100 | 0.7411 |
| Unfriendly 4 | 5 | 100 | 0.7411 |
| Bright 4 | 5 | 100 | 0.7411 |
| Devious 4 | 5 | 100 | 0.7411 |
| Alluring 4 | 5 | 100 | 0.7411 |
| Beguiling 4 | 5 | 100 | 0.7411 |
| Fertile 4 | 5 | 100 | 0.7411 |
| Hardy 4 | 5 | 100 | 0.7411 |
| Vigorous 4 | 5 | 100 | 0.7411 |
| Well Endowed 4 | 5 | 100 | 0.7411 |

### Agent — Q5 Legendary — FREE (98 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 2.3173 |
| Charismatic 3 | 4 | 175 | 2.3173 |
| Engaging 3 | 4 | 175 | 2.3173 |
| Engrossing 3 | 4 | 175 | 2.3173 |
| Likeable 3 | 4 | 175 | 2.3173 |
| Persuasive 3 | 4 | 175 | 2.3173 |
| Shrewd 3 | 4 | 175 | 2.3173 |
| Silver-tongued 3 | 4 | 175 | 2.3173 |
| Brilliant 3 | 4 | 175 | 2.3173 |
| Astute 2 | 3 | 150 | 1.9862 |
| Charismatic 2 | 3 | 150 | 1.9862 |
| Engrossing 2 | 3 | 150 | 1.9862 |
| Likeable 2 | 3 | 150 | 1.9862 |
| Persuasive 2 | 3 | 150 | 1.9862 |
| Shrewd 2 | 3 | 150 | 1.9862 |
| Silver-tongued 2 | 3 | 150 | 1.9862 |
| Brilliant 2 | 3 | 150 | 1.9862 |
| Astute 4 | 5 | 125 | 1.6552 |
| Charismatic 4 | 5 | 125 | 1.6552 |
| Engaging 4 | 5 | 125 | 1.6552 |
| Engrossing 4 | 5 | 125 | 1.6552 |
| Shrewd 4 | 5 | 125 | 1.6552 |
| Silver-tongued 4 | 5 | 125 | 1.6552 |
| Affectionate 3 | 4 | 175 | 1.0772 |
| Intimidating 3 | 4 | 175 | 1.0772 |
| Sincere 3 | 4 | 175 | 1.0772 |
| Suave 3 | 4 | 175 | 1.0772 |
| Traitorous 3 | 4 | 175 | 1.0772 |
| Underhanded 3 | 4 | 175 | 1.0772 |
| Bright 3 | 4 | 175 | 1.0772 |
| Alluring 3 | 4 | 175 | 1.0772 |
| Beguiling 3 | 4 | 175 | 1.0772 |
| Enticing 3 | 4 | 175 | 1.0772 |
| Fertile 3 | 4 | 175 | 1.0772 |
| Hardy 3 | 4 | 175 | 1.0772 |
| Vigorous 3 | 4 | 175 | 1.0772 |
| Well Endowed 3 | 4 | 175 | 1.0772 |
| Affectionate 2 | 3 | 150 | 0.9233 |
| Aggressive 2 | 3 | 150 | 0.9233 |
| Chivalrous 2 | 3 | 150 | 0.9233 |
| Devoted 2 | 3 | 150 | 0.9233 |
| Engaging 2 | 3 | 150 | 0.9233 |
| Intimidating 2 | 3 | 150 | 0.9233 |
| Lawful 2 | 3 | 150 | 0.9233 |
| Sincere 2 | 3 | 150 | 0.9233 |
| Suave 2 | 3 | 150 | 0.9233 |
| Traitorous 2 | 3 | 150 | 0.9233 |
| Underhanded 2 | 3 | 150 | 0.9233 |
| Bright 2 | 3 | 150 | 0.9233 |
| Alluring 2 | 3 | 150 | 0.9233 |
| Beguiling 2 | 3 | 150 | 0.9233 |
| Enticing 2 | 3 | 150 | 0.9233 |
| Fertile 2 | 3 | 150 | 0.9233 |
| Hardy 2 | 3 | 150 | 0.9233 |
| Vigorous 2 | 3 | 150 | 0.9233 |
| Well Endowed 2 | 3 | 150 | 0.9233 |
| Affectionate 4 | 5 | 125 | 0.7694 |
| Intimidating 4 | 5 | 125 | 0.7694 |
| Sincere 4 | 5 | 125 | 0.7694 |
| Suave 4 | 5 | 125 | 0.7694 |
| Underhanded 4 | 5 | 125 | 0.7694 |
| Bright 4 | 5 | 125 | 0.7694 |
| Devious 4 | 5 | 125 | 0.7694 |
| Alluring 4 | 5 | 125 | 0.7694 |
| Beguiling 4 | 5 | 125 | 0.7694 |
| Fertile 4 | 5 | 125 | 0.7694 |
| Hardy 4 | 5 | 125 | 0.7694 |
| Vigorous 4 | 5 | 125 | 0.7694 |
| Well Endowed 4 | 5 | 125 | 0.7694 |
| Astute | 2 | 50 | 0.6621 |
| Engrossing | 2 | 50 | 0.6621 |
| Shrewd | 2 | 50 | 0.6621 |
| Silver-tongued | 2 | 50 | 0.6621 |
| Brilliant | 2 | 50 | 0.6621 |
| Affectionate | 2 | 50 | 0.3078 |
| Aggressive | 2 | 50 | 0.3078 |
| Charismatic | 2 | 50 | 0.3078 |
| Chivalrous | 2 | 50 | 0.3078 |
| Devoted | 2 | 50 | 0.3078 |
| Engaging | 2 | 50 | 0.3078 |
| Greedy | 2 | 50 | 0.3078 |
| Intimidating | 2 | 50 | 0.3078 |
| Lawful | 2 | 50 | 0.3078 |
| Likeable | 2 | 50 | 0.3078 |
| Persuasive | 2 | 50 | 0.3078 |
| Protective | 2 | 50 | 0.3078 |
| Sincere | 2 | 50 | 0.3078 |
| Suave | 2 | 50 | 0.3078 |
| Traitorous | 2 | 50 | 0.3078 |
| Underhanded | 2 | 50 | 0.3078 |
| Bright | 2 | 50 | 0.3078 |
| Alluring | 2 | 50 | 0.3078 |
| Beguiling | 2 | 50 | 0.3078 |
| Enticing | 2 | 50 | 0.3078 |
| Fertile | 2 | 50 | 0.3078 |
| Hardy | 2 | 50 | 0.3078 |
| Vigorous | 2 | 50 | 0.3078 |
| Well Endowed | 2 | 50 | 0.3078 |

### Agent — Q5 Legendary — PAID (42 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 3.7618 |
| Charismatic 3 | 4 | 175 | 3.7618 |
| Engaging 3 | 4 | 175 | 3.7618 |
| Engrossing 3 | 4 | 175 | 3.7618 |
| Likeable 3 | 4 | 175 | 3.7618 |
| Persuasive 3 | 4 | 175 | 3.7618 |
| Shrewd 3 | 4 | 175 | 3.7618 |
| Silver-tongued 3 | 4 | 175 | 3.7618 |
| Brilliant 3 | 4 | 175 | 3.7618 |
| Astute 4 | 5 | 125 | 2.6870 |
| Charismatic 4 | 5 | 125 | 2.6870 |
| Engaging 4 | 5 | 125 | 2.6870 |
| Engrossing 4 | 5 | 125 | 2.6870 |
| Shrewd 4 | 5 | 125 | 2.6870 |
| Silver-tongued 4 | 5 | 125 | 2.6870 |
| Affectionate 3 | 4 | 175 | 2.1482 |
| Intimidating 3 | 4 | 175 | 2.1482 |
| Sincere 3 | 4 | 175 | 2.1482 |
| Suave 3 | 4 | 175 | 2.1482 |
| Traitorous 3 | 4 | 175 | 2.1482 |
| Underhanded 3 | 4 | 175 | 2.1482 |
| Bright 3 | 4 | 175 | 2.1482 |
| Alluring 3 | 4 | 175 | 2.1482 |
| Beguiling 3 | 4 | 175 | 2.1482 |
| Enticing 3 | 4 | 175 | 2.1482 |
| Fertile 3 | 4 | 175 | 2.1482 |
| Hardy 3 | 4 | 175 | 2.1482 |
| Vigorous 3 | 4 | 175 | 2.1482 |
| Well Endowed 3 | 4 | 175 | 2.1482 |
| Affectionate 4 | 5 | 125 | 1.5344 |
| Intimidating 4 | 5 | 125 | 1.5344 |
| Sincere 4 | 5 | 125 | 1.5344 |
| Suave 4 | 5 | 125 | 1.5344 |
| Underhanded 4 | 5 | 125 | 1.5344 |
| Bright 4 | 5 | 125 | 1.5344 |
| Devious 4 | 5 | 125 | 1.5344 |
| Alluring 4 | 5 | 125 | 1.5344 |
| Beguiling 4 | 5 | 125 | 1.5344 |
| Fertile 4 | 5 | 125 | 1.5344 |
| Hardy 4 | 5 | 125 | 1.5344 |
| Vigorous 4 | 5 | 125 | 1.5344 |
| Well Endowed 4 | 5 | 125 | 1.5344 |

### Agent — Q6 Mythical — FREE (103 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 200 | 2.3386 |
| Charismatic 3 | 4 | 200 | 2.3386 |
| Engaging 3 | 4 | 200 | 2.3386 |
| Engrossing 3 | 4 | 200 | 2.3386 |
| Likeable 3 | 4 | 200 | 2.3386 |
| Persuasive 3 | 4 | 200 | 2.3386 |
| Shrewd 3 | 4 | 200 | 2.3386 |
| Silver-tongued 3 | 4 | 200 | 2.3386 |
| Brilliant 3 | 4 | 200 | 2.3386 |
| Astute 4 | 5 | 150 | 1.7540 |
| Charismatic 4 | 5 | 150 | 1.7540 |
| Engaging 4 | 5 | 150 | 1.7540 |
| Engrossing 4 | 5 | 150 | 1.7540 |
| Likeable 4 | 5 | 150 | 1.7540 |
| Persuasive 4 | 5 | 150 | 1.7540 |
| Shrewd 4 | 5 | 150 | 1.7540 |
| Silver-tongued 4 | 5 | 150 | 1.7540 |
| Brilliant 4 | 5 | 150 | 1.7540 |
| Astute 2 | 3 | 125 | 1.4616 |
| Charismatic 2 | 3 | 125 | 1.4616 |
| Engrossing 2 | 3 | 125 | 1.4616 |
| Likeable 2 | 3 | 125 | 1.4616 |
| Persuasive 2 | 3 | 125 | 1.4616 |
| Shrewd 2 | 3 | 125 | 1.4616 |
| Silver-tongued 2 | 3 | 125 | 1.4616 |
| Brilliant 2 | 3 | 125 | 1.4616 |
| Affectionate 3 | 4 | 200 | 1.2464 |
| Intimidating 3 | 4 | 200 | 1.2464 |
| Sincere 3 | 4 | 200 | 1.2464 |
| Suave 3 | 4 | 200 | 1.2464 |
| Traitorous 3 | 4 | 200 | 1.2464 |
| Underhanded 3 | 4 | 200 | 1.2464 |
| Bright 3 | 4 | 200 | 1.2464 |
| Alluring 3 | 4 | 200 | 1.2464 |
| Beguiling 3 | 4 | 200 | 1.2464 |
| Enticing 3 | 4 | 200 | 1.2464 |
| Fertile 3 | 4 | 200 | 1.2464 |
| Hardy 3 | 4 | 200 | 1.2464 |
| Vigorous 3 | 4 | 200 | 1.2464 |
| Well Endowed 3 | 4 | 200 | 1.2464 |
| Affectionate 4 | 5 | 150 | 0.9348 |
| Intimidating 4 | 5 | 150 | 0.9348 |
| Sincere 4 | 5 | 150 | 0.9348 |
| Suave 4 | 5 | 150 | 0.9348 |
| Traitorous 4 | 5 | 150 | 0.9348 |
| Underhanded 4 | 5 | 150 | 0.9348 |
| Bright 4 | 5 | 150 | 0.9348 |
| Devious 4 | 5 | 150 | 0.9348 |
| Alluring 4 | 5 | 150 | 0.9348 |
| Beguiling 4 | 5 | 150 | 0.9348 |
| Enticing 4 | 5 | 150 | 0.9348 |
| Fertile 4 | 5 | 150 | 0.9348 |
| Hardy 4 | 5 | 150 | 0.9348 |
| Vigorous 4 | 5 | 150 | 0.9348 |
| Well Endowed 4 | 5 | 150 | 0.9348 |
| Affectionate 2 | 3 | 125 | 0.7790 |
| Aggressive 2 | 3 | 125 | 0.7790 |
| Chivalrous 2 | 3 | 125 | 0.7790 |
| Devoted 2 | 3 | 125 | 0.7790 |
| Engaging 2 | 3 | 125 | 0.7790 |
| Intimidating 2 | 3 | 125 | 0.7790 |
| Lawful 2 | 3 | 125 | 0.7790 |
| Sincere 2 | 3 | 125 | 0.7790 |
| Suave 2 | 3 | 125 | 0.7790 |
| Traitorous 2 | 3 | 125 | 0.7790 |
| Underhanded 2 | 3 | 125 | 0.7790 |
| Bright 2 | 3 | 125 | 0.7790 |
| Alluring 2 | 3 | 125 | 0.7790 |
| Beguiling 2 | 3 | 125 | 0.7790 |
| Enticing 2 | 3 | 125 | 0.7790 |
| Fertile 2 | 3 | 125 | 0.7790 |
| Hardy 2 | 3 | 125 | 0.7790 |
| Vigorous 2 | 3 | 125 | 0.7790 |
| Well Endowed 2 | 3 | 125 | 0.7790 |
| Astute | 2 | 25 | 0.2923 |
| Engrossing | 2 | 25 | 0.2923 |
| Shrewd | 2 | 25 | 0.2923 |
| Silver-tongued | 2 | 25 | 0.2923 |
| Brilliant | 2 | 25 | 0.2923 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Agent — Q6 Mythical — PAID (47 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 200 | 3.1736 |
| Charismatic 3 | 4 | 200 | 3.1736 |
| Engaging 3 | 4 | 200 | 3.1736 |
| Engrossing 3 | 4 | 200 | 3.1736 |
| Likeable 3 | 4 | 200 | 3.1736 |
| Persuasive 3 | 4 | 200 | 3.1736 |
| Shrewd 3 | 4 | 200 | 3.1736 |
| Silver-tongued 3 | 4 | 200 | 3.1736 |
| Brilliant 3 | 4 | 200 | 3.1736 |
| Astute 4 | 5 | 150 | 2.3802 |
| Charismatic 4 | 5 | 150 | 2.3802 |
| Engaging 4 | 5 | 150 | 2.3802 |
| Engrossing 4 | 5 | 150 | 2.3802 |
| Likeable 4 | 5 | 150 | 2.3802 |
| Persuasive 4 | 5 | 150 | 2.3802 |
| Shrewd 4 | 5 | 150 | 2.3802 |
| Silver-tongued 4 | 5 | 150 | 2.3802 |
| Brilliant 4 | 5 | 150 | 2.3802 |
| Affectionate 3 | 4 | 200 | 1.9808 |
| Intimidating 3 | 4 | 200 | 1.9808 |
| Sincere 3 | 4 | 200 | 1.9808 |
| Suave 3 | 4 | 200 | 1.9808 |
| Traitorous 3 | 4 | 200 | 1.9808 |
| Underhanded 3 | 4 | 200 | 1.9808 |
| Bright 3 | 4 | 200 | 1.9808 |
| Alluring 3 | 4 | 200 | 1.9808 |
| Beguiling 3 | 4 | 200 | 1.9808 |
| Enticing 3 | 4 | 200 | 1.9808 |
| Fertile 3 | 4 | 200 | 1.9808 |
| Hardy 3 | 4 | 200 | 1.9808 |
| Vigorous 3 | 4 | 200 | 1.9808 |
| Well Endowed 3 | 4 | 200 | 1.9808 |
| Affectionate 4 | 5 | 150 | 1.4856 |
| Intimidating 4 | 5 | 150 | 1.4856 |
| Sincere 4 | 5 | 150 | 1.4856 |
| Suave 4 | 5 | 150 | 1.4856 |
| Traitorous 4 | 5 | 150 | 1.4856 |
| Underhanded 4 | 5 | 150 | 1.4856 |
| Bright 4 | 5 | 150 | 1.4856 |
| Devious 4 | 5 | 150 | 1.4856 |
| Alluring 4 | 5 | 150 | 1.4856 |
| Beguiling 4 | 5 | 150 | 1.4856 |
| Enticing 4 | 5 | 150 | 1.4856 |
| Fertile 4 | 5 | 150 | 1.4856 |
| Hardy 4 | 5 | 150 | 1.4856 |
| Vigorous 4 | 5 | 150 | 1.4856 |
| Well Endowed 4 | 5 | 150 | 1.4856 |

## Captain (`captain`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 130 | Fanatical 2 (2.41%), Inspiring 2 (2.41%), Staunch 2 (2.41%) | 39 | Devoted 3 (5.76%) |
| 2 Normal | 144 | Fanatical 2 (2.27%), Inspiring 2 (2.27%), Staunch 2 (2.27%) | 54 | Chivalrous 3 (4.54%) |
| 3 Impressive | 143 | Fanatical 2 (2.06%), Inspiring 2 (2.06%), Staunch 2 (2.06%) | 54 | Chivalrous 3 (4.35%) |
| 4 Exceptional | 155 | Chivalrous 3 (1.94%), Devoted 3 (1.94%), Fanatical 3 (1.94%) | 66 | Chivalrous 3 (3.53%) |
| 5 Legendary | 100 | Chivalrous 3 (2.24%), Devoted 3 (2.24%), Fanatical 3 (2.24%) | 45 | Chivalrous 3 (3.24%) |
| 6 Mythical | 102 | Chivalrous 3 (2.47%), Devoted 3 (2.47%), Fanatical 3 (2.47%) | 47 | Chivalrous 3 (3.17%) |

### Captain — Q1 Runt — FREE (130 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 225 | 2.4059 |
| Inspiring 2 | 3 | 225 | 2.4059 |
| Staunch 2 | 3 | 225 | 2.4059 |
| Cunning 2 | 3 | 225 | 2.4059 |
| Wise 2 | 3 | 225 | 2.4059 |
| Martial 2 | 3 | 225 | 2.4059 |
| Tough 2 | 3 | 225 | 2.4059 |
| Fanatical | 2 | 175 | 1.8713 |
| Foolish | 2 | 175 | 1.8713 |
| Inspiring | 2 | 175 | 1.8713 |
| Nervous | 2 | 175 | 1.8713 |
| Staunch | 2 | 175 | 1.8713 |
| Cunning | 2 | 175 | 1.8713 |
| Squeamish | 2 | 175 | 1.8713 |
| Wise | 2 | 175 | 1.8713 |
| Sociophobic | 2 | 175 | 1.8713 |
| Feeble | 2 | 175 | 1.8713 |
| Glass Jawed | 2 | 175 | 1.8713 |
| Martial | 2 | 175 | 1.8713 |
| Sickly | 2 | 175 | 1.8713 |
| Tough | 2 | 175 | 1.8713 |
| Devoted 3 | 4 | 75 | 0.8020 |
| Fanatical 3 | 4 | 75 | 0.8020 |
| Inspiring 3 | 4 | 75 | 0.8020 |
| Staunch 3 | 4 | 75 | 0.8020 |
| Cunning 3 | 4 | 75 | 0.8020 |
| Wise 3 | 4 | 75 | 0.8020 |
| Martial 3 | 4 | 75 | 0.8020 |
| Tough 3 | 4 | 75 | 0.8020 |
| Affectionate 2 | 3 | 225 | 0.7343 |
| Aggressive 2 | 3 | 225 | 0.7343 |
| Bashful 2 | 3 | 225 | 0.7343 |
| Boorish 2 | 3 | 225 | 0.7343 |
| Chivalrous 2 | 3 | 225 | 0.7343 |
| Corrupt 2 | 3 | 225 | 0.7343 |
| Devoted 2 | 3 | 225 | 0.7343 |
| Disingenuous 2 | 3 | 225 | 0.7343 |
| Engaging 2 | 3 | 225 | 0.7343 |
| Foul Mouthed 2 | 3 | 225 | 0.7343 |
| Intimidating 2 | 3 | 225 | 0.7343 |
| Lawful 2 | 3 | 225 | 0.7343 |
| Protective 2 | 3 | 225 | 0.7343 |
| Pugilistic 2 | 3 | 225 | 0.7343 |
| Shady 2 | 3 | 225 | 0.7343 |
| Sincere 2 | 3 | 225 | 0.7343 |
| Suave 2 | 3 | 225 | 0.7343 |
| Traitorous 2 | 3 | 225 | 0.7343 |
| Underhanded 2 | 3 | 225 | 0.7343 |
| Unfriendly 2 | 3 | 225 | 0.7343 |
| Bright 2 | 3 | 225 | 0.7343 |
| Devious 2 | 3 | 225 | 0.7343 |
| Alluring 2 | 3 | 225 | 0.7343 |
| Beguiling 2 | 3 | 225 | 0.7343 |
| Enticing 2 | 3 | 225 | 0.7343 |
| Fertile 2 | 3 | 225 | 0.7343 |
| Hardy 2 | 3 | 225 | 0.7343 |
| Vigorous 2 | 3 | 225 | 0.7343 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Fanatical 4 | 5 | 25 | 0.2673 |
| Staunch 4 | 5 | 25 | 0.2673 |
| Affectionate 3 | 4 | 75 | 0.2448 |
| Aggressive 3 | 4 | 75 | 0.2448 |
| Bashful 3 | 4 | 75 | 0.2448 |
| Boorish 3 | 4 | 75 | 0.2448 |
| Corrupt 3 | 4 | 75 | 0.2448 |
| Disingenuous 3 | 4 | 75 | 0.2448 |
| Foul Mouthed 3 | 4 | 75 | 0.2448 |
| Lawful 3 | 4 | 75 | 0.2448 |
| Pugilistic 3 | 4 | 75 | 0.2448 |
| Shady 3 | 4 | 75 | 0.2448 |
| Sincere 3 | 4 | 75 | 0.2448 |
| Underhanded 3 | 4 | 75 | 0.2448 |
| Unfriendly 3 | 4 | 75 | 0.2448 |
| Bright 3 | 4 | 75 | 0.2448 |
| Devious 3 | 4 | 75 | 0.2448 |
| Alluring 3 | 4 | 75 | 0.2448 |
| Beguiling 3 | 4 | 75 | 0.2448 |
| Fertile 3 | 4 | 75 | 0.2448 |
| Hardy 3 | 4 | 75 | 0.2448 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Captain — Q1 Runt — PAID (39 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Devoted 3 | 4 | 75 | 5.7604 |
| Fanatical 3 | 4 | 75 | 5.7604 |
| Inspiring 3 | 4 | 75 | 5.7604 |
| Staunch 3 | 4 | 75 | 5.7604 |
| Cunning 3 | 4 | 75 | 5.7604 |
| Wise 3 | 4 | 75 | 5.7604 |
| Martial 3 | 4 | 75 | 5.7604 |
| Tough 3 | 4 | 75 | 5.7604 |
| Affectionate 3 | 4 | 75 | 2.2422 |
| Aggressive 3 | 4 | 75 | 2.2422 |
| Bashful 3 | 4 | 75 | 2.2422 |
| Boorish 3 | 4 | 75 | 2.2422 |
| Corrupt 3 | 4 | 75 | 2.2422 |
| Disingenuous 3 | 4 | 75 | 2.2422 |
| Foul Mouthed 3 | 4 | 75 | 2.2422 |
| Lawful 3 | 4 | 75 | 2.2422 |
| Pugilistic 3 | 4 | 75 | 2.2422 |
| Shady 3 | 4 | 75 | 2.2422 |
| Sincere 3 | 4 | 75 | 2.2422 |
| Underhanded 3 | 4 | 75 | 2.2422 |
| Unfriendly 3 | 4 | 75 | 2.2422 |
| Bright 3 | 4 | 75 | 2.2422 |
| Devious 3 | 4 | 75 | 2.2422 |
| Alluring 3 | 4 | 75 | 2.2422 |
| Beguiling 3 | 4 | 75 | 2.2422 |
| Fertile 3 | 4 | 75 | 2.2422 |
| Hardy 3 | 4 | 75 | 2.2422 |
| Fanatical 4 | 5 | 25 | 1.9201 |
| Staunch 4 | 5 | 25 | 1.9201 |
| Affectionate 4 | 5 | 25 | 0.7474 |
| Aggressive 4 | 5 | 25 | 0.7474 |
| Bashful 4 | 5 | 25 | 0.7474 |
| Boorish 4 | 5 | 25 | 0.7474 |
| Disingenuous 4 | 5 | 25 | 0.7474 |
| Foul Mouthed 4 | 5 | 25 | 0.7474 |
| Pugilistic 4 | 5 | 25 | 0.7474 |
| Underhanded 4 | 5 | 25 | 0.7474 |
| Unfriendly 4 | 5 | 25 | 0.7474 |
| Alluring 4 | 5 | 25 | 0.7474 |

### Captain — Q2 Normal — FREE (144 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 200 | 2.2722 |
| Inspiring 2 | 3 | 200 | 2.2722 |
| Staunch 2 | 3 | 200 | 2.2722 |
| Cunning 2 | 3 | 200 | 2.2722 |
| Wise 2 | 3 | 200 | 2.2722 |
| Martial 2 | 3 | 200 | 2.2722 |
| Tough 2 | 3 | 200 | 2.2722 |
| Chivalrous 3 | 4 | 125 | 1.4201 |
| Devoted 3 | 4 | 125 | 1.4201 |
| Fanatical | 2 | 125 | 1.4201 |
| Fanatical 3 | 4 | 125 | 1.4201 |
| Foolish | 2 | 125 | 1.4201 |
| Inspiring | 2 | 125 | 1.4201 |
| Inspiring 3 | 4 | 125 | 1.4201 |
| Nervous | 2 | 125 | 1.4201 |
| Staunch | 2 | 125 | 1.4201 |
| Staunch 3 | 4 | 125 | 1.4201 |
| Cunning | 2 | 125 | 1.4201 |
| Cunning 3 | 4 | 125 | 1.4201 |
| Squeamish | 2 | 125 | 1.4201 |
| Wise | 2 | 125 | 1.4201 |
| Wise 3 | 4 | 125 | 1.4201 |
| Feeble | 2 | 125 | 1.4201 |
| Glass Jawed | 2 | 125 | 1.4201 |
| Martial | 2 | 125 | 1.4201 |
| Martial 3 | 4 | 125 | 1.4201 |
| Sickly | 2 | 125 | 1.4201 |
| Tough | 2 | 125 | 1.4201 |
| Tough 3 | 4 | 125 | 1.4201 |
| Affectionate 2 | 3 | 200 | 0.6793 |
| Aggressive 2 | 3 | 200 | 0.6793 |
| Bashful 2 | 3 | 200 | 0.6793 |
| Boorish 2 | 3 | 200 | 0.6793 |
| Chivalrous 2 | 3 | 200 | 0.6793 |
| Corrupt 2 | 3 | 200 | 0.6793 |
| Devoted 2 | 3 | 200 | 0.6793 |
| Disingenuous 2 | 3 | 200 | 0.6793 |
| Engaging 2 | 3 | 200 | 0.6793 |
| Foul Mouthed 2 | 3 | 200 | 0.6793 |
| Intimidating 2 | 3 | 200 | 0.6793 |
| Lawful 2 | 3 | 200 | 0.6793 |
| Protective 2 | 3 | 200 | 0.6793 |
| Pugilistic 2 | 3 | 200 | 0.6793 |
| Shady 2 | 3 | 200 | 0.6793 |
| Sincere 2 | 3 | 200 | 0.6793 |
| Suave 2 | 3 | 200 | 0.6793 |
| Traitorous 2 | 3 | 200 | 0.6793 |
| Underhanded 2 | 3 | 200 | 0.6793 |
| Unfriendly 2 | 3 | 200 | 0.6793 |
| Bright 2 | 3 | 200 | 0.6793 |
| Devious 2 | 3 | 200 | 0.6793 |
| Alluring 2 | 3 | 200 | 0.6793 |
| Beguiling 2 | 3 | 200 | 0.6793 |
| Enticing 2 | 3 | 200 | 0.6793 |
| Fertile 2 | 3 | 200 | 0.6793 |
| Hardy 2 | 3 | 200 | 0.6793 |
| Vigorous 2 | 3 | 200 | 0.6793 |
| Well Endowed 2 | 3 | 200 | 0.6793 |
| Devoted 4 | 5 | 50 | 0.5681 |
| Fanatical 4 | 5 | 50 | 0.5681 |
| Staunch 4 | 5 | 50 | 0.5681 |
| Cunning 4 | 5 | 50 | 0.5681 |
| Tough 4 | 5 | 50 | 0.5681 |
| Affectionate | 2 | 125 | 0.4245 |
| Affectionate 3 | 4 | 125 | 0.4245 |
| Aggressive | 2 | 125 | 0.4245 |
| Aggressive 3 | 4 | 125 | 0.4245 |
| Bashful | 2 | 125 | 0.4245 |
| Bashful 3 | 4 | 125 | 0.4245 |
| Boorish | 2 | 125 | 0.4245 |
| Boorish 3 | 4 | 125 | 0.4245 |
| Charismatic | 2 | 125 | 0.4245 |
| Chivalrous | 2 | 125 | 0.4245 |
| Corrupt | 2 | 125 | 0.4245 |
| Corrupt 3 | 4 | 125 | 0.4245 |
| Devoted | 2 | 125 | 0.4245 |
| Disingenuous | 2 | 125 | 0.4245 |
| Disingenuous 3 | 4 | 125 | 0.4245 |
| Engaging | 2 | 125 | 0.4245 |
| Foul Mouthed | 2 | 125 | 0.4245 |
| Foul Mouthed 3 | 4 | 125 | 0.4245 |
| Greedy | 2 | 125 | 0.4245 |
| Intimidating | 2 | 125 | 0.4245 |
| Intimidating 3 | 4 | 125 | 0.4245 |
| Lawful | 2 | 125 | 0.4245 |
| Lawful 3 | 4 | 125 | 0.4245 |
| Likeable | 2 | 125 | 0.4245 |
| Melancholic | 2 | 125 | 0.4245 |
| Persuasive | 2 | 125 | 0.4245 |
| Protective | 2 | 125 | 0.4245 |
| Protective 3 | 4 | 125 | 0.4245 |
| Pugilistic | 2 | 125 | 0.4245 |
| Pugilistic 3 | 4 | 125 | 0.4245 |
| Shady | 2 | 125 | 0.4245 |
| Shady 3 | 4 | 125 | 0.4245 |
| Sincere | 2 | 125 | 0.4245 |
| Sincere 3 | 4 | 125 | 0.4245 |
| Suave | 2 | 125 | 0.4245 |
| Suave 3 | 4 | 125 | 0.4245 |
| Traitorous | 2 | 125 | 0.4245 |
| Traitorous 3 | 4 | 125 | 0.4245 |
| Underhanded | 2 | 125 | 0.4245 |
| Underhanded 3 | 4 | 125 | 0.4245 |
| Unfriendly | 2 | 125 | 0.4245 |
| Unfriendly 3 | 4 | 125 | 0.4245 |
| Unreliable | 2 | 125 | 0.4245 |
| Bright | 2 | 125 | 0.4245 |
| Bright 3 | 4 | 125 | 0.4245 |
| Devious | 2 | 125 | 0.4245 |
| Devious 3 | 4 | 125 | 0.4245 |
| Impressionable | 2 | 125 | 0.4245 |
| Naive | 2 | 125 | 0.4245 |
| Genophobic | 2 | 125 | 0.4245 |
| Alluring | 2 | 125 | 0.4245 |
| Alluring 3 | 4 | 125 | 0.4245 |
| Beguiling | 2 | 125 | 0.4245 |
| Beguiling 3 | 4 | 125 | 0.4245 |
| Enticing | 2 | 125 | 0.4245 |
| Fertile | 2 | 125 | 0.4245 |
| Fertile 3 | 4 | 125 | 0.4245 |
| Hardy | 2 | 125 | 0.4245 |
| Hardy 3 | 4 | 125 | 0.4245 |
| Hemophilic | 2 | 125 | 0.4245 |
| Repulsive | 2 | 125 | 0.4245 |
| Unsightly | 2 | 125 | 0.4245 |
| Vigorous | 2 | 125 | 0.4245 |
| Vigorous 3 | 4 | 125 | 0.4245 |
| Well Endowed | 2 | 125 | 0.4245 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Captain — Q2 Normal — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 125 | 4.5422 |
| Devoted 3 | 4 | 125 | 4.5422 |
| Fanatical 3 | 4 | 125 | 4.5422 |
| Inspiring 3 | 4 | 125 | 4.5422 |
| Staunch 3 | 4 | 125 | 4.5422 |
| Cunning 3 | 4 | 125 | 4.5422 |
| Wise 3 | 4 | 125 | 4.5422 |
| Martial 3 | 4 | 125 | 4.5422 |
| Tough 3 | 4 | 125 | 4.5422 |
| Devoted 4 | 5 | 50 | 1.8169 |
| Fanatical 4 | 5 | 50 | 1.8169 |
| Staunch 4 | 5 | 50 | 1.8169 |
| Cunning 4 | 5 | 50 | 1.8169 |
| Tough 4 | 5 | 50 | 1.8169 |
| Affectionate 3 | 4 | 125 | 1.6459 |
| Aggressive 3 | 4 | 125 | 1.6459 |
| Bashful 3 | 4 | 125 | 1.6459 |
| Boorish 3 | 4 | 125 | 1.6459 |
| Corrupt 3 | 4 | 125 | 1.6459 |
| Disingenuous 3 | 4 | 125 | 1.6459 |
| Foul Mouthed 3 | 4 | 125 | 1.6459 |
| Intimidating 3 | 4 | 125 | 1.6459 |
| Lawful 3 | 4 | 125 | 1.6459 |
| Protective 3 | 4 | 125 | 1.6459 |
| Pugilistic 3 | 4 | 125 | 1.6459 |
| Shady 3 | 4 | 125 | 1.6459 |
| Sincere 3 | 4 | 125 | 1.6459 |
| Suave 3 | 4 | 125 | 1.6459 |
| Traitorous 3 | 4 | 125 | 1.6459 |
| Underhanded 3 | 4 | 125 | 1.6459 |
| Unfriendly 3 | 4 | 125 | 1.6459 |
| Bright 3 | 4 | 125 | 1.6459 |
| Devious 3 | 4 | 125 | 1.6459 |
| Alluring 3 | 4 | 125 | 1.6459 |
| Beguiling 3 | 4 | 125 | 1.6459 |
| Fertile 3 | 4 | 125 | 1.6459 |
| Hardy 3 | 4 | 125 | 1.6459 |
| Vigorous 3 | 4 | 125 | 1.6459 |
| Affectionate 4 | 5 | 50 | 0.6584 |
| Aggressive 4 | 5 | 50 | 0.6584 |
| Bashful 4 | 5 | 50 | 0.6584 |
| Boorish 4 | 5 | 50 | 0.6584 |
| Disingenuous 4 | 5 | 50 | 0.6584 |
| Foul Mouthed 4 | 5 | 50 | 0.6584 |
| Pugilistic 4 | 5 | 50 | 0.6584 |
| Sincere 4 | 5 | 50 | 0.6584 |
| Underhanded 4 | 5 | 50 | 0.6584 |
| Unfriendly 4 | 5 | 50 | 0.6584 |
| Bright 4 | 5 | 50 | 0.6584 |
| Devious 4 | 5 | 50 | 0.6584 |
| Alluring 4 | 5 | 50 | 0.6584 |
| Beguiling 4 | 5 | 50 | 0.6584 |
| Fertile 4 | 5 | 50 | 0.6584 |
| Hardy 4 | 5 | 50 | 0.6584 |

### Captain — Q3 Impressive — FREE (143 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 175 | 2.0583 |
| Inspiring 2 | 3 | 175 | 2.0583 |
| Staunch 2 | 3 | 175 | 2.0583 |
| Cunning 2 | 3 | 175 | 2.0583 |
| Wise 2 | 3 | 175 | 2.0583 |
| Martial 2 | 3 | 175 | 2.0583 |
| Tough 2 | 3 | 175 | 2.0583 |
| Chivalrous 3 | 4 | 150 | 1.7643 |
| Devoted 3 | 4 | 150 | 1.7643 |
| Fanatical 3 | 4 | 150 | 1.7643 |
| Inspiring 3 | 4 | 150 | 1.7643 |
| Staunch 3 | 4 | 150 | 1.7643 |
| Cunning 3 | 4 | 150 | 1.7643 |
| Wise 3 | 4 | 150 | 1.7643 |
| Martial 3 | 4 | 150 | 1.7643 |
| Tough 3 | 4 | 150 | 1.7643 |
| Fanatical | 2 | 100 | 1.1762 |
| Foolish | 2 | 100 | 1.1762 |
| Inspiring | 2 | 100 | 1.1762 |
| Nervous | 2 | 100 | 1.1762 |
| Staunch | 2 | 100 | 1.1762 |
| Cunning | 2 | 100 | 1.1762 |
| Squeamish | 2 | 100 | 1.1762 |
| Wise | 2 | 100 | 1.1762 |
| Feeble | 2 | 100 | 1.1762 |
| Glass Jawed | 2 | 100 | 1.1762 |
| Martial | 2 | 100 | 1.1762 |
| Sickly | 2 | 100 | 1.1762 |
| Tough | 2 | 100 | 1.1762 |
| Devoted 4 | 5 | 75 | 0.8821 |
| Fanatical 4 | 5 | 75 | 0.8821 |
| Staunch 4 | 5 | 75 | 0.8821 |
| Cunning 4 | 5 | 75 | 0.8821 |
| Tough 4 | 5 | 75 | 0.8821 |
| Affectionate 2 | 3 | 175 | 0.6308 |
| Aggressive 2 | 3 | 175 | 0.6308 |
| Bashful 2 | 3 | 175 | 0.6308 |
| Boorish 2 | 3 | 175 | 0.6308 |
| Chivalrous 2 | 3 | 175 | 0.6308 |
| Corrupt 2 | 3 | 175 | 0.6308 |
| Devoted 2 | 3 | 175 | 0.6308 |
| Disingenuous 2 | 3 | 175 | 0.6308 |
| Engaging 2 | 3 | 175 | 0.6308 |
| Foul Mouthed 2 | 3 | 175 | 0.6308 |
| Intimidating 2 | 3 | 175 | 0.6308 |
| Lawful 2 | 3 | 175 | 0.6308 |
| Protective 2 | 3 | 175 | 0.6308 |
| Pugilistic 2 | 3 | 175 | 0.6308 |
| Shady 2 | 3 | 175 | 0.6308 |
| Sincere 2 | 3 | 175 | 0.6308 |
| Suave 2 | 3 | 175 | 0.6308 |
| Traitorous 2 | 3 | 175 | 0.6308 |
| Underhanded 2 | 3 | 175 | 0.6308 |
| Unfriendly 2 | 3 | 175 | 0.6308 |
| Bright 2 | 3 | 175 | 0.6308 |
| Devious 2 | 3 | 175 | 0.6308 |
| Alluring 2 | 3 | 175 | 0.6308 |
| Beguiling 2 | 3 | 175 | 0.6308 |
| Enticing 2 | 3 | 175 | 0.6308 |
| Fertile 2 | 3 | 175 | 0.6308 |
| Hardy 2 | 3 | 175 | 0.6308 |
| Vigorous 2 | 3 | 175 | 0.6308 |
| Well Endowed 2 | 3 | 175 | 0.6308 |
| Affectionate 3 | 4 | 150 | 0.5407 |
| Aggressive 3 | 4 | 150 | 0.5407 |
| Bashful 3 | 4 | 150 | 0.5407 |
| Boorish 3 | 4 | 150 | 0.5407 |
| Corrupt 3 | 4 | 150 | 0.5407 |
| Disingenuous 3 | 4 | 150 | 0.5407 |
| Foul Mouthed 3 | 4 | 150 | 0.5407 |
| Intimidating 3 | 4 | 150 | 0.5407 |
| Lawful 3 | 4 | 150 | 0.5407 |
| Protective 3 | 4 | 150 | 0.5407 |
| Pugilistic 3 | 4 | 150 | 0.5407 |
| Shady 3 | 4 | 150 | 0.5407 |
| Sincere 3 | 4 | 150 | 0.5407 |
| Suave 3 | 4 | 150 | 0.5407 |
| Traitorous 3 | 4 | 150 | 0.5407 |
| Underhanded 3 | 4 | 150 | 0.5407 |
| Unfriendly 3 | 4 | 150 | 0.5407 |
| Bright 3 | 4 | 150 | 0.5407 |
| Devious 3 | 4 | 150 | 0.5407 |
| Alluring 3 | 4 | 150 | 0.5407 |
| Beguiling 3 | 4 | 150 | 0.5407 |
| Fertile 3 | 4 | 150 | 0.5407 |
| Hardy 3 | 4 | 150 | 0.5407 |
| Vigorous 3 | 4 | 150 | 0.5407 |
| Affectionate | 2 | 100 | 0.3604 |
| Aggressive | 2 | 100 | 0.3604 |
| Bashful | 2 | 100 | 0.3604 |
| Boorish | 2 | 100 | 0.3604 |
| Charismatic | 2 | 100 | 0.3604 |
| Chivalrous | 2 | 100 | 0.3604 |
| Corrupt | 2 | 100 | 0.3604 |
| Devoted | 2 | 100 | 0.3604 |
| Disingenuous | 2 | 100 | 0.3604 |
| Engaging | 2 | 100 | 0.3604 |
| Foul Mouthed | 2 | 100 | 0.3604 |
| Greedy | 2 | 100 | 0.3604 |
| Intimidating | 2 | 100 | 0.3604 |
| Lawful | 2 | 100 | 0.3604 |
| Likeable | 2 | 100 | 0.3604 |
| Melancholic | 2 | 100 | 0.3604 |
| Persuasive | 2 | 100 | 0.3604 |
| Protective | 2 | 100 | 0.3604 |
| Pugilistic | 2 | 100 | 0.3604 |
| Shady | 2 | 100 | 0.3604 |
| Sincere | 2 | 100 | 0.3604 |
| Suave | 2 | 100 | 0.3604 |
| Traitorous | 2 | 100 | 0.3604 |
| Underhanded | 2 | 100 | 0.3604 |
| Unfriendly | 2 | 100 | 0.3604 |
| Unreliable | 2 | 100 | 0.3604 |
| Bright | 2 | 100 | 0.3604 |
| Devious | 2 | 100 | 0.3604 |
| Impressionable | 2 | 100 | 0.3604 |
| Naive | 2 | 100 | 0.3604 |
| Alluring | 2 | 100 | 0.3604 |
| Beguiling | 2 | 100 | 0.3604 |
| Enticing | 2 | 100 | 0.3604 |
| Fertile | 2 | 100 | 0.3604 |
| Hardy | 2 | 100 | 0.3604 |
| Hemophilic | 2 | 100 | 0.3604 |
| Repulsive | 2 | 100 | 0.3604 |
| Unsightly | 2 | 100 | 0.3604 |
| Vigorous | 2 | 100 | 0.3604 |
| Well Endowed | 2 | 100 | 0.3604 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Captain — Q3 Impressive — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 150 | 4.3453 |
| Devoted 3 | 4 | 150 | 4.3453 |
| Fanatical 3 | 4 | 150 | 4.3453 |
| Inspiring 3 | 4 | 150 | 4.3453 |
| Staunch 3 | 4 | 150 | 4.3453 |
| Cunning 3 | 4 | 150 | 4.3453 |
| Wise 3 | 4 | 150 | 4.3453 |
| Martial 3 | 4 | 150 | 4.3453 |
| Tough 3 | 4 | 150 | 4.3453 |
| Devoted 4 | 5 | 75 | 2.1727 |
| Fanatical 4 | 5 | 75 | 2.1727 |
| Staunch 4 | 5 | 75 | 2.1727 |
| Cunning 4 | 5 | 75 | 2.1727 |
| Tough 4 | 5 | 75 | 2.1727 |
| Affectionate 3 | 4 | 150 | 1.5634 |
| Aggressive 3 | 4 | 150 | 1.5634 |
| Bashful 3 | 4 | 150 | 1.5634 |
| Boorish 3 | 4 | 150 | 1.5634 |
| Corrupt 3 | 4 | 150 | 1.5634 |
| Disingenuous 3 | 4 | 150 | 1.5634 |
| Foul Mouthed 3 | 4 | 150 | 1.5634 |
| Intimidating 3 | 4 | 150 | 1.5634 |
| Lawful 3 | 4 | 150 | 1.5634 |
| Protective 3 | 4 | 150 | 1.5634 |
| Pugilistic 3 | 4 | 150 | 1.5634 |
| Shady 3 | 4 | 150 | 1.5634 |
| Sincere 3 | 4 | 150 | 1.5634 |
| Suave 3 | 4 | 150 | 1.5634 |
| Traitorous 3 | 4 | 150 | 1.5634 |
| Underhanded 3 | 4 | 150 | 1.5634 |
| Unfriendly 3 | 4 | 150 | 1.5634 |
| Bright 3 | 4 | 150 | 1.5634 |
| Devious 3 | 4 | 150 | 1.5634 |
| Alluring 3 | 4 | 150 | 1.5634 |
| Beguiling 3 | 4 | 150 | 1.5634 |
| Fertile 3 | 4 | 150 | 1.5634 |
| Hardy 3 | 4 | 150 | 1.5634 |
| Vigorous 3 | 4 | 150 | 1.5634 |
| Affectionate 4 | 5 | 75 | 0.7817 |
| Aggressive 4 | 5 | 75 | 0.7817 |
| Bashful 4 | 5 | 75 | 0.7817 |
| Boorish 4 | 5 | 75 | 0.7817 |
| Disingenuous 4 | 5 | 75 | 0.7817 |
| Foul Mouthed 4 | 5 | 75 | 0.7817 |
| Pugilistic 4 | 5 | 75 | 0.7817 |
| Sincere 4 | 5 | 75 | 0.7817 |
| Underhanded 4 | 5 | 75 | 0.7817 |
| Unfriendly 4 | 5 | 75 | 0.7817 |
| Bright 4 | 5 | 75 | 0.7817 |
| Devious 4 | 5 | 75 | 0.7817 |
| Alluring 4 | 5 | 75 | 0.7817 |
| Beguiling 4 | 5 | 75 | 0.7817 |
| Fertile 4 | 5 | 75 | 0.7817 |
| Hardy 4 | 5 | 75 | 0.7817 |

### Captain — Q4 Exceptional — FREE (155 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 1.9440 |
| Devoted 3 | 4 | 175 | 1.9440 |
| Fanatical 3 | 4 | 175 | 1.9440 |
| Inspiring 3 | 4 | 175 | 1.9440 |
| Staunch 3 | 4 | 175 | 1.9440 |
| Cunning 3 | 4 | 175 | 1.9440 |
| Wise 3 | 4 | 175 | 1.9440 |
| Martial 3 | 4 | 175 | 1.9440 |
| Tough 3 | 4 | 175 | 1.9440 |
| Fanatical 2 | 3 | 150 | 1.6663 |
| Inspiring 2 | 3 | 150 | 1.6663 |
| Staunch 2 | 3 | 150 | 1.6663 |
| Cunning 2 | 3 | 150 | 1.6663 |
| Wise 2 | 3 | 150 | 1.6663 |
| Martial 2 | 3 | 150 | 1.6663 |
| Tough 2 | 3 | 150 | 1.6663 |
| Chivalrous 4 | 5 | 100 | 1.1109 |
| Devoted 4 | 5 | 100 | 1.1109 |
| Fanatical 4 | 5 | 100 | 1.1109 |
| Inspiring 4 | 5 | 100 | 1.1109 |
| Staunch 4 | 5 | 100 | 1.1109 |
| Cunning 4 | 5 | 100 | 1.1109 |
| Wise 4 | 5 | 100 | 1.1109 |
| Martial 4 | 5 | 100 | 1.1109 |
| Tough 4 | 5 | 100 | 1.1109 |
| Fanatical | 2 | 75 | 0.8331 |
| Foolish | 2 | 75 | 0.8331 |
| Inspiring | 2 | 75 | 0.8331 |
| Nervous | 2 | 75 | 0.8331 |
| Staunch | 2 | 75 | 0.8331 |
| Cunning | 2 | 75 | 0.8331 |
| Squeamish | 2 | 75 | 0.8331 |
| Wise | 2 | 75 | 0.8331 |
| Feeble | 2 | 75 | 0.8331 |
| Glass Jawed | 2 | 75 | 0.8331 |
| Martial | 2 | 75 | 0.8331 |
| Sickly | 2 | 75 | 0.8331 |
| Tough | 2 | 75 | 0.8331 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5320 |
| Aggressive 2 | 3 | 150 | 0.5320 |
| Bashful 2 | 3 | 150 | 0.5320 |
| Boorish 2 | 3 | 150 | 0.5320 |
| Chivalrous 2 | 3 | 150 | 0.5320 |
| Corrupt 2 | 3 | 150 | 0.5320 |
| Devoted 2 | 3 | 150 | 0.5320 |
| Disingenuous 2 | 3 | 150 | 0.5320 |
| Engaging 2 | 3 | 150 | 0.5320 |
| Foul Mouthed 2 | 3 | 150 | 0.5320 |
| Intimidating 2 | 3 | 150 | 0.5320 |
| Lawful 2 | 3 | 150 | 0.5320 |
| Protective 2 | 3 | 150 | 0.5320 |
| Pugilistic 2 | 3 | 150 | 0.5320 |
| Shady 2 | 3 | 150 | 0.5320 |
| Sincere 2 | 3 | 150 | 0.5320 |
| Suave 2 | 3 | 150 | 0.5320 |
| Traitorous 2 | 3 | 150 | 0.5320 |
| Underhanded 2 | 3 | 150 | 0.5320 |
| Unfriendly 2 | 3 | 150 | 0.5320 |
| Bright 2 | 3 | 150 | 0.5320 |
| Devious 2 | 3 | 150 | 0.5320 |
| Alluring 2 | 3 | 150 | 0.5320 |
| Beguiling 2 | 3 | 150 | 0.5320 |
| Enticing 2 | 3 | 150 | 0.5320 |
| Fertile 2 | 3 | 150 | 0.5320 |
| Hardy 2 | 3 | 150 | 0.5320 |
| Vigorous 2 | 3 | 150 | 0.5320 |
| Well Endowed 2 | 3 | 150 | 0.5320 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Captain — Q4 Exceptional — PAID (66 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.5339 |
| Devoted 3 | 4 | 175 | 3.5339 |
| Fanatical 3 | 4 | 175 | 3.5339 |
| Inspiring 3 | 4 | 175 | 3.5339 |
| Staunch 3 | 4 | 175 | 3.5339 |
| Cunning 3 | 4 | 175 | 3.5339 |
| Wise 3 | 4 | 175 | 3.5339 |
| Martial 3 | 4 | 175 | 3.5339 |
| Tough 3 | 4 | 175 | 3.5339 |
| Chivalrous 4 | 5 | 100 | 2.0194 |
| Devoted 4 | 5 | 100 | 2.0194 |
| Fanatical 4 | 5 | 100 | 2.0194 |
| Inspiring 4 | 5 | 100 | 2.0194 |
| Staunch 4 | 5 | 100 | 2.0194 |
| Cunning 4 | 5 | 100 | 2.0194 |
| Wise 4 | 5 | 100 | 2.0194 |
| Martial 4 | 5 | 100 | 2.0194 |
| Tough 4 | 5 | 100 | 2.0194 |
| Affectionate 3 | 4 | 175 | 1.2968 |
| Aggressive 3 | 4 | 175 | 1.2968 |
| Bashful 3 | 4 | 175 | 1.2968 |
| Boorish 3 | 4 | 175 | 1.2968 |
| Corrupt 3 | 4 | 175 | 1.2968 |
| Disingenuous 3 | 4 | 175 | 1.2968 |
| Foul Mouthed 3 | 4 | 175 | 1.2968 |
| Intimidating 3 | 4 | 175 | 1.2968 |
| Lawful 3 | 4 | 175 | 1.2968 |
| Protective 3 | 4 | 175 | 1.2968 |
| Pugilistic 3 | 4 | 175 | 1.2968 |
| Shady 3 | 4 | 175 | 1.2968 |
| Sincere 3 | 4 | 175 | 1.2968 |
| Suave 3 | 4 | 175 | 1.2968 |
| Traitorous 3 | 4 | 175 | 1.2968 |
| Underhanded 3 | 4 | 175 | 1.2968 |
| Unfriendly 3 | 4 | 175 | 1.2968 |
| Bright 3 | 4 | 175 | 1.2968 |
| Devious 3 | 4 | 175 | 1.2968 |
| Alluring 3 | 4 | 175 | 1.2968 |
| Beguiling 3 | 4 | 175 | 1.2968 |
| Enticing 3 | 4 | 175 | 1.2968 |
| Fertile 3 | 4 | 175 | 1.2968 |
| Hardy 3 | 4 | 175 | 1.2968 |
| Vigorous 3 | 4 | 175 | 1.2968 |
| Well Endowed 3 | 4 | 175 | 1.2968 |
| Affectionate 4 | 5 | 100 | 0.7410 |
| Aggressive 4 | 5 | 100 | 0.7410 |
| Bashful 4 | 5 | 100 | 0.7410 |
| Boorish 4 | 5 | 100 | 0.7410 |
| Disingenuous 4 | 5 | 100 | 0.7410 |
| Foul Mouthed 4 | 5 | 100 | 0.7410 |
| Intimidating 4 | 5 | 100 | 0.7410 |
| Lawful 4 | 5 | 100 | 0.7410 |
| Pugilistic 4 | 5 | 100 | 0.7410 |
| Shady 4 | 5 | 100 | 0.7410 |
| Sincere 4 | 5 | 100 | 0.7410 |
| Suave 4 | 5 | 100 | 0.7410 |
| Underhanded 4 | 5 | 100 | 0.7410 |
| Unfriendly 4 | 5 | 100 | 0.7410 |
| Bright 4 | 5 | 100 | 0.7410 |
| Devious 4 | 5 | 100 | 0.7410 |
| Alluring 4 | 5 | 100 | 0.7410 |
| Beguiling 4 | 5 | 100 | 0.7410 |
| Fertile 4 | 5 | 100 | 0.7410 |
| Hardy 4 | 5 | 100 | 0.7410 |
| Vigorous 4 | 5 | 100 | 0.7410 |
| Well Endowed 4 | 5 | 100 | 0.7410 |

### Captain — Q5 Legendary — FREE (100 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 2.2430 |
| Devoted 3 | 4 | 175 | 2.2430 |
| Fanatical 3 | 4 | 175 | 2.2430 |
| Inspiring 3 | 4 | 175 | 2.2430 |
| Staunch 3 | 4 | 175 | 2.2430 |
| Cunning 3 | 4 | 175 | 2.2430 |
| Wise 3 | 4 | 175 | 2.2430 |
| Martial 3 | 4 | 175 | 2.2430 |
| Tough 3 | 4 | 175 | 2.2430 |
| Inspiring 2 | 3 | 150 | 1.9226 |
| Staunch 2 | 3 | 150 | 1.9226 |
| Cunning 2 | 3 | 150 | 1.9226 |
| Wise 2 | 3 | 150 | 1.9226 |
| Martial 2 | 3 | 150 | 1.9226 |
| Tough 2 | 3 | 150 | 1.9226 |
| Chivalrous 4 | 5 | 125 | 1.6022 |
| Devoted 4 | 5 | 125 | 1.6022 |
| Fanatical 4 | 5 | 125 | 1.6022 |
| Inspiring 4 | 5 | 125 | 1.6022 |
| Staunch 4 | 5 | 125 | 1.6022 |
| Cunning 4 | 5 | 125 | 1.6022 |
| Wise 4 | 5 | 125 | 1.6022 |
| Martial 4 | 5 | 125 | 1.6022 |
| Tough 4 | 5 | 125 | 1.6022 |
| Affectionate 3 | 4 | 175 | 1.0772 |
| Intimidating 3 | 4 | 175 | 1.0772 |
| Sincere 3 | 4 | 175 | 1.0772 |
| Suave 3 | 4 | 175 | 1.0772 |
| Traitorous 3 | 4 | 175 | 1.0772 |
| Underhanded 3 | 4 | 175 | 1.0772 |
| Bright 3 | 4 | 175 | 1.0772 |
| Alluring 3 | 4 | 175 | 1.0772 |
| Beguiling 3 | 4 | 175 | 1.0772 |
| Enticing 3 | 4 | 175 | 1.0772 |
| Fertile 3 | 4 | 175 | 1.0772 |
| Hardy 3 | 4 | 175 | 1.0772 |
| Vigorous 3 | 4 | 175 | 1.0772 |
| Well Endowed 3 | 4 | 175 | 1.0772 |
| Affectionate 2 | 3 | 150 | 0.9233 |
| Aggressive 2 | 3 | 150 | 0.9233 |
| Chivalrous 2 | 3 | 150 | 0.9233 |
| Devoted 2 | 3 | 150 | 0.9233 |
| Engaging 2 | 3 | 150 | 0.9233 |
| Intimidating 2 | 3 | 150 | 0.9233 |
| Lawful 2 | 3 | 150 | 0.9233 |
| Sincere 2 | 3 | 150 | 0.9233 |
| Suave 2 | 3 | 150 | 0.9233 |
| Traitorous 2 | 3 | 150 | 0.9233 |
| Underhanded 2 | 3 | 150 | 0.9233 |
| Bright 2 | 3 | 150 | 0.9233 |
| Alluring 2 | 3 | 150 | 0.9233 |
| Beguiling 2 | 3 | 150 | 0.9233 |
| Enticing 2 | 3 | 150 | 0.9233 |
| Fertile 2 | 3 | 150 | 0.9233 |
| Hardy 2 | 3 | 150 | 0.9233 |
| Vigorous 2 | 3 | 150 | 0.9233 |
| Well Endowed 2 | 3 | 150 | 0.9233 |
| Affectionate 4 | 5 | 125 | 0.7694 |
| Intimidating 4 | 5 | 125 | 0.7694 |
| Sincere 4 | 5 | 125 | 0.7694 |
| Suave 4 | 5 | 125 | 0.7694 |
| Underhanded 4 | 5 | 125 | 0.7694 |
| Bright 4 | 5 | 125 | 0.7694 |
| Devious 4 | 5 | 125 | 0.7694 |
| Alluring 4 | 5 | 125 | 0.7694 |
| Beguiling 4 | 5 | 125 | 0.7694 |
| Fertile 4 | 5 | 125 | 0.7694 |
| Hardy 4 | 5 | 125 | 0.7694 |
| Vigorous 4 | 5 | 125 | 0.7694 |
| Well Endowed 4 | 5 | 125 | 0.7694 |
| Inspiring | 2 | 50 | 0.6409 |
| Staunch | 2 | 50 | 0.6409 |
| Cunning | 2 | 50 | 0.6409 |
| Wise | 2 | 50 | 0.6409 |
| Martial | 2 | 50 | 0.6409 |
| Tough | 2 | 50 | 0.6409 |
| Affectionate | 2 | 50 | 0.3078 |
| Aggressive | 2 | 50 | 0.3078 |
| Charismatic | 2 | 50 | 0.3078 |
| Chivalrous | 2 | 50 | 0.3078 |
| Devoted | 2 | 50 | 0.3078 |
| Engaging | 2 | 50 | 0.3078 |
| Greedy | 2 | 50 | 0.3078 |
| Intimidating | 2 | 50 | 0.3078 |
| Lawful | 2 | 50 | 0.3078 |
| Likeable | 2 | 50 | 0.3078 |
| Persuasive | 2 | 50 | 0.3078 |
| Protective | 2 | 50 | 0.3078 |
| Sincere | 2 | 50 | 0.3078 |
| Suave | 2 | 50 | 0.3078 |
| Traitorous | 2 | 50 | 0.3078 |
| Underhanded | 2 | 50 | 0.3078 |
| Bright | 2 | 50 | 0.3078 |
| Alluring | 2 | 50 | 0.3078 |
| Beguiling | 2 | 50 | 0.3078 |
| Enticing | 2 | 50 | 0.3078 |
| Fertile | 2 | 50 | 0.3078 |
| Hardy | 2 | 50 | 0.3078 |
| Vigorous | 2 | 50 | 0.3078 |
| Well Endowed | 2 | 50 | 0.3078 |

### Captain — Q5 Legendary — PAID (45 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.2395 |
| Devoted 3 | 4 | 175 | 3.2395 |
| Fanatical 3 | 4 | 175 | 3.2395 |
| Inspiring 3 | 4 | 175 | 3.2395 |
| Staunch 3 | 4 | 175 | 3.2395 |
| Cunning 3 | 4 | 175 | 3.2395 |
| Wise 3 | 4 | 175 | 3.2395 |
| Martial 3 | 4 | 175 | 3.2395 |
| Tough 3 | 4 | 175 | 3.2395 |
| Chivalrous 4 | 5 | 125 | 2.3140 |
| Devoted 4 | 5 | 125 | 2.3140 |
| Fanatical 4 | 5 | 125 | 2.3140 |
| Inspiring 4 | 5 | 125 | 2.3140 |
| Staunch 4 | 5 | 125 | 2.3140 |
| Cunning 4 | 5 | 125 | 2.3140 |
| Wise 4 | 5 | 125 | 2.3140 |
| Martial 4 | 5 | 125 | 2.3140 |
| Tough 4 | 5 | 125 | 2.3140 |
| Affectionate 3 | 4 | 175 | 2.1480 |
| Intimidating 3 | 4 | 175 | 2.1480 |
| Sincere 3 | 4 | 175 | 2.1480 |
| Suave 3 | 4 | 175 | 2.1480 |
| Traitorous 3 | 4 | 175 | 2.1480 |
| Underhanded 3 | 4 | 175 | 2.1480 |
| Bright 3 | 4 | 175 | 2.1480 |
| Alluring 3 | 4 | 175 | 2.1480 |
| Beguiling 3 | 4 | 175 | 2.1480 |
| Enticing 3 | 4 | 175 | 2.1480 |
| Fertile 3 | 4 | 175 | 2.1480 |
| Hardy 3 | 4 | 175 | 2.1480 |
| Vigorous 3 | 4 | 175 | 2.1480 |
| Well Endowed 3 | 4 | 175 | 2.1480 |
| Affectionate 4 | 5 | 125 | 1.5343 |
| Intimidating 4 | 5 | 125 | 1.5343 |
| Sincere 4 | 5 | 125 | 1.5343 |
| Suave 4 | 5 | 125 | 1.5343 |
| Underhanded 4 | 5 | 125 | 1.5343 |
| Bright 4 | 5 | 125 | 1.5343 |
| Devious 4 | 5 | 125 | 1.5343 |
| Alluring 4 | 5 | 125 | 1.5343 |
| Beguiling 4 | 5 | 125 | 1.5343 |
| Fertile 4 | 5 | 125 | 1.5343 |
| Hardy 4 | 5 | 125 | 1.5343 |
| Vigorous 4 | 5 | 125 | 1.5343 |
| Well Endowed 4 | 5 | 125 | 1.5343 |

### Captain — Q6 Mythical — FREE (102 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 2.4685 |
| Devoted 3 | 4 | 200 | 2.4685 |
| Fanatical 3 | 4 | 200 | 2.4685 |
| Inspiring 3 | 4 | 200 | 2.4685 |
| Staunch 3 | 4 | 200 | 2.4685 |
| Cunning 3 | 4 | 200 | 2.4685 |
| Wise 3 | 4 | 200 | 2.4685 |
| Martial 3 | 4 | 200 | 2.4685 |
| Tough 3 | 4 | 200 | 2.4685 |
| Chivalrous 4 | 5 | 150 | 1.8514 |
| Devoted 4 | 5 | 150 | 1.8514 |
| Fanatical 4 | 5 | 150 | 1.8514 |
| Inspiring 4 | 5 | 150 | 1.8514 |
| Staunch 4 | 5 | 150 | 1.8514 |
| Cunning 4 | 5 | 150 | 1.8514 |
| Wise 4 | 5 | 150 | 1.8514 |
| Martial 4 | 5 | 150 | 1.8514 |
| Tough 4 | 5 | 150 | 1.8514 |
| Inspiring 2 | 3 | 125 | 1.5428 |
| Staunch 2 | 3 | 125 | 1.5428 |
| Cunning 2 | 3 | 125 | 1.5428 |
| Wise 2 | 3 | 125 | 1.5428 |
| Martial 2 | 3 | 125 | 1.5428 |
| Tough 2 | 3 | 125 | 1.5428 |
| Affectionate 3 | 4 | 200 | 1.2464 |
| Intimidating 3 | 4 | 200 | 1.2464 |
| Sincere 3 | 4 | 200 | 1.2464 |
| Suave 3 | 4 | 200 | 1.2464 |
| Traitorous 3 | 4 | 200 | 1.2464 |
| Underhanded 3 | 4 | 200 | 1.2464 |
| Bright 3 | 4 | 200 | 1.2464 |
| Alluring 3 | 4 | 200 | 1.2464 |
| Beguiling 3 | 4 | 200 | 1.2464 |
| Enticing 3 | 4 | 200 | 1.2464 |
| Fertile 3 | 4 | 200 | 1.2464 |
| Hardy 3 | 4 | 200 | 1.2464 |
| Vigorous 3 | 4 | 200 | 1.2464 |
| Well Endowed 3 | 4 | 200 | 1.2464 |
| Affectionate 4 | 5 | 150 | 0.9348 |
| Intimidating 4 | 5 | 150 | 0.9348 |
| Sincere 4 | 5 | 150 | 0.9348 |
| Suave 4 | 5 | 150 | 0.9348 |
| Traitorous 4 | 5 | 150 | 0.9348 |
| Underhanded 4 | 5 | 150 | 0.9348 |
| Bright 4 | 5 | 150 | 0.9348 |
| Devious 4 | 5 | 150 | 0.9348 |
| Alluring 4 | 5 | 150 | 0.9348 |
| Beguiling 4 | 5 | 150 | 0.9348 |
| Enticing 4 | 5 | 150 | 0.9348 |
| Fertile 4 | 5 | 150 | 0.9348 |
| Hardy 4 | 5 | 150 | 0.9348 |
| Vigorous 4 | 5 | 150 | 0.9348 |
| Well Endowed 4 | 5 | 150 | 0.9348 |
| Affectionate 2 | 3 | 125 | 0.7790 |
| Aggressive 2 | 3 | 125 | 0.7790 |
| Chivalrous 2 | 3 | 125 | 0.7790 |
| Devoted 2 | 3 | 125 | 0.7790 |
| Engaging 2 | 3 | 125 | 0.7790 |
| Intimidating 2 | 3 | 125 | 0.7790 |
| Lawful 2 | 3 | 125 | 0.7790 |
| Sincere 2 | 3 | 125 | 0.7790 |
| Suave 2 | 3 | 125 | 0.7790 |
| Traitorous 2 | 3 | 125 | 0.7790 |
| Underhanded 2 | 3 | 125 | 0.7790 |
| Bright 2 | 3 | 125 | 0.7790 |
| Alluring 2 | 3 | 125 | 0.7790 |
| Beguiling 2 | 3 | 125 | 0.7790 |
| Enticing 2 | 3 | 125 | 0.7790 |
| Fertile 2 | 3 | 125 | 0.7790 |
| Hardy 2 | 3 | 125 | 0.7790 |
| Vigorous 2 | 3 | 125 | 0.7790 |
| Well Endowed 2 | 3 | 125 | 0.7790 |
| Inspiring | 2 | 25 | 0.3086 |
| Staunch | 2 | 25 | 0.3086 |
| Cunning | 2 | 25 | 0.3086 |
| Wise | 2 | 25 | 0.3086 |
| Martial | 2 | 25 | 0.3086 |
| Tough | 2 | 25 | 0.3086 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Captain — Q6 Mythical — PAID (47 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 3.1736 |
| Devoted 3 | 4 | 200 | 3.1736 |
| Fanatical 3 | 4 | 200 | 3.1736 |
| Inspiring 3 | 4 | 200 | 3.1736 |
| Staunch 3 | 4 | 200 | 3.1736 |
| Cunning 3 | 4 | 200 | 3.1736 |
| Wise 3 | 4 | 200 | 3.1736 |
| Martial 3 | 4 | 200 | 3.1736 |
| Tough 3 | 4 | 200 | 3.1736 |
| Chivalrous 4 | 5 | 150 | 2.3802 |
| Devoted 4 | 5 | 150 | 2.3802 |
| Fanatical 4 | 5 | 150 | 2.3802 |
| Inspiring 4 | 5 | 150 | 2.3802 |
| Staunch 4 | 5 | 150 | 2.3802 |
| Cunning 4 | 5 | 150 | 2.3802 |
| Wise 4 | 5 | 150 | 2.3802 |
| Martial 4 | 5 | 150 | 2.3802 |
| Tough 4 | 5 | 150 | 2.3802 |
| Affectionate 3 | 4 | 200 | 1.9808 |
| Intimidating 3 | 4 | 200 | 1.9808 |
| Sincere 3 | 4 | 200 | 1.9808 |
| Suave 3 | 4 | 200 | 1.9808 |
| Traitorous 3 | 4 | 200 | 1.9808 |
| Underhanded 3 | 4 | 200 | 1.9808 |
| Bright 3 | 4 | 200 | 1.9808 |
| Alluring 3 | 4 | 200 | 1.9808 |
| Beguiling 3 | 4 | 200 | 1.9808 |
| Enticing 3 | 4 | 200 | 1.9808 |
| Fertile 3 | 4 | 200 | 1.9808 |
| Hardy 3 | 4 | 200 | 1.9808 |
| Vigorous 3 | 4 | 200 | 1.9808 |
| Well Endowed 3 | 4 | 200 | 1.9808 |
| Affectionate 4 | 5 | 150 | 1.4856 |
| Intimidating 4 | 5 | 150 | 1.4856 |
| Sincere 4 | 5 | 150 | 1.4856 |
| Suave 4 | 5 | 150 | 1.4856 |
| Traitorous 4 | 5 | 150 | 1.4856 |
| Underhanded 4 | 5 | 150 | 1.4856 |
| Bright 4 | 5 | 150 | 1.4856 |
| Devious 4 | 5 | 150 | 1.4856 |
| Alluring 4 | 5 | 150 | 1.4856 |
| Beguiling 4 | 5 | 150 | 1.4856 |
| Enticing 4 | 5 | 150 | 1.4856 |
| Fertile 4 | 5 | 150 | 1.4856 |
| Hardy 4 | 5 | 150 | 1.4856 |
| Vigorous 4 | 5 | 150 | 1.4856 |
| Well Endowed 4 | 5 | 150 | 1.4856 |

## Collier (`collier`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 135 | Greedy 2 (1.77%), Exacting 2 (1.77%), Fixated (Bronze) 2 (1.77%) | 35 | Greedy 3 (9.35%) |
| 2 Normal | 158 | Greedy 2 (1.50%), Exacting 2 (1.50%), Fixated (Bronze) 2 (1.50%) | 59 | Greedy 3 (3.12%) |
| 3 Impressive | 157 | Greedy 2 (1.36%), Exacting 2 (1.36%), Fixated (Bronze) 2 (1.36%) | 59 | Greedy 3 (3.03%) |
| 4 Exceptional | 175 | Greedy 3 (1.22%), Exacting 3 (1.22%), Fixated (Bronze) 3 (1.22%) | 77 | Greedy 3 (2.21%) |
| 5 Legendary | 125 | Greedy 3 (1.26%), Exacting 3 (1.26%), Fixated (Bronze) 3 (1.26%) | 55 | Affectionate 3 (2.15%) |
| 6 Mythical | 127 | Greedy 3 (1.43%), Exacting 3 (1.43%), Fixated (Bronze) 3 (1.43%) | 57 | Greedy 3 (2.04%) |

### Collier — Q1 Runt — FREE (135 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 2 | 3 | 225 | 1.7714 |
| Exacting 2 | 3 | 225 | 1.7714 |
| Fixated (Bronze) 2 | 3 | 225 | 1.7714 |
| Fixated (Emerald) 2 | 3 | 225 | 1.7714 |
| Fixated (Iron) 2 | 3 | 225 | 1.7714 |
| Fixated (Mercury) 2 | 3 | 225 | 1.7714 |
| Fixated (Ruby) 2 | 3 | 225 | 1.7714 |
| Fixated (Salt) 2 | 3 | 225 | 1.7714 |
| Fixated (Sapphire) 2 | 3 | 225 | 1.7714 |
| Fixated (Steel) 2 | 3 | 225 | 1.7714 |
| Fixated (Sulfur) 2 | 3 | 225 | 1.7714 |
| Meticulous (Gem) 2 | 3 | 225 | 1.7714 |
| Meticulous (Metal) 2 | 3 | 225 | 1.7714 |
| Meticulous (Mineral) 2 | 3 | 225 | 1.7714 |
| Careless | 2 | 175 | 1.3777 |
| Exacting | 2 | 175 | 1.3777 |
| Fixated (Bronze) | 2 | 175 | 1.3777 |
| Fixated (Emerald) | 2 | 175 | 1.3777 |
| Fixated (Iron) | 2 | 175 | 1.3777 |
| Fixated (Mercury) | 2 | 175 | 1.3777 |
| Fixated (Ruby) | 2 | 175 | 1.3777 |
| Fixated (Salt) | 2 | 175 | 1.3777 |
| Fixated (Sapphire) | 2 | 175 | 1.3777 |
| Fixated (Steel) | 2 | 175 | 1.3777 |
| Fixated (Sulfur) | 2 | 175 | 1.3777 |
| Meticulous (Gem) | 2 | 175 | 1.3777 |
| Meticulous (Metal) | 2 | 175 | 1.3777 |
| Meticulous (Mineral) | 2 | 175 | 1.3777 |
| Acrophobic | 2 | 175 | 1.3777 |
| Claustrophobic | 2 | 175 | 1.3777 |
| Affectionate 2 | 3 | 225 | 0.7342 |
| Aggressive 2 | 3 | 225 | 0.7342 |
| Bashful 2 | 3 | 225 | 0.7342 |
| Boorish 2 | 3 | 225 | 0.7342 |
| Chivalrous 2 | 3 | 225 | 0.7342 |
| Corrupt 2 | 3 | 225 | 0.7342 |
| Devoted 2 | 3 | 225 | 0.7342 |
| Disingenuous 2 | 3 | 225 | 0.7342 |
| Engaging 2 | 3 | 225 | 0.7342 |
| Foul Mouthed 2 | 3 | 225 | 0.7342 |
| Intimidating 2 | 3 | 225 | 0.7342 |
| Lawful 2 | 3 | 225 | 0.7342 |
| Protective 2 | 3 | 225 | 0.7342 |
| Pugilistic 2 | 3 | 225 | 0.7342 |
| Shady 2 | 3 | 225 | 0.7342 |
| Sincere 2 | 3 | 225 | 0.7342 |
| Suave 2 | 3 | 225 | 0.7342 |
| Traitorous 2 | 3 | 225 | 0.7342 |
| Underhanded 2 | 3 | 225 | 0.7342 |
| Unfriendly 2 | 3 | 225 | 0.7342 |
| Bright 2 | 3 | 225 | 0.7342 |
| Devious 2 | 3 | 225 | 0.7342 |
| Alluring 2 | 3 | 225 | 0.7342 |
| Beguiling 2 | 3 | 225 | 0.7342 |
| Enticing 2 | 3 | 225 | 0.7342 |
| Fertile 2 | 3 | 225 | 0.7342 |
| Hardy 2 | 3 | 225 | 0.7342 |
| Vigorous 2 | 3 | 225 | 0.7342 |
| Greedy 3 | 4 | 75 | 0.5905 |
| Exacting 3 | 4 | 75 | 0.5905 |
| Meticulous (Gem) 3 | 4 | 75 | 0.5905 |
| Meticulous (Metal) 3 | 4 | 75 | 0.5905 |
| Meticulous (Mineral) 3 | 4 | 75 | 0.5905 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Affectionate 3 | 4 | 75 | 0.2447 |
| Aggressive 3 | 4 | 75 | 0.2447 |
| Bashful 3 | 4 | 75 | 0.2447 |
| Boorish 3 | 4 | 75 | 0.2447 |
| Corrupt 3 | 4 | 75 | 0.2447 |
| Disingenuous 3 | 4 | 75 | 0.2447 |
| Foul Mouthed 3 | 4 | 75 | 0.2447 |
| Lawful 3 | 4 | 75 | 0.2447 |
| Pugilistic 3 | 4 | 75 | 0.2447 |
| Shady 3 | 4 | 75 | 0.2447 |
| Sincere 3 | 4 | 75 | 0.2447 |
| Underhanded 3 | 4 | 75 | 0.2447 |
| Unfriendly 3 | 4 | 75 | 0.2447 |
| Bright 3 | 4 | 75 | 0.2447 |
| Devious 3 | 4 | 75 | 0.2447 |
| Alluring 3 | 4 | 75 | 0.2447 |
| Beguiling 3 | 4 | 75 | 0.2447 |
| Fertile 3 | 4 | 75 | 0.2447 |
| Hardy 3 | 4 | 75 | 0.2447 |
| Exacting 4 | 5 | 25 | 0.1968 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Collier — Q1 Runt — PAID (35 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 75 | 9.3516 |
| Exacting 3 | 4 | 75 | 9.3516 |
| Meticulous (Gem) 3 | 4 | 75 | 9.3516 |
| Meticulous (Metal) 3 | 4 | 75 | 9.3516 |
| Meticulous (Mineral) 3 | 4 | 75 | 9.3516 |
| Exacting 4 | 5 | 25 | 3.1172 |
| Affectionate 3 | 4 | 75 | 2.2444 |
| Aggressive 3 | 4 | 75 | 2.2444 |
| Bashful 3 | 4 | 75 | 2.2444 |
| Boorish 3 | 4 | 75 | 2.2444 |
| Corrupt 3 | 4 | 75 | 2.2444 |
| Disingenuous 3 | 4 | 75 | 2.2444 |
| Foul Mouthed 3 | 4 | 75 | 2.2444 |
| Lawful 3 | 4 | 75 | 2.2444 |
| Pugilistic 3 | 4 | 75 | 2.2444 |
| Shady 3 | 4 | 75 | 2.2444 |
| Sincere 3 | 4 | 75 | 2.2444 |
| Underhanded 3 | 4 | 75 | 2.2444 |
| Unfriendly 3 | 4 | 75 | 2.2444 |
| Bright 3 | 4 | 75 | 2.2444 |
| Devious 3 | 4 | 75 | 2.2444 |
| Alluring 3 | 4 | 75 | 2.2444 |
| Beguiling 3 | 4 | 75 | 2.2444 |
| Fertile 3 | 4 | 75 | 2.2444 |
| Hardy 3 | 4 | 75 | 2.2444 |
| Affectionate 4 | 5 | 25 | 0.7481 |
| Aggressive 4 | 5 | 25 | 0.7481 |
| Bashful 4 | 5 | 25 | 0.7481 |
| Boorish 4 | 5 | 25 | 0.7481 |
| Disingenuous 4 | 5 | 25 | 0.7481 |
| Foul Mouthed 4 | 5 | 25 | 0.7481 |
| Pugilistic 4 | 5 | 25 | 0.7481 |
| Underhanded 4 | 5 | 25 | 0.7481 |
| Unfriendly 4 | 5 | 25 | 0.7481 |
| Alluring 4 | 5 | 25 | 0.7481 |

### Collier — Q2 Normal — FREE (158 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 2 | 3 | 200 | 1.4979 |
| Exacting 2 | 3 | 200 | 1.4979 |
| Fixated (Bronze) 2 | 3 | 200 | 1.4979 |
| Fixated (Emerald) 2 | 3 | 200 | 1.4979 |
| Fixated (Iron) 2 | 3 | 200 | 1.4979 |
| Fixated (Mercury) 2 | 3 | 200 | 1.4979 |
| Fixated (Ruby) 2 | 3 | 200 | 1.4979 |
| Fixated (Salt) 2 | 3 | 200 | 1.4979 |
| Fixated (Sapphire) 2 | 3 | 200 | 1.4979 |
| Fixated (Steel) 2 | 3 | 200 | 1.4979 |
| Fixated (Sulfur) 2 | 3 | 200 | 1.4979 |
| Meticulous (Gem) 2 | 3 | 200 | 1.4979 |
| Meticulous (Metal) 2 | 3 | 200 | 1.4979 |
| Meticulous (Mineral) 2 | 3 | 200 | 1.4979 |
| Careless | 2 | 125 | 0.9362 |
| Greedy 3 | 4 | 125 | 0.9362 |
| Exacting | 2 | 125 | 0.9362 |
| Exacting 3 | 4 | 125 | 0.9362 |
| Fixated (Bronze) | 2 | 125 | 0.9362 |
| Fixated (Bronze) 3 | 4 | 125 | 0.9362 |
| Fixated (Emerald) | 2 | 125 | 0.9362 |
| Fixated (Emerald) 3 | 4 | 125 | 0.9362 |
| Fixated (Iron) | 2 | 125 | 0.9362 |
| Fixated (Iron) 3 | 4 | 125 | 0.9362 |
| Fixated (Mercury) | 2 | 125 | 0.9362 |
| Fixated (Mercury) 3 | 4 | 125 | 0.9362 |
| Fixated (Ruby) | 2 | 125 | 0.9362 |
| Fixated (Ruby) 3 | 4 | 125 | 0.9362 |
| Fixated (Salt) | 2 | 125 | 0.9362 |
| Fixated (Salt) 3 | 4 | 125 | 0.9362 |
| Fixated (Sapphire) | 2 | 125 | 0.9362 |
| Fixated (Sapphire) 3 | 4 | 125 | 0.9362 |
| Fixated (Steel) | 2 | 125 | 0.9362 |
| Fixated (Steel) 3 | 4 | 125 | 0.9362 |
| Fixated (Sulfur) | 2 | 125 | 0.9362 |
| Fixated (Sulfur) 3 | 4 | 125 | 0.9362 |
| Meticulous (Gem) | 2 | 125 | 0.9362 |
| Meticulous (Gem) 3 | 4 | 125 | 0.9362 |
| Meticulous (Metal) | 2 | 125 | 0.9362 |
| Meticulous (Metal) 3 | 4 | 125 | 0.9362 |
| Meticulous (Mineral) | 2 | 125 | 0.9362 |
| Meticulous (Mineral) 3 | 4 | 125 | 0.9362 |
| Claustrophobic | 2 | 125 | 0.9362 |
| Affectionate 2 | 3 | 200 | 0.6792 |
| Aggressive 2 | 3 | 200 | 0.6792 |
| Bashful 2 | 3 | 200 | 0.6792 |
| Boorish 2 | 3 | 200 | 0.6792 |
| Chivalrous 2 | 3 | 200 | 0.6792 |
| Corrupt 2 | 3 | 200 | 0.6792 |
| Devoted 2 | 3 | 200 | 0.6792 |
| Disingenuous 2 | 3 | 200 | 0.6792 |
| Engaging 2 | 3 | 200 | 0.6792 |
| Foul Mouthed 2 | 3 | 200 | 0.6792 |
| Intimidating 2 | 3 | 200 | 0.6792 |
| Lawful 2 | 3 | 200 | 0.6792 |
| Protective 2 | 3 | 200 | 0.6792 |
| Pugilistic 2 | 3 | 200 | 0.6792 |
| Shady 2 | 3 | 200 | 0.6792 |
| Sincere 2 | 3 | 200 | 0.6792 |
| Suave 2 | 3 | 200 | 0.6792 |
| Traitorous 2 | 3 | 200 | 0.6792 |
| Underhanded 2 | 3 | 200 | 0.6792 |
| Unfriendly 2 | 3 | 200 | 0.6792 |
| Bright 2 | 3 | 200 | 0.6792 |
| Devious 2 | 3 | 200 | 0.6792 |
| Alluring 2 | 3 | 200 | 0.6792 |
| Beguiling 2 | 3 | 200 | 0.6792 |
| Enticing 2 | 3 | 200 | 0.6792 |
| Fertile 2 | 3 | 200 | 0.6792 |
| Hardy 2 | 3 | 200 | 0.6792 |
| Vigorous 2 | 3 | 200 | 0.6792 |
| Well Endowed 2 | 3 | 200 | 0.6792 |
| Affectionate | 2 | 125 | 0.4245 |
| Affectionate 3 | 4 | 125 | 0.4245 |
| Aggressive | 2 | 125 | 0.4245 |
| Aggressive 3 | 4 | 125 | 0.4245 |
| Bashful | 2 | 125 | 0.4245 |
| Bashful 3 | 4 | 125 | 0.4245 |
| Boorish | 2 | 125 | 0.4245 |
| Boorish 3 | 4 | 125 | 0.4245 |
| Charismatic | 2 | 125 | 0.4245 |
| Chivalrous | 2 | 125 | 0.4245 |
| Corrupt | 2 | 125 | 0.4245 |
| Corrupt 3 | 4 | 125 | 0.4245 |
| Devoted | 2 | 125 | 0.4245 |
| Disingenuous | 2 | 125 | 0.4245 |
| Disingenuous 3 | 4 | 125 | 0.4245 |
| Engaging | 2 | 125 | 0.4245 |
| Foul Mouthed | 2 | 125 | 0.4245 |
| Foul Mouthed 3 | 4 | 125 | 0.4245 |
| Greedy | 2 | 125 | 0.4245 |
| Intimidating | 2 | 125 | 0.4245 |
| Intimidating 3 | 4 | 125 | 0.4245 |
| Lawful | 2 | 125 | 0.4245 |
| Lawful 3 | 4 | 125 | 0.4245 |
| Likeable | 2 | 125 | 0.4245 |
| Melancholic | 2 | 125 | 0.4245 |
| Persuasive | 2 | 125 | 0.4245 |
| Protective | 2 | 125 | 0.4245 |
| Protective 3 | 4 | 125 | 0.4245 |
| Pugilistic | 2 | 125 | 0.4245 |
| Pugilistic 3 | 4 | 125 | 0.4245 |
| Shady | 2 | 125 | 0.4245 |
| Shady 3 | 4 | 125 | 0.4245 |
| Sincere | 2 | 125 | 0.4245 |
| Sincere 3 | 4 | 125 | 0.4245 |
| Suave | 2 | 125 | 0.4245 |
| Suave 3 | 4 | 125 | 0.4245 |
| Traitorous | 2 | 125 | 0.4245 |
| Traitorous 3 | 4 | 125 | 0.4245 |
| Underhanded | 2 | 125 | 0.4245 |
| Underhanded 3 | 4 | 125 | 0.4245 |
| Unfriendly | 2 | 125 | 0.4245 |
| Unfriendly 3 | 4 | 125 | 0.4245 |
| Unreliable | 2 | 125 | 0.4245 |
| Bright | 2 | 125 | 0.4245 |
| Bright 3 | 4 | 125 | 0.4245 |
| Devious | 2 | 125 | 0.4245 |
| Devious 3 | 4 | 125 | 0.4245 |
| Impressionable | 2 | 125 | 0.4245 |
| Naive | 2 | 125 | 0.4245 |
| Genophobic | 2 | 125 | 0.4245 |
| Alluring | 2 | 125 | 0.4245 |
| Alluring 3 | 4 | 125 | 0.4245 |
| Beguiling | 2 | 125 | 0.4245 |
| Beguiling 3 | 4 | 125 | 0.4245 |
| Enticing | 2 | 125 | 0.4245 |
| Fertile | 2 | 125 | 0.4245 |
| Fertile 3 | 4 | 125 | 0.4245 |
| Hardy | 2 | 125 | 0.4245 |
| Hardy 3 | 4 | 125 | 0.4245 |
| Hemophilic | 2 | 125 | 0.4245 |
| Repulsive | 2 | 125 | 0.4245 |
| Unsightly | 2 | 125 | 0.4245 |
| Vigorous | 2 | 125 | 0.4245 |
| Vigorous 3 | 4 | 125 | 0.4245 |
| Well Endowed | 2 | 125 | 0.4245 |
| Corrupt 4 | 5 | 50 | 0.3745 |
| Exacting 4 | 5 | 50 | 0.3745 |
| Meticulous (Gem) 4 | 5 | 50 | 0.3745 |
| Meticulous (Metal) 4 | 5 | 50 | 0.3745 |
| Meticulous (Mineral) 4 | 5 | 50 | 0.3745 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Collier — Q2 Normal — PAID (59 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 125 | 3.1234 |
| Exacting 3 | 4 | 125 | 3.1234 |
| Fixated (Bronze) 3 | 4 | 125 | 3.1234 |
| Fixated (Emerald) 3 | 4 | 125 | 3.1234 |
| Fixated (Iron) 3 | 4 | 125 | 3.1234 |
| Fixated (Mercury) 3 | 4 | 125 | 3.1234 |
| Fixated (Ruby) 3 | 4 | 125 | 3.1234 |
| Fixated (Salt) 3 | 4 | 125 | 3.1234 |
| Fixated (Sapphire) 3 | 4 | 125 | 3.1234 |
| Fixated (Steel) 3 | 4 | 125 | 3.1234 |
| Fixated (Sulfur) 3 | 4 | 125 | 3.1234 |
| Meticulous (Gem) 3 | 4 | 125 | 3.1234 |
| Meticulous (Metal) 3 | 4 | 125 | 3.1234 |
| Meticulous (Mineral) 3 | 4 | 125 | 3.1234 |
| Affectionate 3 | 4 | 125 | 1.6456 |
| Aggressive 3 | 4 | 125 | 1.6456 |
| Bashful 3 | 4 | 125 | 1.6456 |
| Boorish 3 | 4 | 125 | 1.6456 |
| Corrupt 3 | 4 | 125 | 1.6456 |
| Disingenuous 3 | 4 | 125 | 1.6456 |
| Foul Mouthed 3 | 4 | 125 | 1.6456 |
| Intimidating 3 | 4 | 125 | 1.6456 |
| Lawful 3 | 4 | 125 | 1.6456 |
| Protective 3 | 4 | 125 | 1.6456 |
| Pugilistic 3 | 4 | 125 | 1.6456 |
| Shady 3 | 4 | 125 | 1.6456 |
| Sincere 3 | 4 | 125 | 1.6456 |
| Suave 3 | 4 | 125 | 1.6456 |
| Traitorous 3 | 4 | 125 | 1.6456 |
| Underhanded 3 | 4 | 125 | 1.6456 |
| Unfriendly 3 | 4 | 125 | 1.6456 |
| Bright 3 | 4 | 125 | 1.6456 |
| Devious 3 | 4 | 125 | 1.6456 |
| Alluring 3 | 4 | 125 | 1.6456 |
| Beguiling 3 | 4 | 125 | 1.6456 |
| Fertile 3 | 4 | 125 | 1.6456 |
| Hardy 3 | 4 | 125 | 1.6456 |
| Vigorous 3 | 4 | 125 | 1.6456 |
| Corrupt 4 | 5 | 50 | 1.2494 |
| Exacting 4 | 5 | 50 | 1.2494 |
| Meticulous (Gem) 4 | 5 | 50 | 1.2494 |
| Meticulous (Metal) 4 | 5 | 50 | 1.2494 |
| Meticulous (Mineral) 4 | 5 | 50 | 1.2494 |
| Affectionate 4 | 5 | 50 | 0.6582 |
| Aggressive 4 | 5 | 50 | 0.6582 |
| Bashful 4 | 5 | 50 | 0.6582 |
| Boorish 4 | 5 | 50 | 0.6582 |
| Disingenuous 4 | 5 | 50 | 0.6582 |
| Foul Mouthed 4 | 5 | 50 | 0.6582 |
| Pugilistic 4 | 5 | 50 | 0.6582 |
| Sincere 4 | 5 | 50 | 0.6582 |
| Underhanded 4 | 5 | 50 | 0.6582 |
| Unfriendly 4 | 5 | 50 | 0.6582 |
| Bright 4 | 5 | 50 | 0.6582 |
| Devious 4 | 5 | 50 | 0.6582 |
| Alluring 4 | 5 | 50 | 0.6582 |
| Beguiling 4 | 5 | 50 | 0.6582 |
| Fertile 4 | 5 | 50 | 0.6582 |
| Hardy 4 | 5 | 50 | 0.6582 |

### Collier — Q3 Impressive — FREE (157 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 2 | 3 | 175 | 1.3617 |
| Exacting 2 | 3 | 175 | 1.3617 |
| Fixated (Bronze) 2 | 3 | 175 | 1.3617 |
| Fixated (Emerald) 2 | 3 | 175 | 1.3617 |
| Fixated (Iron) 2 | 3 | 175 | 1.3617 |
| Fixated (Mercury) 2 | 3 | 175 | 1.3617 |
| Fixated (Ruby) 2 | 3 | 175 | 1.3617 |
| Fixated (Salt) 2 | 3 | 175 | 1.3617 |
| Fixated (Sapphire) 2 | 3 | 175 | 1.3617 |
| Fixated (Steel) 2 | 3 | 175 | 1.3617 |
| Fixated (Sulfur) 2 | 3 | 175 | 1.3617 |
| Meticulous (Gem) 2 | 3 | 175 | 1.3617 |
| Meticulous (Metal) 2 | 3 | 175 | 1.3617 |
| Meticulous (Mineral) 2 | 3 | 175 | 1.3617 |
| Greedy 3 | 4 | 150 | 1.1671 |
| Exacting 3 | 4 | 150 | 1.1671 |
| Fixated (Bronze) 3 | 4 | 150 | 1.1671 |
| Fixated (Emerald) 3 | 4 | 150 | 1.1671 |
| Fixated (Iron) 3 | 4 | 150 | 1.1671 |
| Fixated (Mercury) 3 | 4 | 150 | 1.1671 |
| Fixated (Ruby) 3 | 4 | 150 | 1.1671 |
| Fixated (Salt) 3 | 4 | 150 | 1.1671 |
| Fixated (Sapphire) 3 | 4 | 150 | 1.1671 |
| Fixated (Steel) 3 | 4 | 150 | 1.1671 |
| Fixated (Sulfur) 3 | 4 | 150 | 1.1671 |
| Meticulous (Gem) 3 | 4 | 150 | 1.1671 |
| Meticulous (Metal) 3 | 4 | 150 | 1.1671 |
| Meticulous (Mineral) 3 | 4 | 150 | 1.1671 |
| Careless | 2 | 100 | 0.7781 |
| Exacting | 2 | 100 | 0.7781 |
| Fixated (Bronze) | 2 | 100 | 0.7781 |
| Fixated (Emerald) | 2 | 100 | 0.7781 |
| Fixated (Iron) | 2 | 100 | 0.7781 |
| Fixated (Mercury) | 2 | 100 | 0.7781 |
| Fixated (Ruby) | 2 | 100 | 0.7781 |
| Fixated (Salt) | 2 | 100 | 0.7781 |
| Fixated (Sapphire) | 2 | 100 | 0.7781 |
| Fixated (Steel) | 2 | 100 | 0.7781 |
| Fixated (Sulfur) | 2 | 100 | 0.7781 |
| Meticulous (Gem) | 2 | 100 | 0.7781 |
| Meticulous (Metal) | 2 | 100 | 0.7781 |
| Meticulous (Mineral) | 2 | 100 | 0.7781 |
| Claustrophobic | 2 | 100 | 0.7781 |
| Affectionate 2 | 3 | 175 | 0.6307 |
| Aggressive 2 | 3 | 175 | 0.6307 |
| Bashful 2 | 3 | 175 | 0.6307 |
| Boorish 2 | 3 | 175 | 0.6307 |
| Chivalrous 2 | 3 | 175 | 0.6307 |
| Corrupt 2 | 3 | 175 | 0.6307 |
| Devoted 2 | 3 | 175 | 0.6307 |
| Disingenuous 2 | 3 | 175 | 0.6307 |
| Engaging 2 | 3 | 175 | 0.6307 |
| Foul Mouthed 2 | 3 | 175 | 0.6307 |
| Intimidating 2 | 3 | 175 | 0.6307 |
| Lawful 2 | 3 | 175 | 0.6307 |
| Protective 2 | 3 | 175 | 0.6307 |
| Pugilistic 2 | 3 | 175 | 0.6307 |
| Shady 2 | 3 | 175 | 0.6307 |
| Sincere 2 | 3 | 175 | 0.6307 |
| Suave 2 | 3 | 175 | 0.6307 |
| Traitorous 2 | 3 | 175 | 0.6307 |
| Underhanded 2 | 3 | 175 | 0.6307 |
| Unfriendly 2 | 3 | 175 | 0.6307 |
| Bright 2 | 3 | 175 | 0.6307 |
| Devious 2 | 3 | 175 | 0.6307 |
| Alluring 2 | 3 | 175 | 0.6307 |
| Beguiling 2 | 3 | 175 | 0.6307 |
| Enticing 2 | 3 | 175 | 0.6307 |
| Fertile 2 | 3 | 175 | 0.6307 |
| Hardy 2 | 3 | 175 | 0.6307 |
| Vigorous 2 | 3 | 175 | 0.6307 |
| Well Endowed 2 | 3 | 175 | 0.6307 |
| Corrupt 4 | 5 | 75 | 0.5836 |
| Exacting 4 | 5 | 75 | 0.5836 |
| Meticulous (Gem) 4 | 5 | 75 | 0.5836 |
| Meticulous (Metal) 4 | 5 | 75 | 0.5836 |
| Meticulous (Mineral) 4 | 5 | 75 | 0.5836 |
| Affectionate 3 | 4 | 150 | 0.5406 |
| Aggressive 3 | 4 | 150 | 0.5406 |
| Bashful 3 | 4 | 150 | 0.5406 |
| Boorish 3 | 4 | 150 | 0.5406 |
| Corrupt 3 | 4 | 150 | 0.5406 |
| Disingenuous 3 | 4 | 150 | 0.5406 |
| Foul Mouthed 3 | 4 | 150 | 0.5406 |
| Intimidating 3 | 4 | 150 | 0.5406 |
| Lawful 3 | 4 | 150 | 0.5406 |
| Protective 3 | 4 | 150 | 0.5406 |
| Pugilistic 3 | 4 | 150 | 0.5406 |
| Shady 3 | 4 | 150 | 0.5406 |
| Sincere 3 | 4 | 150 | 0.5406 |
| Suave 3 | 4 | 150 | 0.5406 |
| Traitorous 3 | 4 | 150 | 0.5406 |
| Underhanded 3 | 4 | 150 | 0.5406 |
| Unfriendly 3 | 4 | 150 | 0.5406 |
| Bright 3 | 4 | 150 | 0.5406 |
| Devious 3 | 4 | 150 | 0.5406 |
| Alluring 3 | 4 | 150 | 0.5406 |
| Beguiling 3 | 4 | 150 | 0.5406 |
| Fertile 3 | 4 | 150 | 0.5406 |
| Hardy 3 | 4 | 150 | 0.5406 |
| Vigorous 3 | 4 | 150 | 0.5406 |
| Affectionate | 2 | 100 | 0.3604 |
| Aggressive | 2 | 100 | 0.3604 |
| Bashful | 2 | 100 | 0.3604 |
| Boorish | 2 | 100 | 0.3604 |
| Charismatic | 2 | 100 | 0.3604 |
| Chivalrous | 2 | 100 | 0.3604 |
| Corrupt | 2 | 100 | 0.3604 |
| Devoted | 2 | 100 | 0.3604 |
| Disingenuous | 2 | 100 | 0.3604 |
| Engaging | 2 | 100 | 0.3604 |
| Foul Mouthed | 2 | 100 | 0.3604 |
| Greedy | 2 | 100 | 0.3604 |
| Intimidating | 2 | 100 | 0.3604 |
| Lawful | 2 | 100 | 0.3604 |
| Likeable | 2 | 100 | 0.3604 |
| Melancholic | 2 | 100 | 0.3604 |
| Persuasive | 2 | 100 | 0.3604 |
| Protective | 2 | 100 | 0.3604 |
| Pugilistic | 2 | 100 | 0.3604 |
| Shady | 2 | 100 | 0.3604 |
| Sincere | 2 | 100 | 0.3604 |
| Suave | 2 | 100 | 0.3604 |
| Traitorous | 2 | 100 | 0.3604 |
| Underhanded | 2 | 100 | 0.3604 |
| Unfriendly | 2 | 100 | 0.3604 |
| Unreliable | 2 | 100 | 0.3604 |
| Bright | 2 | 100 | 0.3604 |
| Devious | 2 | 100 | 0.3604 |
| Impressionable | 2 | 100 | 0.3604 |
| Naive | 2 | 100 | 0.3604 |
| Alluring | 2 | 100 | 0.3604 |
| Beguiling | 2 | 100 | 0.3604 |
| Enticing | 2 | 100 | 0.3604 |
| Fertile | 2 | 100 | 0.3604 |
| Hardy | 2 | 100 | 0.3604 |
| Hemophilic | 2 | 100 | 0.3604 |
| Repulsive | 2 | 100 | 0.3604 |
| Unsightly | 2 | 100 | 0.3604 |
| Vigorous | 2 | 100 | 0.3604 |
| Well Endowed | 2 | 100 | 0.3604 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Collier — Q3 Impressive — PAID (59 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 150 | 3.0291 |
| Exacting 3 | 4 | 150 | 3.0291 |
| Fixated (Bronze) 3 | 4 | 150 | 3.0291 |
| Fixated (Emerald) 3 | 4 | 150 | 3.0291 |
| Fixated (Iron) 3 | 4 | 150 | 3.0291 |
| Fixated (Mercury) 3 | 4 | 150 | 3.0291 |
| Fixated (Ruby) 3 | 4 | 150 | 3.0291 |
| Fixated (Salt) 3 | 4 | 150 | 3.0291 |
| Fixated (Sapphire) 3 | 4 | 150 | 3.0291 |
| Fixated (Steel) 3 | 4 | 150 | 3.0291 |
| Fixated (Sulfur) 3 | 4 | 150 | 3.0291 |
| Meticulous (Gem) 3 | 4 | 150 | 3.0291 |
| Meticulous (Metal) 3 | 4 | 150 | 3.0291 |
| Meticulous (Mineral) 3 | 4 | 150 | 3.0291 |
| Affectionate 3 | 4 | 150 | 1.5631 |
| Aggressive 3 | 4 | 150 | 1.5631 |
| Bashful 3 | 4 | 150 | 1.5631 |
| Boorish 3 | 4 | 150 | 1.5631 |
| Corrupt 3 | 4 | 150 | 1.5631 |
| Disingenuous 3 | 4 | 150 | 1.5631 |
| Foul Mouthed 3 | 4 | 150 | 1.5631 |
| Intimidating 3 | 4 | 150 | 1.5631 |
| Lawful 3 | 4 | 150 | 1.5631 |
| Protective 3 | 4 | 150 | 1.5631 |
| Pugilistic 3 | 4 | 150 | 1.5631 |
| Shady 3 | 4 | 150 | 1.5631 |
| Sincere 3 | 4 | 150 | 1.5631 |
| Suave 3 | 4 | 150 | 1.5631 |
| Traitorous 3 | 4 | 150 | 1.5631 |
| Underhanded 3 | 4 | 150 | 1.5631 |
| Unfriendly 3 | 4 | 150 | 1.5631 |
| Bright 3 | 4 | 150 | 1.5631 |
| Devious 3 | 4 | 150 | 1.5631 |
| Alluring 3 | 4 | 150 | 1.5631 |
| Beguiling 3 | 4 | 150 | 1.5631 |
| Fertile 3 | 4 | 150 | 1.5631 |
| Hardy 3 | 4 | 150 | 1.5631 |
| Vigorous 3 | 4 | 150 | 1.5631 |
| Corrupt 4 | 5 | 75 | 1.5145 |
| Exacting 4 | 5 | 75 | 1.5145 |
| Meticulous (Gem) 4 | 5 | 75 | 1.5145 |
| Meticulous (Metal) 4 | 5 | 75 | 1.5145 |
| Meticulous (Mineral) 4 | 5 | 75 | 1.5145 |
| Affectionate 4 | 5 | 75 | 0.7816 |
| Aggressive 4 | 5 | 75 | 0.7816 |
| Bashful 4 | 5 | 75 | 0.7816 |
| Boorish 4 | 5 | 75 | 0.7816 |
| Disingenuous 4 | 5 | 75 | 0.7816 |
| Foul Mouthed 4 | 5 | 75 | 0.7816 |
| Pugilistic 4 | 5 | 75 | 0.7816 |
| Sincere 4 | 5 | 75 | 0.7816 |
| Underhanded 4 | 5 | 75 | 0.7816 |
| Unfriendly 4 | 5 | 75 | 0.7816 |
| Bright 4 | 5 | 75 | 0.7816 |
| Devious 4 | 5 | 75 | 0.7816 |
| Alluring 4 | 5 | 75 | 0.7816 |
| Beguiling 4 | 5 | 75 | 0.7816 |
| Fertile 4 | 5 | 75 | 0.7816 |
| Hardy 4 | 5 | 75 | 0.7816 |

### Collier — Q4 Exceptional — FREE (175 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 175 | 1.2193 |
| Exacting 3 | 4 | 175 | 1.2193 |
| Fixated (Bronze) 3 | 4 | 175 | 1.2193 |
| Fixated (Emerald) 3 | 4 | 175 | 1.2193 |
| Fixated (Iron) 3 | 4 | 175 | 1.2193 |
| Fixated (Mercury) 3 | 4 | 175 | 1.2193 |
| Fixated (Ruby) 3 | 4 | 175 | 1.2193 |
| Fixated (Salt) 3 | 4 | 175 | 1.2193 |
| Fixated (Sapphire) 3 | 4 | 175 | 1.2193 |
| Fixated (Steel) 3 | 4 | 175 | 1.2193 |
| Fixated (Sulfur) 3 | 4 | 175 | 1.2193 |
| Meticulous (Gem) 3 | 4 | 175 | 1.2193 |
| Meticulous (Metal) 3 | 4 | 175 | 1.2193 |
| Meticulous (Mineral) 3 | 4 | 175 | 1.2193 |
| Greedy 2 | 3 | 150 | 1.0452 |
| Exacting 2 | 3 | 150 | 1.0452 |
| Fixated (Bronze) 2 | 3 | 150 | 1.0452 |
| Fixated (Emerald) 2 | 3 | 150 | 1.0452 |
| Fixated (Iron) 2 | 3 | 150 | 1.0452 |
| Fixated (Mercury) 2 | 3 | 150 | 1.0452 |
| Fixated (Ruby) 2 | 3 | 150 | 1.0452 |
| Fixated (Salt) 2 | 3 | 150 | 1.0452 |
| Fixated (Sapphire) 2 | 3 | 150 | 1.0452 |
| Fixated (Steel) 2 | 3 | 150 | 1.0452 |
| Fixated (Sulfur) 2 | 3 | 150 | 1.0452 |
| Meticulous (Gem) 2 | 3 | 150 | 1.0452 |
| Meticulous (Metal) 2 | 3 | 150 | 1.0452 |
| Meticulous (Mineral) 2 | 3 | 150 | 1.0452 |
| Corrupt 4 | 5 | 100 | 0.6968 |
| Greedy 4 | 5 | 100 | 0.6968 |
| Exacting 4 | 5 | 100 | 0.6968 |
| Fixated (Bronze) 4 | 5 | 100 | 0.6968 |
| Fixated (Emerald) 4 | 5 | 100 | 0.6968 |
| Fixated (Iron) 4 | 5 | 100 | 0.6968 |
| Fixated (Mercury) 4 | 5 | 100 | 0.6968 |
| Fixated (Ruby) 4 | 5 | 100 | 0.6968 |
| Fixated (Salt) 4 | 5 | 100 | 0.6968 |
| Fixated (Sapphire) 4 | 5 | 100 | 0.6968 |
| Fixated (Steel) 4 | 5 | 100 | 0.6968 |
| Fixated (Sulfur) 4 | 5 | 100 | 0.6968 |
| Meticulous (Gem) 4 | 5 | 100 | 0.6968 |
| Meticulous (Metal) 4 | 5 | 100 | 0.6968 |
| Meticulous (Mineral) 4 | 5 | 100 | 0.6968 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5320 |
| Aggressive 2 | 3 | 150 | 0.5320 |
| Bashful 2 | 3 | 150 | 0.5320 |
| Boorish 2 | 3 | 150 | 0.5320 |
| Chivalrous 2 | 3 | 150 | 0.5320 |
| Corrupt 2 | 3 | 150 | 0.5320 |
| Devoted 2 | 3 | 150 | 0.5320 |
| Disingenuous 2 | 3 | 150 | 0.5320 |
| Engaging 2 | 3 | 150 | 0.5320 |
| Foul Mouthed 2 | 3 | 150 | 0.5320 |
| Intimidating 2 | 3 | 150 | 0.5320 |
| Lawful 2 | 3 | 150 | 0.5320 |
| Protective 2 | 3 | 150 | 0.5320 |
| Pugilistic 2 | 3 | 150 | 0.5320 |
| Shady 2 | 3 | 150 | 0.5320 |
| Sincere 2 | 3 | 150 | 0.5320 |
| Suave 2 | 3 | 150 | 0.5320 |
| Traitorous 2 | 3 | 150 | 0.5320 |
| Underhanded 2 | 3 | 150 | 0.5320 |
| Unfriendly 2 | 3 | 150 | 0.5320 |
| Bright 2 | 3 | 150 | 0.5320 |
| Devious 2 | 3 | 150 | 0.5320 |
| Alluring 2 | 3 | 150 | 0.5320 |
| Beguiling 2 | 3 | 150 | 0.5320 |
| Enticing 2 | 3 | 150 | 0.5320 |
| Fertile 2 | 3 | 150 | 0.5320 |
| Hardy 2 | 3 | 150 | 0.5320 |
| Vigorous 2 | 3 | 150 | 0.5320 |
| Well Endowed 2 | 3 | 150 | 0.5320 |
| Careless | 2 | 75 | 0.5226 |
| Exacting | 2 | 75 | 0.5226 |
| Fixated (Bronze) | 2 | 75 | 0.5226 |
| Fixated (Emerald) | 2 | 75 | 0.5226 |
| Fixated (Iron) | 2 | 75 | 0.5226 |
| Fixated (Mercury) | 2 | 75 | 0.5226 |
| Fixated (Ruby) | 2 | 75 | 0.5226 |
| Fixated (Salt) | 2 | 75 | 0.5226 |
| Fixated (Sapphire) | 2 | 75 | 0.5226 |
| Fixated (Steel) | 2 | 75 | 0.5226 |
| Fixated (Sulfur) | 2 | 75 | 0.5226 |
| Meticulous (Gem) | 2 | 75 | 0.5226 |
| Meticulous (Metal) | 2 | 75 | 0.5226 |
| Meticulous (Mineral) | 2 | 75 | 0.5226 |
| Claustrophobic | 2 | 75 | 0.5226 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Collier — Q4 Exceptional — PAID (77 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 175 | 2.2146 |
| Exacting 3 | 4 | 175 | 2.2146 |
| Fixated (Bronze) 3 | 4 | 175 | 2.2146 |
| Fixated (Emerald) 3 | 4 | 175 | 2.2146 |
| Fixated (Iron) 3 | 4 | 175 | 2.2146 |
| Fixated (Mercury) 3 | 4 | 175 | 2.2146 |
| Fixated (Ruby) 3 | 4 | 175 | 2.2146 |
| Fixated (Salt) 3 | 4 | 175 | 2.2146 |
| Fixated (Sapphire) 3 | 4 | 175 | 2.2146 |
| Fixated (Steel) 3 | 4 | 175 | 2.2146 |
| Fixated (Sulfur) 3 | 4 | 175 | 2.2146 |
| Meticulous (Gem) 3 | 4 | 175 | 2.2146 |
| Meticulous (Metal) 3 | 4 | 175 | 2.2146 |
| Meticulous (Mineral) 3 | 4 | 175 | 2.2146 |
| Affectionate 3 | 4 | 175 | 1.2966 |
| Aggressive 3 | 4 | 175 | 1.2966 |
| Bashful 3 | 4 | 175 | 1.2966 |
| Boorish 3 | 4 | 175 | 1.2966 |
| Corrupt 3 | 4 | 175 | 1.2966 |
| Disingenuous 3 | 4 | 175 | 1.2966 |
| Foul Mouthed 3 | 4 | 175 | 1.2966 |
| Intimidating 3 | 4 | 175 | 1.2966 |
| Lawful 3 | 4 | 175 | 1.2966 |
| Protective 3 | 4 | 175 | 1.2966 |
| Pugilistic 3 | 4 | 175 | 1.2966 |
| Shady 3 | 4 | 175 | 1.2966 |
| Sincere 3 | 4 | 175 | 1.2966 |
| Suave 3 | 4 | 175 | 1.2966 |
| Traitorous 3 | 4 | 175 | 1.2966 |
| Underhanded 3 | 4 | 175 | 1.2966 |
| Unfriendly 3 | 4 | 175 | 1.2966 |
| Bright 3 | 4 | 175 | 1.2966 |
| Devious 3 | 4 | 175 | 1.2966 |
| Alluring 3 | 4 | 175 | 1.2966 |
| Beguiling 3 | 4 | 175 | 1.2966 |
| Enticing 3 | 4 | 175 | 1.2966 |
| Fertile 3 | 4 | 175 | 1.2966 |
| Hardy 3 | 4 | 175 | 1.2966 |
| Vigorous 3 | 4 | 175 | 1.2966 |
| Well Endowed 3 | 4 | 175 | 1.2966 |
| Corrupt 4 | 5 | 100 | 1.2655 |
| Greedy 4 | 5 | 100 | 1.2655 |
| Exacting 4 | 5 | 100 | 1.2655 |
| Fixated (Bronze) 4 | 5 | 100 | 1.2655 |
| Fixated (Emerald) 4 | 5 | 100 | 1.2655 |
| Fixated (Iron) 4 | 5 | 100 | 1.2655 |
| Fixated (Mercury) 4 | 5 | 100 | 1.2655 |
| Fixated (Ruby) 4 | 5 | 100 | 1.2655 |
| Fixated (Salt) 4 | 5 | 100 | 1.2655 |
| Fixated (Sapphire) 4 | 5 | 100 | 1.2655 |
| Fixated (Steel) 4 | 5 | 100 | 1.2655 |
| Fixated (Sulfur) 4 | 5 | 100 | 1.2655 |
| Meticulous (Gem) 4 | 5 | 100 | 1.2655 |
| Meticulous (Metal) 4 | 5 | 100 | 1.2655 |
| Meticulous (Mineral) 4 | 5 | 100 | 1.2655 |
| Affectionate 4 | 5 | 100 | 0.7409 |
| Aggressive 4 | 5 | 100 | 0.7409 |
| Bashful 4 | 5 | 100 | 0.7409 |
| Boorish 4 | 5 | 100 | 0.7409 |
| Disingenuous 4 | 5 | 100 | 0.7409 |
| Foul Mouthed 4 | 5 | 100 | 0.7409 |
| Intimidating 4 | 5 | 100 | 0.7409 |
| Lawful 4 | 5 | 100 | 0.7409 |
| Pugilistic 4 | 5 | 100 | 0.7409 |
| Shady 4 | 5 | 100 | 0.7409 |
| Sincere 4 | 5 | 100 | 0.7409 |
| Suave 4 | 5 | 100 | 0.7409 |
| Underhanded 4 | 5 | 100 | 0.7409 |
| Unfriendly 4 | 5 | 100 | 0.7409 |
| Bright 4 | 5 | 100 | 0.7409 |
| Devious 4 | 5 | 100 | 0.7409 |
| Alluring 4 | 5 | 100 | 0.7409 |
| Beguiling 4 | 5 | 100 | 0.7409 |
| Fertile 4 | 5 | 100 | 0.7409 |
| Hardy 4 | 5 | 100 | 0.7409 |
| Vigorous 4 | 5 | 100 | 0.7409 |
| Well Endowed 4 | 5 | 100 | 0.7409 |

### Collier — Q5 Legendary — FREE (125 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 175 | 1.2588 |
| Exacting 3 | 4 | 175 | 1.2588 |
| Fixated (Bronze) 3 | 4 | 175 | 1.2588 |
| Fixated (Emerald) 3 | 4 | 175 | 1.2588 |
| Fixated (Iron) 3 | 4 | 175 | 1.2588 |
| Fixated (Mercury) 3 | 4 | 175 | 1.2588 |
| Fixated (Ruby) 3 | 4 | 175 | 1.2588 |
| Fixated (Salt) 3 | 4 | 175 | 1.2588 |
| Fixated (Sapphire) 3 | 4 | 175 | 1.2588 |
| Fixated (Steel) 3 | 4 | 175 | 1.2588 |
| Fixated (Sulfur) 3 | 4 | 175 | 1.2588 |
| Meticulous (Gem) 3 | 4 | 175 | 1.2588 |
| Meticulous (Metal) 3 | 4 | 175 | 1.2588 |
| Meticulous (Mineral) 3 | 4 | 175 | 1.2588 |
| Greedy 2 | 3 | 150 | 1.0790 |
| Exacting 2 | 3 | 150 | 1.0790 |
| Fixated (Bronze) 2 | 3 | 150 | 1.0790 |
| Fixated (Emerald) 2 | 3 | 150 | 1.0790 |
| Fixated (Iron) 2 | 3 | 150 | 1.0790 |
| Fixated (Mercury) 2 | 3 | 150 | 1.0790 |
| Fixated (Ruby) 2 | 3 | 150 | 1.0790 |
| Fixated (Salt) 2 | 3 | 150 | 1.0790 |
| Fixated (Sapphire) 2 | 3 | 150 | 1.0790 |
| Fixated (Steel) 2 | 3 | 150 | 1.0790 |
| Fixated (Sulfur) 2 | 3 | 150 | 1.0790 |
| Meticulous (Gem) 2 | 3 | 150 | 1.0790 |
| Meticulous (Metal) 2 | 3 | 150 | 1.0790 |
| Meticulous (Mineral) 2 | 3 | 150 | 1.0790 |
| Affectionate 3 | 4 | 175 | 1.0771 |
| Intimidating 3 | 4 | 175 | 1.0771 |
| Sincere 3 | 4 | 175 | 1.0771 |
| Suave 3 | 4 | 175 | 1.0771 |
| Traitorous 3 | 4 | 175 | 1.0771 |
| Underhanded 3 | 4 | 175 | 1.0771 |
| Bright 3 | 4 | 175 | 1.0771 |
| Alluring 3 | 4 | 175 | 1.0771 |
| Beguiling 3 | 4 | 175 | 1.0771 |
| Enticing 3 | 4 | 175 | 1.0771 |
| Fertile 3 | 4 | 175 | 1.0771 |
| Hardy 3 | 4 | 175 | 1.0771 |
| Vigorous 3 | 4 | 175 | 1.0771 |
| Well Endowed 3 | 4 | 175 | 1.0771 |
| Affectionate 2 | 3 | 150 | 0.9232 |
| Aggressive 2 | 3 | 150 | 0.9232 |
| Chivalrous 2 | 3 | 150 | 0.9232 |
| Devoted 2 | 3 | 150 | 0.9232 |
| Engaging 2 | 3 | 150 | 0.9232 |
| Intimidating 2 | 3 | 150 | 0.9232 |
| Lawful 2 | 3 | 150 | 0.9232 |
| Sincere 2 | 3 | 150 | 0.9232 |
| Suave 2 | 3 | 150 | 0.9232 |
| Traitorous 2 | 3 | 150 | 0.9232 |
| Underhanded 2 | 3 | 150 | 0.9232 |
| Bright 2 | 3 | 150 | 0.9232 |
| Alluring 2 | 3 | 150 | 0.9232 |
| Beguiling 2 | 3 | 150 | 0.9232 |
| Enticing 2 | 3 | 150 | 0.9232 |
| Fertile 2 | 3 | 150 | 0.9232 |
| Hardy 2 | 3 | 150 | 0.9232 |
| Vigorous 2 | 3 | 150 | 0.9232 |
| Well Endowed 2 | 3 | 150 | 0.9232 |
| Greedy 4 | 5 | 125 | 0.8992 |
| Exacting 4 | 5 | 125 | 0.8992 |
| Fixated (Bronze) 4 | 5 | 125 | 0.8992 |
| Fixated (Emerald) 4 | 5 | 125 | 0.8992 |
| Fixated (Iron) 4 | 5 | 125 | 0.8992 |
| Fixated (Mercury) 4 | 5 | 125 | 0.8992 |
| Fixated (Ruby) 4 | 5 | 125 | 0.8992 |
| Fixated (Salt) 4 | 5 | 125 | 0.8992 |
| Fixated (Sapphire) 4 | 5 | 125 | 0.8992 |
| Fixated (Steel) 4 | 5 | 125 | 0.8992 |
| Fixated (Sulfur) 4 | 5 | 125 | 0.8992 |
| Meticulous (Gem) 4 | 5 | 125 | 0.8992 |
| Meticulous (Metal) 4 | 5 | 125 | 0.8992 |
| Meticulous (Mineral) 4 | 5 | 125 | 0.8992 |
| Affectionate 4 | 5 | 125 | 0.7693 |
| Intimidating 4 | 5 | 125 | 0.7693 |
| Sincere 4 | 5 | 125 | 0.7693 |
| Suave 4 | 5 | 125 | 0.7693 |
| Underhanded 4 | 5 | 125 | 0.7693 |
| Bright 4 | 5 | 125 | 0.7693 |
| Devious 4 | 5 | 125 | 0.7693 |
| Alluring 4 | 5 | 125 | 0.7693 |
| Beguiling 4 | 5 | 125 | 0.7693 |
| Fertile 4 | 5 | 125 | 0.7693 |
| Hardy 4 | 5 | 125 | 0.7693 |
| Vigorous 4 | 5 | 125 | 0.7693 |
| Well Endowed 4 | 5 | 125 | 0.7693 |
| Exacting | 2 | 50 | 0.3597 |
| Fixated (Bronze) | 2 | 50 | 0.3597 |
| Fixated (Emerald) | 2 | 50 | 0.3597 |
| Fixated (Iron) | 2 | 50 | 0.3597 |
| Fixated (Mercury) | 2 | 50 | 0.3597 |
| Fixated (Ruby) | 2 | 50 | 0.3597 |
| Fixated (Salt) | 2 | 50 | 0.3597 |
| Fixated (Sapphire) | 2 | 50 | 0.3597 |
| Fixated (Steel) | 2 | 50 | 0.3597 |
| Fixated (Sulfur) | 2 | 50 | 0.3597 |
| Meticulous (Gem) | 2 | 50 | 0.3597 |
| Meticulous (Metal) | 2 | 50 | 0.3597 |
| Meticulous (Mineral) | 2 | 50 | 0.3597 |
| Affectionate | 2 | 50 | 0.3077 |
| Aggressive | 2 | 50 | 0.3077 |
| Charismatic | 2 | 50 | 0.3077 |
| Chivalrous | 2 | 50 | 0.3077 |
| Devoted | 2 | 50 | 0.3077 |
| Engaging | 2 | 50 | 0.3077 |
| Greedy | 2 | 50 | 0.3077 |
| Intimidating | 2 | 50 | 0.3077 |
| Lawful | 2 | 50 | 0.3077 |
| Likeable | 2 | 50 | 0.3077 |
| Persuasive | 2 | 50 | 0.3077 |
| Protective | 2 | 50 | 0.3077 |
| Sincere | 2 | 50 | 0.3077 |
| Suave | 2 | 50 | 0.3077 |
| Traitorous | 2 | 50 | 0.3077 |
| Underhanded | 2 | 50 | 0.3077 |
| Bright | 2 | 50 | 0.3077 |
| Alluring | 2 | 50 | 0.3077 |
| Beguiling | 2 | 50 | 0.3077 |
| Enticing | 2 | 50 | 0.3077 |
| Fertile | 2 | 50 | 0.3077 |
| Hardy | 2 | 50 | 0.3077 |
| Vigorous | 2 | 50 | 0.3077 |
| Well Endowed | 2 | 50 | 0.3077 |

### Collier — Q5 Legendary — PAID (55 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Affectionate 3 | 4 | 175 | 2.1478 |
| Intimidating 3 | 4 | 175 | 2.1478 |
| Sincere 3 | 4 | 175 | 2.1478 |
| Suave 3 | 4 | 175 | 2.1478 |
| Traitorous 3 | 4 | 175 | 2.1478 |
| Underhanded 3 | 4 | 175 | 2.1478 |
| Bright 3 | 4 | 175 | 2.1478 |
| Alluring 3 | 4 | 175 | 2.1478 |
| Beguiling 3 | 4 | 175 | 2.1478 |
| Enticing 3 | 4 | 175 | 2.1478 |
| Fertile 3 | 4 | 175 | 2.1478 |
| Hardy 3 | 4 | 175 | 2.1478 |
| Vigorous 3 | 4 | 175 | 2.1478 |
| Well Endowed 3 | 4 | 175 | 2.1478 |
| Greedy 3 | 4 | 175 | 2.0828 |
| Exacting 3 | 4 | 175 | 2.0828 |
| Fixated (Bronze) 3 | 4 | 175 | 2.0828 |
| Fixated (Emerald) 3 | 4 | 175 | 2.0828 |
| Fixated (Iron) 3 | 4 | 175 | 2.0828 |
| Fixated (Mercury) 3 | 4 | 175 | 2.0828 |
| Fixated (Ruby) 3 | 4 | 175 | 2.0828 |
| Fixated (Salt) 3 | 4 | 175 | 2.0828 |
| Fixated (Sapphire) 3 | 4 | 175 | 2.0828 |
| Fixated (Steel) 3 | 4 | 175 | 2.0828 |
| Fixated (Sulfur) 3 | 4 | 175 | 2.0828 |
| Meticulous (Gem) 3 | 4 | 175 | 2.0828 |
| Meticulous (Metal) 3 | 4 | 175 | 2.0828 |
| Meticulous (Mineral) 3 | 4 | 175 | 2.0828 |
| Affectionate 4 | 5 | 125 | 1.5341 |
| Intimidating 4 | 5 | 125 | 1.5341 |
| Sincere 4 | 5 | 125 | 1.5341 |
| Suave 4 | 5 | 125 | 1.5341 |
| Underhanded 4 | 5 | 125 | 1.5341 |
| Bright 4 | 5 | 125 | 1.5341 |
| Devious 4 | 5 | 125 | 1.5341 |
| Alluring 4 | 5 | 125 | 1.5341 |
| Beguiling 4 | 5 | 125 | 1.5341 |
| Fertile 4 | 5 | 125 | 1.5341 |
| Hardy 4 | 5 | 125 | 1.5341 |
| Vigorous 4 | 5 | 125 | 1.5341 |
| Well Endowed 4 | 5 | 125 | 1.5341 |
| Greedy 4 | 5 | 125 | 1.4877 |
| Exacting 4 | 5 | 125 | 1.4877 |
| Fixated (Bronze) 4 | 5 | 125 | 1.4877 |
| Fixated (Emerald) 4 | 5 | 125 | 1.4877 |
| Fixated (Iron) 4 | 5 | 125 | 1.4877 |
| Fixated (Mercury) 4 | 5 | 125 | 1.4877 |
| Fixated (Ruby) 4 | 5 | 125 | 1.4877 |
| Fixated (Salt) 4 | 5 | 125 | 1.4877 |
| Fixated (Sapphire) 4 | 5 | 125 | 1.4877 |
| Fixated (Steel) 4 | 5 | 125 | 1.4877 |
| Fixated (Sulfur) 4 | 5 | 125 | 1.4877 |
| Meticulous (Gem) 4 | 5 | 125 | 1.4877 |
| Meticulous (Metal) 4 | 5 | 125 | 1.4877 |
| Meticulous (Mineral) 4 | 5 | 125 | 1.4877 |

### Collier — Q6 Mythical — FREE (127 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 200 | 1.4335 |
| Exacting 3 | 4 | 200 | 1.4335 |
| Fixated (Bronze) 3 | 4 | 200 | 1.4335 |
| Fixated (Emerald) 3 | 4 | 200 | 1.4335 |
| Fixated (Iron) 3 | 4 | 200 | 1.4335 |
| Fixated (Mercury) 3 | 4 | 200 | 1.4335 |
| Fixated (Ruby) 3 | 4 | 200 | 1.4335 |
| Fixated (Salt) 3 | 4 | 200 | 1.4335 |
| Fixated (Sapphire) 3 | 4 | 200 | 1.4335 |
| Fixated (Steel) 3 | 4 | 200 | 1.4335 |
| Fixated (Sulfur) 3 | 4 | 200 | 1.4335 |
| Meticulous (Gem) 3 | 4 | 200 | 1.4335 |
| Meticulous (Metal) 3 | 4 | 200 | 1.4335 |
| Meticulous (Mineral) 3 | 4 | 200 | 1.4335 |
| Affectionate 3 | 4 | 200 | 1.2463 |
| Intimidating 3 | 4 | 200 | 1.2463 |
| Sincere 3 | 4 | 200 | 1.2463 |
| Suave 3 | 4 | 200 | 1.2463 |
| Traitorous 3 | 4 | 200 | 1.2463 |
| Underhanded 3 | 4 | 200 | 1.2463 |
| Bright 3 | 4 | 200 | 1.2463 |
| Alluring 3 | 4 | 200 | 1.2463 |
| Beguiling 3 | 4 | 200 | 1.2463 |
| Enticing 3 | 4 | 200 | 1.2463 |
| Fertile 3 | 4 | 200 | 1.2463 |
| Hardy 3 | 4 | 200 | 1.2463 |
| Vigorous 3 | 4 | 200 | 1.2463 |
| Well Endowed 3 | 4 | 200 | 1.2463 |
| Greedy 4 | 5 | 150 | 1.0751 |
| Exacting 4 | 5 | 150 | 1.0751 |
| Fixated (Bronze) 4 | 5 | 150 | 1.0751 |
| Fixated (Emerald) 4 | 5 | 150 | 1.0751 |
| Fixated (Iron) 4 | 5 | 150 | 1.0751 |
| Fixated (Mercury) 4 | 5 | 150 | 1.0751 |
| Fixated (Ruby) 4 | 5 | 150 | 1.0751 |
| Fixated (Salt) 4 | 5 | 150 | 1.0751 |
| Fixated (Sapphire) 4 | 5 | 150 | 1.0751 |
| Fixated (Steel) 4 | 5 | 150 | 1.0751 |
| Fixated (Sulfur) 4 | 5 | 150 | 1.0751 |
| Meticulous (Gem) 4 | 5 | 150 | 1.0751 |
| Meticulous (Metal) 4 | 5 | 150 | 1.0751 |
| Meticulous (Mineral) 4 | 5 | 150 | 1.0751 |
| Affectionate 4 | 5 | 150 | 0.9347 |
| Intimidating 4 | 5 | 150 | 0.9347 |
| Sincere 4 | 5 | 150 | 0.9347 |
| Suave 4 | 5 | 150 | 0.9347 |
| Traitorous 4 | 5 | 150 | 0.9347 |
| Underhanded 4 | 5 | 150 | 0.9347 |
| Bright 4 | 5 | 150 | 0.9347 |
| Devious 4 | 5 | 150 | 0.9347 |
| Alluring 4 | 5 | 150 | 0.9347 |
| Beguiling 4 | 5 | 150 | 0.9347 |
| Enticing 4 | 5 | 150 | 0.9347 |
| Fertile 4 | 5 | 150 | 0.9347 |
| Hardy 4 | 5 | 150 | 0.9347 |
| Vigorous 4 | 5 | 150 | 0.9347 |
| Well Endowed 4 | 5 | 150 | 0.9347 |
| Greedy 2 | 3 | 125 | 0.8959 |
| Exacting 2 | 3 | 125 | 0.8959 |
| Fixated (Bronze) 2 | 3 | 125 | 0.8959 |
| Fixated (Emerald) 2 | 3 | 125 | 0.8959 |
| Fixated (Iron) 2 | 3 | 125 | 0.8959 |
| Fixated (Mercury) 2 | 3 | 125 | 0.8959 |
| Fixated (Ruby) 2 | 3 | 125 | 0.8959 |
| Fixated (Salt) 2 | 3 | 125 | 0.8959 |
| Fixated (Sapphire) 2 | 3 | 125 | 0.8959 |
| Fixated (Steel) 2 | 3 | 125 | 0.8959 |
| Fixated (Sulfur) 2 | 3 | 125 | 0.8959 |
| Meticulous (Gem) 2 | 3 | 125 | 0.8959 |
| Meticulous (Metal) 2 | 3 | 125 | 0.8959 |
| Meticulous (Mineral) 2 | 3 | 125 | 0.8959 |
| Affectionate 2 | 3 | 125 | 0.7789 |
| Aggressive 2 | 3 | 125 | 0.7789 |
| Chivalrous 2 | 3 | 125 | 0.7789 |
| Devoted 2 | 3 | 125 | 0.7789 |
| Engaging 2 | 3 | 125 | 0.7789 |
| Intimidating 2 | 3 | 125 | 0.7789 |
| Lawful 2 | 3 | 125 | 0.7789 |
| Sincere 2 | 3 | 125 | 0.7789 |
| Suave 2 | 3 | 125 | 0.7789 |
| Traitorous 2 | 3 | 125 | 0.7789 |
| Underhanded 2 | 3 | 125 | 0.7789 |
| Bright 2 | 3 | 125 | 0.7789 |
| Alluring 2 | 3 | 125 | 0.7789 |
| Beguiling 2 | 3 | 125 | 0.7789 |
| Enticing 2 | 3 | 125 | 0.7789 |
| Fertile 2 | 3 | 125 | 0.7789 |
| Hardy 2 | 3 | 125 | 0.7789 |
| Vigorous 2 | 3 | 125 | 0.7789 |
| Well Endowed 2 | 3 | 125 | 0.7789 |
| Exacting | 2 | 25 | 0.1792 |
| Fixated (Bronze) | 2 | 25 | 0.1792 |
| Fixated (Emerald) | 2 | 25 | 0.1792 |
| Fixated (Iron) | 2 | 25 | 0.1792 |
| Fixated (Mercury) | 2 | 25 | 0.1792 |
| Fixated (Ruby) | 2 | 25 | 0.1792 |
| Fixated (Salt) | 2 | 25 | 0.1792 |
| Fixated (Sapphire) | 2 | 25 | 0.1792 |
| Fixated (Steel) | 2 | 25 | 0.1792 |
| Fixated (Sulfur) | 2 | 25 | 0.1792 |
| Meticulous (Gem) | 2 | 25 | 0.1792 |
| Meticulous (Metal) | 2 | 25 | 0.1792 |
| Meticulous (Mineral) | 2 | 25 | 0.1792 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Collier — Q6 Mythical — PAID (57 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 200 | 2.0404 |
| Exacting 3 | 4 | 200 | 2.0404 |
| Fixated (Bronze) 3 | 4 | 200 | 2.0404 |
| Fixated (Emerald) 3 | 4 | 200 | 2.0404 |
| Fixated (Iron) 3 | 4 | 200 | 2.0404 |
| Fixated (Mercury) 3 | 4 | 200 | 2.0404 |
| Fixated (Ruby) 3 | 4 | 200 | 2.0404 |
| Fixated (Salt) 3 | 4 | 200 | 2.0404 |
| Fixated (Sapphire) 3 | 4 | 200 | 2.0404 |
| Fixated (Steel) 3 | 4 | 200 | 2.0404 |
| Fixated (Sulfur) 3 | 4 | 200 | 2.0404 |
| Meticulous (Gem) 3 | 4 | 200 | 2.0404 |
| Meticulous (Metal) 3 | 4 | 200 | 2.0404 |
| Meticulous (Mineral) 3 | 4 | 200 | 2.0404 |
| Affectionate 3 | 4 | 200 | 1.9806 |
| Intimidating 3 | 4 | 200 | 1.9806 |
| Sincere 3 | 4 | 200 | 1.9806 |
| Suave 3 | 4 | 200 | 1.9806 |
| Traitorous 3 | 4 | 200 | 1.9806 |
| Underhanded 3 | 4 | 200 | 1.9806 |
| Bright 3 | 4 | 200 | 1.9806 |
| Alluring 3 | 4 | 200 | 1.9806 |
| Beguiling 3 | 4 | 200 | 1.9806 |
| Enticing 3 | 4 | 200 | 1.9806 |
| Fertile 3 | 4 | 200 | 1.9806 |
| Hardy 3 | 4 | 200 | 1.9806 |
| Vigorous 3 | 4 | 200 | 1.9806 |
| Well Endowed 3 | 4 | 200 | 1.9806 |
| Greedy 4 | 5 | 150 | 1.5303 |
| Exacting 4 | 5 | 150 | 1.5303 |
| Fixated (Bronze) 4 | 5 | 150 | 1.5303 |
| Fixated (Emerald) 4 | 5 | 150 | 1.5303 |
| Fixated (Iron) 4 | 5 | 150 | 1.5303 |
| Fixated (Mercury) 4 | 5 | 150 | 1.5303 |
| Fixated (Ruby) 4 | 5 | 150 | 1.5303 |
| Fixated (Salt) 4 | 5 | 150 | 1.5303 |
| Fixated (Sapphire) 4 | 5 | 150 | 1.5303 |
| Fixated (Steel) 4 | 5 | 150 | 1.5303 |
| Fixated (Sulfur) 4 | 5 | 150 | 1.5303 |
| Meticulous (Gem) 4 | 5 | 150 | 1.5303 |
| Meticulous (Metal) 4 | 5 | 150 | 1.5303 |
| Meticulous (Mineral) 4 | 5 | 150 | 1.5303 |
| Affectionate 4 | 5 | 150 | 1.4855 |
| Intimidating 4 | 5 | 150 | 1.4855 |
| Sincere 4 | 5 | 150 | 1.4855 |
| Suave 4 | 5 | 150 | 1.4855 |
| Traitorous 4 | 5 | 150 | 1.4855 |
| Underhanded 4 | 5 | 150 | 1.4855 |
| Bright 4 | 5 | 150 | 1.4855 |
| Devious 4 | 5 | 150 | 1.4855 |
| Alluring 4 | 5 | 150 | 1.4855 |
| Beguiling 4 | 5 | 150 | 1.4855 |
| Enticing 4 | 5 | 150 | 1.4855 |
| Fertile 4 | 5 | 150 | 1.4855 |
| Hardy 4 | 5 | 150 | 1.4855 |
| Vigorous 4 | 5 | 150 | 1.4855 |
| Well Endowed 4 | 5 | 150 | 1.4855 |

## Conqueror (`executioner`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 134 | Fanatical 2 (2.09%), Inspiring 2 (2.09%), Staunch 2 (2.09%) | 39 | Devoted 3 (5.76%) |
| 2 Normal | 147 | Fanatical 2 (2.09%), Inspiring 2 (2.09%), Staunch 2 (2.09%) | 54 | Chivalrous 3 (4.54%) |
| 3 Impressive | 146 | Fanatical 2 (1.92%), Inspiring 2 (1.92%), Staunch 2 (1.92%) | 54 | Chivalrous 3 (4.35%) |
| 4 Exceptional | 157 | Chivalrous 3 (1.88%), Devoted 3 (1.88%), Fanatical 3 (1.88%) | 66 | Chivalrous 3 (3.53%) |
| 5 Legendary | 100 | Chivalrous 3 (2.24%), Devoted 3 (2.24%), Fanatical 3 (2.24%) | 45 | Chivalrous 3 (3.24%) |
| 6 Mythical | 102 | Chivalrous 3 (2.47%), Devoted 3 (2.47%), Fanatical 3 (2.47%) | 47 | Chivalrous 3 (3.17%) |

### Conqueror — Q1 Runt — FREE (134 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 225 | 2.0926 |
| Inspiring 2 | 3 | 225 | 2.0926 |
| Staunch 2 | 3 | 225 | 2.0926 |
| Cunning 2 | 3 | 225 | 2.0926 |
| Wise 2 | 3 | 225 | 2.0926 |
| Martial 2 | 3 | 225 | 2.0926 |
| Tough 2 | 3 | 225 | 2.0926 |
| Fanatical | 2 | 175 | 1.6276 |
| Foolish | 2 | 175 | 1.6276 |
| Inspiring | 2 | 175 | 1.6276 |
| Nervous | 2 | 175 | 1.6276 |
| Pacifistic | 2 | 175 | 1.6276 |
| Staunch | 2 | 175 | 1.6276 |
| Cunning | 2 | 175 | 1.6276 |
| Irrational | 2 | 175 | 1.6276 |
| Scattered | 2 | 175 | 1.6276 |
| Squeamish | 2 | 175 | 1.6276 |
| Wise | 2 | 175 | 1.6276 |
| Algophobic | 2 | 175 | 1.6276 |
| Sociophobic | 2 | 175 | 1.6276 |
| Feeble | 2 | 175 | 1.6276 |
| Glass Jawed | 2 | 175 | 1.6276 |
| Martial | 2 | 175 | 1.6276 |
| Sickly | 2 | 175 | 1.6276 |
| Tough | 2 | 175 | 1.6276 |
| Affectionate 2 | 3 | 225 | 0.7342 |
| Aggressive 2 | 3 | 225 | 0.7342 |
| Bashful 2 | 3 | 225 | 0.7342 |
| Boorish 2 | 3 | 225 | 0.7342 |
| Chivalrous 2 | 3 | 225 | 0.7342 |
| Corrupt 2 | 3 | 225 | 0.7342 |
| Devoted 2 | 3 | 225 | 0.7342 |
| Disingenuous 2 | 3 | 225 | 0.7342 |
| Engaging 2 | 3 | 225 | 0.7342 |
| Foul Mouthed 2 | 3 | 225 | 0.7342 |
| Intimidating 2 | 3 | 225 | 0.7342 |
| Lawful 2 | 3 | 225 | 0.7342 |
| Protective 2 | 3 | 225 | 0.7342 |
| Pugilistic 2 | 3 | 225 | 0.7342 |
| Shady 2 | 3 | 225 | 0.7342 |
| Sincere 2 | 3 | 225 | 0.7342 |
| Suave 2 | 3 | 225 | 0.7342 |
| Traitorous 2 | 3 | 225 | 0.7342 |
| Underhanded 2 | 3 | 225 | 0.7342 |
| Unfriendly 2 | 3 | 225 | 0.7342 |
| Bright 2 | 3 | 225 | 0.7342 |
| Devious 2 | 3 | 225 | 0.7342 |
| Alluring 2 | 3 | 225 | 0.7342 |
| Beguiling 2 | 3 | 225 | 0.7342 |
| Enticing 2 | 3 | 225 | 0.7342 |
| Fertile 2 | 3 | 225 | 0.7342 |
| Hardy 2 | 3 | 225 | 0.7342 |
| Vigorous 2 | 3 | 225 | 0.7342 |
| Devoted 3 | 4 | 75 | 0.6975 |
| Fanatical 3 | 4 | 75 | 0.6975 |
| Inspiring 3 | 4 | 75 | 0.6975 |
| Staunch 3 | 4 | 75 | 0.6975 |
| Cunning 3 | 4 | 75 | 0.6975 |
| Wise 3 | 4 | 75 | 0.6975 |
| Martial 3 | 4 | 75 | 0.6975 |
| Tough 3 | 4 | 75 | 0.6975 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Affectionate 3 | 4 | 75 | 0.2447 |
| Aggressive 3 | 4 | 75 | 0.2447 |
| Bashful 3 | 4 | 75 | 0.2447 |
| Boorish 3 | 4 | 75 | 0.2447 |
| Corrupt 3 | 4 | 75 | 0.2447 |
| Disingenuous 3 | 4 | 75 | 0.2447 |
| Foul Mouthed 3 | 4 | 75 | 0.2447 |
| Lawful 3 | 4 | 75 | 0.2447 |
| Pugilistic 3 | 4 | 75 | 0.2447 |
| Shady 3 | 4 | 75 | 0.2447 |
| Sincere 3 | 4 | 75 | 0.2447 |
| Underhanded 3 | 4 | 75 | 0.2447 |
| Unfriendly 3 | 4 | 75 | 0.2447 |
| Bright 3 | 4 | 75 | 0.2447 |
| Devious 3 | 4 | 75 | 0.2447 |
| Alluring 3 | 4 | 75 | 0.2447 |
| Beguiling 3 | 4 | 75 | 0.2447 |
| Fertile 3 | 4 | 75 | 0.2447 |
| Hardy 3 | 4 | 75 | 0.2447 |
| Fanatical 4 | 5 | 25 | 0.2325 |
| Staunch 4 | 5 | 25 | 0.2325 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Conqueror — Q1 Runt — PAID (39 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Devoted 3 | 4 | 75 | 5.7604 |
| Fanatical 3 | 4 | 75 | 5.7604 |
| Inspiring 3 | 4 | 75 | 5.7604 |
| Staunch 3 | 4 | 75 | 5.7604 |
| Cunning 3 | 4 | 75 | 5.7604 |
| Wise 3 | 4 | 75 | 5.7604 |
| Martial 3 | 4 | 75 | 5.7604 |
| Tough 3 | 4 | 75 | 5.7604 |
| Affectionate 3 | 4 | 75 | 2.2422 |
| Aggressive 3 | 4 | 75 | 2.2422 |
| Bashful 3 | 4 | 75 | 2.2422 |
| Boorish 3 | 4 | 75 | 2.2422 |
| Corrupt 3 | 4 | 75 | 2.2422 |
| Disingenuous 3 | 4 | 75 | 2.2422 |
| Foul Mouthed 3 | 4 | 75 | 2.2422 |
| Lawful 3 | 4 | 75 | 2.2422 |
| Pugilistic 3 | 4 | 75 | 2.2422 |
| Shady 3 | 4 | 75 | 2.2422 |
| Sincere 3 | 4 | 75 | 2.2422 |
| Underhanded 3 | 4 | 75 | 2.2422 |
| Unfriendly 3 | 4 | 75 | 2.2422 |
| Bright 3 | 4 | 75 | 2.2422 |
| Devious 3 | 4 | 75 | 2.2422 |
| Alluring 3 | 4 | 75 | 2.2422 |
| Beguiling 3 | 4 | 75 | 2.2422 |
| Fertile 3 | 4 | 75 | 2.2422 |
| Hardy 3 | 4 | 75 | 2.2422 |
| Fanatical 4 | 5 | 25 | 1.9201 |
| Staunch 4 | 5 | 25 | 1.9201 |
| Affectionate 4 | 5 | 25 | 0.7474 |
| Aggressive 4 | 5 | 25 | 0.7474 |
| Bashful 4 | 5 | 25 | 0.7474 |
| Boorish 4 | 5 | 25 | 0.7474 |
| Disingenuous 4 | 5 | 25 | 0.7474 |
| Foul Mouthed 4 | 5 | 25 | 0.7474 |
| Pugilistic 4 | 5 | 25 | 0.7474 |
| Underhanded 4 | 5 | 25 | 0.7474 |
| Unfriendly 4 | 5 | 25 | 0.7474 |
| Alluring 4 | 5 | 25 | 0.7474 |

### Conqueror — Q2 Normal — FREE (147 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 200 | 2.0938 |
| Inspiring 2 | 3 | 200 | 2.0938 |
| Staunch 2 | 3 | 200 | 2.0938 |
| Cunning 2 | 3 | 200 | 2.0938 |
| Wise 2 | 3 | 200 | 2.0938 |
| Martial 2 | 3 | 200 | 2.0938 |
| Tough 2 | 3 | 200 | 2.0938 |
| Chivalrous 3 | 4 | 125 | 1.3086 |
| Devoted 3 | 4 | 125 | 1.3086 |
| Fanatical | 2 | 125 | 1.3086 |
| Fanatical 3 | 4 | 125 | 1.3086 |
| Foolish | 2 | 125 | 1.3086 |
| Inspiring | 2 | 125 | 1.3086 |
| Inspiring 3 | 4 | 125 | 1.3086 |
| Nervous | 2 | 125 | 1.3086 |
| Pacifistic | 2 | 125 | 1.3086 |
| Staunch | 2 | 125 | 1.3086 |
| Staunch 3 | 4 | 125 | 1.3086 |
| Cunning | 2 | 125 | 1.3086 |
| Cunning 3 | 4 | 125 | 1.3086 |
| Irrational | 2 | 125 | 1.3086 |
| Scattered | 2 | 125 | 1.3086 |
| Squeamish | 2 | 125 | 1.3086 |
| Wise | 2 | 125 | 1.3086 |
| Wise 3 | 4 | 125 | 1.3086 |
| Feeble | 2 | 125 | 1.3086 |
| Glass Jawed | 2 | 125 | 1.3086 |
| Martial | 2 | 125 | 1.3086 |
| Martial 3 | 4 | 125 | 1.3086 |
| Sickly | 2 | 125 | 1.3086 |
| Tough | 2 | 125 | 1.3086 |
| Tough 3 | 4 | 125 | 1.3086 |
| Affectionate 2 | 3 | 200 | 0.6793 |
| Aggressive 2 | 3 | 200 | 0.6793 |
| Bashful 2 | 3 | 200 | 0.6793 |
| Boorish 2 | 3 | 200 | 0.6793 |
| Chivalrous 2 | 3 | 200 | 0.6793 |
| Corrupt 2 | 3 | 200 | 0.6793 |
| Devoted 2 | 3 | 200 | 0.6793 |
| Disingenuous 2 | 3 | 200 | 0.6793 |
| Engaging 2 | 3 | 200 | 0.6793 |
| Foul Mouthed 2 | 3 | 200 | 0.6793 |
| Intimidating 2 | 3 | 200 | 0.6793 |
| Lawful 2 | 3 | 200 | 0.6793 |
| Protective 2 | 3 | 200 | 0.6793 |
| Pugilistic 2 | 3 | 200 | 0.6793 |
| Shady 2 | 3 | 200 | 0.6793 |
| Sincere 2 | 3 | 200 | 0.6793 |
| Suave 2 | 3 | 200 | 0.6793 |
| Traitorous 2 | 3 | 200 | 0.6793 |
| Underhanded 2 | 3 | 200 | 0.6793 |
| Unfriendly 2 | 3 | 200 | 0.6793 |
| Bright 2 | 3 | 200 | 0.6793 |
| Devious 2 | 3 | 200 | 0.6793 |
| Alluring 2 | 3 | 200 | 0.6793 |
| Beguiling 2 | 3 | 200 | 0.6793 |
| Enticing 2 | 3 | 200 | 0.6793 |
| Fertile 2 | 3 | 200 | 0.6793 |
| Hardy 2 | 3 | 200 | 0.6793 |
| Vigorous 2 | 3 | 200 | 0.6793 |
| Well Endowed 2 | 3 | 200 | 0.6793 |
| Devoted 4 | 5 | 50 | 0.5235 |
| Fanatical 4 | 5 | 50 | 0.5235 |
| Staunch 4 | 5 | 50 | 0.5235 |
| Cunning 4 | 5 | 50 | 0.5235 |
| Tough 4 | 5 | 50 | 0.5235 |
| Affectionate | 2 | 125 | 0.4245 |
| Affectionate 3 | 4 | 125 | 0.4245 |
| Aggressive | 2 | 125 | 0.4245 |
| Aggressive 3 | 4 | 125 | 0.4245 |
| Bashful | 2 | 125 | 0.4245 |
| Bashful 3 | 4 | 125 | 0.4245 |
| Boorish | 2 | 125 | 0.4245 |
| Boorish 3 | 4 | 125 | 0.4245 |
| Charismatic | 2 | 125 | 0.4245 |
| Chivalrous | 2 | 125 | 0.4245 |
| Corrupt | 2 | 125 | 0.4245 |
| Corrupt 3 | 4 | 125 | 0.4245 |
| Devoted | 2 | 125 | 0.4245 |
| Disingenuous | 2 | 125 | 0.4245 |
| Disingenuous 3 | 4 | 125 | 0.4245 |
| Engaging | 2 | 125 | 0.4245 |
| Foul Mouthed | 2 | 125 | 0.4245 |
| Foul Mouthed 3 | 4 | 125 | 0.4245 |
| Greedy | 2 | 125 | 0.4245 |
| Intimidating | 2 | 125 | 0.4245 |
| Intimidating 3 | 4 | 125 | 0.4245 |
| Lawful | 2 | 125 | 0.4245 |
| Lawful 3 | 4 | 125 | 0.4245 |
| Likeable | 2 | 125 | 0.4245 |
| Melancholic | 2 | 125 | 0.4245 |
| Persuasive | 2 | 125 | 0.4245 |
| Protective | 2 | 125 | 0.4245 |
| Protective 3 | 4 | 125 | 0.4245 |
| Pugilistic | 2 | 125 | 0.4245 |
| Pugilistic 3 | 4 | 125 | 0.4245 |
| Shady | 2 | 125 | 0.4245 |
| Shady 3 | 4 | 125 | 0.4245 |
| Sincere | 2 | 125 | 0.4245 |
| Sincere 3 | 4 | 125 | 0.4245 |
| Suave | 2 | 125 | 0.4245 |
| Suave 3 | 4 | 125 | 0.4245 |
| Traitorous | 2 | 125 | 0.4245 |
| Traitorous 3 | 4 | 125 | 0.4245 |
| Underhanded | 2 | 125 | 0.4245 |
| Underhanded 3 | 4 | 125 | 0.4245 |
| Unfriendly | 2 | 125 | 0.4245 |
| Unfriendly 3 | 4 | 125 | 0.4245 |
| Unreliable | 2 | 125 | 0.4245 |
| Bright | 2 | 125 | 0.4245 |
| Bright 3 | 4 | 125 | 0.4245 |
| Devious | 2 | 125 | 0.4245 |
| Devious 3 | 4 | 125 | 0.4245 |
| Impressionable | 2 | 125 | 0.4245 |
| Naive | 2 | 125 | 0.4245 |
| Genophobic | 2 | 125 | 0.4245 |
| Alluring | 2 | 125 | 0.4245 |
| Alluring 3 | 4 | 125 | 0.4245 |
| Beguiling | 2 | 125 | 0.4245 |
| Beguiling 3 | 4 | 125 | 0.4245 |
| Enticing | 2 | 125 | 0.4245 |
| Fertile | 2 | 125 | 0.4245 |
| Fertile 3 | 4 | 125 | 0.4245 |
| Hardy | 2 | 125 | 0.4245 |
| Hardy 3 | 4 | 125 | 0.4245 |
| Hemophilic | 2 | 125 | 0.4245 |
| Repulsive | 2 | 125 | 0.4245 |
| Unsightly | 2 | 125 | 0.4245 |
| Vigorous | 2 | 125 | 0.4245 |
| Vigorous 3 | 4 | 125 | 0.4245 |
| Well Endowed | 2 | 125 | 0.4245 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Conqueror — Q2 Normal — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 125 | 4.5422 |
| Devoted 3 | 4 | 125 | 4.5422 |
| Fanatical 3 | 4 | 125 | 4.5422 |
| Inspiring 3 | 4 | 125 | 4.5422 |
| Staunch 3 | 4 | 125 | 4.5422 |
| Cunning 3 | 4 | 125 | 4.5422 |
| Wise 3 | 4 | 125 | 4.5422 |
| Martial 3 | 4 | 125 | 4.5422 |
| Tough 3 | 4 | 125 | 4.5422 |
| Devoted 4 | 5 | 50 | 1.8169 |
| Fanatical 4 | 5 | 50 | 1.8169 |
| Staunch 4 | 5 | 50 | 1.8169 |
| Cunning 4 | 5 | 50 | 1.8169 |
| Tough 4 | 5 | 50 | 1.8169 |
| Affectionate 3 | 4 | 125 | 1.6459 |
| Aggressive 3 | 4 | 125 | 1.6459 |
| Bashful 3 | 4 | 125 | 1.6459 |
| Boorish 3 | 4 | 125 | 1.6459 |
| Corrupt 3 | 4 | 125 | 1.6459 |
| Disingenuous 3 | 4 | 125 | 1.6459 |
| Foul Mouthed 3 | 4 | 125 | 1.6459 |
| Intimidating 3 | 4 | 125 | 1.6459 |
| Lawful 3 | 4 | 125 | 1.6459 |
| Protective 3 | 4 | 125 | 1.6459 |
| Pugilistic 3 | 4 | 125 | 1.6459 |
| Shady 3 | 4 | 125 | 1.6459 |
| Sincere 3 | 4 | 125 | 1.6459 |
| Suave 3 | 4 | 125 | 1.6459 |
| Traitorous 3 | 4 | 125 | 1.6459 |
| Underhanded 3 | 4 | 125 | 1.6459 |
| Unfriendly 3 | 4 | 125 | 1.6459 |
| Bright 3 | 4 | 125 | 1.6459 |
| Devious 3 | 4 | 125 | 1.6459 |
| Alluring 3 | 4 | 125 | 1.6459 |
| Beguiling 3 | 4 | 125 | 1.6459 |
| Fertile 3 | 4 | 125 | 1.6459 |
| Hardy 3 | 4 | 125 | 1.6459 |
| Vigorous 3 | 4 | 125 | 1.6459 |
| Affectionate 4 | 5 | 50 | 0.6584 |
| Aggressive 4 | 5 | 50 | 0.6584 |
| Bashful 4 | 5 | 50 | 0.6584 |
| Boorish 4 | 5 | 50 | 0.6584 |
| Disingenuous 4 | 5 | 50 | 0.6584 |
| Foul Mouthed 4 | 5 | 50 | 0.6584 |
| Pugilistic 4 | 5 | 50 | 0.6584 |
| Sincere 4 | 5 | 50 | 0.6584 |
| Underhanded 4 | 5 | 50 | 0.6584 |
| Unfriendly 4 | 5 | 50 | 0.6584 |
| Bright 4 | 5 | 50 | 0.6584 |
| Devious 4 | 5 | 50 | 0.6584 |
| Alluring 4 | 5 | 50 | 0.6584 |
| Beguiling 4 | 5 | 50 | 0.6584 |
| Fertile 4 | 5 | 50 | 0.6584 |
| Hardy 4 | 5 | 50 | 0.6584 |

### Conqueror — Q3 Impressive — FREE (146 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 175 | 1.9227 |
| Inspiring 2 | 3 | 175 | 1.9227 |
| Staunch 2 | 3 | 175 | 1.9227 |
| Cunning 2 | 3 | 175 | 1.9227 |
| Wise 2 | 3 | 175 | 1.9227 |
| Martial 2 | 3 | 175 | 1.9227 |
| Tough 2 | 3 | 175 | 1.9227 |
| Chivalrous 3 | 4 | 150 | 1.6480 |
| Devoted 3 | 4 | 150 | 1.6480 |
| Fanatical 3 | 4 | 150 | 1.6480 |
| Inspiring 3 | 4 | 150 | 1.6480 |
| Staunch 3 | 4 | 150 | 1.6480 |
| Cunning 3 | 4 | 150 | 1.6480 |
| Wise 3 | 4 | 150 | 1.6480 |
| Martial 3 | 4 | 150 | 1.6480 |
| Tough 3 | 4 | 150 | 1.6480 |
| Fanatical | 2 | 100 | 1.0987 |
| Foolish | 2 | 100 | 1.0987 |
| Inspiring | 2 | 100 | 1.0987 |
| Nervous | 2 | 100 | 1.0987 |
| Pacifistic | 2 | 100 | 1.0987 |
| Staunch | 2 | 100 | 1.0987 |
| Cunning | 2 | 100 | 1.0987 |
| Irrational | 2 | 100 | 1.0987 |
| Scattered | 2 | 100 | 1.0987 |
| Squeamish | 2 | 100 | 1.0987 |
| Wise | 2 | 100 | 1.0987 |
| Feeble | 2 | 100 | 1.0987 |
| Glass Jawed | 2 | 100 | 1.0987 |
| Martial | 2 | 100 | 1.0987 |
| Sickly | 2 | 100 | 1.0987 |
| Tough | 2 | 100 | 1.0987 |
| Devoted 4 | 5 | 75 | 0.8240 |
| Fanatical 4 | 5 | 75 | 0.8240 |
| Staunch 4 | 5 | 75 | 0.8240 |
| Cunning 4 | 5 | 75 | 0.8240 |
| Tough 4 | 5 | 75 | 0.8240 |
| Affectionate 2 | 3 | 175 | 0.6308 |
| Aggressive 2 | 3 | 175 | 0.6308 |
| Bashful 2 | 3 | 175 | 0.6308 |
| Boorish 2 | 3 | 175 | 0.6308 |
| Chivalrous 2 | 3 | 175 | 0.6308 |
| Corrupt 2 | 3 | 175 | 0.6308 |
| Devoted 2 | 3 | 175 | 0.6308 |
| Disingenuous 2 | 3 | 175 | 0.6308 |
| Engaging 2 | 3 | 175 | 0.6308 |
| Foul Mouthed 2 | 3 | 175 | 0.6308 |
| Intimidating 2 | 3 | 175 | 0.6308 |
| Lawful 2 | 3 | 175 | 0.6308 |
| Protective 2 | 3 | 175 | 0.6308 |
| Pugilistic 2 | 3 | 175 | 0.6308 |
| Shady 2 | 3 | 175 | 0.6308 |
| Sincere 2 | 3 | 175 | 0.6308 |
| Suave 2 | 3 | 175 | 0.6308 |
| Traitorous 2 | 3 | 175 | 0.6308 |
| Underhanded 2 | 3 | 175 | 0.6308 |
| Unfriendly 2 | 3 | 175 | 0.6308 |
| Bright 2 | 3 | 175 | 0.6308 |
| Devious 2 | 3 | 175 | 0.6308 |
| Alluring 2 | 3 | 175 | 0.6308 |
| Beguiling 2 | 3 | 175 | 0.6308 |
| Enticing 2 | 3 | 175 | 0.6308 |
| Fertile 2 | 3 | 175 | 0.6308 |
| Hardy 2 | 3 | 175 | 0.6308 |
| Vigorous 2 | 3 | 175 | 0.6308 |
| Well Endowed 2 | 3 | 175 | 0.6308 |
| Affectionate 3 | 4 | 150 | 0.5407 |
| Aggressive 3 | 4 | 150 | 0.5407 |
| Bashful 3 | 4 | 150 | 0.5407 |
| Boorish 3 | 4 | 150 | 0.5407 |
| Corrupt 3 | 4 | 150 | 0.5407 |
| Disingenuous 3 | 4 | 150 | 0.5407 |
| Foul Mouthed 3 | 4 | 150 | 0.5407 |
| Intimidating 3 | 4 | 150 | 0.5407 |
| Lawful 3 | 4 | 150 | 0.5407 |
| Protective 3 | 4 | 150 | 0.5407 |
| Pugilistic 3 | 4 | 150 | 0.5407 |
| Shady 3 | 4 | 150 | 0.5407 |
| Sincere 3 | 4 | 150 | 0.5407 |
| Suave 3 | 4 | 150 | 0.5407 |
| Traitorous 3 | 4 | 150 | 0.5407 |
| Underhanded 3 | 4 | 150 | 0.5407 |
| Unfriendly 3 | 4 | 150 | 0.5407 |
| Bright 3 | 4 | 150 | 0.5407 |
| Devious 3 | 4 | 150 | 0.5407 |
| Alluring 3 | 4 | 150 | 0.5407 |
| Beguiling 3 | 4 | 150 | 0.5407 |
| Fertile 3 | 4 | 150 | 0.5407 |
| Hardy 3 | 4 | 150 | 0.5407 |
| Vigorous 3 | 4 | 150 | 0.5407 |
| Affectionate | 2 | 100 | 0.3604 |
| Aggressive | 2 | 100 | 0.3604 |
| Bashful | 2 | 100 | 0.3604 |
| Boorish | 2 | 100 | 0.3604 |
| Charismatic | 2 | 100 | 0.3604 |
| Chivalrous | 2 | 100 | 0.3604 |
| Corrupt | 2 | 100 | 0.3604 |
| Devoted | 2 | 100 | 0.3604 |
| Disingenuous | 2 | 100 | 0.3604 |
| Engaging | 2 | 100 | 0.3604 |
| Foul Mouthed | 2 | 100 | 0.3604 |
| Greedy | 2 | 100 | 0.3604 |
| Intimidating | 2 | 100 | 0.3604 |
| Lawful | 2 | 100 | 0.3604 |
| Likeable | 2 | 100 | 0.3604 |
| Melancholic | 2 | 100 | 0.3604 |
| Persuasive | 2 | 100 | 0.3604 |
| Protective | 2 | 100 | 0.3604 |
| Pugilistic | 2 | 100 | 0.3604 |
| Shady | 2 | 100 | 0.3604 |
| Sincere | 2 | 100 | 0.3604 |
| Suave | 2 | 100 | 0.3604 |
| Traitorous | 2 | 100 | 0.3604 |
| Underhanded | 2 | 100 | 0.3604 |
| Unfriendly | 2 | 100 | 0.3604 |
| Unreliable | 2 | 100 | 0.3604 |
| Bright | 2 | 100 | 0.3604 |
| Devious | 2 | 100 | 0.3604 |
| Impressionable | 2 | 100 | 0.3604 |
| Naive | 2 | 100 | 0.3604 |
| Alluring | 2 | 100 | 0.3604 |
| Beguiling | 2 | 100 | 0.3604 |
| Enticing | 2 | 100 | 0.3604 |
| Fertile | 2 | 100 | 0.3604 |
| Hardy | 2 | 100 | 0.3604 |
| Hemophilic | 2 | 100 | 0.3604 |
| Repulsive | 2 | 100 | 0.3604 |
| Unsightly | 2 | 100 | 0.3604 |
| Vigorous | 2 | 100 | 0.3604 |
| Well Endowed | 2 | 100 | 0.3604 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Conqueror — Q3 Impressive — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 150 | 4.3453 |
| Devoted 3 | 4 | 150 | 4.3453 |
| Fanatical 3 | 4 | 150 | 4.3453 |
| Inspiring 3 | 4 | 150 | 4.3453 |
| Staunch 3 | 4 | 150 | 4.3453 |
| Cunning 3 | 4 | 150 | 4.3453 |
| Wise 3 | 4 | 150 | 4.3453 |
| Martial 3 | 4 | 150 | 4.3453 |
| Tough 3 | 4 | 150 | 4.3453 |
| Devoted 4 | 5 | 75 | 2.1727 |
| Fanatical 4 | 5 | 75 | 2.1727 |
| Staunch 4 | 5 | 75 | 2.1727 |
| Cunning 4 | 5 | 75 | 2.1727 |
| Tough 4 | 5 | 75 | 2.1727 |
| Affectionate 3 | 4 | 150 | 1.5634 |
| Aggressive 3 | 4 | 150 | 1.5634 |
| Bashful 3 | 4 | 150 | 1.5634 |
| Boorish 3 | 4 | 150 | 1.5634 |
| Corrupt 3 | 4 | 150 | 1.5634 |
| Disingenuous 3 | 4 | 150 | 1.5634 |
| Foul Mouthed 3 | 4 | 150 | 1.5634 |
| Intimidating 3 | 4 | 150 | 1.5634 |
| Lawful 3 | 4 | 150 | 1.5634 |
| Protective 3 | 4 | 150 | 1.5634 |
| Pugilistic 3 | 4 | 150 | 1.5634 |
| Shady 3 | 4 | 150 | 1.5634 |
| Sincere 3 | 4 | 150 | 1.5634 |
| Suave 3 | 4 | 150 | 1.5634 |
| Traitorous 3 | 4 | 150 | 1.5634 |
| Underhanded 3 | 4 | 150 | 1.5634 |
| Unfriendly 3 | 4 | 150 | 1.5634 |
| Bright 3 | 4 | 150 | 1.5634 |
| Devious 3 | 4 | 150 | 1.5634 |
| Alluring 3 | 4 | 150 | 1.5634 |
| Beguiling 3 | 4 | 150 | 1.5634 |
| Fertile 3 | 4 | 150 | 1.5634 |
| Hardy 3 | 4 | 150 | 1.5634 |
| Vigorous 3 | 4 | 150 | 1.5634 |
| Affectionate 4 | 5 | 75 | 0.7817 |
| Aggressive 4 | 5 | 75 | 0.7817 |
| Bashful 4 | 5 | 75 | 0.7817 |
| Boorish 4 | 5 | 75 | 0.7817 |
| Disingenuous 4 | 5 | 75 | 0.7817 |
| Foul Mouthed 4 | 5 | 75 | 0.7817 |
| Pugilistic 4 | 5 | 75 | 0.7817 |
| Sincere 4 | 5 | 75 | 0.7817 |
| Underhanded 4 | 5 | 75 | 0.7817 |
| Unfriendly 4 | 5 | 75 | 0.7817 |
| Bright 4 | 5 | 75 | 0.7817 |
| Devious 4 | 5 | 75 | 0.7817 |
| Alluring 4 | 5 | 75 | 0.7817 |
| Beguiling 4 | 5 | 75 | 0.7817 |
| Fertile 4 | 5 | 75 | 0.7817 |
| Hardy 4 | 5 | 75 | 0.7817 |

### Conqueror — Q4 Exceptional — FREE (157 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 1.8813 |
| Devoted 3 | 4 | 175 | 1.8813 |
| Fanatical 3 | 4 | 175 | 1.8813 |
| Inspiring 3 | 4 | 175 | 1.8813 |
| Staunch 3 | 4 | 175 | 1.8813 |
| Cunning 3 | 4 | 175 | 1.8813 |
| Wise 3 | 4 | 175 | 1.8813 |
| Martial 3 | 4 | 175 | 1.8813 |
| Tough 3 | 4 | 175 | 1.8813 |
| Fanatical 2 | 3 | 150 | 1.6126 |
| Inspiring 2 | 3 | 150 | 1.6126 |
| Staunch 2 | 3 | 150 | 1.6126 |
| Cunning 2 | 3 | 150 | 1.6126 |
| Wise 2 | 3 | 150 | 1.6126 |
| Martial 2 | 3 | 150 | 1.6126 |
| Tough 2 | 3 | 150 | 1.6126 |
| Chivalrous 4 | 5 | 100 | 1.0750 |
| Devoted 4 | 5 | 100 | 1.0750 |
| Fanatical 4 | 5 | 100 | 1.0750 |
| Inspiring 4 | 5 | 100 | 1.0750 |
| Staunch 4 | 5 | 100 | 1.0750 |
| Cunning 4 | 5 | 100 | 1.0750 |
| Wise 4 | 5 | 100 | 1.0750 |
| Martial 4 | 5 | 100 | 1.0750 |
| Tough 4 | 5 | 100 | 1.0750 |
| Fanatical | 2 | 75 | 0.8063 |
| Foolish | 2 | 75 | 0.8063 |
| Inspiring | 2 | 75 | 0.8063 |
| Nervous | 2 | 75 | 0.8063 |
| Staunch | 2 | 75 | 0.8063 |
| Cunning | 2 | 75 | 0.8063 |
| Irrational | 2 | 75 | 0.8063 |
| Scattered | 2 | 75 | 0.8063 |
| Squeamish | 2 | 75 | 0.8063 |
| Wise | 2 | 75 | 0.8063 |
| Feeble | 2 | 75 | 0.8063 |
| Glass Jawed | 2 | 75 | 0.8063 |
| Martial | 2 | 75 | 0.8063 |
| Sickly | 2 | 75 | 0.8063 |
| Tough | 2 | 75 | 0.8063 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5320 |
| Aggressive 2 | 3 | 150 | 0.5320 |
| Bashful 2 | 3 | 150 | 0.5320 |
| Boorish 2 | 3 | 150 | 0.5320 |
| Chivalrous 2 | 3 | 150 | 0.5320 |
| Corrupt 2 | 3 | 150 | 0.5320 |
| Devoted 2 | 3 | 150 | 0.5320 |
| Disingenuous 2 | 3 | 150 | 0.5320 |
| Engaging 2 | 3 | 150 | 0.5320 |
| Foul Mouthed 2 | 3 | 150 | 0.5320 |
| Intimidating 2 | 3 | 150 | 0.5320 |
| Lawful 2 | 3 | 150 | 0.5320 |
| Protective 2 | 3 | 150 | 0.5320 |
| Pugilistic 2 | 3 | 150 | 0.5320 |
| Shady 2 | 3 | 150 | 0.5320 |
| Sincere 2 | 3 | 150 | 0.5320 |
| Suave 2 | 3 | 150 | 0.5320 |
| Traitorous 2 | 3 | 150 | 0.5320 |
| Underhanded 2 | 3 | 150 | 0.5320 |
| Unfriendly 2 | 3 | 150 | 0.5320 |
| Bright 2 | 3 | 150 | 0.5320 |
| Devious 2 | 3 | 150 | 0.5320 |
| Alluring 2 | 3 | 150 | 0.5320 |
| Beguiling 2 | 3 | 150 | 0.5320 |
| Enticing 2 | 3 | 150 | 0.5320 |
| Fertile 2 | 3 | 150 | 0.5320 |
| Hardy 2 | 3 | 150 | 0.5320 |
| Vigorous 2 | 3 | 150 | 0.5320 |
| Well Endowed 2 | 3 | 150 | 0.5320 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Conqueror — Q4 Exceptional — PAID (66 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.5339 |
| Devoted 3 | 4 | 175 | 3.5339 |
| Fanatical 3 | 4 | 175 | 3.5339 |
| Inspiring 3 | 4 | 175 | 3.5339 |
| Staunch 3 | 4 | 175 | 3.5339 |
| Cunning 3 | 4 | 175 | 3.5339 |
| Wise 3 | 4 | 175 | 3.5339 |
| Martial 3 | 4 | 175 | 3.5339 |
| Tough 3 | 4 | 175 | 3.5339 |
| Chivalrous 4 | 5 | 100 | 2.0194 |
| Devoted 4 | 5 | 100 | 2.0194 |
| Fanatical 4 | 5 | 100 | 2.0194 |
| Inspiring 4 | 5 | 100 | 2.0194 |
| Staunch 4 | 5 | 100 | 2.0194 |
| Cunning 4 | 5 | 100 | 2.0194 |
| Wise 4 | 5 | 100 | 2.0194 |
| Martial 4 | 5 | 100 | 2.0194 |
| Tough 4 | 5 | 100 | 2.0194 |
| Affectionate 3 | 4 | 175 | 1.2968 |
| Aggressive 3 | 4 | 175 | 1.2968 |
| Bashful 3 | 4 | 175 | 1.2968 |
| Boorish 3 | 4 | 175 | 1.2968 |
| Corrupt 3 | 4 | 175 | 1.2968 |
| Disingenuous 3 | 4 | 175 | 1.2968 |
| Foul Mouthed 3 | 4 | 175 | 1.2968 |
| Intimidating 3 | 4 | 175 | 1.2968 |
| Lawful 3 | 4 | 175 | 1.2968 |
| Protective 3 | 4 | 175 | 1.2968 |
| Pugilistic 3 | 4 | 175 | 1.2968 |
| Shady 3 | 4 | 175 | 1.2968 |
| Sincere 3 | 4 | 175 | 1.2968 |
| Suave 3 | 4 | 175 | 1.2968 |
| Traitorous 3 | 4 | 175 | 1.2968 |
| Underhanded 3 | 4 | 175 | 1.2968 |
| Unfriendly 3 | 4 | 175 | 1.2968 |
| Bright 3 | 4 | 175 | 1.2968 |
| Devious 3 | 4 | 175 | 1.2968 |
| Alluring 3 | 4 | 175 | 1.2968 |
| Beguiling 3 | 4 | 175 | 1.2968 |
| Enticing 3 | 4 | 175 | 1.2968 |
| Fertile 3 | 4 | 175 | 1.2968 |
| Hardy 3 | 4 | 175 | 1.2968 |
| Vigorous 3 | 4 | 175 | 1.2968 |
| Well Endowed 3 | 4 | 175 | 1.2968 |
| Affectionate 4 | 5 | 100 | 0.7410 |
| Aggressive 4 | 5 | 100 | 0.7410 |
| Bashful 4 | 5 | 100 | 0.7410 |
| Boorish 4 | 5 | 100 | 0.7410 |
| Disingenuous 4 | 5 | 100 | 0.7410 |
| Foul Mouthed 4 | 5 | 100 | 0.7410 |
| Intimidating 4 | 5 | 100 | 0.7410 |
| Lawful 4 | 5 | 100 | 0.7410 |
| Pugilistic 4 | 5 | 100 | 0.7410 |
| Shady 4 | 5 | 100 | 0.7410 |
| Sincere 4 | 5 | 100 | 0.7410 |
| Suave 4 | 5 | 100 | 0.7410 |
| Underhanded 4 | 5 | 100 | 0.7410 |
| Unfriendly 4 | 5 | 100 | 0.7410 |
| Bright 4 | 5 | 100 | 0.7410 |
| Devious 4 | 5 | 100 | 0.7410 |
| Alluring 4 | 5 | 100 | 0.7410 |
| Beguiling 4 | 5 | 100 | 0.7410 |
| Fertile 4 | 5 | 100 | 0.7410 |
| Hardy 4 | 5 | 100 | 0.7410 |
| Vigorous 4 | 5 | 100 | 0.7410 |
| Well Endowed 4 | 5 | 100 | 0.7410 |

### Conqueror — Q5 Legendary — FREE (100 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 2.2430 |
| Devoted 3 | 4 | 175 | 2.2430 |
| Fanatical 3 | 4 | 175 | 2.2430 |
| Inspiring 3 | 4 | 175 | 2.2430 |
| Staunch 3 | 4 | 175 | 2.2430 |
| Cunning 3 | 4 | 175 | 2.2430 |
| Wise 3 | 4 | 175 | 2.2430 |
| Martial 3 | 4 | 175 | 2.2430 |
| Tough 3 | 4 | 175 | 2.2430 |
| Inspiring 2 | 3 | 150 | 1.9226 |
| Staunch 2 | 3 | 150 | 1.9226 |
| Cunning 2 | 3 | 150 | 1.9226 |
| Wise 2 | 3 | 150 | 1.9226 |
| Martial 2 | 3 | 150 | 1.9226 |
| Tough 2 | 3 | 150 | 1.9226 |
| Chivalrous 4 | 5 | 125 | 1.6022 |
| Devoted 4 | 5 | 125 | 1.6022 |
| Fanatical 4 | 5 | 125 | 1.6022 |
| Inspiring 4 | 5 | 125 | 1.6022 |
| Staunch 4 | 5 | 125 | 1.6022 |
| Cunning 4 | 5 | 125 | 1.6022 |
| Wise 4 | 5 | 125 | 1.6022 |
| Martial 4 | 5 | 125 | 1.6022 |
| Tough 4 | 5 | 125 | 1.6022 |
| Affectionate 3 | 4 | 175 | 1.0772 |
| Intimidating 3 | 4 | 175 | 1.0772 |
| Sincere 3 | 4 | 175 | 1.0772 |
| Suave 3 | 4 | 175 | 1.0772 |
| Traitorous 3 | 4 | 175 | 1.0772 |
| Underhanded 3 | 4 | 175 | 1.0772 |
| Bright 3 | 4 | 175 | 1.0772 |
| Alluring 3 | 4 | 175 | 1.0772 |
| Beguiling 3 | 4 | 175 | 1.0772 |
| Enticing 3 | 4 | 175 | 1.0772 |
| Fertile 3 | 4 | 175 | 1.0772 |
| Hardy 3 | 4 | 175 | 1.0772 |
| Vigorous 3 | 4 | 175 | 1.0772 |
| Well Endowed 3 | 4 | 175 | 1.0772 |
| Affectionate 2 | 3 | 150 | 0.9233 |
| Aggressive 2 | 3 | 150 | 0.9233 |
| Chivalrous 2 | 3 | 150 | 0.9233 |
| Devoted 2 | 3 | 150 | 0.9233 |
| Engaging 2 | 3 | 150 | 0.9233 |
| Intimidating 2 | 3 | 150 | 0.9233 |
| Lawful 2 | 3 | 150 | 0.9233 |
| Sincere 2 | 3 | 150 | 0.9233 |
| Suave 2 | 3 | 150 | 0.9233 |
| Traitorous 2 | 3 | 150 | 0.9233 |
| Underhanded 2 | 3 | 150 | 0.9233 |
| Bright 2 | 3 | 150 | 0.9233 |
| Alluring 2 | 3 | 150 | 0.9233 |
| Beguiling 2 | 3 | 150 | 0.9233 |
| Enticing 2 | 3 | 150 | 0.9233 |
| Fertile 2 | 3 | 150 | 0.9233 |
| Hardy 2 | 3 | 150 | 0.9233 |
| Vigorous 2 | 3 | 150 | 0.9233 |
| Well Endowed 2 | 3 | 150 | 0.9233 |
| Affectionate 4 | 5 | 125 | 0.7694 |
| Intimidating 4 | 5 | 125 | 0.7694 |
| Sincere 4 | 5 | 125 | 0.7694 |
| Suave 4 | 5 | 125 | 0.7694 |
| Underhanded 4 | 5 | 125 | 0.7694 |
| Bright 4 | 5 | 125 | 0.7694 |
| Devious 4 | 5 | 125 | 0.7694 |
| Alluring 4 | 5 | 125 | 0.7694 |
| Beguiling 4 | 5 | 125 | 0.7694 |
| Fertile 4 | 5 | 125 | 0.7694 |
| Hardy 4 | 5 | 125 | 0.7694 |
| Vigorous 4 | 5 | 125 | 0.7694 |
| Well Endowed 4 | 5 | 125 | 0.7694 |
| Inspiring | 2 | 50 | 0.6409 |
| Staunch | 2 | 50 | 0.6409 |
| Cunning | 2 | 50 | 0.6409 |
| Wise | 2 | 50 | 0.6409 |
| Martial | 2 | 50 | 0.6409 |
| Tough | 2 | 50 | 0.6409 |
| Affectionate | 2 | 50 | 0.3078 |
| Aggressive | 2 | 50 | 0.3078 |
| Charismatic | 2 | 50 | 0.3078 |
| Chivalrous | 2 | 50 | 0.3078 |
| Devoted | 2 | 50 | 0.3078 |
| Engaging | 2 | 50 | 0.3078 |
| Greedy | 2 | 50 | 0.3078 |
| Intimidating | 2 | 50 | 0.3078 |
| Lawful | 2 | 50 | 0.3078 |
| Likeable | 2 | 50 | 0.3078 |
| Persuasive | 2 | 50 | 0.3078 |
| Protective | 2 | 50 | 0.3078 |
| Sincere | 2 | 50 | 0.3078 |
| Suave | 2 | 50 | 0.3078 |
| Traitorous | 2 | 50 | 0.3078 |
| Underhanded | 2 | 50 | 0.3078 |
| Bright | 2 | 50 | 0.3078 |
| Alluring | 2 | 50 | 0.3078 |
| Beguiling | 2 | 50 | 0.3078 |
| Enticing | 2 | 50 | 0.3078 |
| Fertile | 2 | 50 | 0.3078 |
| Hardy | 2 | 50 | 0.3078 |
| Vigorous | 2 | 50 | 0.3078 |
| Well Endowed | 2 | 50 | 0.3078 |

### Conqueror — Q5 Legendary — PAID (45 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.2395 |
| Devoted 3 | 4 | 175 | 3.2395 |
| Fanatical 3 | 4 | 175 | 3.2395 |
| Inspiring 3 | 4 | 175 | 3.2395 |
| Staunch 3 | 4 | 175 | 3.2395 |
| Cunning 3 | 4 | 175 | 3.2395 |
| Wise 3 | 4 | 175 | 3.2395 |
| Martial 3 | 4 | 175 | 3.2395 |
| Tough 3 | 4 | 175 | 3.2395 |
| Chivalrous 4 | 5 | 125 | 2.3140 |
| Devoted 4 | 5 | 125 | 2.3140 |
| Fanatical 4 | 5 | 125 | 2.3140 |
| Inspiring 4 | 5 | 125 | 2.3140 |
| Staunch 4 | 5 | 125 | 2.3140 |
| Cunning 4 | 5 | 125 | 2.3140 |
| Wise 4 | 5 | 125 | 2.3140 |
| Martial 4 | 5 | 125 | 2.3140 |
| Tough 4 | 5 | 125 | 2.3140 |
| Affectionate 3 | 4 | 175 | 2.1480 |
| Intimidating 3 | 4 | 175 | 2.1480 |
| Sincere 3 | 4 | 175 | 2.1480 |
| Suave 3 | 4 | 175 | 2.1480 |
| Traitorous 3 | 4 | 175 | 2.1480 |
| Underhanded 3 | 4 | 175 | 2.1480 |
| Bright 3 | 4 | 175 | 2.1480 |
| Alluring 3 | 4 | 175 | 2.1480 |
| Beguiling 3 | 4 | 175 | 2.1480 |
| Enticing 3 | 4 | 175 | 2.1480 |
| Fertile 3 | 4 | 175 | 2.1480 |
| Hardy 3 | 4 | 175 | 2.1480 |
| Vigorous 3 | 4 | 175 | 2.1480 |
| Well Endowed 3 | 4 | 175 | 2.1480 |
| Affectionate 4 | 5 | 125 | 1.5343 |
| Intimidating 4 | 5 | 125 | 1.5343 |
| Sincere 4 | 5 | 125 | 1.5343 |
| Suave 4 | 5 | 125 | 1.5343 |
| Underhanded 4 | 5 | 125 | 1.5343 |
| Bright 4 | 5 | 125 | 1.5343 |
| Devious 4 | 5 | 125 | 1.5343 |
| Alluring 4 | 5 | 125 | 1.5343 |
| Beguiling 4 | 5 | 125 | 1.5343 |
| Fertile 4 | 5 | 125 | 1.5343 |
| Hardy 4 | 5 | 125 | 1.5343 |
| Vigorous 4 | 5 | 125 | 1.5343 |
| Well Endowed 4 | 5 | 125 | 1.5343 |

### Conqueror — Q6 Mythical — FREE (102 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 2.4685 |
| Devoted 3 | 4 | 200 | 2.4685 |
| Fanatical 3 | 4 | 200 | 2.4685 |
| Inspiring 3 | 4 | 200 | 2.4685 |
| Staunch 3 | 4 | 200 | 2.4685 |
| Cunning 3 | 4 | 200 | 2.4685 |
| Wise 3 | 4 | 200 | 2.4685 |
| Martial 3 | 4 | 200 | 2.4685 |
| Tough 3 | 4 | 200 | 2.4685 |
| Chivalrous 4 | 5 | 150 | 1.8514 |
| Devoted 4 | 5 | 150 | 1.8514 |
| Fanatical 4 | 5 | 150 | 1.8514 |
| Inspiring 4 | 5 | 150 | 1.8514 |
| Staunch 4 | 5 | 150 | 1.8514 |
| Cunning 4 | 5 | 150 | 1.8514 |
| Wise 4 | 5 | 150 | 1.8514 |
| Martial 4 | 5 | 150 | 1.8514 |
| Tough 4 | 5 | 150 | 1.8514 |
| Inspiring 2 | 3 | 125 | 1.5428 |
| Staunch 2 | 3 | 125 | 1.5428 |
| Cunning 2 | 3 | 125 | 1.5428 |
| Wise 2 | 3 | 125 | 1.5428 |
| Martial 2 | 3 | 125 | 1.5428 |
| Tough 2 | 3 | 125 | 1.5428 |
| Affectionate 3 | 4 | 200 | 1.2464 |
| Intimidating 3 | 4 | 200 | 1.2464 |
| Sincere 3 | 4 | 200 | 1.2464 |
| Suave 3 | 4 | 200 | 1.2464 |
| Traitorous 3 | 4 | 200 | 1.2464 |
| Underhanded 3 | 4 | 200 | 1.2464 |
| Bright 3 | 4 | 200 | 1.2464 |
| Alluring 3 | 4 | 200 | 1.2464 |
| Beguiling 3 | 4 | 200 | 1.2464 |
| Enticing 3 | 4 | 200 | 1.2464 |
| Fertile 3 | 4 | 200 | 1.2464 |
| Hardy 3 | 4 | 200 | 1.2464 |
| Vigorous 3 | 4 | 200 | 1.2464 |
| Well Endowed 3 | 4 | 200 | 1.2464 |
| Affectionate 4 | 5 | 150 | 0.9348 |
| Intimidating 4 | 5 | 150 | 0.9348 |
| Sincere 4 | 5 | 150 | 0.9348 |
| Suave 4 | 5 | 150 | 0.9348 |
| Traitorous 4 | 5 | 150 | 0.9348 |
| Underhanded 4 | 5 | 150 | 0.9348 |
| Bright 4 | 5 | 150 | 0.9348 |
| Devious 4 | 5 | 150 | 0.9348 |
| Alluring 4 | 5 | 150 | 0.9348 |
| Beguiling 4 | 5 | 150 | 0.9348 |
| Enticing 4 | 5 | 150 | 0.9348 |
| Fertile 4 | 5 | 150 | 0.9348 |
| Hardy 4 | 5 | 150 | 0.9348 |
| Vigorous 4 | 5 | 150 | 0.9348 |
| Well Endowed 4 | 5 | 150 | 0.9348 |
| Affectionate 2 | 3 | 125 | 0.7790 |
| Aggressive 2 | 3 | 125 | 0.7790 |
| Chivalrous 2 | 3 | 125 | 0.7790 |
| Devoted 2 | 3 | 125 | 0.7790 |
| Engaging 2 | 3 | 125 | 0.7790 |
| Intimidating 2 | 3 | 125 | 0.7790 |
| Lawful 2 | 3 | 125 | 0.7790 |
| Sincere 2 | 3 | 125 | 0.7790 |
| Suave 2 | 3 | 125 | 0.7790 |
| Traitorous 2 | 3 | 125 | 0.7790 |
| Underhanded 2 | 3 | 125 | 0.7790 |
| Bright 2 | 3 | 125 | 0.7790 |
| Alluring 2 | 3 | 125 | 0.7790 |
| Beguiling 2 | 3 | 125 | 0.7790 |
| Enticing 2 | 3 | 125 | 0.7790 |
| Fertile 2 | 3 | 125 | 0.7790 |
| Hardy 2 | 3 | 125 | 0.7790 |
| Vigorous 2 | 3 | 125 | 0.7790 |
| Well Endowed 2 | 3 | 125 | 0.7790 |
| Inspiring | 2 | 25 | 0.3086 |
| Staunch | 2 | 25 | 0.3086 |
| Cunning | 2 | 25 | 0.3086 |
| Wise | 2 | 25 | 0.3086 |
| Martial | 2 | 25 | 0.3086 |
| Tough | 2 | 25 | 0.3086 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Conqueror — Q6 Mythical — PAID (47 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 3.1736 |
| Devoted 3 | 4 | 200 | 3.1736 |
| Fanatical 3 | 4 | 200 | 3.1736 |
| Inspiring 3 | 4 | 200 | 3.1736 |
| Staunch 3 | 4 | 200 | 3.1736 |
| Cunning 3 | 4 | 200 | 3.1736 |
| Wise 3 | 4 | 200 | 3.1736 |
| Martial 3 | 4 | 200 | 3.1736 |
| Tough 3 | 4 | 200 | 3.1736 |
| Chivalrous 4 | 5 | 150 | 2.3802 |
| Devoted 4 | 5 | 150 | 2.3802 |
| Fanatical 4 | 5 | 150 | 2.3802 |
| Inspiring 4 | 5 | 150 | 2.3802 |
| Staunch 4 | 5 | 150 | 2.3802 |
| Cunning 4 | 5 | 150 | 2.3802 |
| Wise 4 | 5 | 150 | 2.3802 |
| Martial 4 | 5 | 150 | 2.3802 |
| Tough 4 | 5 | 150 | 2.3802 |
| Affectionate 3 | 4 | 200 | 1.9808 |
| Intimidating 3 | 4 | 200 | 1.9808 |
| Sincere 3 | 4 | 200 | 1.9808 |
| Suave 3 | 4 | 200 | 1.9808 |
| Traitorous 3 | 4 | 200 | 1.9808 |
| Underhanded 3 | 4 | 200 | 1.9808 |
| Bright 3 | 4 | 200 | 1.9808 |
| Alluring 3 | 4 | 200 | 1.9808 |
| Beguiling 3 | 4 | 200 | 1.9808 |
| Enticing 3 | 4 | 200 | 1.9808 |
| Fertile 3 | 4 | 200 | 1.9808 |
| Hardy 3 | 4 | 200 | 1.9808 |
| Vigorous 3 | 4 | 200 | 1.9808 |
| Well Endowed 3 | 4 | 200 | 1.9808 |
| Affectionate 4 | 5 | 150 | 1.4856 |
| Intimidating 4 | 5 | 150 | 1.4856 |
| Sincere 4 | 5 | 150 | 1.4856 |
| Suave 4 | 5 | 150 | 1.4856 |
| Traitorous 4 | 5 | 150 | 1.4856 |
| Underhanded 4 | 5 | 150 | 1.4856 |
| Bright 4 | 5 | 150 | 1.4856 |
| Devious 4 | 5 | 150 | 1.4856 |
| Alluring 4 | 5 | 150 | 1.4856 |
| Beguiling 4 | 5 | 150 | 1.4856 |
| Enticing 4 | 5 | 150 | 1.4856 |
| Fertile 4 | 5 | 150 | 1.4856 |
| Hardy 4 | 5 | 150 | 1.4856 |
| Vigorous 4 | 5 | 150 | 1.4856 |
| Well Endowed 4 | 5 | 150 | 1.4856 |

## Explorer (`explorer`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 134 | Astute 2 (1.98%), Intrepid 2 (1.98%), Observant 2 (1.98%) | 38 | Perceptive 3 (6.51%) |
| 2 Normal | 155 | Astute 2 (1.73%), Intrepid 2 (1.73%), Observant 2 (1.73%) | 60 | Astute 3 (3.42%) |
| 3 Impressive | 153 | Astute 2 (1.58%), Intrepid 2 (1.58%), Observant 2 (1.58%) | 60 | Astute 3 (3.22%) |
| 4 Exceptional | 162 | Astute 3 (1.58%), Intrepid 3 (1.58%), Observant 3 (1.58%) | 69 | Astute 3 (2.99%) |
| 5 Legendary | 95 | Astute 3 (2.80%), Intrepid 3 (2.80%), Observant 3 (2.80%) | 42 | Astute 3 (4.12%) |
| 6 Mythical | 98 | Astute 3 (2.94%), Intrepid 3 (2.94%), Observant 3 (2.94%) | 45 | Astute 3 (3.77%) |

### Explorer — Q1 Runt — FREE (134 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 225 | 1.9820 |
| Intrepid 2 | 3 | 225 | 1.9820 |
| Observant 2 | 3 | 225 | 1.9820 |
| Perceptive 2 | 3 | 225 | 1.9820 |
| Thrillseeking 2 | 3 | 225 | 1.9820 |
| Worldly 2 | 3 | 225 | 1.9820 |
| Discerning (Grass) 2 | 3 | 225 | 1.9820 |
| Discerning (Lava) 2 | 3 | 225 | 1.9820 |
| Discerning (Sand) 2 | 3 | 225 | 1.9820 |
| Discerning (Snow) 2 | 3 | 225 | 1.9820 |
| Lightfooted 2 | 3 | 225 | 1.9820 |
| Astute | 2 | 175 | 1.5416 |
| Cowardly | 2 | 175 | 1.5416 |
| Intrepid | 2 | 175 | 1.5416 |
| Nervous | 2 | 175 | 1.5416 |
| Observant | 2 | 175 | 1.5416 |
| Perceptive | 2 | 175 | 1.5416 |
| Thrillseeking | 2 | 175 | 1.5416 |
| Worldly | 2 | 175 | 1.5416 |
| Discerning (Grass) | 2 | 175 | 1.5416 |
| Discerning (Lava) | 2 | 175 | 1.5416 |
| Discerning (Sand) | 2 | 175 | 1.5416 |
| Discerning (Snow) | 2 | 175 | 1.5416 |
| Acrophobic | 2 | 175 | 1.5416 |
| Nyctophobic | 2 | 175 | 1.5416 |
| Lightfooted | 2 | 175 | 1.5416 |
| Affectionate 2 | 3 | 225 | 0.7342 |
| Aggressive 2 | 3 | 225 | 0.7342 |
| Bashful 2 | 3 | 225 | 0.7342 |
| Boorish 2 | 3 | 225 | 0.7342 |
| Chivalrous 2 | 3 | 225 | 0.7342 |
| Corrupt 2 | 3 | 225 | 0.7342 |
| Devoted 2 | 3 | 225 | 0.7342 |
| Disingenuous 2 | 3 | 225 | 0.7342 |
| Engaging 2 | 3 | 225 | 0.7342 |
| Foul Mouthed 2 | 3 | 225 | 0.7342 |
| Intimidating 2 | 3 | 225 | 0.7342 |
| Lawful 2 | 3 | 225 | 0.7342 |
| Protective 2 | 3 | 225 | 0.7342 |
| Pugilistic 2 | 3 | 225 | 0.7342 |
| Shady 2 | 3 | 225 | 0.7342 |
| Sincere 2 | 3 | 225 | 0.7342 |
| Suave 2 | 3 | 225 | 0.7342 |
| Traitorous 2 | 3 | 225 | 0.7342 |
| Underhanded 2 | 3 | 225 | 0.7342 |
| Unfriendly 2 | 3 | 225 | 0.7342 |
| Bright 2 | 3 | 225 | 0.7342 |
| Devious 2 | 3 | 225 | 0.7342 |
| Alluring 2 | 3 | 225 | 0.7342 |
| Beguiling 2 | 3 | 225 | 0.7342 |
| Enticing 2 | 3 | 225 | 0.7342 |
| Fertile 2 | 3 | 225 | 0.7342 |
| Hardy 2 | 3 | 225 | 0.7342 |
| Vigorous 2 | 3 | 225 | 0.7342 |
| Perceptive 3 | 4 | 75 | 0.6607 |
| Thrillseeking 3 | 4 | 75 | 0.6607 |
| Discerning (Grass) 3 | 4 | 75 | 0.6607 |
| Discerning (Lava) 3 | 4 | 75 | 0.6607 |
| Discerning (Sand) 3 | 4 | 75 | 0.6607 |
| Discerning (Snow) 3 | 4 | 75 | 0.6607 |
| Lightfooted 3 | 4 | 75 | 0.6607 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Affectionate 3 | 4 | 75 | 0.2447 |
| Aggressive 3 | 4 | 75 | 0.2447 |
| Bashful 3 | 4 | 75 | 0.2447 |
| Boorish 3 | 4 | 75 | 0.2447 |
| Corrupt 3 | 4 | 75 | 0.2447 |
| Disingenuous 3 | 4 | 75 | 0.2447 |
| Foul Mouthed 3 | 4 | 75 | 0.2447 |
| Lawful 3 | 4 | 75 | 0.2447 |
| Pugilistic 3 | 4 | 75 | 0.2447 |
| Shady 3 | 4 | 75 | 0.2447 |
| Sincere 3 | 4 | 75 | 0.2447 |
| Underhanded 3 | 4 | 75 | 0.2447 |
| Unfriendly 3 | 4 | 75 | 0.2447 |
| Bright 3 | 4 | 75 | 0.2447 |
| Devious 3 | 4 | 75 | 0.2447 |
| Alluring 3 | 4 | 75 | 0.2447 |
| Beguiling 3 | 4 | 75 | 0.2447 |
| Fertile 3 | 4 | 75 | 0.2447 |
| Hardy 3 | 4 | 75 | 0.2447 |
| Observant 4 | 5 | 25 | 0.2202 |
| Perceptive 4 | 5 | 25 | 0.2202 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Explorer — Q1 Runt — PAID (38 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Perceptive 3 | 4 | 75 | 6.5104 |
| Thrillseeking 3 | 4 | 75 | 6.5104 |
| Discerning (Grass) 3 | 4 | 75 | 6.5104 |
| Discerning (Lava) 3 | 4 | 75 | 6.5104 |
| Discerning (Sand) 3 | 4 | 75 | 6.5104 |
| Discerning (Snow) 3 | 4 | 75 | 6.5104 |
| Lightfooted 3 | 4 | 75 | 6.5104 |
| Affectionate 3 | 4 | 75 | 2.2427 |
| Aggressive 3 | 4 | 75 | 2.2427 |
| Bashful 3 | 4 | 75 | 2.2427 |
| Boorish 3 | 4 | 75 | 2.2427 |
| Corrupt 3 | 4 | 75 | 2.2427 |
| Disingenuous 3 | 4 | 75 | 2.2427 |
| Foul Mouthed 3 | 4 | 75 | 2.2427 |
| Lawful 3 | 4 | 75 | 2.2427 |
| Pugilistic 3 | 4 | 75 | 2.2427 |
| Shady 3 | 4 | 75 | 2.2427 |
| Sincere 3 | 4 | 75 | 2.2427 |
| Underhanded 3 | 4 | 75 | 2.2427 |
| Unfriendly 3 | 4 | 75 | 2.2427 |
| Bright 3 | 4 | 75 | 2.2427 |
| Devious 3 | 4 | 75 | 2.2427 |
| Alluring 3 | 4 | 75 | 2.2427 |
| Beguiling 3 | 4 | 75 | 2.2427 |
| Fertile 3 | 4 | 75 | 2.2427 |
| Hardy 3 | 4 | 75 | 2.2427 |
| Observant 4 | 5 | 25 | 2.1701 |
| Perceptive 4 | 5 | 25 | 2.1701 |
| Affectionate 4 | 5 | 25 | 0.7476 |
| Aggressive 4 | 5 | 25 | 0.7476 |
| Bashful 4 | 5 | 25 | 0.7476 |
| Boorish 4 | 5 | 25 | 0.7476 |
| Disingenuous 4 | 5 | 25 | 0.7476 |
| Foul Mouthed 4 | 5 | 25 | 0.7476 |
| Pugilistic 4 | 5 | 25 | 0.7476 |
| Underhanded 4 | 5 | 25 | 0.7476 |
| Unfriendly 4 | 5 | 25 | 0.7476 |
| Alluring 4 | 5 | 25 | 0.7476 |

### Explorer — Q2 Normal — FREE (155 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 200 | 1.7313 |
| Intrepid 2 | 3 | 200 | 1.7313 |
| Observant 2 | 3 | 200 | 1.7313 |
| Perceptive 2 | 3 | 200 | 1.7313 |
| Thrillseeking 2 | 3 | 200 | 1.7313 |
| Worldly 2 | 3 | 200 | 1.7313 |
| Discerning (Grass) 2 | 3 | 200 | 1.7313 |
| Discerning (Lava) 2 | 3 | 200 | 1.7313 |
| Discerning (Sand) 2 | 3 | 200 | 1.7313 |
| Discerning (Snow) 2 | 3 | 200 | 1.7313 |
| Lightfooted 2 | 3 | 200 | 1.7313 |
| Astute | 2 | 125 | 1.0821 |
| Astute 3 | 4 | 125 | 1.0821 |
| Cowardly | 2 | 125 | 1.0821 |
| Intrepid | 2 | 125 | 1.0821 |
| Intrepid 3 | 4 | 125 | 1.0821 |
| Nervous | 2 | 125 | 1.0821 |
| Observant | 2 | 125 | 1.0821 |
| Observant 3 | 4 | 125 | 1.0821 |
| Perceptive | 2 | 125 | 1.0821 |
| Perceptive 3 | 4 | 125 | 1.0821 |
| Thrillseeking | 2 | 125 | 1.0821 |
| Thrillseeking 3 | 4 | 125 | 1.0821 |
| Worldly | 2 | 125 | 1.0821 |
| Worldly 3 | 4 | 125 | 1.0821 |
| Discerning (Grass) | 2 | 125 | 1.0821 |
| Discerning (Grass) 3 | 4 | 125 | 1.0821 |
| Discerning (Lava) | 2 | 125 | 1.0821 |
| Discerning (Lava) 3 | 4 | 125 | 1.0821 |
| Discerning (Sand) | 2 | 125 | 1.0821 |
| Discerning (Sand) 3 | 4 | 125 | 1.0821 |
| Discerning (Snow) | 2 | 125 | 1.0821 |
| Discerning (Snow) 3 | 4 | 125 | 1.0821 |
| Nyctophobic | 2 | 125 | 1.0821 |
| Lightfooted | 2 | 125 | 1.0821 |
| Lightfooted 3 | 4 | 125 | 1.0821 |
| Affectionate 2 | 3 | 200 | 0.6792 |
| Aggressive 2 | 3 | 200 | 0.6792 |
| Bashful 2 | 3 | 200 | 0.6792 |
| Boorish 2 | 3 | 200 | 0.6792 |
| Chivalrous 2 | 3 | 200 | 0.6792 |
| Corrupt 2 | 3 | 200 | 0.6792 |
| Devoted 2 | 3 | 200 | 0.6792 |
| Disingenuous 2 | 3 | 200 | 0.6792 |
| Engaging 2 | 3 | 200 | 0.6792 |
| Foul Mouthed 2 | 3 | 200 | 0.6792 |
| Intimidating 2 | 3 | 200 | 0.6792 |
| Lawful 2 | 3 | 200 | 0.6792 |
| Protective 2 | 3 | 200 | 0.6792 |
| Pugilistic 2 | 3 | 200 | 0.6792 |
| Shady 2 | 3 | 200 | 0.6792 |
| Sincere 2 | 3 | 200 | 0.6792 |
| Suave 2 | 3 | 200 | 0.6792 |
| Traitorous 2 | 3 | 200 | 0.6792 |
| Underhanded 2 | 3 | 200 | 0.6792 |
| Unfriendly 2 | 3 | 200 | 0.6792 |
| Bright 2 | 3 | 200 | 0.6792 |
| Devious 2 | 3 | 200 | 0.6792 |
| Alluring 2 | 3 | 200 | 0.6792 |
| Beguiling 2 | 3 | 200 | 0.6792 |
| Enticing 2 | 3 | 200 | 0.6792 |
| Fertile 2 | 3 | 200 | 0.6792 |
| Hardy 2 | 3 | 200 | 0.6792 |
| Vigorous 2 | 3 | 200 | 0.6792 |
| Well Endowed 2 | 3 | 200 | 0.6792 |
| Observant 4 | 5 | 50 | 0.4328 |
| Perceptive 4 | 5 | 50 | 0.4328 |
| Thrillseeking 4 | 5 | 50 | 0.4328 |
| Worldly 4 | 5 | 50 | 0.4328 |
| Discerning (Grass) 4 | 5 | 50 | 0.4328 |
| Discerning (Lava) 4 | 5 | 50 | 0.4328 |
| Discerning (Sand) 4 | 5 | 50 | 0.4328 |
| Discerning (Snow) 4 | 5 | 50 | 0.4328 |
| Lightfooted 4 | 5 | 50 | 0.4328 |
| Affectionate | 2 | 125 | 0.4245 |
| Affectionate 3 | 4 | 125 | 0.4245 |
| Aggressive | 2 | 125 | 0.4245 |
| Aggressive 3 | 4 | 125 | 0.4245 |
| Bashful | 2 | 125 | 0.4245 |
| Bashful 3 | 4 | 125 | 0.4245 |
| Boorish | 2 | 125 | 0.4245 |
| Boorish 3 | 4 | 125 | 0.4245 |
| Charismatic | 2 | 125 | 0.4245 |
| Chivalrous | 2 | 125 | 0.4245 |
| Corrupt | 2 | 125 | 0.4245 |
| Corrupt 3 | 4 | 125 | 0.4245 |
| Devoted | 2 | 125 | 0.4245 |
| Disingenuous | 2 | 125 | 0.4245 |
| Disingenuous 3 | 4 | 125 | 0.4245 |
| Engaging | 2 | 125 | 0.4245 |
| Foul Mouthed | 2 | 125 | 0.4245 |
| Foul Mouthed 3 | 4 | 125 | 0.4245 |
| Greedy | 2 | 125 | 0.4245 |
| Intimidating | 2 | 125 | 0.4245 |
| Intimidating 3 | 4 | 125 | 0.4245 |
| Lawful | 2 | 125 | 0.4245 |
| Lawful 3 | 4 | 125 | 0.4245 |
| Likeable | 2 | 125 | 0.4245 |
| Melancholic | 2 | 125 | 0.4245 |
| Persuasive | 2 | 125 | 0.4245 |
| Protective | 2 | 125 | 0.4245 |
| Protective 3 | 4 | 125 | 0.4245 |
| Pugilistic | 2 | 125 | 0.4245 |
| Pugilistic 3 | 4 | 125 | 0.4245 |
| Shady | 2 | 125 | 0.4245 |
| Shady 3 | 4 | 125 | 0.4245 |
| Sincere | 2 | 125 | 0.4245 |
| Sincere 3 | 4 | 125 | 0.4245 |
| Suave | 2 | 125 | 0.4245 |
| Suave 3 | 4 | 125 | 0.4245 |
| Traitorous | 2 | 125 | 0.4245 |
| Traitorous 3 | 4 | 125 | 0.4245 |
| Underhanded | 2 | 125 | 0.4245 |
| Underhanded 3 | 4 | 125 | 0.4245 |
| Unfriendly | 2 | 125 | 0.4245 |
| Unfriendly 3 | 4 | 125 | 0.4245 |
| Unreliable | 2 | 125 | 0.4245 |
| Bright | 2 | 125 | 0.4245 |
| Bright 3 | 4 | 125 | 0.4245 |
| Devious | 2 | 125 | 0.4245 |
| Devious 3 | 4 | 125 | 0.4245 |
| Impressionable | 2 | 125 | 0.4245 |
| Naive | 2 | 125 | 0.4245 |
| Genophobic | 2 | 125 | 0.4245 |
| Alluring | 2 | 125 | 0.4245 |
| Alluring 3 | 4 | 125 | 0.4245 |
| Beguiling | 2 | 125 | 0.4245 |
| Beguiling 3 | 4 | 125 | 0.4245 |
| Enticing | 2 | 125 | 0.4245 |
| Fertile | 2 | 125 | 0.4245 |
| Fertile 3 | 4 | 125 | 0.4245 |
| Hardy | 2 | 125 | 0.4245 |
| Hardy 3 | 4 | 125 | 0.4245 |
| Hemophilic | 2 | 125 | 0.4245 |
| Repulsive | 2 | 125 | 0.4245 |
| Unsightly | 2 | 125 | 0.4245 |
| Vigorous | 2 | 125 | 0.4245 |
| Vigorous 3 | 4 | 125 | 0.4245 |
| Well Endowed | 2 | 125 | 0.4245 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Explorer — Q2 Normal — PAID (60 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 125 | 3.4228 |
| Intrepid 3 | 4 | 125 | 3.4228 |
| Observant 3 | 4 | 125 | 3.4228 |
| Perceptive 3 | 4 | 125 | 3.4228 |
| Thrillseeking 3 | 4 | 125 | 3.4228 |
| Worldly 3 | 4 | 125 | 3.4228 |
| Discerning (Grass) 3 | 4 | 125 | 3.4228 |
| Discerning (Lava) 3 | 4 | 125 | 3.4228 |
| Discerning (Sand) 3 | 4 | 125 | 3.4228 |
| Discerning (Snow) 3 | 4 | 125 | 3.4228 |
| Lightfooted 3 | 4 | 125 | 3.4228 |
| Affectionate 3 | 4 | 125 | 1.6456 |
| Aggressive 3 | 4 | 125 | 1.6456 |
| Bashful 3 | 4 | 125 | 1.6456 |
| Boorish 3 | 4 | 125 | 1.6456 |
| Corrupt 3 | 4 | 125 | 1.6456 |
| Disingenuous 3 | 4 | 125 | 1.6456 |
| Foul Mouthed 3 | 4 | 125 | 1.6456 |
| Intimidating 3 | 4 | 125 | 1.6456 |
| Lawful 3 | 4 | 125 | 1.6456 |
| Protective 3 | 4 | 125 | 1.6456 |
| Pugilistic 3 | 4 | 125 | 1.6456 |
| Shady 3 | 4 | 125 | 1.6456 |
| Sincere 3 | 4 | 125 | 1.6456 |
| Suave 3 | 4 | 125 | 1.6456 |
| Traitorous 3 | 4 | 125 | 1.6456 |
| Underhanded 3 | 4 | 125 | 1.6456 |
| Unfriendly 3 | 4 | 125 | 1.6456 |
| Bright 3 | 4 | 125 | 1.6456 |
| Devious 3 | 4 | 125 | 1.6456 |
| Alluring 3 | 4 | 125 | 1.6456 |
| Beguiling 3 | 4 | 125 | 1.6456 |
| Fertile 3 | 4 | 125 | 1.6456 |
| Hardy 3 | 4 | 125 | 1.6456 |
| Vigorous 3 | 4 | 125 | 1.6456 |
| Observant 4 | 5 | 50 | 1.3691 |
| Perceptive 4 | 5 | 50 | 1.3691 |
| Thrillseeking 4 | 5 | 50 | 1.3691 |
| Worldly 4 | 5 | 50 | 1.3691 |
| Discerning (Grass) 4 | 5 | 50 | 1.3691 |
| Discerning (Lava) 4 | 5 | 50 | 1.3691 |
| Discerning (Sand) 4 | 5 | 50 | 1.3691 |
| Discerning (Snow) 4 | 5 | 50 | 1.3691 |
| Lightfooted 4 | 5 | 50 | 1.3691 |
| Affectionate 4 | 5 | 50 | 0.6583 |
| Aggressive 4 | 5 | 50 | 0.6583 |
| Bashful 4 | 5 | 50 | 0.6583 |
| Boorish 4 | 5 | 50 | 0.6583 |
| Disingenuous 4 | 5 | 50 | 0.6583 |
| Foul Mouthed 4 | 5 | 50 | 0.6583 |
| Pugilistic 4 | 5 | 50 | 0.6583 |
| Sincere 4 | 5 | 50 | 0.6583 |
| Underhanded 4 | 5 | 50 | 0.6583 |
| Unfriendly 4 | 5 | 50 | 0.6583 |
| Bright 4 | 5 | 50 | 0.6583 |
| Devious 4 | 5 | 50 | 0.6583 |
| Alluring 4 | 5 | 50 | 0.6583 |
| Beguiling 4 | 5 | 50 | 0.6583 |
| Fertile 4 | 5 | 50 | 0.6583 |
| Hardy 4 | 5 | 50 | 0.6583 |

### Explorer — Q3 Impressive — FREE (153 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 175 | 1.5763 |
| Intrepid 2 | 3 | 175 | 1.5763 |
| Observant 2 | 3 | 175 | 1.5763 |
| Perceptive 2 | 3 | 175 | 1.5763 |
| Thrillseeking 2 | 3 | 175 | 1.5763 |
| Worldly 2 | 3 | 175 | 1.5763 |
| Discerning (Grass) 2 | 3 | 175 | 1.5763 |
| Discerning (Lava) 2 | 3 | 175 | 1.5763 |
| Discerning (Sand) 2 | 3 | 175 | 1.5763 |
| Discerning (Snow) 2 | 3 | 175 | 1.5763 |
| Lightfooted 2 | 3 | 175 | 1.5763 |
| Astute 3 | 4 | 150 | 1.3511 |
| Intrepid 3 | 4 | 150 | 1.3511 |
| Observant 3 | 4 | 150 | 1.3511 |
| Perceptive 3 | 4 | 150 | 1.3511 |
| Thrillseeking 3 | 4 | 150 | 1.3511 |
| Worldly 3 | 4 | 150 | 1.3511 |
| Discerning (Grass) 3 | 4 | 150 | 1.3511 |
| Discerning (Lava) 3 | 4 | 150 | 1.3511 |
| Discerning (Sand) 3 | 4 | 150 | 1.3511 |
| Discerning (Snow) 3 | 4 | 150 | 1.3511 |
| Lightfooted 3 | 4 | 150 | 1.3511 |
| Astute | 2 | 100 | 0.9007 |
| Cowardly | 2 | 100 | 0.9007 |
| Intrepid | 2 | 100 | 0.9007 |
| Nervous | 2 | 100 | 0.9007 |
| Observant | 2 | 100 | 0.9007 |
| Perceptive | 2 | 100 | 0.9007 |
| Thrillseeking | 2 | 100 | 0.9007 |
| Worldly | 2 | 100 | 0.9007 |
| Discerning (Grass) | 2 | 100 | 0.9007 |
| Discerning (Lava) | 2 | 100 | 0.9007 |
| Discerning (Sand) | 2 | 100 | 0.9007 |
| Discerning (Snow) | 2 | 100 | 0.9007 |
| Lightfooted | 2 | 100 | 0.9007 |
| Observant 4 | 5 | 75 | 0.6756 |
| Perceptive 4 | 5 | 75 | 0.6756 |
| Thrillseeking 4 | 5 | 75 | 0.6756 |
| Worldly 4 | 5 | 75 | 0.6756 |
| Discerning (Grass) 4 | 5 | 75 | 0.6756 |
| Discerning (Lava) 4 | 5 | 75 | 0.6756 |
| Discerning (Sand) 4 | 5 | 75 | 0.6756 |
| Discerning (Snow) 4 | 5 | 75 | 0.6756 |
| Lightfooted 4 | 5 | 75 | 0.6756 |
| Affectionate 2 | 3 | 175 | 0.6307 |
| Aggressive 2 | 3 | 175 | 0.6307 |
| Bashful 2 | 3 | 175 | 0.6307 |
| Boorish 2 | 3 | 175 | 0.6307 |
| Chivalrous 2 | 3 | 175 | 0.6307 |
| Corrupt 2 | 3 | 175 | 0.6307 |
| Devoted 2 | 3 | 175 | 0.6307 |
| Disingenuous 2 | 3 | 175 | 0.6307 |
| Engaging 2 | 3 | 175 | 0.6307 |
| Foul Mouthed 2 | 3 | 175 | 0.6307 |
| Intimidating 2 | 3 | 175 | 0.6307 |
| Lawful 2 | 3 | 175 | 0.6307 |
| Protective 2 | 3 | 175 | 0.6307 |
| Pugilistic 2 | 3 | 175 | 0.6307 |
| Shady 2 | 3 | 175 | 0.6307 |
| Sincere 2 | 3 | 175 | 0.6307 |
| Suave 2 | 3 | 175 | 0.6307 |
| Traitorous 2 | 3 | 175 | 0.6307 |
| Underhanded 2 | 3 | 175 | 0.6307 |
| Unfriendly 2 | 3 | 175 | 0.6307 |
| Bright 2 | 3 | 175 | 0.6307 |
| Devious 2 | 3 | 175 | 0.6307 |
| Alluring 2 | 3 | 175 | 0.6307 |
| Beguiling 2 | 3 | 175 | 0.6307 |
| Enticing 2 | 3 | 175 | 0.6307 |
| Fertile 2 | 3 | 175 | 0.6307 |
| Hardy 2 | 3 | 175 | 0.6307 |
| Vigorous 2 | 3 | 175 | 0.6307 |
| Well Endowed 2 | 3 | 175 | 0.6307 |
| Affectionate 3 | 4 | 150 | 0.5406 |
| Aggressive 3 | 4 | 150 | 0.5406 |
| Bashful 3 | 4 | 150 | 0.5406 |
| Boorish 3 | 4 | 150 | 0.5406 |
| Corrupt 3 | 4 | 150 | 0.5406 |
| Disingenuous 3 | 4 | 150 | 0.5406 |
| Foul Mouthed 3 | 4 | 150 | 0.5406 |
| Intimidating 3 | 4 | 150 | 0.5406 |
| Lawful 3 | 4 | 150 | 0.5406 |
| Protective 3 | 4 | 150 | 0.5406 |
| Pugilistic 3 | 4 | 150 | 0.5406 |
| Shady 3 | 4 | 150 | 0.5406 |
| Sincere 3 | 4 | 150 | 0.5406 |
| Suave 3 | 4 | 150 | 0.5406 |
| Traitorous 3 | 4 | 150 | 0.5406 |
| Underhanded 3 | 4 | 150 | 0.5406 |
| Unfriendly 3 | 4 | 150 | 0.5406 |
| Bright 3 | 4 | 150 | 0.5406 |
| Devious 3 | 4 | 150 | 0.5406 |
| Alluring 3 | 4 | 150 | 0.5406 |
| Beguiling 3 | 4 | 150 | 0.5406 |
| Fertile 3 | 4 | 150 | 0.5406 |
| Hardy 3 | 4 | 150 | 0.5406 |
| Vigorous 3 | 4 | 150 | 0.5406 |
| Affectionate | 2 | 100 | 0.3604 |
| Aggressive | 2 | 100 | 0.3604 |
| Bashful | 2 | 100 | 0.3604 |
| Boorish | 2 | 100 | 0.3604 |
| Charismatic | 2 | 100 | 0.3604 |
| Chivalrous | 2 | 100 | 0.3604 |
| Corrupt | 2 | 100 | 0.3604 |
| Devoted | 2 | 100 | 0.3604 |
| Disingenuous | 2 | 100 | 0.3604 |
| Engaging | 2 | 100 | 0.3604 |
| Foul Mouthed | 2 | 100 | 0.3604 |
| Greedy | 2 | 100 | 0.3604 |
| Intimidating | 2 | 100 | 0.3604 |
| Lawful | 2 | 100 | 0.3604 |
| Likeable | 2 | 100 | 0.3604 |
| Melancholic | 2 | 100 | 0.3604 |
| Persuasive | 2 | 100 | 0.3604 |
| Protective | 2 | 100 | 0.3604 |
| Pugilistic | 2 | 100 | 0.3604 |
| Shady | 2 | 100 | 0.3604 |
| Sincere | 2 | 100 | 0.3604 |
| Suave | 2 | 100 | 0.3604 |
| Traitorous | 2 | 100 | 0.3604 |
| Underhanded | 2 | 100 | 0.3604 |
| Unfriendly | 2 | 100 | 0.3604 |
| Unreliable | 2 | 100 | 0.3604 |
| Bright | 2 | 100 | 0.3604 |
| Devious | 2 | 100 | 0.3604 |
| Impressionable | 2 | 100 | 0.3604 |
| Naive | 2 | 100 | 0.3604 |
| Alluring | 2 | 100 | 0.3604 |
| Beguiling | 2 | 100 | 0.3604 |
| Enticing | 2 | 100 | 0.3604 |
| Fertile | 2 | 100 | 0.3604 |
| Hardy | 2 | 100 | 0.3604 |
| Hemophilic | 2 | 100 | 0.3604 |
| Repulsive | 2 | 100 | 0.3604 |
| Unsightly | 2 | 100 | 0.3604 |
| Vigorous | 2 | 100 | 0.3604 |
| Well Endowed | 2 | 100 | 0.3604 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Explorer — Q3 Impressive — PAID (60 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 150 | 3.2244 |
| Intrepid 3 | 4 | 150 | 3.2244 |
| Observant 3 | 4 | 150 | 3.2244 |
| Perceptive 3 | 4 | 150 | 3.2244 |
| Thrillseeking 3 | 4 | 150 | 3.2244 |
| Worldly 3 | 4 | 150 | 3.2244 |
| Discerning (Grass) 3 | 4 | 150 | 3.2244 |
| Discerning (Lava) 3 | 4 | 150 | 3.2244 |
| Discerning (Sand) 3 | 4 | 150 | 3.2244 |
| Discerning (Snow) 3 | 4 | 150 | 3.2244 |
| Lightfooted 3 | 4 | 150 | 3.2244 |
| Observant 4 | 5 | 75 | 1.6122 |
| Perceptive 4 | 5 | 75 | 1.6122 |
| Thrillseeking 4 | 5 | 75 | 1.6122 |
| Worldly 4 | 5 | 75 | 1.6122 |
| Discerning (Grass) 4 | 5 | 75 | 1.6122 |
| Discerning (Lava) 4 | 5 | 75 | 1.6122 |
| Discerning (Sand) 4 | 5 | 75 | 1.6122 |
| Discerning (Snow) 4 | 5 | 75 | 1.6122 |
| Lightfooted 4 | 5 | 75 | 1.6122 |
| Affectionate 3 | 4 | 150 | 1.5632 |
| Aggressive 3 | 4 | 150 | 1.5632 |
| Bashful 3 | 4 | 150 | 1.5632 |
| Boorish 3 | 4 | 150 | 1.5632 |
| Corrupt 3 | 4 | 150 | 1.5632 |
| Disingenuous 3 | 4 | 150 | 1.5632 |
| Foul Mouthed 3 | 4 | 150 | 1.5632 |
| Intimidating 3 | 4 | 150 | 1.5632 |
| Lawful 3 | 4 | 150 | 1.5632 |
| Protective 3 | 4 | 150 | 1.5632 |
| Pugilistic 3 | 4 | 150 | 1.5632 |
| Shady 3 | 4 | 150 | 1.5632 |
| Sincere 3 | 4 | 150 | 1.5632 |
| Suave 3 | 4 | 150 | 1.5632 |
| Traitorous 3 | 4 | 150 | 1.5632 |
| Underhanded 3 | 4 | 150 | 1.5632 |
| Unfriendly 3 | 4 | 150 | 1.5632 |
| Bright 3 | 4 | 150 | 1.5632 |
| Devious 3 | 4 | 150 | 1.5632 |
| Alluring 3 | 4 | 150 | 1.5632 |
| Beguiling 3 | 4 | 150 | 1.5632 |
| Fertile 3 | 4 | 150 | 1.5632 |
| Hardy 3 | 4 | 150 | 1.5632 |
| Vigorous 3 | 4 | 150 | 1.5632 |
| Affectionate 4 | 5 | 75 | 0.7816 |
| Aggressive 4 | 5 | 75 | 0.7816 |
| Bashful 4 | 5 | 75 | 0.7816 |
| Boorish 4 | 5 | 75 | 0.7816 |
| Disingenuous 4 | 5 | 75 | 0.7816 |
| Foul Mouthed 4 | 5 | 75 | 0.7816 |
| Pugilistic 4 | 5 | 75 | 0.7816 |
| Sincere 4 | 5 | 75 | 0.7816 |
| Underhanded 4 | 5 | 75 | 0.7816 |
| Unfriendly 4 | 5 | 75 | 0.7816 |
| Bright 4 | 5 | 75 | 0.7816 |
| Devious 4 | 5 | 75 | 0.7816 |
| Alluring 4 | 5 | 75 | 0.7816 |
| Beguiling 4 | 5 | 75 | 0.7816 |
| Fertile 4 | 5 | 75 | 0.7816 |
| Hardy 4 | 5 | 75 | 0.7816 |

### Explorer — Q4 Exceptional — FREE (162 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 1.5763 |
| Intrepid 3 | 4 | 175 | 1.5763 |
| Observant 3 | 4 | 175 | 1.5763 |
| Perceptive 3 | 4 | 175 | 1.5763 |
| Thrillseeking 3 | 4 | 175 | 1.5763 |
| Worldly 3 | 4 | 175 | 1.5763 |
| Discerning (Grass) 3 | 4 | 175 | 1.5763 |
| Discerning (Lava) 3 | 4 | 175 | 1.5763 |
| Discerning (Sand) 3 | 4 | 175 | 1.5763 |
| Discerning (Snow) 3 | 4 | 175 | 1.5763 |
| Lightfooted 3 | 4 | 175 | 1.5763 |
| Astute 2 | 3 | 150 | 1.3511 |
| Intrepid 2 | 3 | 150 | 1.3511 |
| Observant 2 | 3 | 150 | 1.3511 |
| Perceptive 2 | 3 | 150 | 1.3511 |
| Thrillseeking 2 | 3 | 150 | 1.3511 |
| Worldly 2 | 3 | 150 | 1.3511 |
| Discerning (Grass) 2 | 3 | 150 | 1.3511 |
| Discerning (Lava) 2 | 3 | 150 | 1.3511 |
| Discerning (Sand) 2 | 3 | 150 | 1.3511 |
| Discerning (Snow) 2 | 3 | 150 | 1.3511 |
| Lightfooted 2 | 3 | 150 | 1.3511 |
| Astute 4 | 5 | 100 | 0.9007 |
| Observant 4 | 5 | 100 | 0.9007 |
| Perceptive 4 | 5 | 100 | 0.9007 |
| Thrillseeking 4 | 5 | 100 | 0.9007 |
| Worldly 4 | 5 | 100 | 0.9007 |
| Discerning (Grass) 4 | 5 | 100 | 0.9007 |
| Discerning (Lava) 4 | 5 | 100 | 0.9007 |
| Discerning (Sand) 4 | 5 | 100 | 0.9007 |
| Discerning (Snow) 4 | 5 | 100 | 0.9007 |
| Lightfooted 4 | 5 | 100 | 0.9007 |
| Astute | 2 | 75 | 0.6756 |
| Cowardly | 2 | 75 | 0.6756 |
| Intrepid | 2 | 75 | 0.6756 |
| Nervous | 2 | 75 | 0.6756 |
| Observant | 2 | 75 | 0.6756 |
| Perceptive | 2 | 75 | 0.6756 |
| Thrillseeking | 2 | 75 | 0.6756 |
| Worldly | 2 | 75 | 0.6756 |
| Discerning (Grass) | 2 | 75 | 0.6756 |
| Discerning (Lava) | 2 | 75 | 0.6756 |
| Discerning (Sand) | 2 | 75 | 0.6756 |
| Discerning (Snow) | 2 | 75 | 0.6756 |
| Lightfooted | 2 | 75 | 0.6756 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5320 |
| Aggressive 2 | 3 | 150 | 0.5320 |
| Bashful 2 | 3 | 150 | 0.5320 |
| Boorish 2 | 3 | 150 | 0.5320 |
| Chivalrous 2 | 3 | 150 | 0.5320 |
| Corrupt 2 | 3 | 150 | 0.5320 |
| Devoted 2 | 3 | 150 | 0.5320 |
| Disingenuous 2 | 3 | 150 | 0.5320 |
| Engaging 2 | 3 | 150 | 0.5320 |
| Foul Mouthed 2 | 3 | 150 | 0.5320 |
| Intimidating 2 | 3 | 150 | 0.5320 |
| Lawful 2 | 3 | 150 | 0.5320 |
| Protective 2 | 3 | 150 | 0.5320 |
| Pugilistic 2 | 3 | 150 | 0.5320 |
| Shady 2 | 3 | 150 | 0.5320 |
| Sincere 2 | 3 | 150 | 0.5320 |
| Suave 2 | 3 | 150 | 0.5320 |
| Traitorous 2 | 3 | 150 | 0.5320 |
| Underhanded 2 | 3 | 150 | 0.5320 |
| Unfriendly 2 | 3 | 150 | 0.5320 |
| Bright 2 | 3 | 150 | 0.5320 |
| Devious 2 | 3 | 150 | 0.5320 |
| Alluring 2 | 3 | 150 | 0.5320 |
| Beguiling 2 | 3 | 150 | 0.5320 |
| Enticing 2 | 3 | 150 | 0.5320 |
| Fertile 2 | 3 | 150 | 0.5320 |
| Hardy 2 | 3 | 150 | 0.5320 |
| Vigorous 2 | 3 | 150 | 0.5320 |
| Well Endowed 2 | 3 | 150 | 0.5320 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Explorer — Q4 Exceptional — PAID (69 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 2.9904 |
| Intrepid 3 | 4 | 175 | 2.9904 |
| Observant 3 | 4 | 175 | 2.9904 |
| Perceptive 3 | 4 | 175 | 2.9904 |
| Thrillseeking 3 | 4 | 175 | 2.9904 |
| Worldly 3 | 4 | 175 | 2.9904 |
| Discerning (Grass) 3 | 4 | 175 | 2.9904 |
| Discerning (Lava) 3 | 4 | 175 | 2.9904 |
| Discerning (Sand) 3 | 4 | 175 | 2.9904 |
| Discerning (Snow) 3 | 4 | 175 | 2.9904 |
| Lightfooted 3 | 4 | 175 | 2.9904 |
| Astute 4 | 5 | 100 | 1.7088 |
| Observant 4 | 5 | 100 | 1.7088 |
| Perceptive 4 | 5 | 100 | 1.7088 |
| Thrillseeking 4 | 5 | 100 | 1.7088 |
| Worldly 4 | 5 | 100 | 1.7088 |
| Discerning (Grass) 4 | 5 | 100 | 1.7088 |
| Discerning (Lava) 4 | 5 | 100 | 1.7088 |
| Discerning (Sand) 4 | 5 | 100 | 1.7088 |
| Discerning (Snow) 4 | 5 | 100 | 1.7088 |
| Lightfooted 4 | 5 | 100 | 1.7088 |
| Affectionate 3 | 4 | 175 | 1.2967 |
| Aggressive 3 | 4 | 175 | 1.2967 |
| Bashful 3 | 4 | 175 | 1.2967 |
| Boorish 3 | 4 | 175 | 1.2967 |
| Corrupt 3 | 4 | 175 | 1.2967 |
| Disingenuous 3 | 4 | 175 | 1.2967 |
| Foul Mouthed 3 | 4 | 175 | 1.2967 |
| Intimidating 3 | 4 | 175 | 1.2967 |
| Lawful 3 | 4 | 175 | 1.2967 |
| Protective 3 | 4 | 175 | 1.2967 |
| Pugilistic 3 | 4 | 175 | 1.2967 |
| Shady 3 | 4 | 175 | 1.2967 |
| Sincere 3 | 4 | 175 | 1.2967 |
| Suave 3 | 4 | 175 | 1.2967 |
| Traitorous 3 | 4 | 175 | 1.2967 |
| Underhanded 3 | 4 | 175 | 1.2967 |
| Unfriendly 3 | 4 | 175 | 1.2967 |
| Bright 3 | 4 | 175 | 1.2967 |
| Devious 3 | 4 | 175 | 1.2967 |
| Alluring 3 | 4 | 175 | 1.2967 |
| Beguiling 3 | 4 | 175 | 1.2967 |
| Enticing 3 | 4 | 175 | 1.2967 |
| Fertile 3 | 4 | 175 | 1.2967 |
| Hardy 3 | 4 | 175 | 1.2967 |
| Vigorous 3 | 4 | 175 | 1.2967 |
| Well Endowed 3 | 4 | 175 | 1.2967 |
| Affectionate 4 | 5 | 100 | 0.7410 |
| Aggressive 4 | 5 | 100 | 0.7410 |
| Bashful 4 | 5 | 100 | 0.7410 |
| Boorish 4 | 5 | 100 | 0.7410 |
| Disingenuous 4 | 5 | 100 | 0.7410 |
| Foul Mouthed 4 | 5 | 100 | 0.7410 |
| Intimidating 4 | 5 | 100 | 0.7410 |
| Lawful 4 | 5 | 100 | 0.7410 |
| Pugilistic 4 | 5 | 100 | 0.7410 |
| Shady 4 | 5 | 100 | 0.7410 |
| Sincere 4 | 5 | 100 | 0.7410 |
| Suave 4 | 5 | 100 | 0.7410 |
| Underhanded 4 | 5 | 100 | 0.7410 |
| Unfriendly 4 | 5 | 100 | 0.7410 |
| Bright 4 | 5 | 100 | 0.7410 |
| Devious 4 | 5 | 100 | 0.7410 |
| Alluring 4 | 5 | 100 | 0.7410 |
| Beguiling 4 | 5 | 100 | 0.7410 |
| Fertile 4 | 5 | 100 | 0.7410 |
| Hardy 4 | 5 | 100 | 0.7410 |
| Vigorous 4 | 5 | 100 | 0.7410 |
| Well Endowed 4 | 5 | 100 | 0.7410 |

### Explorer — Q5 Legendary — FREE (95 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 2.7991 |
| Intrepid 3 | 4 | 175 | 2.7991 |
| Observant 3 | 4 | 175 | 2.7991 |
| Worldly 3 | 4 | 175 | 2.7991 |
| Lightfooted 3 | 4 | 175 | 2.7991 |
| Astute 2 | 3 | 150 | 2.3992 |
| Intrepid 2 | 3 | 150 | 2.3992 |
| Observant 2 | 3 | 150 | 2.3992 |
| Worldly 2 | 3 | 150 | 2.3992 |
| Lightfooted 2 | 3 | 150 | 2.3992 |
| Astute 4 | 5 | 125 | 1.9994 |
| Observant 4 | 5 | 125 | 1.9994 |
| Perceptive 4 | 5 | 125 | 1.9994 |
| Thrillseeking 4 | 5 | 125 | 1.9994 |
| Worldly 4 | 5 | 125 | 1.9994 |
| Discerning (Grass) 4 | 5 | 125 | 1.9994 |
| Discerning (Lava) 4 | 5 | 125 | 1.9994 |
| Discerning (Sand) 4 | 5 | 125 | 1.9994 |
| Discerning (Snow) 4 | 5 | 125 | 1.9994 |
| Lightfooted 4 | 5 | 125 | 1.9994 |
| Affectionate 3 | 4 | 175 | 1.0773 |
| Intimidating 3 | 4 | 175 | 1.0773 |
| Sincere 3 | 4 | 175 | 1.0773 |
| Suave 3 | 4 | 175 | 1.0773 |
| Traitorous 3 | 4 | 175 | 1.0773 |
| Underhanded 3 | 4 | 175 | 1.0773 |
| Bright 3 | 4 | 175 | 1.0773 |
| Alluring 3 | 4 | 175 | 1.0773 |
| Beguiling 3 | 4 | 175 | 1.0773 |
| Enticing 3 | 4 | 175 | 1.0773 |
| Fertile 3 | 4 | 175 | 1.0773 |
| Hardy 3 | 4 | 175 | 1.0773 |
| Vigorous 3 | 4 | 175 | 1.0773 |
| Well Endowed 3 | 4 | 175 | 1.0773 |
| Affectionate 2 | 3 | 150 | 0.9234 |
| Aggressive 2 | 3 | 150 | 0.9234 |
| Chivalrous 2 | 3 | 150 | 0.9234 |
| Devoted 2 | 3 | 150 | 0.9234 |
| Engaging 2 | 3 | 150 | 0.9234 |
| Intimidating 2 | 3 | 150 | 0.9234 |
| Lawful 2 | 3 | 150 | 0.9234 |
| Sincere 2 | 3 | 150 | 0.9234 |
| Suave 2 | 3 | 150 | 0.9234 |
| Traitorous 2 | 3 | 150 | 0.9234 |
| Underhanded 2 | 3 | 150 | 0.9234 |
| Bright 2 | 3 | 150 | 0.9234 |
| Alluring 2 | 3 | 150 | 0.9234 |
| Beguiling 2 | 3 | 150 | 0.9234 |
| Enticing 2 | 3 | 150 | 0.9234 |
| Fertile 2 | 3 | 150 | 0.9234 |
| Hardy 2 | 3 | 150 | 0.9234 |
| Vigorous 2 | 3 | 150 | 0.9234 |
| Well Endowed 2 | 3 | 150 | 0.9234 |
| Astute | 2 | 50 | 0.7997 |
| Intrepid | 2 | 50 | 0.7997 |
| Observant | 2 | 50 | 0.7997 |
| Worldly | 2 | 50 | 0.7997 |
| Lightfooted | 2 | 50 | 0.7997 |
| Affectionate 4 | 5 | 125 | 0.7695 |
| Intimidating 4 | 5 | 125 | 0.7695 |
| Sincere 4 | 5 | 125 | 0.7695 |
| Suave 4 | 5 | 125 | 0.7695 |
| Underhanded 4 | 5 | 125 | 0.7695 |
| Bright 4 | 5 | 125 | 0.7695 |
| Devious 4 | 5 | 125 | 0.7695 |
| Alluring 4 | 5 | 125 | 0.7695 |
| Beguiling 4 | 5 | 125 | 0.7695 |
| Fertile 4 | 5 | 125 | 0.7695 |
| Hardy 4 | 5 | 125 | 0.7695 |
| Vigorous 4 | 5 | 125 | 0.7695 |
| Well Endowed 4 | 5 | 125 | 0.7695 |
| Affectionate | 2 | 50 | 0.3078 |
| Aggressive | 2 | 50 | 0.3078 |
| Charismatic | 2 | 50 | 0.3078 |
| Chivalrous | 2 | 50 | 0.3078 |
| Devoted | 2 | 50 | 0.3078 |
| Engaging | 2 | 50 | 0.3078 |
| Greedy | 2 | 50 | 0.3078 |
| Intimidating | 2 | 50 | 0.3078 |
| Lawful | 2 | 50 | 0.3078 |
| Likeable | 2 | 50 | 0.3078 |
| Persuasive | 2 | 50 | 0.3078 |
| Protective | 2 | 50 | 0.3078 |
| Sincere | 2 | 50 | 0.3078 |
| Suave | 2 | 50 | 0.3078 |
| Traitorous | 2 | 50 | 0.3078 |
| Underhanded | 2 | 50 | 0.3078 |
| Bright | 2 | 50 | 0.3078 |
| Alluring | 2 | 50 | 0.3078 |
| Beguiling | 2 | 50 | 0.3078 |
| Enticing | 2 | 50 | 0.3078 |
| Fertile | 2 | 50 | 0.3078 |
| Hardy | 2 | 50 | 0.3078 |
| Vigorous | 2 | 50 | 0.3078 |
| Well Endowed | 2 | 50 | 0.3078 |

### Explorer — Q5 Legendary — PAID (42 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 4.1157 |
| Intrepid 3 | 4 | 175 | 4.1157 |
| Observant 3 | 4 | 175 | 4.1157 |
| Worldly 3 | 4 | 175 | 4.1157 |
| Lightfooted 3 | 4 | 175 | 4.1157 |
| Astute 4 | 5 | 125 | 2.9398 |
| Observant 4 | 5 | 125 | 2.9398 |
| Perceptive 4 | 5 | 125 | 2.9398 |
| Thrillseeking 4 | 5 | 125 | 2.9398 |
| Worldly 4 | 5 | 125 | 2.9398 |
| Discerning (Grass) 4 | 5 | 125 | 2.9398 |
| Discerning (Lava) 4 | 5 | 125 | 2.9398 |
| Discerning (Sand) 4 | 5 | 125 | 2.9398 |
| Discerning (Snow) 4 | 5 | 125 | 2.9398 |
| Lightfooted 4 | 5 | 125 | 2.9398 |
| Affectionate 3 | 4 | 175 | 2.1482 |
| Intimidating 3 | 4 | 175 | 2.1482 |
| Sincere 3 | 4 | 175 | 2.1482 |
| Suave 3 | 4 | 175 | 2.1482 |
| Traitorous 3 | 4 | 175 | 2.1482 |
| Underhanded 3 | 4 | 175 | 2.1482 |
| Bright 3 | 4 | 175 | 2.1482 |
| Alluring 3 | 4 | 175 | 2.1482 |
| Beguiling 3 | 4 | 175 | 2.1482 |
| Enticing 3 | 4 | 175 | 2.1482 |
| Fertile 3 | 4 | 175 | 2.1482 |
| Hardy 3 | 4 | 175 | 2.1482 |
| Vigorous 3 | 4 | 175 | 2.1482 |
| Well Endowed 3 | 4 | 175 | 2.1482 |
| Affectionate 4 | 5 | 125 | 1.5345 |
| Intimidating 4 | 5 | 125 | 1.5345 |
| Sincere 4 | 5 | 125 | 1.5345 |
| Suave 4 | 5 | 125 | 1.5345 |
| Underhanded 4 | 5 | 125 | 1.5345 |
| Bright 4 | 5 | 125 | 1.5345 |
| Devious 4 | 5 | 125 | 1.5345 |
| Alluring 4 | 5 | 125 | 1.5345 |
| Beguiling 4 | 5 | 125 | 1.5345 |
| Fertile 4 | 5 | 125 | 1.5345 |
| Hardy 4 | 5 | 125 | 1.5345 |
| Vigorous 4 | 5 | 125 | 1.5345 |
| Well Endowed 4 | 5 | 125 | 1.5345 |

### Explorer — Q6 Mythical — FREE (98 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 200 | 2.9403 |
| Intrepid 3 | 4 | 200 | 2.9403 |
| Observant 3 | 4 | 200 | 2.9403 |
| Worldly 3 | 4 | 200 | 2.9403 |
| Lightfooted 3 | 4 | 200 | 2.9403 |
| Astute 4 | 5 | 150 | 2.2052 |
| Intrepid 4 | 5 | 150 | 2.2052 |
| Observant 4 | 5 | 150 | 2.2052 |
| Perceptive 4 | 5 | 150 | 2.2052 |
| Thrillseeking 4 | 5 | 150 | 2.2052 |
| Worldly 4 | 5 | 150 | 2.2052 |
| Discerning (Grass) 4 | 5 | 150 | 2.2052 |
| Discerning (Lava) 4 | 5 | 150 | 2.2052 |
| Discerning (Sand) 4 | 5 | 150 | 2.2052 |
| Discerning (Snow) 4 | 5 | 150 | 2.2052 |
| Lightfooted 4 | 5 | 150 | 2.2052 |
| Astute 2 | 3 | 125 | 1.8377 |
| Intrepid 2 | 3 | 125 | 1.8377 |
| Observant 2 | 3 | 125 | 1.8377 |
| Worldly 2 | 3 | 125 | 1.8377 |
| Lightfooted 2 | 3 | 125 | 1.8377 |
| Affectionate 3 | 4 | 200 | 1.2465 |
| Intimidating 3 | 4 | 200 | 1.2465 |
| Sincere 3 | 4 | 200 | 1.2465 |
| Suave 3 | 4 | 200 | 1.2465 |
| Traitorous 3 | 4 | 200 | 1.2465 |
| Underhanded 3 | 4 | 200 | 1.2465 |
| Bright 3 | 4 | 200 | 1.2465 |
| Alluring 3 | 4 | 200 | 1.2465 |
| Beguiling 3 | 4 | 200 | 1.2465 |
| Enticing 3 | 4 | 200 | 1.2465 |
| Fertile 3 | 4 | 200 | 1.2465 |
| Hardy 3 | 4 | 200 | 1.2465 |
| Vigorous 3 | 4 | 200 | 1.2465 |
| Well Endowed 3 | 4 | 200 | 1.2465 |
| Affectionate 4 | 5 | 150 | 0.9349 |
| Intimidating 4 | 5 | 150 | 0.9349 |
| Sincere 4 | 5 | 150 | 0.9349 |
| Suave 4 | 5 | 150 | 0.9349 |
| Traitorous 4 | 5 | 150 | 0.9349 |
| Underhanded 4 | 5 | 150 | 0.9349 |
| Bright 4 | 5 | 150 | 0.9349 |
| Devious 4 | 5 | 150 | 0.9349 |
| Alluring 4 | 5 | 150 | 0.9349 |
| Beguiling 4 | 5 | 150 | 0.9349 |
| Enticing 4 | 5 | 150 | 0.9349 |
| Fertile 4 | 5 | 150 | 0.9349 |
| Hardy 4 | 5 | 150 | 0.9349 |
| Vigorous 4 | 5 | 150 | 0.9349 |
| Well Endowed 4 | 5 | 150 | 0.9349 |
| Affectionate 2 | 3 | 125 | 0.7790 |
| Aggressive 2 | 3 | 125 | 0.7790 |
| Chivalrous 2 | 3 | 125 | 0.7790 |
| Devoted 2 | 3 | 125 | 0.7790 |
| Engaging 2 | 3 | 125 | 0.7790 |
| Intimidating 2 | 3 | 125 | 0.7790 |
| Lawful 2 | 3 | 125 | 0.7790 |
| Sincere 2 | 3 | 125 | 0.7790 |
| Suave 2 | 3 | 125 | 0.7790 |
| Traitorous 2 | 3 | 125 | 0.7790 |
| Underhanded 2 | 3 | 125 | 0.7790 |
| Bright 2 | 3 | 125 | 0.7790 |
| Alluring 2 | 3 | 125 | 0.7790 |
| Beguiling 2 | 3 | 125 | 0.7790 |
| Enticing 2 | 3 | 125 | 0.7790 |
| Fertile 2 | 3 | 125 | 0.7790 |
| Hardy 2 | 3 | 125 | 0.7790 |
| Vigorous 2 | 3 | 125 | 0.7790 |
| Well Endowed 2 | 3 | 125 | 0.7790 |
| Astute | 2 | 25 | 0.3675 |
| Intrepid | 2 | 25 | 0.3675 |
| Observant | 2 | 25 | 0.3675 |
| Worldly | 2 | 25 | 0.3675 |
| Lightfooted | 2 | 25 | 0.3675 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Explorer — Q6 Mythical — PAID (45 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 200 | 3.7722 |
| Intrepid 3 | 4 | 200 | 3.7722 |
| Observant 3 | 4 | 200 | 3.7722 |
| Worldly 3 | 4 | 200 | 3.7722 |
| Lightfooted 3 | 4 | 200 | 3.7722 |
| Astute 4 | 5 | 150 | 2.8291 |
| Intrepid 4 | 5 | 150 | 2.8291 |
| Observant 4 | 5 | 150 | 2.8291 |
| Perceptive 4 | 5 | 150 | 2.8291 |
| Thrillseeking 4 | 5 | 150 | 2.8291 |
| Worldly 4 | 5 | 150 | 2.8291 |
| Discerning (Grass) 4 | 5 | 150 | 2.8291 |
| Discerning (Lava) 4 | 5 | 150 | 2.8291 |
| Discerning (Sand) 4 | 5 | 150 | 2.8291 |
| Discerning (Snow) 4 | 5 | 150 | 2.8291 |
| Lightfooted 4 | 5 | 150 | 2.8291 |
| Affectionate 3 | 4 | 200 | 1.9809 |
| Intimidating 3 | 4 | 200 | 1.9809 |
| Sincere 3 | 4 | 200 | 1.9809 |
| Suave 3 | 4 | 200 | 1.9809 |
| Traitorous 3 | 4 | 200 | 1.9809 |
| Underhanded 3 | 4 | 200 | 1.9809 |
| Bright 3 | 4 | 200 | 1.9809 |
| Alluring 3 | 4 | 200 | 1.9809 |
| Beguiling 3 | 4 | 200 | 1.9809 |
| Enticing 3 | 4 | 200 | 1.9809 |
| Fertile 3 | 4 | 200 | 1.9809 |
| Hardy 3 | 4 | 200 | 1.9809 |
| Vigorous 3 | 4 | 200 | 1.9809 |
| Well Endowed 3 | 4 | 200 | 1.9809 |
| Affectionate 4 | 5 | 150 | 1.4857 |
| Intimidating 4 | 5 | 150 | 1.4857 |
| Sincere 4 | 5 | 150 | 1.4857 |
| Suave 4 | 5 | 150 | 1.4857 |
| Traitorous 4 | 5 | 150 | 1.4857 |
| Underhanded 4 | 5 | 150 | 1.4857 |
| Bright 4 | 5 | 150 | 1.4857 |
| Devious 4 | 5 | 150 | 1.4857 |
| Alluring 4 | 5 | 150 | 1.4857 |
| Beguiling 4 | 5 | 150 | 1.4857 |
| Enticing 4 | 5 | 150 | 1.4857 |
| Fertile 4 | 5 | 150 | 1.4857 |
| Hardy 4 | 5 | 150 | 1.4857 |
| Vigorous 4 | 5 | 150 | 1.4857 |
| Well Endowed 4 | 5 | 150 | 1.4857 |

## Adventurer (`explorer2`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 134 | Astute 2 (1.98%), Intrepid 2 (1.98%), Observant 2 (1.98%) | 38 | Perceptive 3 (6.51%) |
| 2 Normal | 155 | Astute 2 (1.73%), Intrepid 2 (1.73%), Observant 2 (1.73%) | 60 | Astute 3 (3.42%) |
| 3 Impressive | 153 | Astute 2 (1.58%), Intrepid 2 (1.58%), Observant 2 (1.58%) | 60 | Astute 3 (3.22%) |
| 4 Exceptional | 162 | Astute 3 (1.58%), Intrepid 3 (1.58%), Observant 3 (1.58%) | 69 | Astute 3 (2.99%) |
| 5 Legendary | 95 | Astute 3 (2.80%), Intrepid 3 (2.80%), Observant 3 (2.80%) | 42 | Astute 3 (4.12%) |
| 6 Mythical | 98 | Astute 3 (2.94%), Intrepid 3 (2.94%), Observant 3 (2.94%) | 45 | Astute 3 (3.77%) |

### Adventurer — Q1 Runt — FREE (134 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 225 | 1.9820 |
| Intrepid 2 | 3 | 225 | 1.9820 |
| Observant 2 | 3 | 225 | 1.9820 |
| Perceptive 2 | 3 | 225 | 1.9820 |
| Thrillseeking 2 | 3 | 225 | 1.9820 |
| Worldly 2 | 3 | 225 | 1.9820 |
| Discerning (Grass) 2 | 3 | 225 | 1.9820 |
| Discerning (Lava) 2 | 3 | 225 | 1.9820 |
| Discerning (Sand) 2 | 3 | 225 | 1.9820 |
| Discerning (Snow) 2 | 3 | 225 | 1.9820 |
| Lightfooted 2 | 3 | 225 | 1.9820 |
| Astute | 2 | 175 | 1.5416 |
| Cowardly | 2 | 175 | 1.5416 |
| Intrepid | 2 | 175 | 1.5416 |
| Nervous | 2 | 175 | 1.5416 |
| Observant | 2 | 175 | 1.5416 |
| Perceptive | 2 | 175 | 1.5416 |
| Thrillseeking | 2 | 175 | 1.5416 |
| Worldly | 2 | 175 | 1.5416 |
| Discerning (Grass) | 2 | 175 | 1.5416 |
| Discerning (Lava) | 2 | 175 | 1.5416 |
| Discerning (Sand) | 2 | 175 | 1.5416 |
| Discerning (Snow) | 2 | 175 | 1.5416 |
| Acrophobic | 2 | 175 | 1.5416 |
| Nyctophobic | 2 | 175 | 1.5416 |
| Lightfooted | 2 | 175 | 1.5416 |
| Affectionate 2 | 3 | 225 | 0.7342 |
| Aggressive 2 | 3 | 225 | 0.7342 |
| Bashful 2 | 3 | 225 | 0.7342 |
| Boorish 2 | 3 | 225 | 0.7342 |
| Chivalrous 2 | 3 | 225 | 0.7342 |
| Corrupt 2 | 3 | 225 | 0.7342 |
| Devoted 2 | 3 | 225 | 0.7342 |
| Disingenuous 2 | 3 | 225 | 0.7342 |
| Engaging 2 | 3 | 225 | 0.7342 |
| Foul Mouthed 2 | 3 | 225 | 0.7342 |
| Intimidating 2 | 3 | 225 | 0.7342 |
| Lawful 2 | 3 | 225 | 0.7342 |
| Protective 2 | 3 | 225 | 0.7342 |
| Pugilistic 2 | 3 | 225 | 0.7342 |
| Shady 2 | 3 | 225 | 0.7342 |
| Sincere 2 | 3 | 225 | 0.7342 |
| Suave 2 | 3 | 225 | 0.7342 |
| Traitorous 2 | 3 | 225 | 0.7342 |
| Underhanded 2 | 3 | 225 | 0.7342 |
| Unfriendly 2 | 3 | 225 | 0.7342 |
| Bright 2 | 3 | 225 | 0.7342 |
| Devious 2 | 3 | 225 | 0.7342 |
| Alluring 2 | 3 | 225 | 0.7342 |
| Beguiling 2 | 3 | 225 | 0.7342 |
| Enticing 2 | 3 | 225 | 0.7342 |
| Fertile 2 | 3 | 225 | 0.7342 |
| Hardy 2 | 3 | 225 | 0.7342 |
| Vigorous 2 | 3 | 225 | 0.7342 |
| Perceptive 3 | 4 | 75 | 0.6607 |
| Thrillseeking 3 | 4 | 75 | 0.6607 |
| Discerning (Grass) 3 | 4 | 75 | 0.6607 |
| Discerning (Lava) 3 | 4 | 75 | 0.6607 |
| Discerning (Sand) 3 | 4 | 75 | 0.6607 |
| Discerning (Snow) 3 | 4 | 75 | 0.6607 |
| Lightfooted 3 | 4 | 75 | 0.6607 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Affectionate 3 | 4 | 75 | 0.2447 |
| Aggressive 3 | 4 | 75 | 0.2447 |
| Bashful 3 | 4 | 75 | 0.2447 |
| Boorish 3 | 4 | 75 | 0.2447 |
| Corrupt 3 | 4 | 75 | 0.2447 |
| Disingenuous 3 | 4 | 75 | 0.2447 |
| Foul Mouthed 3 | 4 | 75 | 0.2447 |
| Lawful 3 | 4 | 75 | 0.2447 |
| Pugilistic 3 | 4 | 75 | 0.2447 |
| Shady 3 | 4 | 75 | 0.2447 |
| Sincere 3 | 4 | 75 | 0.2447 |
| Underhanded 3 | 4 | 75 | 0.2447 |
| Unfriendly 3 | 4 | 75 | 0.2447 |
| Bright 3 | 4 | 75 | 0.2447 |
| Devious 3 | 4 | 75 | 0.2447 |
| Alluring 3 | 4 | 75 | 0.2447 |
| Beguiling 3 | 4 | 75 | 0.2447 |
| Fertile 3 | 4 | 75 | 0.2447 |
| Hardy 3 | 4 | 75 | 0.2447 |
| Observant 4 | 5 | 25 | 0.2202 |
| Perceptive 4 | 5 | 25 | 0.2202 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Adventurer — Q1 Runt — PAID (38 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Perceptive 3 | 4 | 75 | 6.5104 |
| Thrillseeking 3 | 4 | 75 | 6.5104 |
| Discerning (Grass) 3 | 4 | 75 | 6.5104 |
| Discerning (Lava) 3 | 4 | 75 | 6.5104 |
| Discerning (Sand) 3 | 4 | 75 | 6.5104 |
| Discerning (Snow) 3 | 4 | 75 | 6.5104 |
| Lightfooted 3 | 4 | 75 | 6.5104 |
| Affectionate 3 | 4 | 75 | 2.2427 |
| Aggressive 3 | 4 | 75 | 2.2427 |
| Bashful 3 | 4 | 75 | 2.2427 |
| Boorish 3 | 4 | 75 | 2.2427 |
| Corrupt 3 | 4 | 75 | 2.2427 |
| Disingenuous 3 | 4 | 75 | 2.2427 |
| Foul Mouthed 3 | 4 | 75 | 2.2427 |
| Lawful 3 | 4 | 75 | 2.2427 |
| Pugilistic 3 | 4 | 75 | 2.2427 |
| Shady 3 | 4 | 75 | 2.2427 |
| Sincere 3 | 4 | 75 | 2.2427 |
| Underhanded 3 | 4 | 75 | 2.2427 |
| Unfriendly 3 | 4 | 75 | 2.2427 |
| Bright 3 | 4 | 75 | 2.2427 |
| Devious 3 | 4 | 75 | 2.2427 |
| Alluring 3 | 4 | 75 | 2.2427 |
| Beguiling 3 | 4 | 75 | 2.2427 |
| Fertile 3 | 4 | 75 | 2.2427 |
| Hardy 3 | 4 | 75 | 2.2427 |
| Observant 4 | 5 | 25 | 2.1701 |
| Perceptive 4 | 5 | 25 | 2.1701 |
| Affectionate 4 | 5 | 25 | 0.7476 |
| Aggressive 4 | 5 | 25 | 0.7476 |
| Bashful 4 | 5 | 25 | 0.7476 |
| Boorish 4 | 5 | 25 | 0.7476 |
| Disingenuous 4 | 5 | 25 | 0.7476 |
| Foul Mouthed 4 | 5 | 25 | 0.7476 |
| Pugilistic 4 | 5 | 25 | 0.7476 |
| Underhanded 4 | 5 | 25 | 0.7476 |
| Unfriendly 4 | 5 | 25 | 0.7476 |
| Alluring 4 | 5 | 25 | 0.7476 |

### Adventurer — Q2 Normal — FREE (155 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 200 | 1.7313 |
| Intrepid 2 | 3 | 200 | 1.7313 |
| Observant 2 | 3 | 200 | 1.7313 |
| Perceptive 2 | 3 | 200 | 1.7313 |
| Thrillseeking 2 | 3 | 200 | 1.7313 |
| Worldly 2 | 3 | 200 | 1.7313 |
| Discerning (Grass) 2 | 3 | 200 | 1.7313 |
| Discerning (Lava) 2 | 3 | 200 | 1.7313 |
| Discerning (Sand) 2 | 3 | 200 | 1.7313 |
| Discerning (Snow) 2 | 3 | 200 | 1.7313 |
| Lightfooted 2 | 3 | 200 | 1.7313 |
| Astute | 2 | 125 | 1.0821 |
| Astute 3 | 4 | 125 | 1.0821 |
| Cowardly | 2 | 125 | 1.0821 |
| Intrepid | 2 | 125 | 1.0821 |
| Intrepid 3 | 4 | 125 | 1.0821 |
| Nervous | 2 | 125 | 1.0821 |
| Observant | 2 | 125 | 1.0821 |
| Observant 3 | 4 | 125 | 1.0821 |
| Perceptive | 2 | 125 | 1.0821 |
| Perceptive 3 | 4 | 125 | 1.0821 |
| Thrillseeking | 2 | 125 | 1.0821 |
| Thrillseeking 3 | 4 | 125 | 1.0821 |
| Worldly | 2 | 125 | 1.0821 |
| Worldly 3 | 4 | 125 | 1.0821 |
| Discerning (Grass) | 2 | 125 | 1.0821 |
| Discerning (Grass) 3 | 4 | 125 | 1.0821 |
| Discerning (Lava) | 2 | 125 | 1.0821 |
| Discerning (Lava) 3 | 4 | 125 | 1.0821 |
| Discerning (Sand) | 2 | 125 | 1.0821 |
| Discerning (Sand) 3 | 4 | 125 | 1.0821 |
| Discerning (Snow) | 2 | 125 | 1.0821 |
| Discerning (Snow) 3 | 4 | 125 | 1.0821 |
| Nyctophobic | 2 | 125 | 1.0821 |
| Lightfooted | 2 | 125 | 1.0821 |
| Lightfooted 3 | 4 | 125 | 1.0821 |
| Affectionate 2 | 3 | 200 | 0.6792 |
| Aggressive 2 | 3 | 200 | 0.6792 |
| Bashful 2 | 3 | 200 | 0.6792 |
| Boorish 2 | 3 | 200 | 0.6792 |
| Chivalrous 2 | 3 | 200 | 0.6792 |
| Corrupt 2 | 3 | 200 | 0.6792 |
| Devoted 2 | 3 | 200 | 0.6792 |
| Disingenuous 2 | 3 | 200 | 0.6792 |
| Engaging 2 | 3 | 200 | 0.6792 |
| Foul Mouthed 2 | 3 | 200 | 0.6792 |
| Intimidating 2 | 3 | 200 | 0.6792 |
| Lawful 2 | 3 | 200 | 0.6792 |
| Protective 2 | 3 | 200 | 0.6792 |
| Pugilistic 2 | 3 | 200 | 0.6792 |
| Shady 2 | 3 | 200 | 0.6792 |
| Sincere 2 | 3 | 200 | 0.6792 |
| Suave 2 | 3 | 200 | 0.6792 |
| Traitorous 2 | 3 | 200 | 0.6792 |
| Underhanded 2 | 3 | 200 | 0.6792 |
| Unfriendly 2 | 3 | 200 | 0.6792 |
| Bright 2 | 3 | 200 | 0.6792 |
| Devious 2 | 3 | 200 | 0.6792 |
| Alluring 2 | 3 | 200 | 0.6792 |
| Beguiling 2 | 3 | 200 | 0.6792 |
| Enticing 2 | 3 | 200 | 0.6792 |
| Fertile 2 | 3 | 200 | 0.6792 |
| Hardy 2 | 3 | 200 | 0.6792 |
| Vigorous 2 | 3 | 200 | 0.6792 |
| Well Endowed 2 | 3 | 200 | 0.6792 |
| Observant 4 | 5 | 50 | 0.4328 |
| Perceptive 4 | 5 | 50 | 0.4328 |
| Thrillseeking 4 | 5 | 50 | 0.4328 |
| Worldly 4 | 5 | 50 | 0.4328 |
| Discerning (Grass) 4 | 5 | 50 | 0.4328 |
| Discerning (Lava) 4 | 5 | 50 | 0.4328 |
| Discerning (Sand) 4 | 5 | 50 | 0.4328 |
| Discerning (Snow) 4 | 5 | 50 | 0.4328 |
| Lightfooted 4 | 5 | 50 | 0.4328 |
| Affectionate | 2 | 125 | 0.4245 |
| Affectionate 3 | 4 | 125 | 0.4245 |
| Aggressive | 2 | 125 | 0.4245 |
| Aggressive 3 | 4 | 125 | 0.4245 |
| Bashful | 2 | 125 | 0.4245 |
| Bashful 3 | 4 | 125 | 0.4245 |
| Boorish | 2 | 125 | 0.4245 |
| Boorish 3 | 4 | 125 | 0.4245 |
| Charismatic | 2 | 125 | 0.4245 |
| Chivalrous | 2 | 125 | 0.4245 |
| Corrupt | 2 | 125 | 0.4245 |
| Corrupt 3 | 4 | 125 | 0.4245 |
| Devoted | 2 | 125 | 0.4245 |
| Disingenuous | 2 | 125 | 0.4245 |
| Disingenuous 3 | 4 | 125 | 0.4245 |
| Engaging | 2 | 125 | 0.4245 |
| Foul Mouthed | 2 | 125 | 0.4245 |
| Foul Mouthed 3 | 4 | 125 | 0.4245 |
| Greedy | 2 | 125 | 0.4245 |
| Intimidating | 2 | 125 | 0.4245 |
| Intimidating 3 | 4 | 125 | 0.4245 |
| Lawful | 2 | 125 | 0.4245 |
| Lawful 3 | 4 | 125 | 0.4245 |
| Likeable | 2 | 125 | 0.4245 |
| Melancholic | 2 | 125 | 0.4245 |
| Persuasive | 2 | 125 | 0.4245 |
| Protective | 2 | 125 | 0.4245 |
| Protective 3 | 4 | 125 | 0.4245 |
| Pugilistic | 2 | 125 | 0.4245 |
| Pugilistic 3 | 4 | 125 | 0.4245 |
| Shady | 2 | 125 | 0.4245 |
| Shady 3 | 4 | 125 | 0.4245 |
| Sincere | 2 | 125 | 0.4245 |
| Sincere 3 | 4 | 125 | 0.4245 |
| Suave | 2 | 125 | 0.4245 |
| Suave 3 | 4 | 125 | 0.4245 |
| Traitorous | 2 | 125 | 0.4245 |
| Traitorous 3 | 4 | 125 | 0.4245 |
| Underhanded | 2 | 125 | 0.4245 |
| Underhanded 3 | 4 | 125 | 0.4245 |
| Unfriendly | 2 | 125 | 0.4245 |
| Unfriendly 3 | 4 | 125 | 0.4245 |
| Unreliable | 2 | 125 | 0.4245 |
| Bright | 2 | 125 | 0.4245 |
| Bright 3 | 4 | 125 | 0.4245 |
| Devious | 2 | 125 | 0.4245 |
| Devious 3 | 4 | 125 | 0.4245 |
| Impressionable | 2 | 125 | 0.4245 |
| Naive | 2 | 125 | 0.4245 |
| Genophobic | 2 | 125 | 0.4245 |
| Alluring | 2 | 125 | 0.4245 |
| Alluring 3 | 4 | 125 | 0.4245 |
| Beguiling | 2 | 125 | 0.4245 |
| Beguiling 3 | 4 | 125 | 0.4245 |
| Enticing | 2 | 125 | 0.4245 |
| Fertile | 2 | 125 | 0.4245 |
| Fertile 3 | 4 | 125 | 0.4245 |
| Hardy | 2 | 125 | 0.4245 |
| Hardy 3 | 4 | 125 | 0.4245 |
| Hemophilic | 2 | 125 | 0.4245 |
| Repulsive | 2 | 125 | 0.4245 |
| Unsightly | 2 | 125 | 0.4245 |
| Vigorous | 2 | 125 | 0.4245 |
| Vigorous 3 | 4 | 125 | 0.4245 |
| Well Endowed | 2 | 125 | 0.4245 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Adventurer — Q2 Normal — PAID (60 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 125 | 3.4228 |
| Intrepid 3 | 4 | 125 | 3.4228 |
| Observant 3 | 4 | 125 | 3.4228 |
| Perceptive 3 | 4 | 125 | 3.4228 |
| Thrillseeking 3 | 4 | 125 | 3.4228 |
| Worldly 3 | 4 | 125 | 3.4228 |
| Discerning (Grass) 3 | 4 | 125 | 3.4228 |
| Discerning (Lava) 3 | 4 | 125 | 3.4228 |
| Discerning (Sand) 3 | 4 | 125 | 3.4228 |
| Discerning (Snow) 3 | 4 | 125 | 3.4228 |
| Lightfooted 3 | 4 | 125 | 3.4228 |
| Affectionate 3 | 4 | 125 | 1.6456 |
| Aggressive 3 | 4 | 125 | 1.6456 |
| Bashful 3 | 4 | 125 | 1.6456 |
| Boorish 3 | 4 | 125 | 1.6456 |
| Corrupt 3 | 4 | 125 | 1.6456 |
| Disingenuous 3 | 4 | 125 | 1.6456 |
| Foul Mouthed 3 | 4 | 125 | 1.6456 |
| Intimidating 3 | 4 | 125 | 1.6456 |
| Lawful 3 | 4 | 125 | 1.6456 |
| Protective 3 | 4 | 125 | 1.6456 |
| Pugilistic 3 | 4 | 125 | 1.6456 |
| Shady 3 | 4 | 125 | 1.6456 |
| Sincere 3 | 4 | 125 | 1.6456 |
| Suave 3 | 4 | 125 | 1.6456 |
| Traitorous 3 | 4 | 125 | 1.6456 |
| Underhanded 3 | 4 | 125 | 1.6456 |
| Unfriendly 3 | 4 | 125 | 1.6456 |
| Bright 3 | 4 | 125 | 1.6456 |
| Devious 3 | 4 | 125 | 1.6456 |
| Alluring 3 | 4 | 125 | 1.6456 |
| Beguiling 3 | 4 | 125 | 1.6456 |
| Fertile 3 | 4 | 125 | 1.6456 |
| Hardy 3 | 4 | 125 | 1.6456 |
| Vigorous 3 | 4 | 125 | 1.6456 |
| Observant 4 | 5 | 50 | 1.3691 |
| Perceptive 4 | 5 | 50 | 1.3691 |
| Thrillseeking 4 | 5 | 50 | 1.3691 |
| Worldly 4 | 5 | 50 | 1.3691 |
| Discerning (Grass) 4 | 5 | 50 | 1.3691 |
| Discerning (Lava) 4 | 5 | 50 | 1.3691 |
| Discerning (Sand) 4 | 5 | 50 | 1.3691 |
| Discerning (Snow) 4 | 5 | 50 | 1.3691 |
| Lightfooted 4 | 5 | 50 | 1.3691 |
| Affectionate 4 | 5 | 50 | 0.6583 |
| Aggressive 4 | 5 | 50 | 0.6583 |
| Bashful 4 | 5 | 50 | 0.6583 |
| Boorish 4 | 5 | 50 | 0.6583 |
| Disingenuous 4 | 5 | 50 | 0.6583 |
| Foul Mouthed 4 | 5 | 50 | 0.6583 |
| Pugilistic 4 | 5 | 50 | 0.6583 |
| Sincere 4 | 5 | 50 | 0.6583 |
| Underhanded 4 | 5 | 50 | 0.6583 |
| Unfriendly 4 | 5 | 50 | 0.6583 |
| Bright 4 | 5 | 50 | 0.6583 |
| Devious 4 | 5 | 50 | 0.6583 |
| Alluring 4 | 5 | 50 | 0.6583 |
| Beguiling 4 | 5 | 50 | 0.6583 |
| Fertile 4 | 5 | 50 | 0.6583 |
| Hardy 4 | 5 | 50 | 0.6583 |

### Adventurer — Q3 Impressive — FREE (153 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 175 | 1.5763 |
| Intrepid 2 | 3 | 175 | 1.5763 |
| Observant 2 | 3 | 175 | 1.5763 |
| Perceptive 2 | 3 | 175 | 1.5763 |
| Thrillseeking 2 | 3 | 175 | 1.5763 |
| Worldly 2 | 3 | 175 | 1.5763 |
| Discerning (Grass) 2 | 3 | 175 | 1.5763 |
| Discerning (Lava) 2 | 3 | 175 | 1.5763 |
| Discerning (Sand) 2 | 3 | 175 | 1.5763 |
| Discerning (Snow) 2 | 3 | 175 | 1.5763 |
| Lightfooted 2 | 3 | 175 | 1.5763 |
| Astute 3 | 4 | 150 | 1.3511 |
| Intrepid 3 | 4 | 150 | 1.3511 |
| Observant 3 | 4 | 150 | 1.3511 |
| Perceptive 3 | 4 | 150 | 1.3511 |
| Thrillseeking 3 | 4 | 150 | 1.3511 |
| Worldly 3 | 4 | 150 | 1.3511 |
| Discerning (Grass) 3 | 4 | 150 | 1.3511 |
| Discerning (Lava) 3 | 4 | 150 | 1.3511 |
| Discerning (Sand) 3 | 4 | 150 | 1.3511 |
| Discerning (Snow) 3 | 4 | 150 | 1.3511 |
| Lightfooted 3 | 4 | 150 | 1.3511 |
| Astute | 2 | 100 | 0.9007 |
| Cowardly | 2 | 100 | 0.9007 |
| Intrepid | 2 | 100 | 0.9007 |
| Nervous | 2 | 100 | 0.9007 |
| Observant | 2 | 100 | 0.9007 |
| Perceptive | 2 | 100 | 0.9007 |
| Thrillseeking | 2 | 100 | 0.9007 |
| Worldly | 2 | 100 | 0.9007 |
| Discerning (Grass) | 2 | 100 | 0.9007 |
| Discerning (Lava) | 2 | 100 | 0.9007 |
| Discerning (Sand) | 2 | 100 | 0.9007 |
| Discerning (Snow) | 2 | 100 | 0.9007 |
| Lightfooted | 2 | 100 | 0.9007 |
| Observant 4 | 5 | 75 | 0.6756 |
| Perceptive 4 | 5 | 75 | 0.6756 |
| Thrillseeking 4 | 5 | 75 | 0.6756 |
| Worldly 4 | 5 | 75 | 0.6756 |
| Discerning (Grass) 4 | 5 | 75 | 0.6756 |
| Discerning (Lava) 4 | 5 | 75 | 0.6756 |
| Discerning (Sand) 4 | 5 | 75 | 0.6756 |
| Discerning (Snow) 4 | 5 | 75 | 0.6756 |
| Lightfooted 4 | 5 | 75 | 0.6756 |
| Affectionate 2 | 3 | 175 | 0.6307 |
| Aggressive 2 | 3 | 175 | 0.6307 |
| Bashful 2 | 3 | 175 | 0.6307 |
| Boorish 2 | 3 | 175 | 0.6307 |
| Chivalrous 2 | 3 | 175 | 0.6307 |
| Corrupt 2 | 3 | 175 | 0.6307 |
| Devoted 2 | 3 | 175 | 0.6307 |
| Disingenuous 2 | 3 | 175 | 0.6307 |
| Engaging 2 | 3 | 175 | 0.6307 |
| Foul Mouthed 2 | 3 | 175 | 0.6307 |
| Intimidating 2 | 3 | 175 | 0.6307 |
| Lawful 2 | 3 | 175 | 0.6307 |
| Protective 2 | 3 | 175 | 0.6307 |
| Pugilistic 2 | 3 | 175 | 0.6307 |
| Shady 2 | 3 | 175 | 0.6307 |
| Sincere 2 | 3 | 175 | 0.6307 |
| Suave 2 | 3 | 175 | 0.6307 |
| Traitorous 2 | 3 | 175 | 0.6307 |
| Underhanded 2 | 3 | 175 | 0.6307 |
| Unfriendly 2 | 3 | 175 | 0.6307 |
| Bright 2 | 3 | 175 | 0.6307 |
| Devious 2 | 3 | 175 | 0.6307 |
| Alluring 2 | 3 | 175 | 0.6307 |
| Beguiling 2 | 3 | 175 | 0.6307 |
| Enticing 2 | 3 | 175 | 0.6307 |
| Fertile 2 | 3 | 175 | 0.6307 |
| Hardy 2 | 3 | 175 | 0.6307 |
| Vigorous 2 | 3 | 175 | 0.6307 |
| Well Endowed 2 | 3 | 175 | 0.6307 |
| Affectionate 3 | 4 | 150 | 0.5406 |
| Aggressive 3 | 4 | 150 | 0.5406 |
| Bashful 3 | 4 | 150 | 0.5406 |
| Boorish 3 | 4 | 150 | 0.5406 |
| Corrupt 3 | 4 | 150 | 0.5406 |
| Disingenuous 3 | 4 | 150 | 0.5406 |
| Foul Mouthed 3 | 4 | 150 | 0.5406 |
| Intimidating 3 | 4 | 150 | 0.5406 |
| Lawful 3 | 4 | 150 | 0.5406 |
| Protective 3 | 4 | 150 | 0.5406 |
| Pugilistic 3 | 4 | 150 | 0.5406 |
| Shady 3 | 4 | 150 | 0.5406 |
| Sincere 3 | 4 | 150 | 0.5406 |
| Suave 3 | 4 | 150 | 0.5406 |
| Traitorous 3 | 4 | 150 | 0.5406 |
| Underhanded 3 | 4 | 150 | 0.5406 |
| Unfriendly 3 | 4 | 150 | 0.5406 |
| Bright 3 | 4 | 150 | 0.5406 |
| Devious 3 | 4 | 150 | 0.5406 |
| Alluring 3 | 4 | 150 | 0.5406 |
| Beguiling 3 | 4 | 150 | 0.5406 |
| Fertile 3 | 4 | 150 | 0.5406 |
| Hardy 3 | 4 | 150 | 0.5406 |
| Vigorous 3 | 4 | 150 | 0.5406 |
| Affectionate | 2 | 100 | 0.3604 |
| Aggressive | 2 | 100 | 0.3604 |
| Bashful | 2 | 100 | 0.3604 |
| Boorish | 2 | 100 | 0.3604 |
| Charismatic | 2 | 100 | 0.3604 |
| Chivalrous | 2 | 100 | 0.3604 |
| Corrupt | 2 | 100 | 0.3604 |
| Devoted | 2 | 100 | 0.3604 |
| Disingenuous | 2 | 100 | 0.3604 |
| Engaging | 2 | 100 | 0.3604 |
| Foul Mouthed | 2 | 100 | 0.3604 |
| Greedy | 2 | 100 | 0.3604 |
| Intimidating | 2 | 100 | 0.3604 |
| Lawful | 2 | 100 | 0.3604 |
| Likeable | 2 | 100 | 0.3604 |
| Melancholic | 2 | 100 | 0.3604 |
| Persuasive | 2 | 100 | 0.3604 |
| Protective | 2 | 100 | 0.3604 |
| Pugilistic | 2 | 100 | 0.3604 |
| Shady | 2 | 100 | 0.3604 |
| Sincere | 2 | 100 | 0.3604 |
| Suave | 2 | 100 | 0.3604 |
| Traitorous | 2 | 100 | 0.3604 |
| Underhanded | 2 | 100 | 0.3604 |
| Unfriendly | 2 | 100 | 0.3604 |
| Unreliable | 2 | 100 | 0.3604 |
| Bright | 2 | 100 | 0.3604 |
| Devious | 2 | 100 | 0.3604 |
| Impressionable | 2 | 100 | 0.3604 |
| Naive | 2 | 100 | 0.3604 |
| Alluring | 2 | 100 | 0.3604 |
| Beguiling | 2 | 100 | 0.3604 |
| Enticing | 2 | 100 | 0.3604 |
| Fertile | 2 | 100 | 0.3604 |
| Hardy | 2 | 100 | 0.3604 |
| Hemophilic | 2 | 100 | 0.3604 |
| Repulsive | 2 | 100 | 0.3604 |
| Unsightly | 2 | 100 | 0.3604 |
| Vigorous | 2 | 100 | 0.3604 |
| Well Endowed | 2 | 100 | 0.3604 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Adventurer — Q3 Impressive — PAID (60 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 150 | 3.2244 |
| Intrepid 3 | 4 | 150 | 3.2244 |
| Observant 3 | 4 | 150 | 3.2244 |
| Perceptive 3 | 4 | 150 | 3.2244 |
| Thrillseeking 3 | 4 | 150 | 3.2244 |
| Worldly 3 | 4 | 150 | 3.2244 |
| Discerning (Grass) 3 | 4 | 150 | 3.2244 |
| Discerning (Lava) 3 | 4 | 150 | 3.2244 |
| Discerning (Sand) 3 | 4 | 150 | 3.2244 |
| Discerning (Snow) 3 | 4 | 150 | 3.2244 |
| Lightfooted 3 | 4 | 150 | 3.2244 |
| Observant 4 | 5 | 75 | 1.6122 |
| Perceptive 4 | 5 | 75 | 1.6122 |
| Thrillseeking 4 | 5 | 75 | 1.6122 |
| Worldly 4 | 5 | 75 | 1.6122 |
| Discerning (Grass) 4 | 5 | 75 | 1.6122 |
| Discerning (Lava) 4 | 5 | 75 | 1.6122 |
| Discerning (Sand) 4 | 5 | 75 | 1.6122 |
| Discerning (Snow) 4 | 5 | 75 | 1.6122 |
| Lightfooted 4 | 5 | 75 | 1.6122 |
| Affectionate 3 | 4 | 150 | 1.5632 |
| Aggressive 3 | 4 | 150 | 1.5632 |
| Bashful 3 | 4 | 150 | 1.5632 |
| Boorish 3 | 4 | 150 | 1.5632 |
| Corrupt 3 | 4 | 150 | 1.5632 |
| Disingenuous 3 | 4 | 150 | 1.5632 |
| Foul Mouthed 3 | 4 | 150 | 1.5632 |
| Intimidating 3 | 4 | 150 | 1.5632 |
| Lawful 3 | 4 | 150 | 1.5632 |
| Protective 3 | 4 | 150 | 1.5632 |
| Pugilistic 3 | 4 | 150 | 1.5632 |
| Shady 3 | 4 | 150 | 1.5632 |
| Sincere 3 | 4 | 150 | 1.5632 |
| Suave 3 | 4 | 150 | 1.5632 |
| Traitorous 3 | 4 | 150 | 1.5632 |
| Underhanded 3 | 4 | 150 | 1.5632 |
| Unfriendly 3 | 4 | 150 | 1.5632 |
| Bright 3 | 4 | 150 | 1.5632 |
| Devious 3 | 4 | 150 | 1.5632 |
| Alluring 3 | 4 | 150 | 1.5632 |
| Beguiling 3 | 4 | 150 | 1.5632 |
| Fertile 3 | 4 | 150 | 1.5632 |
| Hardy 3 | 4 | 150 | 1.5632 |
| Vigorous 3 | 4 | 150 | 1.5632 |
| Affectionate 4 | 5 | 75 | 0.7816 |
| Aggressive 4 | 5 | 75 | 0.7816 |
| Bashful 4 | 5 | 75 | 0.7816 |
| Boorish 4 | 5 | 75 | 0.7816 |
| Disingenuous 4 | 5 | 75 | 0.7816 |
| Foul Mouthed 4 | 5 | 75 | 0.7816 |
| Pugilistic 4 | 5 | 75 | 0.7816 |
| Sincere 4 | 5 | 75 | 0.7816 |
| Underhanded 4 | 5 | 75 | 0.7816 |
| Unfriendly 4 | 5 | 75 | 0.7816 |
| Bright 4 | 5 | 75 | 0.7816 |
| Devious 4 | 5 | 75 | 0.7816 |
| Alluring 4 | 5 | 75 | 0.7816 |
| Beguiling 4 | 5 | 75 | 0.7816 |
| Fertile 4 | 5 | 75 | 0.7816 |
| Hardy 4 | 5 | 75 | 0.7816 |

### Adventurer — Q4 Exceptional — FREE (162 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 1.5763 |
| Intrepid 3 | 4 | 175 | 1.5763 |
| Observant 3 | 4 | 175 | 1.5763 |
| Perceptive 3 | 4 | 175 | 1.5763 |
| Thrillseeking 3 | 4 | 175 | 1.5763 |
| Worldly 3 | 4 | 175 | 1.5763 |
| Discerning (Grass) 3 | 4 | 175 | 1.5763 |
| Discerning (Lava) 3 | 4 | 175 | 1.5763 |
| Discerning (Sand) 3 | 4 | 175 | 1.5763 |
| Discerning (Snow) 3 | 4 | 175 | 1.5763 |
| Lightfooted 3 | 4 | 175 | 1.5763 |
| Astute 2 | 3 | 150 | 1.3511 |
| Intrepid 2 | 3 | 150 | 1.3511 |
| Observant 2 | 3 | 150 | 1.3511 |
| Perceptive 2 | 3 | 150 | 1.3511 |
| Thrillseeking 2 | 3 | 150 | 1.3511 |
| Worldly 2 | 3 | 150 | 1.3511 |
| Discerning (Grass) 2 | 3 | 150 | 1.3511 |
| Discerning (Lava) 2 | 3 | 150 | 1.3511 |
| Discerning (Sand) 2 | 3 | 150 | 1.3511 |
| Discerning (Snow) 2 | 3 | 150 | 1.3511 |
| Lightfooted 2 | 3 | 150 | 1.3511 |
| Astute 4 | 5 | 100 | 0.9007 |
| Observant 4 | 5 | 100 | 0.9007 |
| Perceptive 4 | 5 | 100 | 0.9007 |
| Thrillseeking 4 | 5 | 100 | 0.9007 |
| Worldly 4 | 5 | 100 | 0.9007 |
| Discerning (Grass) 4 | 5 | 100 | 0.9007 |
| Discerning (Lava) 4 | 5 | 100 | 0.9007 |
| Discerning (Sand) 4 | 5 | 100 | 0.9007 |
| Discerning (Snow) 4 | 5 | 100 | 0.9007 |
| Lightfooted 4 | 5 | 100 | 0.9007 |
| Astute | 2 | 75 | 0.6756 |
| Cowardly | 2 | 75 | 0.6756 |
| Intrepid | 2 | 75 | 0.6756 |
| Nervous | 2 | 75 | 0.6756 |
| Observant | 2 | 75 | 0.6756 |
| Perceptive | 2 | 75 | 0.6756 |
| Thrillseeking | 2 | 75 | 0.6756 |
| Worldly | 2 | 75 | 0.6756 |
| Discerning (Grass) | 2 | 75 | 0.6756 |
| Discerning (Lava) | 2 | 75 | 0.6756 |
| Discerning (Sand) | 2 | 75 | 0.6756 |
| Discerning (Snow) | 2 | 75 | 0.6756 |
| Lightfooted | 2 | 75 | 0.6756 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5320 |
| Aggressive 2 | 3 | 150 | 0.5320 |
| Bashful 2 | 3 | 150 | 0.5320 |
| Boorish 2 | 3 | 150 | 0.5320 |
| Chivalrous 2 | 3 | 150 | 0.5320 |
| Corrupt 2 | 3 | 150 | 0.5320 |
| Devoted 2 | 3 | 150 | 0.5320 |
| Disingenuous 2 | 3 | 150 | 0.5320 |
| Engaging 2 | 3 | 150 | 0.5320 |
| Foul Mouthed 2 | 3 | 150 | 0.5320 |
| Intimidating 2 | 3 | 150 | 0.5320 |
| Lawful 2 | 3 | 150 | 0.5320 |
| Protective 2 | 3 | 150 | 0.5320 |
| Pugilistic 2 | 3 | 150 | 0.5320 |
| Shady 2 | 3 | 150 | 0.5320 |
| Sincere 2 | 3 | 150 | 0.5320 |
| Suave 2 | 3 | 150 | 0.5320 |
| Traitorous 2 | 3 | 150 | 0.5320 |
| Underhanded 2 | 3 | 150 | 0.5320 |
| Unfriendly 2 | 3 | 150 | 0.5320 |
| Bright 2 | 3 | 150 | 0.5320 |
| Devious 2 | 3 | 150 | 0.5320 |
| Alluring 2 | 3 | 150 | 0.5320 |
| Beguiling 2 | 3 | 150 | 0.5320 |
| Enticing 2 | 3 | 150 | 0.5320 |
| Fertile 2 | 3 | 150 | 0.5320 |
| Hardy 2 | 3 | 150 | 0.5320 |
| Vigorous 2 | 3 | 150 | 0.5320 |
| Well Endowed 2 | 3 | 150 | 0.5320 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Adventurer — Q4 Exceptional — PAID (69 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 2.9904 |
| Intrepid 3 | 4 | 175 | 2.9904 |
| Observant 3 | 4 | 175 | 2.9904 |
| Perceptive 3 | 4 | 175 | 2.9904 |
| Thrillseeking 3 | 4 | 175 | 2.9904 |
| Worldly 3 | 4 | 175 | 2.9904 |
| Discerning (Grass) 3 | 4 | 175 | 2.9904 |
| Discerning (Lava) 3 | 4 | 175 | 2.9904 |
| Discerning (Sand) 3 | 4 | 175 | 2.9904 |
| Discerning (Snow) 3 | 4 | 175 | 2.9904 |
| Lightfooted 3 | 4 | 175 | 2.9904 |
| Astute 4 | 5 | 100 | 1.7088 |
| Observant 4 | 5 | 100 | 1.7088 |
| Perceptive 4 | 5 | 100 | 1.7088 |
| Thrillseeking 4 | 5 | 100 | 1.7088 |
| Worldly 4 | 5 | 100 | 1.7088 |
| Discerning (Grass) 4 | 5 | 100 | 1.7088 |
| Discerning (Lava) 4 | 5 | 100 | 1.7088 |
| Discerning (Sand) 4 | 5 | 100 | 1.7088 |
| Discerning (Snow) 4 | 5 | 100 | 1.7088 |
| Lightfooted 4 | 5 | 100 | 1.7088 |
| Affectionate 3 | 4 | 175 | 1.2967 |
| Aggressive 3 | 4 | 175 | 1.2967 |
| Bashful 3 | 4 | 175 | 1.2967 |
| Boorish 3 | 4 | 175 | 1.2967 |
| Corrupt 3 | 4 | 175 | 1.2967 |
| Disingenuous 3 | 4 | 175 | 1.2967 |
| Foul Mouthed 3 | 4 | 175 | 1.2967 |
| Intimidating 3 | 4 | 175 | 1.2967 |
| Lawful 3 | 4 | 175 | 1.2967 |
| Protective 3 | 4 | 175 | 1.2967 |
| Pugilistic 3 | 4 | 175 | 1.2967 |
| Shady 3 | 4 | 175 | 1.2967 |
| Sincere 3 | 4 | 175 | 1.2967 |
| Suave 3 | 4 | 175 | 1.2967 |
| Traitorous 3 | 4 | 175 | 1.2967 |
| Underhanded 3 | 4 | 175 | 1.2967 |
| Unfriendly 3 | 4 | 175 | 1.2967 |
| Bright 3 | 4 | 175 | 1.2967 |
| Devious 3 | 4 | 175 | 1.2967 |
| Alluring 3 | 4 | 175 | 1.2967 |
| Beguiling 3 | 4 | 175 | 1.2967 |
| Enticing 3 | 4 | 175 | 1.2967 |
| Fertile 3 | 4 | 175 | 1.2967 |
| Hardy 3 | 4 | 175 | 1.2967 |
| Vigorous 3 | 4 | 175 | 1.2967 |
| Well Endowed 3 | 4 | 175 | 1.2967 |
| Affectionate 4 | 5 | 100 | 0.7410 |
| Aggressive 4 | 5 | 100 | 0.7410 |
| Bashful 4 | 5 | 100 | 0.7410 |
| Boorish 4 | 5 | 100 | 0.7410 |
| Disingenuous 4 | 5 | 100 | 0.7410 |
| Foul Mouthed 4 | 5 | 100 | 0.7410 |
| Intimidating 4 | 5 | 100 | 0.7410 |
| Lawful 4 | 5 | 100 | 0.7410 |
| Pugilistic 4 | 5 | 100 | 0.7410 |
| Shady 4 | 5 | 100 | 0.7410 |
| Sincere 4 | 5 | 100 | 0.7410 |
| Suave 4 | 5 | 100 | 0.7410 |
| Underhanded 4 | 5 | 100 | 0.7410 |
| Unfriendly 4 | 5 | 100 | 0.7410 |
| Bright 4 | 5 | 100 | 0.7410 |
| Devious 4 | 5 | 100 | 0.7410 |
| Alluring 4 | 5 | 100 | 0.7410 |
| Beguiling 4 | 5 | 100 | 0.7410 |
| Fertile 4 | 5 | 100 | 0.7410 |
| Hardy 4 | 5 | 100 | 0.7410 |
| Vigorous 4 | 5 | 100 | 0.7410 |
| Well Endowed 4 | 5 | 100 | 0.7410 |

### Adventurer — Q5 Legendary — FREE (95 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 2.7991 |
| Intrepid 3 | 4 | 175 | 2.7991 |
| Observant 3 | 4 | 175 | 2.7991 |
| Worldly 3 | 4 | 175 | 2.7991 |
| Lightfooted 3 | 4 | 175 | 2.7991 |
| Astute 2 | 3 | 150 | 2.3992 |
| Intrepid 2 | 3 | 150 | 2.3992 |
| Observant 2 | 3 | 150 | 2.3992 |
| Worldly 2 | 3 | 150 | 2.3992 |
| Lightfooted 2 | 3 | 150 | 2.3992 |
| Astute 4 | 5 | 125 | 1.9994 |
| Observant 4 | 5 | 125 | 1.9994 |
| Perceptive 4 | 5 | 125 | 1.9994 |
| Thrillseeking 4 | 5 | 125 | 1.9994 |
| Worldly 4 | 5 | 125 | 1.9994 |
| Discerning (Grass) 4 | 5 | 125 | 1.9994 |
| Discerning (Lava) 4 | 5 | 125 | 1.9994 |
| Discerning (Sand) 4 | 5 | 125 | 1.9994 |
| Discerning (Snow) 4 | 5 | 125 | 1.9994 |
| Lightfooted 4 | 5 | 125 | 1.9994 |
| Affectionate 3 | 4 | 175 | 1.0773 |
| Intimidating 3 | 4 | 175 | 1.0773 |
| Sincere 3 | 4 | 175 | 1.0773 |
| Suave 3 | 4 | 175 | 1.0773 |
| Traitorous 3 | 4 | 175 | 1.0773 |
| Underhanded 3 | 4 | 175 | 1.0773 |
| Bright 3 | 4 | 175 | 1.0773 |
| Alluring 3 | 4 | 175 | 1.0773 |
| Beguiling 3 | 4 | 175 | 1.0773 |
| Enticing 3 | 4 | 175 | 1.0773 |
| Fertile 3 | 4 | 175 | 1.0773 |
| Hardy 3 | 4 | 175 | 1.0773 |
| Vigorous 3 | 4 | 175 | 1.0773 |
| Well Endowed 3 | 4 | 175 | 1.0773 |
| Affectionate 2 | 3 | 150 | 0.9234 |
| Aggressive 2 | 3 | 150 | 0.9234 |
| Chivalrous 2 | 3 | 150 | 0.9234 |
| Devoted 2 | 3 | 150 | 0.9234 |
| Engaging 2 | 3 | 150 | 0.9234 |
| Intimidating 2 | 3 | 150 | 0.9234 |
| Lawful 2 | 3 | 150 | 0.9234 |
| Sincere 2 | 3 | 150 | 0.9234 |
| Suave 2 | 3 | 150 | 0.9234 |
| Traitorous 2 | 3 | 150 | 0.9234 |
| Underhanded 2 | 3 | 150 | 0.9234 |
| Bright 2 | 3 | 150 | 0.9234 |
| Alluring 2 | 3 | 150 | 0.9234 |
| Beguiling 2 | 3 | 150 | 0.9234 |
| Enticing 2 | 3 | 150 | 0.9234 |
| Fertile 2 | 3 | 150 | 0.9234 |
| Hardy 2 | 3 | 150 | 0.9234 |
| Vigorous 2 | 3 | 150 | 0.9234 |
| Well Endowed 2 | 3 | 150 | 0.9234 |
| Astute | 2 | 50 | 0.7997 |
| Intrepid | 2 | 50 | 0.7997 |
| Observant | 2 | 50 | 0.7997 |
| Worldly | 2 | 50 | 0.7997 |
| Lightfooted | 2 | 50 | 0.7997 |
| Affectionate 4 | 5 | 125 | 0.7695 |
| Intimidating 4 | 5 | 125 | 0.7695 |
| Sincere 4 | 5 | 125 | 0.7695 |
| Suave 4 | 5 | 125 | 0.7695 |
| Underhanded 4 | 5 | 125 | 0.7695 |
| Bright 4 | 5 | 125 | 0.7695 |
| Devious 4 | 5 | 125 | 0.7695 |
| Alluring 4 | 5 | 125 | 0.7695 |
| Beguiling 4 | 5 | 125 | 0.7695 |
| Fertile 4 | 5 | 125 | 0.7695 |
| Hardy 4 | 5 | 125 | 0.7695 |
| Vigorous 4 | 5 | 125 | 0.7695 |
| Well Endowed 4 | 5 | 125 | 0.7695 |
| Affectionate | 2 | 50 | 0.3078 |
| Aggressive | 2 | 50 | 0.3078 |
| Charismatic | 2 | 50 | 0.3078 |
| Chivalrous | 2 | 50 | 0.3078 |
| Devoted | 2 | 50 | 0.3078 |
| Engaging | 2 | 50 | 0.3078 |
| Greedy | 2 | 50 | 0.3078 |
| Intimidating | 2 | 50 | 0.3078 |
| Lawful | 2 | 50 | 0.3078 |
| Likeable | 2 | 50 | 0.3078 |
| Persuasive | 2 | 50 | 0.3078 |
| Protective | 2 | 50 | 0.3078 |
| Sincere | 2 | 50 | 0.3078 |
| Suave | 2 | 50 | 0.3078 |
| Traitorous | 2 | 50 | 0.3078 |
| Underhanded | 2 | 50 | 0.3078 |
| Bright | 2 | 50 | 0.3078 |
| Alluring | 2 | 50 | 0.3078 |
| Beguiling | 2 | 50 | 0.3078 |
| Enticing | 2 | 50 | 0.3078 |
| Fertile | 2 | 50 | 0.3078 |
| Hardy | 2 | 50 | 0.3078 |
| Vigorous | 2 | 50 | 0.3078 |
| Well Endowed | 2 | 50 | 0.3078 |

### Adventurer — Q5 Legendary — PAID (42 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 4.1157 |
| Intrepid 3 | 4 | 175 | 4.1157 |
| Observant 3 | 4 | 175 | 4.1157 |
| Worldly 3 | 4 | 175 | 4.1157 |
| Lightfooted 3 | 4 | 175 | 4.1157 |
| Astute 4 | 5 | 125 | 2.9398 |
| Observant 4 | 5 | 125 | 2.9398 |
| Perceptive 4 | 5 | 125 | 2.9398 |
| Thrillseeking 4 | 5 | 125 | 2.9398 |
| Worldly 4 | 5 | 125 | 2.9398 |
| Discerning (Grass) 4 | 5 | 125 | 2.9398 |
| Discerning (Lava) 4 | 5 | 125 | 2.9398 |
| Discerning (Sand) 4 | 5 | 125 | 2.9398 |
| Discerning (Snow) 4 | 5 | 125 | 2.9398 |
| Lightfooted 4 | 5 | 125 | 2.9398 |
| Affectionate 3 | 4 | 175 | 2.1482 |
| Intimidating 3 | 4 | 175 | 2.1482 |
| Sincere 3 | 4 | 175 | 2.1482 |
| Suave 3 | 4 | 175 | 2.1482 |
| Traitorous 3 | 4 | 175 | 2.1482 |
| Underhanded 3 | 4 | 175 | 2.1482 |
| Bright 3 | 4 | 175 | 2.1482 |
| Alluring 3 | 4 | 175 | 2.1482 |
| Beguiling 3 | 4 | 175 | 2.1482 |
| Enticing 3 | 4 | 175 | 2.1482 |
| Fertile 3 | 4 | 175 | 2.1482 |
| Hardy 3 | 4 | 175 | 2.1482 |
| Vigorous 3 | 4 | 175 | 2.1482 |
| Well Endowed 3 | 4 | 175 | 2.1482 |
| Affectionate 4 | 5 | 125 | 1.5345 |
| Intimidating 4 | 5 | 125 | 1.5345 |
| Sincere 4 | 5 | 125 | 1.5345 |
| Suave 4 | 5 | 125 | 1.5345 |
| Underhanded 4 | 5 | 125 | 1.5345 |
| Bright 4 | 5 | 125 | 1.5345 |
| Devious 4 | 5 | 125 | 1.5345 |
| Alluring 4 | 5 | 125 | 1.5345 |
| Beguiling 4 | 5 | 125 | 1.5345 |
| Fertile 4 | 5 | 125 | 1.5345 |
| Hardy 4 | 5 | 125 | 1.5345 |
| Vigorous 4 | 5 | 125 | 1.5345 |
| Well Endowed 4 | 5 | 125 | 1.5345 |

### Adventurer — Q6 Mythical — FREE (98 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 200 | 2.9403 |
| Intrepid 3 | 4 | 200 | 2.9403 |
| Observant 3 | 4 | 200 | 2.9403 |
| Worldly 3 | 4 | 200 | 2.9403 |
| Lightfooted 3 | 4 | 200 | 2.9403 |
| Astute 4 | 5 | 150 | 2.2052 |
| Intrepid 4 | 5 | 150 | 2.2052 |
| Observant 4 | 5 | 150 | 2.2052 |
| Perceptive 4 | 5 | 150 | 2.2052 |
| Thrillseeking 4 | 5 | 150 | 2.2052 |
| Worldly 4 | 5 | 150 | 2.2052 |
| Discerning (Grass) 4 | 5 | 150 | 2.2052 |
| Discerning (Lava) 4 | 5 | 150 | 2.2052 |
| Discerning (Sand) 4 | 5 | 150 | 2.2052 |
| Discerning (Snow) 4 | 5 | 150 | 2.2052 |
| Lightfooted 4 | 5 | 150 | 2.2052 |
| Astute 2 | 3 | 125 | 1.8377 |
| Intrepid 2 | 3 | 125 | 1.8377 |
| Observant 2 | 3 | 125 | 1.8377 |
| Worldly 2 | 3 | 125 | 1.8377 |
| Lightfooted 2 | 3 | 125 | 1.8377 |
| Affectionate 3 | 4 | 200 | 1.2465 |
| Intimidating 3 | 4 | 200 | 1.2465 |
| Sincere 3 | 4 | 200 | 1.2465 |
| Suave 3 | 4 | 200 | 1.2465 |
| Traitorous 3 | 4 | 200 | 1.2465 |
| Underhanded 3 | 4 | 200 | 1.2465 |
| Bright 3 | 4 | 200 | 1.2465 |
| Alluring 3 | 4 | 200 | 1.2465 |
| Beguiling 3 | 4 | 200 | 1.2465 |
| Enticing 3 | 4 | 200 | 1.2465 |
| Fertile 3 | 4 | 200 | 1.2465 |
| Hardy 3 | 4 | 200 | 1.2465 |
| Vigorous 3 | 4 | 200 | 1.2465 |
| Well Endowed 3 | 4 | 200 | 1.2465 |
| Affectionate 4 | 5 | 150 | 0.9349 |
| Intimidating 4 | 5 | 150 | 0.9349 |
| Sincere 4 | 5 | 150 | 0.9349 |
| Suave 4 | 5 | 150 | 0.9349 |
| Traitorous 4 | 5 | 150 | 0.9349 |
| Underhanded 4 | 5 | 150 | 0.9349 |
| Bright 4 | 5 | 150 | 0.9349 |
| Devious 4 | 5 | 150 | 0.9349 |
| Alluring 4 | 5 | 150 | 0.9349 |
| Beguiling 4 | 5 | 150 | 0.9349 |
| Enticing 4 | 5 | 150 | 0.9349 |
| Fertile 4 | 5 | 150 | 0.9349 |
| Hardy 4 | 5 | 150 | 0.9349 |
| Vigorous 4 | 5 | 150 | 0.9349 |
| Well Endowed 4 | 5 | 150 | 0.9349 |
| Affectionate 2 | 3 | 125 | 0.7790 |
| Aggressive 2 | 3 | 125 | 0.7790 |
| Chivalrous 2 | 3 | 125 | 0.7790 |
| Devoted 2 | 3 | 125 | 0.7790 |
| Engaging 2 | 3 | 125 | 0.7790 |
| Intimidating 2 | 3 | 125 | 0.7790 |
| Lawful 2 | 3 | 125 | 0.7790 |
| Sincere 2 | 3 | 125 | 0.7790 |
| Suave 2 | 3 | 125 | 0.7790 |
| Traitorous 2 | 3 | 125 | 0.7790 |
| Underhanded 2 | 3 | 125 | 0.7790 |
| Bright 2 | 3 | 125 | 0.7790 |
| Alluring 2 | 3 | 125 | 0.7790 |
| Beguiling 2 | 3 | 125 | 0.7790 |
| Enticing 2 | 3 | 125 | 0.7790 |
| Fertile 2 | 3 | 125 | 0.7790 |
| Hardy 2 | 3 | 125 | 0.7790 |
| Vigorous 2 | 3 | 125 | 0.7790 |
| Well Endowed 2 | 3 | 125 | 0.7790 |
| Astute | 2 | 25 | 0.3675 |
| Intrepid | 2 | 25 | 0.3675 |
| Observant | 2 | 25 | 0.3675 |
| Worldly | 2 | 25 | 0.3675 |
| Lightfooted | 2 | 25 | 0.3675 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Adventurer — Q6 Mythical — PAID (45 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 200 | 3.7722 |
| Intrepid 3 | 4 | 200 | 3.7722 |
| Observant 3 | 4 | 200 | 3.7722 |
| Worldly 3 | 4 | 200 | 3.7722 |
| Lightfooted 3 | 4 | 200 | 3.7722 |
| Astute 4 | 5 | 150 | 2.8291 |
| Intrepid 4 | 5 | 150 | 2.8291 |
| Observant 4 | 5 | 150 | 2.8291 |
| Perceptive 4 | 5 | 150 | 2.8291 |
| Thrillseeking 4 | 5 | 150 | 2.8291 |
| Worldly 4 | 5 | 150 | 2.8291 |
| Discerning (Grass) 4 | 5 | 150 | 2.8291 |
| Discerning (Lava) 4 | 5 | 150 | 2.8291 |
| Discerning (Sand) 4 | 5 | 150 | 2.8291 |
| Discerning (Snow) 4 | 5 | 150 | 2.8291 |
| Lightfooted 4 | 5 | 150 | 2.8291 |
| Affectionate 3 | 4 | 200 | 1.9809 |
| Intimidating 3 | 4 | 200 | 1.9809 |
| Sincere 3 | 4 | 200 | 1.9809 |
| Suave 3 | 4 | 200 | 1.9809 |
| Traitorous 3 | 4 | 200 | 1.9809 |
| Underhanded 3 | 4 | 200 | 1.9809 |
| Bright 3 | 4 | 200 | 1.9809 |
| Alluring 3 | 4 | 200 | 1.9809 |
| Beguiling 3 | 4 | 200 | 1.9809 |
| Enticing 3 | 4 | 200 | 1.9809 |
| Fertile 3 | 4 | 200 | 1.9809 |
| Hardy 3 | 4 | 200 | 1.9809 |
| Vigorous 3 | 4 | 200 | 1.9809 |
| Well Endowed 3 | 4 | 200 | 1.9809 |
| Affectionate 4 | 5 | 150 | 1.4857 |
| Intimidating 4 | 5 | 150 | 1.4857 |
| Sincere 4 | 5 | 150 | 1.4857 |
| Suave 4 | 5 | 150 | 1.4857 |
| Traitorous 4 | 5 | 150 | 1.4857 |
| Underhanded 4 | 5 | 150 | 1.4857 |
| Bright 4 | 5 | 150 | 1.4857 |
| Devious 4 | 5 | 150 | 1.4857 |
| Alluring 4 | 5 | 150 | 1.4857 |
| Beguiling 4 | 5 | 150 | 1.4857 |
| Enticing 4 | 5 | 150 | 1.4857 |
| Fertile 4 | 5 | 150 | 1.4857 |
| Hardy 4 | 5 | 150 | 1.4857 |
| Vigorous 4 | 5 | 150 | 1.4857 |
| Well Endowed 4 | 5 | 150 | 1.4857 |

## Justicar (`justicar`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 131 | Fanatical 2 (2.32%), Inspiring 2 (2.32%), Staunch 2 (2.32%) | 39 | Devoted 3 (5.76%) |
| 2 Normal | 145 | Fanatical 2 (2.21%), Inspiring 2 (2.21%), Staunch 2 (2.21%) | 54 | Chivalrous 3 (4.54%) |
| 3 Impressive | 144 | Fanatical 2 (2.01%), Inspiring 2 (2.01%), Staunch 2 (2.01%) | 54 | Chivalrous 3 (4.35%) |
| 4 Exceptional | 156 | Chivalrous 3 (1.91%), Devoted 3 (1.91%), Fanatical 3 (1.91%) | 66 | Chivalrous 3 (3.53%) |
| 5 Legendary | 100 | Chivalrous 3 (2.24%), Devoted 3 (2.24%), Fanatical 3 (2.24%) | 45 | Chivalrous 3 (3.24%) |
| 6 Mythical | 102 | Chivalrous 3 (2.47%), Devoted 3 (2.47%), Fanatical 3 (2.47%) | 47 | Chivalrous 3 (3.17%) |

### Justicar — Q1 Runt — FREE (131 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 225 | 2.3191 |
| Inspiring 2 | 3 | 225 | 2.3191 |
| Staunch 2 | 3 | 225 | 2.3191 |
| Cunning 2 | 3 | 225 | 2.3191 |
| Wise 2 | 3 | 225 | 2.3191 |
| Martial 2 | 3 | 225 | 2.3191 |
| Tough 2 | 3 | 225 | 2.3191 |
| Fanatical | 2 | 175 | 1.8038 |
| Foolish | 2 | 175 | 1.8038 |
| Inspiring | 2 | 175 | 1.8038 |
| Nervous | 2 | 175 | 1.8038 |
| Staunch | 2 | 175 | 1.8038 |
| Cunning | 2 | 175 | 1.8038 |
| Irrational | 2 | 175 | 1.8038 |
| Scattered | 2 | 175 | 1.8038 |
| Squeamish | 2 | 175 | 1.8038 |
| Wise | 2 | 175 | 1.8038 |
| Sociophobic | 2 | 175 | 1.8038 |
| Glass Jawed | 2 | 175 | 1.8038 |
| Martial | 2 | 175 | 1.8038 |
| Sickly | 2 | 175 | 1.8038 |
| Tough | 2 | 175 | 1.8038 |
| Devoted 3 | 4 | 75 | 0.7730 |
| Fanatical 3 | 4 | 75 | 0.7730 |
| Inspiring 3 | 4 | 75 | 0.7730 |
| Staunch 3 | 4 | 75 | 0.7730 |
| Cunning 3 | 4 | 75 | 0.7730 |
| Wise 3 | 4 | 75 | 0.7730 |
| Martial 3 | 4 | 75 | 0.7730 |
| Tough 3 | 4 | 75 | 0.7730 |
| Affectionate 2 | 3 | 225 | 0.7342 |
| Aggressive 2 | 3 | 225 | 0.7342 |
| Bashful 2 | 3 | 225 | 0.7342 |
| Boorish 2 | 3 | 225 | 0.7342 |
| Chivalrous 2 | 3 | 225 | 0.7342 |
| Corrupt 2 | 3 | 225 | 0.7342 |
| Devoted 2 | 3 | 225 | 0.7342 |
| Disingenuous 2 | 3 | 225 | 0.7342 |
| Engaging 2 | 3 | 225 | 0.7342 |
| Foul Mouthed 2 | 3 | 225 | 0.7342 |
| Intimidating 2 | 3 | 225 | 0.7342 |
| Lawful 2 | 3 | 225 | 0.7342 |
| Protective 2 | 3 | 225 | 0.7342 |
| Pugilistic 2 | 3 | 225 | 0.7342 |
| Shady 2 | 3 | 225 | 0.7342 |
| Sincere 2 | 3 | 225 | 0.7342 |
| Suave 2 | 3 | 225 | 0.7342 |
| Traitorous 2 | 3 | 225 | 0.7342 |
| Underhanded 2 | 3 | 225 | 0.7342 |
| Unfriendly 2 | 3 | 225 | 0.7342 |
| Bright 2 | 3 | 225 | 0.7342 |
| Devious 2 | 3 | 225 | 0.7342 |
| Alluring 2 | 3 | 225 | 0.7342 |
| Beguiling 2 | 3 | 225 | 0.7342 |
| Enticing 2 | 3 | 225 | 0.7342 |
| Fertile 2 | 3 | 225 | 0.7342 |
| Hardy 2 | 3 | 225 | 0.7342 |
| Vigorous 2 | 3 | 225 | 0.7342 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Fanatical 4 | 5 | 25 | 0.2577 |
| Staunch 4 | 5 | 25 | 0.2577 |
| Affectionate 3 | 4 | 75 | 0.2447 |
| Aggressive 3 | 4 | 75 | 0.2447 |
| Bashful 3 | 4 | 75 | 0.2447 |
| Boorish 3 | 4 | 75 | 0.2447 |
| Corrupt 3 | 4 | 75 | 0.2447 |
| Disingenuous 3 | 4 | 75 | 0.2447 |
| Foul Mouthed 3 | 4 | 75 | 0.2447 |
| Lawful 3 | 4 | 75 | 0.2447 |
| Pugilistic 3 | 4 | 75 | 0.2447 |
| Shady 3 | 4 | 75 | 0.2447 |
| Sincere 3 | 4 | 75 | 0.2447 |
| Underhanded 3 | 4 | 75 | 0.2447 |
| Unfriendly 3 | 4 | 75 | 0.2447 |
| Bright 3 | 4 | 75 | 0.2447 |
| Devious 3 | 4 | 75 | 0.2447 |
| Alluring 3 | 4 | 75 | 0.2447 |
| Beguiling 3 | 4 | 75 | 0.2447 |
| Fertile 3 | 4 | 75 | 0.2447 |
| Hardy 3 | 4 | 75 | 0.2447 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Justicar — Q1 Runt — PAID (39 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Devoted 3 | 4 | 75 | 5.7604 |
| Fanatical 3 | 4 | 75 | 5.7604 |
| Inspiring 3 | 4 | 75 | 5.7604 |
| Staunch 3 | 4 | 75 | 5.7604 |
| Cunning 3 | 4 | 75 | 5.7604 |
| Wise 3 | 4 | 75 | 5.7604 |
| Martial 3 | 4 | 75 | 5.7604 |
| Tough 3 | 4 | 75 | 5.7604 |
| Affectionate 3 | 4 | 75 | 2.2422 |
| Aggressive 3 | 4 | 75 | 2.2422 |
| Bashful 3 | 4 | 75 | 2.2422 |
| Boorish 3 | 4 | 75 | 2.2422 |
| Corrupt 3 | 4 | 75 | 2.2422 |
| Disingenuous 3 | 4 | 75 | 2.2422 |
| Foul Mouthed 3 | 4 | 75 | 2.2422 |
| Lawful 3 | 4 | 75 | 2.2422 |
| Pugilistic 3 | 4 | 75 | 2.2422 |
| Shady 3 | 4 | 75 | 2.2422 |
| Sincere 3 | 4 | 75 | 2.2422 |
| Underhanded 3 | 4 | 75 | 2.2422 |
| Unfriendly 3 | 4 | 75 | 2.2422 |
| Bright 3 | 4 | 75 | 2.2422 |
| Devious 3 | 4 | 75 | 2.2422 |
| Alluring 3 | 4 | 75 | 2.2422 |
| Beguiling 3 | 4 | 75 | 2.2422 |
| Fertile 3 | 4 | 75 | 2.2422 |
| Hardy 3 | 4 | 75 | 2.2422 |
| Fanatical 4 | 5 | 25 | 1.9201 |
| Staunch 4 | 5 | 25 | 1.9201 |
| Affectionate 4 | 5 | 25 | 0.7474 |
| Aggressive 4 | 5 | 25 | 0.7474 |
| Bashful 4 | 5 | 25 | 0.7474 |
| Boorish 4 | 5 | 25 | 0.7474 |
| Disingenuous 4 | 5 | 25 | 0.7474 |
| Foul Mouthed 4 | 5 | 25 | 0.7474 |
| Pugilistic 4 | 5 | 25 | 0.7474 |
| Underhanded 4 | 5 | 25 | 0.7474 |
| Unfriendly 4 | 5 | 25 | 0.7474 |
| Alluring 4 | 5 | 25 | 0.7474 |

### Justicar — Q2 Normal — FREE (145 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 200 | 2.2095 |
| Inspiring 2 | 3 | 200 | 2.2095 |
| Staunch 2 | 3 | 200 | 2.2095 |
| Cunning 2 | 3 | 200 | 2.2095 |
| Wise 2 | 3 | 200 | 2.2095 |
| Martial 2 | 3 | 200 | 2.2095 |
| Tough 2 | 3 | 200 | 2.2095 |
| Chivalrous 3 | 4 | 125 | 1.3809 |
| Devoted 3 | 4 | 125 | 1.3809 |
| Fanatical | 2 | 125 | 1.3809 |
| Fanatical 3 | 4 | 125 | 1.3809 |
| Foolish | 2 | 125 | 1.3809 |
| Inspiring | 2 | 125 | 1.3809 |
| Inspiring 3 | 4 | 125 | 1.3809 |
| Nervous | 2 | 125 | 1.3809 |
| Staunch | 2 | 125 | 1.3809 |
| Staunch 3 | 4 | 125 | 1.3809 |
| Cunning | 2 | 125 | 1.3809 |
| Cunning 3 | 4 | 125 | 1.3809 |
| Irrational | 2 | 125 | 1.3809 |
| Scattered | 2 | 125 | 1.3809 |
| Squeamish | 2 | 125 | 1.3809 |
| Wise | 2 | 125 | 1.3809 |
| Wise 3 | 4 | 125 | 1.3809 |
| Glass Jawed | 2 | 125 | 1.3809 |
| Martial | 2 | 125 | 1.3809 |
| Martial 3 | 4 | 125 | 1.3809 |
| Sickly | 2 | 125 | 1.3809 |
| Tough | 2 | 125 | 1.3809 |
| Tough 3 | 4 | 125 | 1.3809 |
| Affectionate 2 | 3 | 200 | 0.6793 |
| Aggressive 2 | 3 | 200 | 0.6793 |
| Bashful 2 | 3 | 200 | 0.6793 |
| Boorish 2 | 3 | 200 | 0.6793 |
| Chivalrous 2 | 3 | 200 | 0.6793 |
| Corrupt 2 | 3 | 200 | 0.6793 |
| Devoted 2 | 3 | 200 | 0.6793 |
| Disingenuous 2 | 3 | 200 | 0.6793 |
| Engaging 2 | 3 | 200 | 0.6793 |
| Foul Mouthed 2 | 3 | 200 | 0.6793 |
| Intimidating 2 | 3 | 200 | 0.6793 |
| Lawful 2 | 3 | 200 | 0.6793 |
| Protective 2 | 3 | 200 | 0.6793 |
| Pugilistic 2 | 3 | 200 | 0.6793 |
| Shady 2 | 3 | 200 | 0.6793 |
| Sincere 2 | 3 | 200 | 0.6793 |
| Suave 2 | 3 | 200 | 0.6793 |
| Traitorous 2 | 3 | 200 | 0.6793 |
| Underhanded 2 | 3 | 200 | 0.6793 |
| Unfriendly 2 | 3 | 200 | 0.6793 |
| Bright 2 | 3 | 200 | 0.6793 |
| Devious 2 | 3 | 200 | 0.6793 |
| Alluring 2 | 3 | 200 | 0.6793 |
| Beguiling 2 | 3 | 200 | 0.6793 |
| Enticing 2 | 3 | 200 | 0.6793 |
| Fertile 2 | 3 | 200 | 0.6793 |
| Hardy 2 | 3 | 200 | 0.6793 |
| Vigorous 2 | 3 | 200 | 0.6793 |
| Well Endowed 2 | 3 | 200 | 0.6793 |
| Devoted 4 | 5 | 50 | 0.5524 |
| Fanatical 4 | 5 | 50 | 0.5524 |
| Staunch 4 | 5 | 50 | 0.5524 |
| Cunning 4 | 5 | 50 | 0.5524 |
| Tough 4 | 5 | 50 | 0.5524 |
| Affectionate | 2 | 125 | 0.4245 |
| Affectionate 3 | 4 | 125 | 0.4245 |
| Aggressive | 2 | 125 | 0.4245 |
| Aggressive 3 | 4 | 125 | 0.4245 |
| Bashful | 2 | 125 | 0.4245 |
| Bashful 3 | 4 | 125 | 0.4245 |
| Boorish | 2 | 125 | 0.4245 |
| Boorish 3 | 4 | 125 | 0.4245 |
| Charismatic | 2 | 125 | 0.4245 |
| Chivalrous | 2 | 125 | 0.4245 |
| Corrupt | 2 | 125 | 0.4245 |
| Corrupt 3 | 4 | 125 | 0.4245 |
| Devoted | 2 | 125 | 0.4245 |
| Disingenuous | 2 | 125 | 0.4245 |
| Disingenuous 3 | 4 | 125 | 0.4245 |
| Engaging | 2 | 125 | 0.4245 |
| Foul Mouthed | 2 | 125 | 0.4245 |
| Foul Mouthed 3 | 4 | 125 | 0.4245 |
| Greedy | 2 | 125 | 0.4245 |
| Intimidating | 2 | 125 | 0.4245 |
| Intimidating 3 | 4 | 125 | 0.4245 |
| Lawful | 2 | 125 | 0.4245 |
| Lawful 3 | 4 | 125 | 0.4245 |
| Likeable | 2 | 125 | 0.4245 |
| Melancholic | 2 | 125 | 0.4245 |
| Persuasive | 2 | 125 | 0.4245 |
| Protective | 2 | 125 | 0.4245 |
| Protective 3 | 4 | 125 | 0.4245 |
| Pugilistic | 2 | 125 | 0.4245 |
| Pugilistic 3 | 4 | 125 | 0.4245 |
| Shady | 2 | 125 | 0.4245 |
| Shady 3 | 4 | 125 | 0.4245 |
| Sincere | 2 | 125 | 0.4245 |
| Sincere 3 | 4 | 125 | 0.4245 |
| Suave | 2 | 125 | 0.4245 |
| Suave 3 | 4 | 125 | 0.4245 |
| Traitorous | 2 | 125 | 0.4245 |
| Traitorous 3 | 4 | 125 | 0.4245 |
| Underhanded | 2 | 125 | 0.4245 |
| Underhanded 3 | 4 | 125 | 0.4245 |
| Unfriendly | 2 | 125 | 0.4245 |
| Unfriendly 3 | 4 | 125 | 0.4245 |
| Unreliable | 2 | 125 | 0.4245 |
| Bright | 2 | 125 | 0.4245 |
| Bright 3 | 4 | 125 | 0.4245 |
| Devious | 2 | 125 | 0.4245 |
| Devious 3 | 4 | 125 | 0.4245 |
| Impressionable | 2 | 125 | 0.4245 |
| Naive | 2 | 125 | 0.4245 |
| Genophobic | 2 | 125 | 0.4245 |
| Alluring | 2 | 125 | 0.4245 |
| Alluring 3 | 4 | 125 | 0.4245 |
| Beguiling | 2 | 125 | 0.4245 |
| Beguiling 3 | 4 | 125 | 0.4245 |
| Enticing | 2 | 125 | 0.4245 |
| Fertile | 2 | 125 | 0.4245 |
| Fertile 3 | 4 | 125 | 0.4245 |
| Hardy | 2 | 125 | 0.4245 |
| Hardy 3 | 4 | 125 | 0.4245 |
| Hemophilic | 2 | 125 | 0.4245 |
| Repulsive | 2 | 125 | 0.4245 |
| Unsightly | 2 | 125 | 0.4245 |
| Vigorous | 2 | 125 | 0.4245 |
| Vigorous 3 | 4 | 125 | 0.4245 |
| Well Endowed | 2 | 125 | 0.4245 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Justicar — Q2 Normal — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 125 | 4.5422 |
| Devoted 3 | 4 | 125 | 4.5422 |
| Fanatical 3 | 4 | 125 | 4.5422 |
| Inspiring 3 | 4 | 125 | 4.5422 |
| Staunch 3 | 4 | 125 | 4.5422 |
| Cunning 3 | 4 | 125 | 4.5422 |
| Wise 3 | 4 | 125 | 4.5422 |
| Martial 3 | 4 | 125 | 4.5422 |
| Tough 3 | 4 | 125 | 4.5422 |
| Devoted 4 | 5 | 50 | 1.8169 |
| Fanatical 4 | 5 | 50 | 1.8169 |
| Staunch 4 | 5 | 50 | 1.8169 |
| Cunning 4 | 5 | 50 | 1.8169 |
| Tough 4 | 5 | 50 | 1.8169 |
| Affectionate 3 | 4 | 125 | 1.6459 |
| Aggressive 3 | 4 | 125 | 1.6459 |
| Bashful 3 | 4 | 125 | 1.6459 |
| Boorish 3 | 4 | 125 | 1.6459 |
| Corrupt 3 | 4 | 125 | 1.6459 |
| Disingenuous 3 | 4 | 125 | 1.6459 |
| Foul Mouthed 3 | 4 | 125 | 1.6459 |
| Intimidating 3 | 4 | 125 | 1.6459 |
| Lawful 3 | 4 | 125 | 1.6459 |
| Protective 3 | 4 | 125 | 1.6459 |
| Pugilistic 3 | 4 | 125 | 1.6459 |
| Shady 3 | 4 | 125 | 1.6459 |
| Sincere 3 | 4 | 125 | 1.6459 |
| Suave 3 | 4 | 125 | 1.6459 |
| Traitorous 3 | 4 | 125 | 1.6459 |
| Underhanded 3 | 4 | 125 | 1.6459 |
| Unfriendly 3 | 4 | 125 | 1.6459 |
| Bright 3 | 4 | 125 | 1.6459 |
| Devious 3 | 4 | 125 | 1.6459 |
| Alluring 3 | 4 | 125 | 1.6459 |
| Beguiling 3 | 4 | 125 | 1.6459 |
| Fertile 3 | 4 | 125 | 1.6459 |
| Hardy 3 | 4 | 125 | 1.6459 |
| Vigorous 3 | 4 | 125 | 1.6459 |
| Affectionate 4 | 5 | 50 | 0.6584 |
| Aggressive 4 | 5 | 50 | 0.6584 |
| Bashful 4 | 5 | 50 | 0.6584 |
| Boorish 4 | 5 | 50 | 0.6584 |
| Disingenuous 4 | 5 | 50 | 0.6584 |
| Foul Mouthed 4 | 5 | 50 | 0.6584 |
| Pugilistic 4 | 5 | 50 | 0.6584 |
| Sincere 4 | 5 | 50 | 0.6584 |
| Underhanded 4 | 5 | 50 | 0.6584 |
| Unfriendly 4 | 5 | 50 | 0.6584 |
| Bright 4 | 5 | 50 | 0.6584 |
| Devious 4 | 5 | 50 | 0.6584 |
| Alluring 4 | 5 | 50 | 0.6584 |
| Beguiling 4 | 5 | 50 | 0.6584 |
| Fertile 4 | 5 | 50 | 0.6584 |
| Hardy 4 | 5 | 50 | 0.6584 |

### Justicar — Q3 Impressive — FREE (144 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 175 | 2.0110 |
| Inspiring 2 | 3 | 175 | 2.0110 |
| Staunch 2 | 3 | 175 | 2.0110 |
| Cunning 2 | 3 | 175 | 2.0110 |
| Wise 2 | 3 | 175 | 2.0110 |
| Martial 2 | 3 | 175 | 2.0110 |
| Tough 2 | 3 | 175 | 2.0110 |
| Chivalrous 3 | 4 | 150 | 1.7237 |
| Devoted 3 | 4 | 150 | 1.7237 |
| Fanatical 3 | 4 | 150 | 1.7237 |
| Inspiring 3 | 4 | 150 | 1.7237 |
| Staunch 3 | 4 | 150 | 1.7237 |
| Cunning 3 | 4 | 150 | 1.7237 |
| Wise 3 | 4 | 150 | 1.7237 |
| Martial 3 | 4 | 150 | 1.7237 |
| Tough 3 | 4 | 150 | 1.7237 |
| Fanatical | 2 | 100 | 1.1492 |
| Foolish | 2 | 100 | 1.1492 |
| Inspiring | 2 | 100 | 1.1492 |
| Nervous | 2 | 100 | 1.1492 |
| Staunch | 2 | 100 | 1.1492 |
| Cunning | 2 | 100 | 1.1492 |
| Irrational | 2 | 100 | 1.1492 |
| Scattered | 2 | 100 | 1.1492 |
| Squeamish | 2 | 100 | 1.1492 |
| Wise | 2 | 100 | 1.1492 |
| Glass Jawed | 2 | 100 | 1.1492 |
| Martial | 2 | 100 | 1.1492 |
| Sickly | 2 | 100 | 1.1492 |
| Tough | 2 | 100 | 1.1492 |
| Devoted 4 | 5 | 75 | 0.8619 |
| Fanatical 4 | 5 | 75 | 0.8619 |
| Staunch 4 | 5 | 75 | 0.8619 |
| Cunning 4 | 5 | 75 | 0.8619 |
| Tough 4 | 5 | 75 | 0.8619 |
| Affectionate 2 | 3 | 175 | 0.6308 |
| Aggressive 2 | 3 | 175 | 0.6308 |
| Bashful 2 | 3 | 175 | 0.6308 |
| Boorish 2 | 3 | 175 | 0.6308 |
| Chivalrous 2 | 3 | 175 | 0.6308 |
| Corrupt 2 | 3 | 175 | 0.6308 |
| Devoted 2 | 3 | 175 | 0.6308 |
| Disingenuous 2 | 3 | 175 | 0.6308 |
| Engaging 2 | 3 | 175 | 0.6308 |
| Foul Mouthed 2 | 3 | 175 | 0.6308 |
| Intimidating 2 | 3 | 175 | 0.6308 |
| Lawful 2 | 3 | 175 | 0.6308 |
| Protective 2 | 3 | 175 | 0.6308 |
| Pugilistic 2 | 3 | 175 | 0.6308 |
| Shady 2 | 3 | 175 | 0.6308 |
| Sincere 2 | 3 | 175 | 0.6308 |
| Suave 2 | 3 | 175 | 0.6308 |
| Traitorous 2 | 3 | 175 | 0.6308 |
| Underhanded 2 | 3 | 175 | 0.6308 |
| Unfriendly 2 | 3 | 175 | 0.6308 |
| Bright 2 | 3 | 175 | 0.6308 |
| Devious 2 | 3 | 175 | 0.6308 |
| Alluring 2 | 3 | 175 | 0.6308 |
| Beguiling 2 | 3 | 175 | 0.6308 |
| Enticing 2 | 3 | 175 | 0.6308 |
| Fertile 2 | 3 | 175 | 0.6308 |
| Hardy 2 | 3 | 175 | 0.6308 |
| Vigorous 2 | 3 | 175 | 0.6308 |
| Well Endowed 2 | 3 | 175 | 0.6308 |
| Affectionate 3 | 4 | 150 | 0.5407 |
| Aggressive 3 | 4 | 150 | 0.5407 |
| Bashful 3 | 4 | 150 | 0.5407 |
| Boorish 3 | 4 | 150 | 0.5407 |
| Corrupt 3 | 4 | 150 | 0.5407 |
| Disingenuous 3 | 4 | 150 | 0.5407 |
| Foul Mouthed 3 | 4 | 150 | 0.5407 |
| Intimidating 3 | 4 | 150 | 0.5407 |
| Lawful 3 | 4 | 150 | 0.5407 |
| Protective 3 | 4 | 150 | 0.5407 |
| Pugilistic 3 | 4 | 150 | 0.5407 |
| Shady 3 | 4 | 150 | 0.5407 |
| Sincere 3 | 4 | 150 | 0.5407 |
| Suave 3 | 4 | 150 | 0.5407 |
| Traitorous 3 | 4 | 150 | 0.5407 |
| Underhanded 3 | 4 | 150 | 0.5407 |
| Unfriendly 3 | 4 | 150 | 0.5407 |
| Bright 3 | 4 | 150 | 0.5407 |
| Devious 3 | 4 | 150 | 0.5407 |
| Alluring 3 | 4 | 150 | 0.5407 |
| Beguiling 3 | 4 | 150 | 0.5407 |
| Fertile 3 | 4 | 150 | 0.5407 |
| Hardy 3 | 4 | 150 | 0.5407 |
| Vigorous 3 | 4 | 150 | 0.5407 |
| Affectionate | 2 | 100 | 0.3604 |
| Aggressive | 2 | 100 | 0.3604 |
| Bashful | 2 | 100 | 0.3604 |
| Boorish | 2 | 100 | 0.3604 |
| Charismatic | 2 | 100 | 0.3604 |
| Chivalrous | 2 | 100 | 0.3604 |
| Corrupt | 2 | 100 | 0.3604 |
| Devoted | 2 | 100 | 0.3604 |
| Disingenuous | 2 | 100 | 0.3604 |
| Engaging | 2 | 100 | 0.3604 |
| Foul Mouthed | 2 | 100 | 0.3604 |
| Greedy | 2 | 100 | 0.3604 |
| Intimidating | 2 | 100 | 0.3604 |
| Lawful | 2 | 100 | 0.3604 |
| Likeable | 2 | 100 | 0.3604 |
| Melancholic | 2 | 100 | 0.3604 |
| Persuasive | 2 | 100 | 0.3604 |
| Protective | 2 | 100 | 0.3604 |
| Pugilistic | 2 | 100 | 0.3604 |
| Shady | 2 | 100 | 0.3604 |
| Sincere | 2 | 100 | 0.3604 |
| Suave | 2 | 100 | 0.3604 |
| Traitorous | 2 | 100 | 0.3604 |
| Underhanded | 2 | 100 | 0.3604 |
| Unfriendly | 2 | 100 | 0.3604 |
| Unreliable | 2 | 100 | 0.3604 |
| Bright | 2 | 100 | 0.3604 |
| Devious | 2 | 100 | 0.3604 |
| Impressionable | 2 | 100 | 0.3604 |
| Naive | 2 | 100 | 0.3604 |
| Alluring | 2 | 100 | 0.3604 |
| Beguiling | 2 | 100 | 0.3604 |
| Enticing | 2 | 100 | 0.3604 |
| Fertile | 2 | 100 | 0.3604 |
| Hardy | 2 | 100 | 0.3604 |
| Hemophilic | 2 | 100 | 0.3604 |
| Repulsive | 2 | 100 | 0.3604 |
| Unsightly | 2 | 100 | 0.3604 |
| Vigorous | 2 | 100 | 0.3604 |
| Well Endowed | 2 | 100 | 0.3604 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Justicar — Q3 Impressive — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 150 | 4.3453 |
| Devoted 3 | 4 | 150 | 4.3453 |
| Fanatical 3 | 4 | 150 | 4.3453 |
| Inspiring 3 | 4 | 150 | 4.3453 |
| Staunch 3 | 4 | 150 | 4.3453 |
| Cunning 3 | 4 | 150 | 4.3453 |
| Wise 3 | 4 | 150 | 4.3453 |
| Martial 3 | 4 | 150 | 4.3453 |
| Tough 3 | 4 | 150 | 4.3453 |
| Devoted 4 | 5 | 75 | 2.1727 |
| Fanatical 4 | 5 | 75 | 2.1727 |
| Staunch 4 | 5 | 75 | 2.1727 |
| Cunning 4 | 5 | 75 | 2.1727 |
| Tough 4 | 5 | 75 | 2.1727 |
| Affectionate 3 | 4 | 150 | 1.5634 |
| Aggressive 3 | 4 | 150 | 1.5634 |
| Bashful 3 | 4 | 150 | 1.5634 |
| Boorish 3 | 4 | 150 | 1.5634 |
| Corrupt 3 | 4 | 150 | 1.5634 |
| Disingenuous 3 | 4 | 150 | 1.5634 |
| Foul Mouthed 3 | 4 | 150 | 1.5634 |
| Intimidating 3 | 4 | 150 | 1.5634 |
| Lawful 3 | 4 | 150 | 1.5634 |
| Protective 3 | 4 | 150 | 1.5634 |
| Pugilistic 3 | 4 | 150 | 1.5634 |
| Shady 3 | 4 | 150 | 1.5634 |
| Sincere 3 | 4 | 150 | 1.5634 |
| Suave 3 | 4 | 150 | 1.5634 |
| Traitorous 3 | 4 | 150 | 1.5634 |
| Underhanded 3 | 4 | 150 | 1.5634 |
| Unfriendly 3 | 4 | 150 | 1.5634 |
| Bright 3 | 4 | 150 | 1.5634 |
| Devious 3 | 4 | 150 | 1.5634 |
| Alluring 3 | 4 | 150 | 1.5634 |
| Beguiling 3 | 4 | 150 | 1.5634 |
| Fertile 3 | 4 | 150 | 1.5634 |
| Hardy 3 | 4 | 150 | 1.5634 |
| Vigorous 3 | 4 | 150 | 1.5634 |
| Affectionate 4 | 5 | 75 | 0.7817 |
| Aggressive 4 | 5 | 75 | 0.7817 |
| Bashful 4 | 5 | 75 | 0.7817 |
| Boorish 4 | 5 | 75 | 0.7817 |
| Disingenuous 4 | 5 | 75 | 0.7817 |
| Foul Mouthed 4 | 5 | 75 | 0.7817 |
| Pugilistic 4 | 5 | 75 | 0.7817 |
| Sincere 4 | 5 | 75 | 0.7817 |
| Underhanded 4 | 5 | 75 | 0.7817 |
| Unfriendly 4 | 5 | 75 | 0.7817 |
| Bright 4 | 5 | 75 | 0.7817 |
| Devious 4 | 5 | 75 | 0.7817 |
| Alluring 4 | 5 | 75 | 0.7817 |
| Beguiling 4 | 5 | 75 | 0.7817 |
| Fertile 4 | 5 | 75 | 0.7817 |
| Hardy 4 | 5 | 75 | 0.7817 |

### Justicar — Q4 Exceptional — FREE (156 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 1.9122 |
| Devoted 3 | 4 | 175 | 1.9122 |
| Fanatical 3 | 4 | 175 | 1.9122 |
| Inspiring 3 | 4 | 175 | 1.9122 |
| Staunch 3 | 4 | 175 | 1.9122 |
| Cunning 3 | 4 | 175 | 1.9122 |
| Wise 3 | 4 | 175 | 1.9122 |
| Martial 3 | 4 | 175 | 1.9122 |
| Tough 3 | 4 | 175 | 1.9122 |
| Fanatical 2 | 3 | 150 | 1.6390 |
| Inspiring 2 | 3 | 150 | 1.6390 |
| Staunch 2 | 3 | 150 | 1.6390 |
| Cunning 2 | 3 | 150 | 1.6390 |
| Wise 2 | 3 | 150 | 1.6390 |
| Martial 2 | 3 | 150 | 1.6390 |
| Tough 2 | 3 | 150 | 1.6390 |
| Chivalrous 4 | 5 | 100 | 1.0927 |
| Devoted 4 | 5 | 100 | 1.0927 |
| Fanatical 4 | 5 | 100 | 1.0927 |
| Inspiring 4 | 5 | 100 | 1.0927 |
| Staunch 4 | 5 | 100 | 1.0927 |
| Cunning 4 | 5 | 100 | 1.0927 |
| Wise 4 | 5 | 100 | 1.0927 |
| Martial 4 | 5 | 100 | 1.0927 |
| Tough 4 | 5 | 100 | 1.0927 |
| Fanatical | 2 | 75 | 0.8195 |
| Foolish | 2 | 75 | 0.8195 |
| Inspiring | 2 | 75 | 0.8195 |
| Nervous | 2 | 75 | 0.8195 |
| Staunch | 2 | 75 | 0.8195 |
| Cunning | 2 | 75 | 0.8195 |
| Irrational | 2 | 75 | 0.8195 |
| Scattered | 2 | 75 | 0.8195 |
| Squeamish | 2 | 75 | 0.8195 |
| Wise | 2 | 75 | 0.8195 |
| Glass Jawed | 2 | 75 | 0.8195 |
| Martial | 2 | 75 | 0.8195 |
| Sickly | 2 | 75 | 0.8195 |
| Tough | 2 | 75 | 0.8195 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5320 |
| Aggressive 2 | 3 | 150 | 0.5320 |
| Bashful 2 | 3 | 150 | 0.5320 |
| Boorish 2 | 3 | 150 | 0.5320 |
| Chivalrous 2 | 3 | 150 | 0.5320 |
| Corrupt 2 | 3 | 150 | 0.5320 |
| Devoted 2 | 3 | 150 | 0.5320 |
| Disingenuous 2 | 3 | 150 | 0.5320 |
| Engaging 2 | 3 | 150 | 0.5320 |
| Foul Mouthed 2 | 3 | 150 | 0.5320 |
| Intimidating 2 | 3 | 150 | 0.5320 |
| Lawful 2 | 3 | 150 | 0.5320 |
| Protective 2 | 3 | 150 | 0.5320 |
| Pugilistic 2 | 3 | 150 | 0.5320 |
| Shady 2 | 3 | 150 | 0.5320 |
| Sincere 2 | 3 | 150 | 0.5320 |
| Suave 2 | 3 | 150 | 0.5320 |
| Traitorous 2 | 3 | 150 | 0.5320 |
| Underhanded 2 | 3 | 150 | 0.5320 |
| Unfriendly 2 | 3 | 150 | 0.5320 |
| Bright 2 | 3 | 150 | 0.5320 |
| Devious 2 | 3 | 150 | 0.5320 |
| Alluring 2 | 3 | 150 | 0.5320 |
| Beguiling 2 | 3 | 150 | 0.5320 |
| Enticing 2 | 3 | 150 | 0.5320 |
| Fertile 2 | 3 | 150 | 0.5320 |
| Hardy 2 | 3 | 150 | 0.5320 |
| Vigorous 2 | 3 | 150 | 0.5320 |
| Well Endowed 2 | 3 | 150 | 0.5320 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Justicar — Q4 Exceptional — PAID (66 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.5339 |
| Devoted 3 | 4 | 175 | 3.5339 |
| Fanatical 3 | 4 | 175 | 3.5339 |
| Inspiring 3 | 4 | 175 | 3.5339 |
| Staunch 3 | 4 | 175 | 3.5339 |
| Cunning 3 | 4 | 175 | 3.5339 |
| Wise 3 | 4 | 175 | 3.5339 |
| Martial 3 | 4 | 175 | 3.5339 |
| Tough 3 | 4 | 175 | 3.5339 |
| Chivalrous 4 | 5 | 100 | 2.0194 |
| Devoted 4 | 5 | 100 | 2.0194 |
| Fanatical 4 | 5 | 100 | 2.0194 |
| Inspiring 4 | 5 | 100 | 2.0194 |
| Staunch 4 | 5 | 100 | 2.0194 |
| Cunning 4 | 5 | 100 | 2.0194 |
| Wise 4 | 5 | 100 | 2.0194 |
| Martial 4 | 5 | 100 | 2.0194 |
| Tough 4 | 5 | 100 | 2.0194 |
| Affectionate 3 | 4 | 175 | 1.2968 |
| Aggressive 3 | 4 | 175 | 1.2968 |
| Bashful 3 | 4 | 175 | 1.2968 |
| Boorish 3 | 4 | 175 | 1.2968 |
| Corrupt 3 | 4 | 175 | 1.2968 |
| Disingenuous 3 | 4 | 175 | 1.2968 |
| Foul Mouthed 3 | 4 | 175 | 1.2968 |
| Intimidating 3 | 4 | 175 | 1.2968 |
| Lawful 3 | 4 | 175 | 1.2968 |
| Protective 3 | 4 | 175 | 1.2968 |
| Pugilistic 3 | 4 | 175 | 1.2968 |
| Shady 3 | 4 | 175 | 1.2968 |
| Sincere 3 | 4 | 175 | 1.2968 |
| Suave 3 | 4 | 175 | 1.2968 |
| Traitorous 3 | 4 | 175 | 1.2968 |
| Underhanded 3 | 4 | 175 | 1.2968 |
| Unfriendly 3 | 4 | 175 | 1.2968 |
| Bright 3 | 4 | 175 | 1.2968 |
| Devious 3 | 4 | 175 | 1.2968 |
| Alluring 3 | 4 | 175 | 1.2968 |
| Beguiling 3 | 4 | 175 | 1.2968 |
| Enticing 3 | 4 | 175 | 1.2968 |
| Fertile 3 | 4 | 175 | 1.2968 |
| Hardy 3 | 4 | 175 | 1.2968 |
| Vigorous 3 | 4 | 175 | 1.2968 |
| Well Endowed 3 | 4 | 175 | 1.2968 |
| Affectionate 4 | 5 | 100 | 0.7410 |
| Aggressive 4 | 5 | 100 | 0.7410 |
| Bashful 4 | 5 | 100 | 0.7410 |
| Boorish 4 | 5 | 100 | 0.7410 |
| Disingenuous 4 | 5 | 100 | 0.7410 |
| Foul Mouthed 4 | 5 | 100 | 0.7410 |
| Intimidating 4 | 5 | 100 | 0.7410 |
| Lawful 4 | 5 | 100 | 0.7410 |
| Pugilistic 4 | 5 | 100 | 0.7410 |
| Shady 4 | 5 | 100 | 0.7410 |
| Sincere 4 | 5 | 100 | 0.7410 |
| Suave 4 | 5 | 100 | 0.7410 |
| Underhanded 4 | 5 | 100 | 0.7410 |
| Unfriendly 4 | 5 | 100 | 0.7410 |
| Bright 4 | 5 | 100 | 0.7410 |
| Devious 4 | 5 | 100 | 0.7410 |
| Alluring 4 | 5 | 100 | 0.7410 |
| Beguiling 4 | 5 | 100 | 0.7410 |
| Fertile 4 | 5 | 100 | 0.7410 |
| Hardy 4 | 5 | 100 | 0.7410 |
| Vigorous 4 | 5 | 100 | 0.7410 |
| Well Endowed 4 | 5 | 100 | 0.7410 |

### Justicar — Q5 Legendary — FREE (100 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 2.2430 |
| Devoted 3 | 4 | 175 | 2.2430 |
| Fanatical 3 | 4 | 175 | 2.2430 |
| Inspiring 3 | 4 | 175 | 2.2430 |
| Staunch 3 | 4 | 175 | 2.2430 |
| Cunning 3 | 4 | 175 | 2.2430 |
| Wise 3 | 4 | 175 | 2.2430 |
| Martial 3 | 4 | 175 | 2.2430 |
| Tough 3 | 4 | 175 | 2.2430 |
| Inspiring 2 | 3 | 150 | 1.9226 |
| Staunch 2 | 3 | 150 | 1.9226 |
| Cunning 2 | 3 | 150 | 1.9226 |
| Wise 2 | 3 | 150 | 1.9226 |
| Martial 2 | 3 | 150 | 1.9226 |
| Tough 2 | 3 | 150 | 1.9226 |
| Chivalrous 4 | 5 | 125 | 1.6022 |
| Devoted 4 | 5 | 125 | 1.6022 |
| Fanatical 4 | 5 | 125 | 1.6022 |
| Inspiring 4 | 5 | 125 | 1.6022 |
| Staunch 4 | 5 | 125 | 1.6022 |
| Cunning 4 | 5 | 125 | 1.6022 |
| Wise 4 | 5 | 125 | 1.6022 |
| Martial 4 | 5 | 125 | 1.6022 |
| Tough 4 | 5 | 125 | 1.6022 |
| Affectionate 3 | 4 | 175 | 1.0772 |
| Intimidating 3 | 4 | 175 | 1.0772 |
| Sincere 3 | 4 | 175 | 1.0772 |
| Suave 3 | 4 | 175 | 1.0772 |
| Traitorous 3 | 4 | 175 | 1.0772 |
| Underhanded 3 | 4 | 175 | 1.0772 |
| Bright 3 | 4 | 175 | 1.0772 |
| Alluring 3 | 4 | 175 | 1.0772 |
| Beguiling 3 | 4 | 175 | 1.0772 |
| Enticing 3 | 4 | 175 | 1.0772 |
| Fertile 3 | 4 | 175 | 1.0772 |
| Hardy 3 | 4 | 175 | 1.0772 |
| Vigorous 3 | 4 | 175 | 1.0772 |
| Well Endowed 3 | 4 | 175 | 1.0772 |
| Affectionate 2 | 3 | 150 | 0.9233 |
| Aggressive 2 | 3 | 150 | 0.9233 |
| Chivalrous 2 | 3 | 150 | 0.9233 |
| Devoted 2 | 3 | 150 | 0.9233 |
| Engaging 2 | 3 | 150 | 0.9233 |
| Intimidating 2 | 3 | 150 | 0.9233 |
| Lawful 2 | 3 | 150 | 0.9233 |
| Sincere 2 | 3 | 150 | 0.9233 |
| Suave 2 | 3 | 150 | 0.9233 |
| Traitorous 2 | 3 | 150 | 0.9233 |
| Underhanded 2 | 3 | 150 | 0.9233 |
| Bright 2 | 3 | 150 | 0.9233 |
| Alluring 2 | 3 | 150 | 0.9233 |
| Beguiling 2 | 3 | 150 | 0.9233 |
| Enticing 2 | 3 | 150 | 0.9233 |
| Fertile 2 | 3 | 150 | 0.9233 |
| Hardy 2 | 3 | 150 | 0.9233 |
| Vigorous 2 | 3 | 150 | 0.9233 |
| Well Endowed 2 | 3 | 150 | 0.9233 |
| Affectionate 4 | 5 | 125 | 0.7694 |
| Intimidating 4 | 5 | 125 | 0.7694 |
| Sincere 4 | 5 | 125 | 0.7694 |
| Suave 4 | 5 | 125 | 0.7694 |
| Underhanded 4 | 5 | 125 | 0.7694 |
| Bright 4 | 5 | 125 | 0.7694 |
| Devious 4 | 5 | 125 | 0.7694 |
| Alluring 4 | 5 | 125 | 0.7694 |
| Beguiling 4 | 5 | 125 | 0.7694 |
| Fertile 4 | 5 | 125 | 0.7694 |
| Hardy 4 | 5 | 125 | 0.7694 |
| Vigorous 4 | 5 | 125 | 0.7694 |
| Well Endowed 4 | 5 | 125 | 0.7694 |
| Inspiring | 2 | 50 | 0.6409 |
| Staunch | 2 | 50 | 0.6409 |
| Cunning | 2 | 50 | 0.6409 |
| Wise | 2 | 50 | 0.6409 |
| Martial | 2 | 50 | 0.6409 |
| Tough | 2 | 50 | 0.6409 |
| Affectionate | 2 | 50 | 0.3078 |
| Aggressive | 2 | 50 | 0.3078 |
| Charismatic | 2 | 50 | 0.3078 |
| Chivalrous | 2 | 50 | 0.3078 |
| Devoted | 2 | 50 | 0.3078 |
| Engaging | 2 | 50 | 0.3078 |
| Greedy | 2 | 50 | 0.3078 |
| Intimidating | 2 | 50 | 0.3078 |
| Lawful | 2 | 50 | 0.3078 |
| Likeable | 2 | 50 | 0.3078 |
| Persuasive | 2 | 50 | 0.3078 |
| Protective | 2 | 50 | 0.3078 |
| Sincere | 2 | 50 | 0.3078 |
| Suave | 2 | 50 | 0.3078 |
| Traitorous | 2 | 50 | 0.3078 |
| Underhanded | 2 | 50 | 0.3078 |
| Bright | 2 | 50 | 0.3078 |
| Alluring | 2 | 50 | 0.3078 |
| Beguiling | 2 | 50 | 0.3078 |
| Enticing | 2 | 50 | 0.3078 |
| Fertile | 2 | 50 | 0.3078 |
| Hardy | 2 | 50 | 0.3078 |
| Vigorous | 2 | 50 | 0.3078 |
| Well Endowed | 2 | 50 | 0.3078 |

### Justicar — Q5 Legendary — PAID (45 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.2395 |
| Devoted 3 | 4 | 175 | 3.2395 |
| Fanatical 3 | 4 | 175 | 3.2395 |
| Inspiring 3 | 4 | 175 | 3.2395 |
| Staunch 3 | 4 | 175 | 3.2395 |
| Cunning 3 | 4 | 175 | 3.2395 |
| Wise 3 | 4 | 175 | 3.2395 |
| Martial 3 | 4 | 175 | 3.2395 |
| Tough 3 | 4 | 175 | 3.2395 |
| Chivalrous 4 | 5 | 125 | 2.3140 |
| Devoted 4 | 5 | 125 | 2.3140 |
| Fanatical 4 | 5 | 125 | 2.3140 |
| Inspiring 4 | 5 | 125 | 2.3140 |
| Staunch 4 | 5 | 125 | 2.3140 |
| Cunning 4 | 5 | 125 | 2.3140 |
| Wise 4 | 5 | 125 | 2.3140 |
| Martial 4 | 5 | 125 | 2.3140 |
| Tough 4 | 5 | 125 | 2.3140 |
| Affectionate 3 | 4 | 175 | 2.1480 |
| Intimidating 3 | 4 | 175 | 2.1480 |
| Sincere 3 | 4 | 175 | 2.1480 |
| Suave 3 | 4 | 175 | 2.1480 |
| Traitorous 3 | 4 | 175 | 2.1480 |
| Underhanded 3 | 4 | 175 | 2.1480 |
| Bright 3 | 4 | 175 | 2.1480 |
| Alluring 3 | 4 | 175 | 2.1480 |
| Beguiling 3 | 4 | 175 | 2.1480 |
| Enticing 3 | 4 | 175 | 2.1480 |
| Fertile 3 | 4 | 175 | 2.1480 |
| Hardy 3 | 4 | 175 | 2.1480 |
| Vigorous 3 | 4 | 175 | 2.1480 |
| Well Endowed 3 | 4 | 175 | 2.1480 |
| Affectionate 4 | 5 | 125 | 1.5343 |
| Intimidating 4 | 5 | 125 | 1.5343 |
| Sincere 4 | 5 | 125 | 1.5343 |
| Suave 4 | 5 | 125 | 1.5343 |
| Underhanded 4 | 5 | 125 | 1.5343 |
| Bright 4 | 5 | 125 | 1.5343 |
| Devious 4 | 5 | 125 | 1.5343 |
| Alluring 4 | 5 | 125 | 1.5343 |
| Beguiling 4 | 5 | 125 | 1.5343 |
| Fertile 4 | 5 | 125 | 1.5343 |
| Hardy 4 | 5 | 125 | 1.5343 |
| Vigorous 4 | 5 | 125 | 1.5343 |
| Well Endowed 4 | 5 | 125 | 1.5343 |

### Justicar — Q6 Mythical — FREE (102 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 2.4685 |
| Devoted 3 | 4 | 200 | 2.4685 |
| Fanatical 3 | 4 | 200 | 2.4685 |
| Inspiring 3 | 4 | 200 | 2.4685 |
| Staunch 3 | 4 | 200 | 2.4685 |
| Cunning 3 | 4 | 200 | 2.4685 |
| Wise 3 | 4 | 200 | 2.4685 |
| Martial 3 | 4 | 200 | 2.4685 |
| Tough 3 | 4 | 200 | 2.4685 |
| Chivalrous 4 | 5 | 150 | 1.8514 |
| Devoted 4 | 5 | 150 | 1.8514 |
| Fanatical 4 | 5 | 150 | 1.8514 |
| Inspiring 4 | 5 | 150 | 1.8514 |
| Staunch 4 | 5 | 150 | 1.8514 |
| Cunning 4 | 5 | 150 | 1.8514 |
| Wise 4 | 5 | 150 | 1.8514 |
| Martial 4 | 5 | 150 | 1.8514 |
| Tough 4 | 5 | 150 | 1.8514 |
| Inspiring 2 | 3 | 125 | 1.5428 |
| Staunch 2 | 3 | 125 | 1.5428 |
| Cunning 2 | 3 | 125 | 1.5428 |
| Wise 2 | 3 | 125 | 1.5428 |
| Martial 2 | 3 | 125 | 1.5428 |
| Tough 2 | 3 | 125 | 1.5428 |
| Affectionate 3 | 4 | 200 | 1.2464 |
| Intimidating 3 | 4 | 200 | 1.2464 |
| Sincere 3 | 4 | 200 | 1.2464 |
| Suave 3 | 4 | 200 | 1.2464 |
| Traitorous 3 | 4 | 200 | 1.2464 |
| Underhanded 3 | 4 | 200 | 1.2464 |
| Bright 3 | 4 | 200 | 1.2464 |
| Alluring 3 | 4 | 200 | 1.2464 |
| Beguiling 3 | 4 | 200 | 1.2464 |
| Enticing 3 | 4 | 200 | 1.2464 |
| Fertile 3 | 4 | 200 | 1.2464 |
| Hardy 3 | 4 | 200 | 1.2464 |
| Vigorous 3 | 4 | 200 | 1.2464 |
| Well Endowed 3 | 4 | 200 | 1.2464 |
| Affectionate 4 | 5 | 150 | 0.9348 |
| Intimidating 4 | 5 | 150 | 0.9348 |
| Sincere 4 | 5 | 150 | 0.9348 |
| Suave 4 | 5 | 150 | 0.9348 |
| Traitorous 4 | 5 | 150 | 0.9348 |
| Underhanded 4 | 5 | 150 | 0.9348 |
| Bright 4 | 5 | 150 | 0.9348 |
| Devious 4 | 5 | 150 | 0.9348 |
| Alluring 4 | 5 | 150 | 0.9348 |
| Beguiling 4 | 5 | 150 | 0.9348 |
| Enticing 4 | 5 | 150 | 0.9348 |
| Fertile 4 | 5 | 150 | 0.9348 |
| Hardy 4 | 5 | 150 | 0.9348 |
| Vigorous 4 | 5 | 150 | 0.9348 |
| Well Endowed 4 | 5 | 150 | 0.9348 |
| Affectionate 2 | 3 | 125 | 0.7790 |
| Aggressive 2 | 3 | 125 | 0.7790 |
| Chivalrous 2 | 3 | 125 | 0.7790 |
| Devoted 2 | 3 | 125 | 0.7790 |
| Engaging 2 | 3 | 125 | 0.7790 |
| Intimidating 2 | 3 | 125 | 0.7790 |
| Lawful 2 | 3 | 125 | 0.7790 |
| Sincere 2 | 3 | 125 | 0.7790 |
| Suave 2 | 3 | 125 | 0.7790 |
| Traitorous 2 | 3 | 125 | 0.7790 |
| Underhanded 2 | 3 | 125 | 0.7790 |
| Bright 2 | 3 | 125 | 0.7790 |
| Alluring 2 | 3 | 125 | 0.7790 |
| Beguiling 2 | 3 | 125 | 0.7790 |
| Enticing 2 | 3 | 125 | 0.7790 |
| Fertile 2 | 3 | 125 | 0.7790 |
| Hardy 2 | 3 | 125 | 0.7790 |
| Vigorous 2 | 3 | 125 | 0.7790 |
| Well Endowed 2 | 3 | 125 | 0.7790 |
| Inspiring | 2 | 25 | 0.3086 |
| Staunch | 2 | 25 | 0.3086 |
| Cunning | 2 | 25 | 0.3086 |
| Wise | 2 | 25 | 0.3086 |
| Martial | 2 | 25 | 0.3086 |
| Tough | 2 | 25 | 0.3086 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Justicar — Q6 Mythical — PAID (47 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 3.1736 |
| Devoted 3 | 4 | 200 | 3.1736 |
| Fanatical 3 | 4 | 200 | 3.1736 |
| Inspiring 3 | 4 | 200 | 3.1736 |
| Staunch 3 | 4 | 200 | 3.1736 |
| Cunning 3 | 4 | 200 | 3.1736 |
| Wise 3 | 4 | 200 | 3.1736 |
| Martial 3 | 4 | 200 | 3.1736 |
| Tough 3 | 4 | 200 | 3.1736 |
| Chivalrous 4 | 5 | 150 | 2.3802 |
| Devoted 4 | 5 | 150 | 2.3802 |
| Fanatical 4 | 5 | 150 | 2.3802 |
| Inspiring 4 | 5 | 150 | 2.3802 |
| Staunch 4 | 5 | 150 | 2.3802 |
| Cunning 4 | 5 | 150 | 2.3802 |
| Wise 4 | 5 | 150 | 2.3802 |
| Martial 4 | 5 | 150 | 2.3802 |
| Tough 4 | 5 | 150 | 2.3802 |
| Affectionate 3 | 4 | 200 | 1.9808 |
| Intimidating 3 | 4 | 200 | 1.9808 |
| Sincere 3 | 4 | 200 | 1.9808 |
| Suave 3 | 4 | 200 | 1.9808 |
| Traitorous 3 | 4 | 200 | 1.9808 |
| Underhanded 3 | 4 | 200 | 1.9808 |
| Bright 3 | 4 | 200 | 1.9808 |
| Alluring 3 | 4 | 200 | 1.9808 |
| Beguiling 3 | 4 | 200 | 1.9808 |
| Enticing 3 | 4 | 200 | 1.9808 |
| Fertile 3 | 4 | 200 | 1.9808 |
| Hardy 3 | 4 | 200 | 1.9808 |
| Vigorous 3 | 4 | 200 | 1.9808 |
| Well Endowed 3 | 4 | 200 | 1.9808 |
| Affectionate 4 | 5 | 150 | 1.4856 |
| Intimidating 4 | 5 | 150 | 1.4856 |
| Sincere 4 | 5 | 150 | 1.4856 |
| Suave 4 | 5 | 150 | 1.4856 |
| Traitorous 4 | 5 | 150 | 1.4856 |
| Underhanded 4 | 5 | 150 | 1.4856 |
| Bright 4 | 5 | 150 | 1.4856 |
| Devious 4 | 5 | 150 | 1.4856 |
| Alluring 4 | 5 | 150 | 1.4856 |
| Beguiling 4 | 5 | 150 | 1.4856 |
| Enticing 4 | 5 | 150 | 1.4856 |
| Fertile 4 | 5 | 150 | 1.4856 |
| Hardy 4 | 5 | 150 | 1.4856 |
| Vigorous 4 | 5 | 150 | 1.4856 |
| Well Endowed 4 | 5 | 150 | 1.4856 |

## Knight (`knight`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 130 | Fanatical 2 (2.41%), Inspiring 2 (2.41%), Staunch 2 (2.41%) | 39 | Devoted 3 (5.76%) |
| 2 Normal | 144 | Fanatical 2 (2.27%), Inspiring 2 (2.27%), Staunch 2 (2.27%) | 54 | Chivalrous 3 (4.54%) |
| 3 Impressive | 143 | Fanatical 2 (2.06%), Inspiring 2 (2.06%), Staunch 2 (2.06%) | 54 | Chivalrous 3 (4.35%) |
| 4 Exceptional | 155 | Chivalrous 3 (1.94%), Devoted 3 (1.94%), Fanatical 3 (1.94%) | 66 | Chivalrous 3 (3.53%) |
| 5 Legendary | 100 | Chivalrous 3 (2.24%), Devoted 3 (2.24%), Fanatical 3 (2.24%) | 45 | Chivalrous 3 (3.24%) |
| 6 Mythical | 102 | Chivalrous 3 (2.47%), Devoted 3 (2.47%), Fanatical 3 (2.47%) | 47 | Chivalrous 3 (3.17%) |

### Knight — Q1 Runt — FREE (130 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 225 | 2.4059 |
| Inspiring 2 | 3 | 225 | 2.4059 |
| Staunch 2 | 3 | 225 | 2.4059 |
| Cunning 2 | 3 | 225 | 2.4059 |
| Wise 2 | 3 | 225 | 2.4059 |
| Martial 2 | 3 | 225 | 2.4059 |
| Tough 2 | 3 | 225 | 2.4059 |
| Fanatical | 2 | 175 | 1.8713 |
| Foolish | 2 | 175 | 1.8713 |
| Inspiring | 2 | 175 | 1.8713 |
| Nervous | 2 | 175 | 1.8713 |
| Staunch | 2 | 175 | 1.8713 |
| Cunning | 2 | 175 | 1.8713 |
| Irrational | 2 | 175 | 1.8713 |
| Scattered | 2 | 175 | 1.8713 |
| Wise | 2 | 175 | 1.8713 |
| Sociophobic | 2 | 175 | 1.8713 |
| Glass Jawed | 2 | 175 | 1.8713 |
| Martial | 2 | 175 | 1.8713 |
| Sickly | 2 | 175 | 1.8713 |
| Tough | 2 | 175 | 1.8713 |
| Devoted 3 | 4 | 75 | 0.8020 |
| Fanatical 3 | 4 | 75 | 0.8020 |
| Inspiring 3 | 4 | 75 | 0.8020 |
| Staunch 3 | 4 | 75 | 0.8020 |
| Cunning 3 | 4 | 75 | 0.8020 |
| Wise 3 | 4 | 75 | 0.8020 |
| Martial 3 | 4 | 75 | 0.8020 |
| Tough 3 | 4 | 75 | 0.8020 |
| Affectionate 2 | 3 | 225 | 0.7343 |
| Aggressive 2 | 3 | 225 | 0.7343 |
| Bashful 2 | 3 | 225 | 0.7343 |
| Boorish 2 | 3 | 225 | 0.7343 |
| Chivalrous 2 | 3 | 225 | 0.7343 |
| Corrupt 2 | 3 | 225 | 0.7343 |
| Devoted 2 | 3 | 225 | 0.7343 |
| Disingenuous 2 | 3 | 225 | 0.7343 |
| Engaging 2 | 3 | 225 | 0.7343 |
| Foul Mouthed 2 | 3 | 225 | 0.7343 |
| Intimidating 2 | 3 | 225 | 0.7343 |
| Lawful 2 | 3 | 225 | 0.7343 |
| Protective 2 | 3 | 225 | 0.7343 |
| Pugilistic 2 | 3 | 225 | 0.7343 |
| Shady 2 | 3 | 225 | 0.7343 |
| Sincere 2 | 3 | 225 | 0.7343 |
| Suave 2 | 3 | 225 | 0.7343 |
| Traitorous 2 | 3 | 225 | 0.7343 |
| Underhanded 2 | 3 | 225 | 0.7343 |
| Unfriendly 2 | 3 | 225 | 0.7343 |
| Bright 2 | 3 | 225 | 0.7343 |
| Devious 2 | 3 | 225 | 0.7343 |
| Alluring 2 | 3 | 225 | 0.7343 |
| Beguiling 2 | 3 | 225 | 0.7343 |
| Enticing 2 | 3 | 225 | 0.7343 |
| Fertile 2 | 3 | 225 | 0.7343 |
| Hardy 2 | 3 | 225 | 0.7343 |
| Vigorous 2 | 3 | 225 | 0.7343 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Fanatical 4 | 5 | 25 | 0.2673 |
| Staunch 4 | 5 | 25 | 0.2673 |
| Affectionate 3 | 4 | 75 | 0.2448 |
| Aggressive 3 | 4 | 75 | 0.2448 |
| Bashful 3 | 4 | 75 | 0.2448 |
| Boorish 3 | 4 | 75 | 0.2448 |
| Corrupt 3 | 4 | 75 | 0.2448 |
| Disingenuous 3 | 4 | 75 | 0.2448 |
| Foul Mouthed 3 | 4 | 75 | 0.2448 |
| Lawful 3 | 4 | 75 | 0.2448 |
| Pugilistic 3 | 4 | 75 | 0.2448 |
| Shady 3 | 4 | 75 | 0.2448 |
| Sincere 3 | 4 | 75 | 0.2448 |
| Underhanded 3 | 4 | 75 | 0.2448 |
| Unfriendly 3 | 4 | 75 | 0.2448 |
| Bright 3 | 4 | 75 | 0.2448 |
| Devious 3 | 4 | 75 | 0.2448 |
| Alluring 3 | 4 | 75 | 0.2448 |
| Beguiling 3 | 4 | 75 | 0.2448 |
| Fertile 3 | 4 | 75 | 0.2448 |
| Hardy 3 | 4 | 75 | 0.2448 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Knight — Q1 Runt — PAID (39 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Devoted 3 | 4 | 75 | 5.7604 |
| Fanatical 3 | 4 | 75 | 5.7604 |
| Inspiring 3 | 4 | 75 | 5.7604 |
| Staunch 3 | 4 | 75 | 5.7604 |
| Cunning 3 | 4 | 75 | 5.7604 |
| Wise 3 | 4 | 75 | 5.7604 |
| Martial 3 | 4 | 75 | 5.7604 |
| Tough 3 | 4 | 75 | 5.7604 |
| Affectionate 3 | 4 | 75 | 2.2422 |
| Aggressive 3 | 4 | 75 | 2.2422 |
| Bashful 3 | 4 | 75 | 2.2422 |
| Boorish 3 | 4 | 75 | 2.2422 |
| Corrupt 3 | 4 | 75 | 2.2422 |
| Disingenuous 3 | 4 | 75 | 2.2422 |
| Foul Mouthed 3 | 4 | 75 | 2.2422 |
| Lawful 3 | 4 | 75 | 2.2422 |
| Pugilistic 3 | 4 | 75 | 2.2422 |
| Shady 3 | 4 | 75 | 2.2422 |
| Sincere 3 | 4 | 75 | 2.2422 |
| Underhanded 3 | 4 | 75 | 2.2422 |
| Unfriendly 3 | 4 | 75 | 2.2422 |
| Bright 3 | 4 | 75 | 2.2422 |
| Devious 3 | 4 | 75 | 2.2422 |
| Alluring 3 | 4 | 75 | 2.2422 |
| Beguiling 3 | 4 | 75 | 2.2422 |
| Fertile 3 | 4 | 75 | 2.2422 |
| Hardy 3 | 4 | 75 | 2.2422 |
| Fanatical 4 | 5 | 25 | 1.9201 |
| Staunch 4 | 5 | 25 | 1.9201 |
| Affectionate 4 | 5 | 25 | 0.7474 |
| Aggressive 4 | 5 | 25 | 0.7474 |
| Bashful 4 | 5 | 25 | 0.7474 |
| Boorish 4 | 5 | 25 | 0.7474 |
| Disingenuous 4 | 5 | 25 | 0.7474 |
| Foul Mouthed 4 | 5 | 25 | 0.7474 |
| Pugilistic 4 | 5 | 25 | 0.7474 |
| Underhanded 4 | 5 | 25 | 0.7474 |
| Unfriendly 4 | 5 | 25 | 0.7474 |
| Alluring 4 | 5 | 25 | 0.7474 |

### Knight — Q2 Normal — FREE (144 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 200 | 2.2722 |
| Inspiring 2 | 3 | 200 | 2.2722 |
| Staunch 2 | 3 | 200 | 2.2722 |
| Cunning 2 | 3 | 200 | 2.2722 |
| Wise 2 | 3 | 200 | 2.2722 |
| Martial 2 | 3 | 200 | 2.2722 |
| Tough 2 | 3 | 200 | 2.2722 |
| Chivalrous 3 | 4 | 125 | 1.4201 |
| Devoted 3 | 4 | 125 | 1.4201 |
| Fanatical | 2 | 125 | 1.4201 |
| Fanatical 3 | 4 | 125 | 1.4201 |
| Foolish | 2 | 125 | 1.4201 |
| Inspiring | 2 | 125 | 1.4201 |
| Inspiring 3 | 4 | 125 | 1.4201 |
| Nervous | 2 | 125 | 1.4201 |
| Staunch | 2 | 125 | 1.4201 |
| Staunch 3 | 4 | 125 | 1.4201 |
| Cunning | 2 | 125 | 1.4201 |
| Cunning 3 | 4 | 125 | 1.4201 |
| Irrational | 2 | 125 | 1.4201 |
| Scattered | 2 | 125 | 1.4201 |
| Wise | 2 | 125 | 1.4201 |
| Wise 3 | 4 | 125 | 1.4201 |
| Glass Jawed | 2 | 125 | 1.4201 |
| Martial | 2 | 125 | 1.4201 |
| Martial 3 | 4 | 125 | 1.4201 |
| Sickly | 2 | 125 | 1.4201 |
| Tough | 2 | 125 | 1.4201 |
| Tough 3 | 4 | 125 | 1.4201 |
| Affectionate 2 | 3 | 200 | 0.6793 |
| Aggressive 2 | 3 | 200 | 0.6793 |
| Bashful 2 | 3 | 200 | 0.6793 |
| Boorish 2 | 3 | 200 | 0.6793 |
| Chivalrous 2 | 3 | 200 | 0.6793 |
| Corrupt 2 | 3 | 200 | 0.6793 |
| Devoted 2 | 3 | 200 | 0.6793 |
| Disingenuous 2 | 3 | 200 | 0.6793 |
| Engaging 2 | 3 | 200 | 0.6793 |
| Foul Mouthed 2 | 3 | 200 | 0.6793 |
| Intimidating 2 | 3 | 200 | 0.6793 |
| Lawful 2 | 3 | 200 | 0.6793 |
| Protective 2 | 3 | 200 | 0.6793 |
| Pugilistic 2 | 3 | 200 | 0.6793 |
| Shady 2 | 3 | 200 | 0.6793 |
| Sincere 2 | 3 | 200 | 0.6793 |
| Suave 2 | 3 | 200 | 0.6793 |
| Traitorous 2 | 3 | 200 | 0.6793 |
| Underhanded 2 | 3 | 200 | 0.6793 |
| Unfriendly 2 | 3 | 200 | 0.6793 |
| Bright 2 | 3 | 200 | 0.6793 |
| Devious 2 | 3 | 200 | 0.6793 |
| Alluring 2 | 3 | 200 | 0.6793 |
| Beguiling 2 | 3 | 200 | 0.6793 |
| Enticing 2 | 3 | 200 | 0.6793 |
| Fertile 2 | 3 | 200 | 0.6793 |
| Hardy 2 | 3 | 200 | 0.6793 |
| Vigorous 2 | 3 | 200 | 0.6793 |
| Well Endowed 2 | 3 | 200 | 0.6793 |
| Devoted 4 | 5 | 50 | 0.5681 |
| Fanatical 4 | 5 | 50 | 0.5681 |
| Staunch 4 | 5 | 50 | 0.5681 |
| Cunning 4 | 5 | 50 | 0.5681 |
| Tough 4 | 5 | 50 | 0.5681 |
| Affectionate | 2 | 125 | 0.4245 |
| Affectionate 3 | 4 | 125 | 0.4245 |
| Aggressive | 2 | 125 | 0.4245 |
| Aggressive 3 | 4 | 125 | 0.4245 |
| Bashful | 2 | 125 | 0.4245 |
| Bashful 3 | 4 | 125 | 0.4245 |
| Boorish | 2 | 125 | 0.4245 |
| Boorish 3 | 4 | 125 | 0.4245 |
| Charismatic | 2 | 125 | 0.4245 |
| Chivalrous | 2 | 125 | 0.4245 |
| Corrupt | 2 | 125 | 0.4245 |
| Corrupt 3 | 4 | 125 | 0.4245 |
| Devoted | 2 | 125 | 0.4245 |
| Disingenuous | 2 | 125 | 0.4245 |
| Disingenuous 3 | 4 | 125 | 0.4245 |
| Engaging | 2 | 125 | 0.4245 |
| Foul Mouthed | 2 | 125 | 0.4245 |
| Foul Mouthed 3 | 4 | 125 | 0.4245 |
| Greedy | 2 | 125 | 0.4245 |
| Intimidating | 2 | 125 | 0.4245 |
| Intimidating 3 | 4 | 125 | 0.4245 |
| Lawful | 2 | 125 | 0.4245 |
| Lawful 3 | 4 | 125 | 0.4245 |
| Likeable | 2 | 125 | 0.4245 |
| Melancholic | 2 | 125 | 0.4245 |
| Persuasive | 2 | 125 | 0.4245 |
| Protective | 2 | 125 | 0.4245 |
| Protective 3 | 4 | 125 | 0.4245 |
| Pugilistic | 2 | 125 | 0.4245 |
| Pugilistic 3 | 4 | 125 | 0.4245 |
| Shady | 2 | 125 | 0.4245 |
| Shady 3 | 4 | 125 | 0.4245 |
| Sincere | 2 | 125 | 0.4245 |
| Sincere 3 | 4 | 125 | 0.4245 |
| Suave | 2 | 125 | 0.4245 |
| Suave 3 | 4 | 125 | 0.4245 |
| Traitorous | 2 | 125 | 0.4245 |
| Traitorous 3 | 4 | 125 | 0.4245 |
| Underhanded | 2 | 125 | 0.4245 |
| Underhanded 3 | 4 | 125 | 0.4245 |
| Unfriendly | 2 | 125 | 0.4245 |
| Unfriendly 3 | 4 | 125 | 0.4245 |
| Unreliable | 2 | 125 | 0.4245 |
| Bright | 2 | 125 | 0.4245 |
| Bright 3 | 4 | 125 | 0.4245 |
| Devious | 2 | 125 | 0.4245 |
| Devious 3 | 4 | 125 | 0.4245 |
| Impressionable | 2 | 125 | 0.4245 |
| Naive | 2 | 125 | 0.4245 |
| Genophobic | 2 | 125 | 0.4245 |
| Alluring | 2 | 125 | 0.4245 |
| Alluring 3 | 4 | 125 | 0.4245 |
| Beguiling | 2 | 125 | 0.4245 |
| Beguiling 3 | 4 | 125 | 0.4245 |
| Enticing | 2 | 125 | 0.4245 |
| Fertile | 2 | 125 | 0.4245 |
| Fertile 3 | 4 | 125 | 0.4245 |
| Hardy | 2 | 125 | 0.4245 |
| Hardy 3 | 4 | 125 | 0.4245 |
| Hemophilic | 2 | 125 | 0.4245 |
| Repulsive | 2 | 125 | 0.4245 |
| Unsightly | 2 | 125 | 0.4245 |
| Vigorous | 2 | 125 | 0.4245 |
| Vigorous 3 | 4 | 125 | 0.4245 |
| Well Endowed | 2 | 125 | 0.4245 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Knight — Q2 Normal — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 125 | 4.5422 |
| Devoted 3 | 4 | 125 | 4.5422 |
| Fanatical 3 | 4 | 125 | 4.5422 |
| Inspiring 3 | 4 | 125 | 4.5422 |
| Staunch 3 | 4 | 125 | 4.5422 |
| Cunning 3 | 4 | 125 | 4.5422 |
| Wise 3 | 4 | 125 | 4.5422 |
| Martial 3 | 4 | 125 | 4.5422 |
| Tough 3 | 4 | 125 | 4.5422 |
| Devoted 4 | 5 | 50 | 1.8169 |
| Fanatical 4 | 5 | 50 | 1.8169 |
| Staunch 4 | 5 | 50 | 1.8169 |
| Cunning 4 | 5 | 50 | 1.8169 |
| Tough 4 | 5 | 50 | 1.8169 |
| Affectionate 3 | 4 | 125 | 1.6459 |
| Aggressive 3 | 4 | 125 | 1.6459 |
| Bashful 3 | 4 | 125 | 1.6459 |
| Boorish 3 | 4 | 125 | 1.6459 |
| Corrupt 3 | 4 | 125 | 1.6459 |
| Disingenuous 3 | 4 | 125 | 1.6459 |
| Foul Mouthed 3 | 4 | 125 | 1.6459 |
| Intimidating 3 | 4 | 125 | 1.6459 |
| Lawful 3 | 4 | 125 | 1.6459 |
| Protective 3 | 4 | 125 | 1.6459 |
| Pugilistic 3 | 4 | 125 | 1.6459 |
| Shady 3 | 4 | 125 | 1.6459 |
| Sincere 3 | 4 | 125 | 1.6459 |
| Suave 3 | 4 | 125 | 1.6459 |
| Traitorous 3 | 4 | 125 | 1.6459 |
| Underhanded 3 | 4 | 125 | 1.6459 |
| Unfriendly 3 | 4 | 125 | 1.6459 |
| Bright 3 | 4 | 125 | 1.6459 |
| Devious 3 | 4 | 125 | 1.6459 |
| Alluring 3 | 4 | 125 | 1.6459 |
| Beguiling 3 | 4 | 125 | 1.6459 |
| Fertile 3 | 4 | 125 | 1.6459 |
| Hardy 3 | 4 | 125 | 1.6459 |
| Vigorous 3 | 4 | 125 | 1.6459 |
| Affectionate 4 | 5 | 50 | 0.6584 |
| Aggressive 4 | 5 | 50 | 0.6584 |
| Bashful 4 | 5 | 50 | 0.6584 |
| Boorish 4 | 5 | 50 | 0.6584 |
| Disingenuous 4 | 5 | 50 | 0.6584 |
| Foul Mouthed 4 | 5 | 50 | 0.6584 |
| Pugilistic 4 | 5 | 50 | 0.6584 |
| Sincere 4 | 5 | 50 | 0.6584 |
| Underhanded 4 | 5 | 50 | 0.6584 |
| Unfriendly 4 | 5 | 50 | 0.6584 |
| Bright 4 | 5 | 50 | 0.6584 |
| Devious 4 | 5 | 50 | 0.6584 |
| Alluring 4 | 5 | 50 | 0.6584 |
| Beguiling 4 | 5 | 50 | 0.6584 |
| Fertile 4 | 5 | 50 | 0.6584 |
| Hardy 4 | 5 | 50 | 0.6584 |

### Knight — Q3 Impressive — FREE (143 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 175 | 2.0583 |
| Inspiring 2 | 3 | 175 | 2.0583 |
| Staunch 2 | 3 | 175 | 2.0583 |
| Cunning 2 | 3 | 175 | 2.0583 |
| Wise 2 | 3 | 175 | 2.0583 |
| Martial 2 | 3 | 175 | 2.0583 |
| Tough 2 | 3 | 175 | 2.0583 |
| Chivalrous 3 | 4 | 150 | 1.7643 |
| Devoted 3 | 4 | 150 | 1.7643 |
| Fanatical 3 | 4 | 150 | 1.7643 |
| Inspiring 3 | 4 | 150 | 1.7643 |
| Staunch 3 | 4 | 150 | 1.7643 |
| Cunning 3 | 4 | 150 | 1.7643 |
| Wise 3 | 4 | 150 | 1.7643 |
| Martial 3 | 4 | 150 | 1.7643 |
| Tough 3 | 4 | 150 | 1.7643 |
| Fanatical | 2 | 100 | 1.1762 |
| Foolish | 2 | 100 | 1.1762 |
| Inspiring | 2 | 100 | 1.1762 |
| Nervous | 2 | 100 | 1.1762 |
| Staunch | 2 | 100 | 1.1762 |
| Cunning | 2 | 100 | 1.1762 |
| Irrational | 2 | 100 | 1.1762 |
| Scattered | 2 | 100 | 1.1762 |
| Wise | 2 | 100 | 1.1762 |
| Glass Jawed | 2 | 100 | 1.1762 |
| Martial | 2 | 100 | 1.1762 |
| Sickly | 2 | 100 | 1.1762 |
| Tough | 2 | 100 | 1.1762 |
| Devoted 4 | 5 | 75 | 0.8821 |
| Fanatical 4 | 5 | 75 | 0.8821 |
| Staunch 4 | 5 | 75 | 0.8821 |
| Cunning 4 | 5 | 75 | 0.8821 |
| Tough 4 | 5 | 75 | 0.8821 |
| Affectionate 2 | 3 | 175 | 0.6308 |
| Aggressive 2 | 3 | 175 | 0.6308 |
| Bashful 2 | 3 | 175 | 0.6308 |
| Boorish 2 | 3 | 175 | 0.6308 |
| Chivalrous 2 | 3 | 175 | 0.6308 |
| Corrupt 2 | 3 | 175 | 0.6308 |
| Devoted 2 | 3 | 175 | 0.6308 |
| Disingenuous 2 | 3 | 175 | 0.6308 |
| Engaging 2 | 3 | 175 | 0.6308 |
| Foul Mouthed 2 | 3 | 175 | 0.6308 |
| Intimidating 2 | 3 | 175 | 0.6308 |
| Lawful 2 | 3 | 175 | 0.6308 |
| Protective 2 | 3 | 175 | 0.6308 |
| Pugilistic 2 | 3 | 175 | 0.6308 |
| Shady 2 | 3 | 175 | 0.6308 |
| Sincere 2 | 3 | 175 | 0.6308 |
| Suave 2 | 3 | 175 | 0.6308 |
| Traitorous 2 | 3 | 175 | 0.6308 |
| Underhanded 2 | 3 | 175 | 0.6308 |
| Unfriendly 2 | 3 | 175 | 0.6308 |
| Bright 2 | 3 | 175 | 0.6308 |
| Devious 2 | 3 | 175 | 0.6308 |
| Alluring 2 | 3 | 175 | 0.6308 |
| Beguiling 2 | 3 | 175 | 0.6308 |
| Enticing 2 | 3 | 175 | 0.6308 |
| Fertile 2 | 3 | 175 | 0.6308 |
| Hardy 2 | 3 | 175 | 0.6308 |
| Vigorous 2 | 3 | 175 | 0.6308 |
| Well Endowed 2 | 3 | 175 | 0.6308 |
| Affectionate 3 | 4 | 150 | 0.5407 |
| Aggressive 3 | 4 | 150 | 0.5407 |
| Bashful 3 | 4 | 150 | 0.5407 |
| Boorish 3 | 4 | 150 | 0.5407 |
| Corrupt 3 | 4 | 150 | 0.5407 |
| Disingenuous 3 | 4 | 150 | 0.5407 |
| Foul Mouthed 3 | 4 | 150 | 0.5407 |
| Intimidating 3 | 4 | 150 | 0.5407 |
| Lawful 3 | 4 | 150 | 0.5407 |
| Protective 3 | 4 | 150 | 0.5407 |
| Pugilistic 3 | 4 | 150 | 0.5407 |
| Shady 3 | 4 | 150 | 0.5407 |
| Sincere 3 | 4 | 150 | 0.5407 |
| Suave 3 | 4 | 150 | 0.5407 |
| Traitorous 3 | 4 | 150 | 0.5407 |
| Underhanded 3 | 4 | 150 | 0.5407 |
| Unfriendly 3 | 4 | 150 | 0.5407 |
| Bright 3 | 4 | 150 | 0.5407 |
| Devious 3 | 4 | 150 | 0.5407 |
| Alluring 3 | 4 | 150 | 0.5407 |
| Beguiling 3 | 4 | 150 | 0.5407 |
| Fertile 3 | 4 | 150 | 0.5407 |
| Hardy 3 | 4 | 150 | 0.5407 |
| Vigorous 3 | 4 | 150 | 0.5407 |
| Affectionate | 2 | 100 | 0.3604 |
| Aggressive | 2 | 100 | 0.3604 |
| Bashful | 2 | 100 | 0.3604 |
| Boorish | 2 | 100 | 0.3604 |
| Charismatic | 2 | 100 | 0.3604 |
| Chivalrous | 2 | 100 | 0.3604 |
| Corrupt | 2 | 100 | 0.3604 |
| Devoted | 2 | 100 | 0.3604 |
| Disingenuous | 2 | 100 | 0.3604 |
| Engaging | 2 | 100 | 0.3604 |
| Foul Mouthed | 2 | 100 | 0.3604 |
| Greedy | 2 | 100 | 0.3604 |
| Intimidating | 2 | 100 | 0.3604 |
| Lawful | 2 | 100 | 0.3604 |
| Likeable | 2 | 100 | 0.3604 |
| Melancholic | 2 | 100 | 0.3604 |
| Persuasive | 2 | 100 | 0.3604 |
| Protective | 2 | 100 | 0.3604 |
| Pugilistic | 2 | 100 | 0.3604 |
| Shady | 2 | 100 | 0.3604 |
| Sincere | 2 | 100 | 0.3604 |
| Suave | 2 | 100 | 0.3604 |
| Traitorous | 2 | 100 | 0.3604 |
| Underhanded | 2 | 100 | 0.3604 |
| Unfriendly | 2 | 100 | 0.3604 |
| Unreliable | 2 | 100 | 0.3604 |
| Bright | 2 | 100 | 0.3604 |
| Devious | 2 | 100 | 0.3604 |
| Impressionable | 2 | 100 | 0.3604 |
| Naive | 2 | 100 | 0.3604 |
| Alluring | 2 | 100 | 0.3604 |
| Beguiling | 2 | 100 | 0.3604 |
| Enticing | 2 | 100 | 0.3604 |
| Fertile | 2 | 100 | 0.3604 |
| Hardy | 2 | 100 | 0.3604 |
| Hemophilic | 2 | 100 | 0.3604 |
| Repulsive | 2 | 100 | 0.3604 |
| Unsightly | 2 | 100 | 0.3604 |
| Vigorous | 2 | 100 | 0.3604 |
| Well Endowed | 2 | 100 | 0.3604 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Knight — Q3 Impressive — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 150 | 4.3453 |
| Devoted 3 | 4 | 150 | 4.3453 |
| Fanatical 3 | 4 | 150 | 4.3453 |
| Inspiring 3 | 4 | 150 | 4.3453 |
| Staunch 3 | 4 | 150 | 4.3453 |
| Cunning 3 | 4 | 150 | 4.3453 |
| Wise 3 | 4 | 150 | 4.3453 |
| Martial 3 | 4 | 150 | 4.3453 |
| Tough 3 | 4 | 150 | 4.3453 |
| Devoted 4 | 5 | 75 | 2.1727 |
| Fanatical 4 | 5 | 75 | 2.1727 |
| Staunch 4 | 5 | 75 | 2.1727 |
| Cunning 4 | 5 | 75 | 2.1727 |
| Tough 4 | 5 | 75 | 2.1727 |
| Affectionate 3 | 4 | 150 | 1.5634 |
| Aggressive 3 | 4 | 150 | 1.5634 |
| Bashful 3 | 4 | 150 | 1.5634 |
| Boorish 3 | 4 | 150 | 1.5634 |
| Corrupt 3 | 4 | 150 | 1.5634 |
| Disingenuous 3 | 4 | 150 | 1.5634 |
| Foul Mouthed 3 | 4 | 150 | 1.5634 |
| Intimidating 3 | 4 | 150 | 1.5634 |
| Lawful 3 | 4 | 150 | 1.5634 |
| Protective 3 | 4 | 150 | 1.5634 |
| Pugilistic 3 | 4 | 150 | 1.5634 |
| Shady 3 | 4 | 150 | 1.5634 |
| Sincere 3 | 4 | 150 | 1.5634 |
| Suave 3 | 4 | 150 | 1.5634 |
| Traitorous 3 | 4 | 150 | 1.5634 |
| Underhanded 3 | 4 | 150 | 1.5634 |
| Unfriendly 3 | 4 | 150 | 1.5634 |
| Bright 3 | 4 | 150 | 1.5634 |
| Devious 3 | 4 | 150 | 1.5634 |
| Alluring 3 | 4 | 150 | 1.5634 |
| Beguiling 3 | 4 | 150 | 1.5634 |
| Fertile 3 | 4 | 150 | 1.5634 |
| Hardy 3 | 4 | 150 | 1.5634 |
| Vigorous 3 | 4 | 150 | 1.5634 |
| Affectionate 4 | 5 | 75 | 0.7817 |
| Aggressive 4 | 5 | 75 | 0.7817 |
| Bashful 4 | 5 | 75 | 0.7817 |
| Boorish 4 | 5 | 75 | 0.7817 |
| Disingenuous 4 | 5 | 75 | 0.7817 |
| Foul Mouthed 4 | 5 | 75 | 0.7817 |
| Pugilistic 4 | 5 | 75 | 0.7817 |
| Sincere 4 | 5 | 75 | 0.7817 |
| Underhanded 4 | 5 | 75 | 0.7817 |
| Unfriendly 4 | 5 | 75 | 0.7817 |
| Bright 4 | 5 | 75 | 0.7817 |
| Devious 4 | 5 | 75 | 0.7817 |
| Alluring 4 | 5 | 75 | 0.7817 |
| Beguiling 4 | 5 | 75 | 0.7817 |
| Fertile 4 | 5 | 75 | 0.7817 |
| Hardy 4 | 5 | 75 | 0.7817 |

### Knight — Q4 Exceptional — FREE (155 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 1.9440 |
| Devoted 3 | 4 | 175 | 1.9440 |
| Fanatical 3 | 4 | 175 | 1.9440 |
| Inspiring 3 | 4 | 175 | 1.9440 |
| Staunch 3 | 4 | 175 | 1.9440 |
| Cunning 3 | 4 | 175 | 1.9440 |
| Wise 3 | 4 | 175 | 1.9440 |
| Martial 3 | 4 | 175 | 1.9440 |
| Tough 3 | 4 | 175 | 1.9440 |
| Fanatical 2 | 3 | 150 | 1.6663 |
| Inspiring 2 | 3 | 150 | 1.6663 |
| Staunch 2 | 3 | 150 | 1.6663 |
| Cunning 2 | 3 | 150 | 1.6663 |
| Wise 2 | 3 | 150 | 1.6663 |
| Martial 2 | 3 | 150 | 1.6663 |
| Tough 2 | 3 | 150 | 1.6663 |
| Chivalrous 4 | 5 | 100 | 1.1109 |
| Devoted 4 | 5 | 100 | 1.1109 |
| Fanatical 4 | 5 | 100 | 1.1109 |
| Inspiring 4 | 5 | 100 | 1.1109 |
| Staunch 4 | 5 | 100 | 1.1109 |
| Cunning 4 | 5 | 100 | 1.1109 |
| Wise 4 | 5 | 100 | 1.1109 |
| Martial 4 | 5 | 100 | 1.1109 |
| Tough 4 | 5 | 100 | 1.1109 |
| Fanatical | 2 | 75 | 0.8331 |
| Foolish | 2 | 75 | 0.8331 |
| Inspiring | 2 | 75 | 0.8331 |
| Nervous | 2 | 75 | 0.8331 |
| Staunch | 2 | 75 | 0.8331 |
| Cunning | 2 | 75 | 0.8331 |
| Irrational | 2 | 75 | 0.8331 |
| Scattered | 2 | 75 | 0.8331 |
| Wise | 2 | 75 | 0.8331 |
| Glass Jawed | 2 | 75 | 0.8331 |
| Martial | 2 | 75 | 0.8331 |
| Sickly | 2 | 75 | 0.8331 |
| Tough | 2 | 75 | 0.8331 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5320 |
| Aggressive 2 | 3 | 150 | 0.5320 |
| Bashful 2 | 3 | 150 | 0.5320 |
| Boorish 2 | 3 | 150 | 0.5320 |
| Chivalrous 2 | 3 | 150 | 0.5320 |
| Corrupt 2 | 3 | 150 | 0.5320 |
| Devoted 2 | 3 | 150 | 0.5320 |
| Disingenuous 2 | 3 | 150 | 0.5320 |
| Engaging 2 | 3 | 150 | 0.5320 |
| Foul Mouthed 2 | 3 | 150 | 0.5320 |
| Intimidating 2 | 3 | 150 | 0.5320 |
| Lawful 2 | 3 | 150 | 0.5320 |
| Protective 2 | 3 | 150 | 0.5320 |
| Pugilistic 2 | 3 | 150 | 0.5320 |
| Shady 2 | 3 | 150 | 0.5320 |
| Sincere 2 | 3 | 150 | 0.5320 |
| Suave 2 | 3 | 150 | 0.5320 |
| Traitorous 2 | 3 | 150 | 0.5320 |
| Underhanded 2 | 3 | 150 | 0.5320 |
| Unfriendly 2 | 3 | 150 | 0.5320 |
| Bright 2 | 3 | 150 | 0.5320 |
| Devious 2 | 3 | 150 | 0.5320 |
| Alluring 2 | 3 | 150 | 0.5320 |
| Beguiling 2 | 3 | 150 | 0.5320 |
| Enticing 2 | 3 | 150 | 0.5320 |
| Fertile 2 | 3 | 150 | 0.5320 |
| Hardy 2 | 3 | 150 | 0.5320 |
| Vigorous 2 | 3 | 150 | 0.5320 |
| Well Endowed 2 | 3 | 150 | 0.5320 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Knight — Q4 Exceptional — PAID (66 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.5339 |
| Devoted 3 | 4 | 175 | 3.5339 |
| Fanatical 3 | 4 | 175 | 3.5339 |
| Inspiring 3 | 4 | 175 | 3.5339 |
| Staunch 3 | 4 | 175 | 3.5339 |
| Cunning 3 | 4 | 175 | 3.5339 |
| Wise 3 | 4 | 175 | 3.5339 |
| Martial 3 | 4 | 175 | 3.5339 |
| Tough 3 | 4 | 175 | 3.5339 |
| Chivalrous 4 | 5 | 100 | 2.0194 |
| Devoted 4 | 5 | 100 | 2.0194 |
| Fanatical 4 | 5 | 100 | 2.0194 |
| Inspiring 4 | 5 | 100 | 2.0194 |
| Staunch 4 | 5 | 100 | 2.0194 |
| Cunning 4 | 5 | 100 | 2.0194 |
| Wise 4 | 5 | 100 | 2.0194 |
| Martial 4 | 5 | 100 | 2.0194 |
| Tough 4 | 5 | 100 | 2.0194 |
| Affectionate 3 | 4 | 175 | 1.2968 |
| Aggressive 3 | 4 | 175 | 1.2968 |
| Bashful 3 | 4 | 175 | 1.2968 |
| Boorish 3 | 4 | 175 | 1.2968 |
| Corrupt 3 | 4 | 175 | 1.2968 |
| Disingenuous 3 | 4 | 175 | 1.2968 |
| Foul Mouthed 3 | 4 | 175 | 1.2968 |
| Intimidating 3 | 4 | 175 | 1.2968 |
| Lawful 3 | 4 | 175 | 1.2968 |
| Protective 3 | 4 | 175 | 1.2968 |
| Pugilistic 3 | 4 | 175 | 1.2968 |
| Shady 3 | 4 | 175 | 1.2968 |
| Sincere 3 | 4 | 175 | 1.2968 |
| Suave 3 | 4 | 175 | 1.2968 |
| Traitorous 3 | 4 | 175 | 1.2968 |
| Underhanded 3 | 4 | 175 | 1.2968 |
| Unfriendly 3 | 4 | 175 | 1.2968 |
| Bright 3 | 4 | 175 | 1.2968 |
| Devious 3 | 4 | 175 | 1.2968 |
| Alluring 3 | 4 | 175 | 1.2968 |
| Beguiling 3 | 4 | 175 | 1.2968 |
| Enticing 3 | 4 | 175 | 1.2968 |
| Fertile 3 | 4 | 175 | 1.2968 |
| Hardy 3 | 4 | 175 | 1.2968 |
| Vigorous 3 | 4 | 175 | 1.2968 |
| Well Endowed 3 | 4 | 175 | 1.2968 |
| Affectionate 4 | 5 | 100 | 0.7410 |
| Aggressive 4 | 5 | 100 | 0.7410 |
| Bashful 4 | 5 | 100 | 0.7410 |
| Boorish 4 | 5 | 100 | 0.7410 |
| Disingenuous 4 | 5 | 100 | 0.7410 |
| Foul Mouthed 4 | 5 | 100 | 0.7410 |
| Intimidating 4 | 5 | 100 | 0.7410 |
| Lawful 4 | 5 | 100 | 0.7410 |
| Pugilistic 4 | 5 | 100 | 0.7410 |
| Shady 4 | 5 | 100 | 0.7410 |
| Sincere 4 | 5 | 100 | 0.7410 |
| Suave 4 | 5 | 100 | 0.7410 |
| Underhanded 4 | 5 | 100 | 0.7410 |
| Unfriendly 4 | 5 | 100 | 0.7410 |
| Bright 4 | 5 | 100 | 0.7410 |
| Devious 4 | 5 | 100 | 0.7410 |
| Alluring 4 | 5 | 100 | 0.7410 |
| Beguiling 4 | 5 | 100 | 0.7410 |
| Fertile 4 | 5 | 100 | 0.7410 |
| Hardy 4 | 5 | 100 | 0.7410 |
| Vigorous 4 | 5 | 100 | 0.7410 |
| Well Endowed 4 | 5 | 100 | 0.7410 |

### Knight — Q5 Legendary — FREE (100 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 2.2430 |
| Devoted 3 | 4 | 175 | 2.2430 |
| Fanatical 3 | 4 | 175 | 2.2430 |
| Inspiring 3 | 4 | 175 | 2.2430 |
| Staunch 3 | 4 | 175 | 2.2430 |
| Cunning 3 | 4 | 175 | 2.2430 |
| Wise 3 | 4 | 175 | 2.2430 |
| Martial 3 | 4 | 175 | 2.2430 |
| Tough 3 | 4 | 175 | 2.2430 |
| Inspiring 2 | 3 | 150 | 1.9226 |
| Staunch 2 | 3 | 150 | 1.9226 |
| Cunning 2 | 3 | 150 | 1.9226 |
| Wise 2 | 3 | 150 | 1.9226 |
| Martial 2 | 3 | 150 | 1.9226 |
| Tough 2 | 3 | 150 | 1.9226 |
| Chivalrous 4 | 5 | 125 | 1.6022 |
| Devoted 4 | 5 | 125 | 1.6022 |
| Fanatical 4 | 5 | 125 | 1.6022 |
| Inspiring 4 | 5 | 125 | 1.6022 |
| Staunch 4 | 5 | 125 | 1.6022 |
| Cunning 4 | 5 | 125 | 1.6022 |
| Wise 4 | 5 | 125 | 1.6022 |
| Martial 4 | 5 | 125 | 1.6022 |
| Tough 4 | 5 | 125 | 1.6022 |
| Affectionate 3 | 4 | 175 | 1.0772 |
| Intimidating 3 | 4 | 175 | 1.0772 |
| Sincere 3 | 4 | 175 | 1.0772 |
| Suave 3 | 4 | 175 | 1.0772 |
| Traitorous 3 | 4 | 175 | 1.0772 |
| Underhanded 3 | 4 | 175 | 1.0772 |
| Bright 3 | 4 | 175 | 1.0772 |
| Alluring 3 | 4 | 175 | 1.0772 |
| Beguiling 3 | 4 | 175 | 1.0772 |
| Enticing 3 | 4 | 175 | 1.0772 |
| Fertile 3 | 4 | 175 | 1.0772 |
| Hardy 3 | 4 | 175 | 1.0772 |
| Vigorous 3 | 4 | 175 | 1.0772 |
| Well Endowed 3 | 4 | 175 | 1.0772 |
| Affectionate 2 | 3 | 150 | 0.9233 |
| Aggressive 2 | 3 | 150 | 0.9233 |
| Chivalrous 2 | 3 | 150 | 0.9233 |
| Devoted 2 | 3 | 150 | 0.9233 |
| Engaging 2 | 3 | 150 | 0.9233 |
| Intimidating 2 | 3 | 150 | 0.9233 |
| Lawful 2 | 3 | 150 | 0.9233 |
| Sincere 2 | 3 | 150 | 0.9233 |
| Suave 2 | 3 | 150 | 0.9233 |
| Traitorous 2 | 3 | 150 | 0.9233 |
| Underhanded 2 | 3 | 150 | 0.9233 |
| Bright 2 | 3 | 150 | 0.9233 |
| Alluring 2 | 3 | 150 | 0.9233 |
| Beguiling 2 | 3 | 150 | 0.9233 |
| Enticing 2 | 3 | 150 | 0.9233 |
| Fertile 2 | 3 | 150 | 0.9233 |
| Hardy 2 | 3 | 150 | 0.9233 |
| Vigorous 2 | 3 | 150 | 0.9233 |
| Well Endowed 2 | 3 | 150 | 0.9233 |
| Affectionate 4 | 5 | 125 | 0.7694 |
| Intimidating 4 | 5 | 125 | 0.7694 |
| Sincere 4 | 5 | 125 | 0.7694 |
| Suave 4 | 5 | 125 | 0.7694 |
| Underhanded 4 | 5 | 125 | 0.7694 |
| Bright 4 | 5 | 125 | 0.7694 |
| Devious 4 | 5 | 125 | 0.7694 |
| Alluring 4 | 5 | 125 | 0.7694 |
| Beguiling 4 | 5 | 125 | 0.7694 |
| Fertile 4 | 5 | 125 | 0.7694 |
| Hardy 4 | 5 | 125 | 0.7694 |
| Vigorous 4 | 5 | 125 | 0.7694 |
| Well Endowed 4 | 5 | 125 | 0.7694 |
| Inspiring | 2 | 50 | 0.6409 |
| Staunch | 2 | 50 | 0.6409 |
| Cunning | 2 | 50 | 0.6409 |
| Wise | 2 | 50 | 0.6409 |
| Martial | 2 | 50 | 0.6409 |
| Tough | 2 | 50 | 0.6409 |
| Affectionate | 2 | 50 | 0.3078 |
| Aggressive | 2 | 50 | 0.3078 |
| Charismatic | 2 | 50 | 0.3078 |
| Chivalrous | 2 | 50 | 0.3078 |
| Devoted | 2 | 50 | 0.3078 |
| Engaging | 2 | 50 | 0.3078 |
| Greedy | 2 | 50 | 0.3078 |
| Intimidating | 2 | 50 | 0.3078 |
| Lawful | 2 | 50 | 0.3078 |
| Likeable | 2 | 50 | 0.3078 |
| Persuasive | 2 | 50 | 0.3078 |
| Protective | 2 | 50 | 0.3078 |
| Sincere | 2 | 50 | 0.3078 |
| Suave | 2 | 50 | 0.3078 |
| Traitorous | 2 | 50 | 0.3078 |
| Underhanded | 2 | 50 | 0.3078 |
| Bright | 2 | 50 | 0.3078 |
| Alluring | 2 | 50 | 0.3078 |
| Beguiling | 2 | 50 | 0.3078 |
| Enticing | 2 | 50 | 0.3078 |
| Fertile | 2 | 50 | 0.3078 |
| Hardy | 2 | 50 | 0.3078 |
| Vigorous | 2 | 50 | 0.3078 |
| Well Endowed | 2 | 50 | 0.3078 |

### Knight — Q5 Legendary — PAID (45 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.2395 |
| Devoted 3 | 4 | 175 | 3.2395 |
| Fanatical 3 | 4 | 175 | 3.2395 |
| Inspiring 3 | 4 | 175 | 3.2395 |
| Staunch 3 | 4 | 175 | 3.2395 |
| Cunning 3 | 4 | 175 | 3.2395 |
| Wise 3 | 4 | 175 | 3.2395 |
| Martial 3 | 4 | 175 | 3.2395 |
| Tough 3 | 4 | 175 | 3.2395 |
| Chivalrous 4 | 5 | 125 | 2.3140 |
| Devoted 4 | 5 | 125 | 2.3140 |
| Fanatical 4 | 5 | 125 | 2.3140 |
| Inspiring 4 | 5 | 125 | 2.3140 |
| Staunch 4 | 5 | 125 | 2.3140 |
| Cunning 4 | 5 | 125 | 2.3140 |
| Wise 4 | 5 | 125 | 2.3140 |
| Martial 4 | 5 | 125 | 2.3140 |
| Tough 4 | 5 | 125 | 2.3140 |
| Affectionate 3 | 4 | 175 | 2.1480 |
| Intimidating 3 | 4 | 175 | 2.1480 |
| Sincere 3 | 4 | 175 | 2.1480 |
| Suave 3 | 4 | 175 | 2.1480 |
| Traitorous 3 | 4 | 175 | 2.1480 |
| Underhanded 3 | 4 | 175 | 2.1480 |
| Bright 3 | 4 | 175 | 2.1480 |
| Alluring 3 | 4 | 175 | 2.1480 |
| Beguiling 3 | 4 | 175 | 2.1480 |
| Enticing 3 | 4 | 175 | 2.1480 |
| Fertile 3 | 4 | 175 | 2.1480 |
| Hardy 3 | 4 | 175 | 2.1480 |
| Vigorous 3 | 4 | 175 | 2.1480 |
| Well Endowed 3 | 4 | 175 | 2.1480 |
| Affectionate 4 | 5 | 125 | 1.5343 |
| Intimidating 4 | 5 | 125 | 1.5343 |
| Sincere 4 | 5 | 125 | 1.5343 |
| Suave 4 | 5 | 125 | 1.5343 |
| Underhanded 4 | 5 | 125 | 1.5343 |
| Bright 4 | 5 | 125 | 1.5343 |
| Devious 4 | 5 | 125 | 1.5343 |
| Alluring 4 | 5 | 125 | 1.5343 |
| Beguiling 4 | 5 | 125 | 1.5343 |
| Fertile 4 | 5 | 125 | 1.5343 |
| Hardy 4 | 5 | 125 | 1.5343 |
| Vigorous 4 | 5 | 125 | 1.5343 |
| Well Endowed 4 | 5 | 125 | 1.5343 |

### Knight — Q6 Mythical — FREE (102 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 2.4685 |
| Devoted 3 | 4 | 200 | 2.4685 |
| Fanatical 3 | 4 | 200 | 2.4685 |
| Inspiring 3 | 4 | 200 | 2.4685 |
| Staunch 3 | 4 | 200 | 2.4685 |
| Cunning 3 | 4 | 200 | 2.4685 |
| Wise 3 | 4 | 200 | 2.4685 |
| Martial 3 | 4 | 200 | 2.4685 |
| Tough 3 | 4 | 200 | 2.4685 |
| Chivalrous 4 | 5 | 150 | 1.8514 |
| Devoted 4 | 5 | 150 | 1.8514 |
| Fanatical 4 | 5 | 150 | 1.8514 |
| Inspiring 4 | 5 | 150 | 1.8514 |
| Staunch 4 | 5 | 150 | 1.8514 |
| Cunning 4 | 5 | 150 | 1.8514 |
| Wise 4 | 5 | 150 | 1.8514 |
| Martial 4 | 5 | 150 | 1.8514 |
| Tough 4 | 5 | 150 | 1.8514 |
| Inspiring 2 | 3 | 125 | 1.5428 |
| Staunch 2 | 3 | 125 | 1.5428 |
| Cunning 2 | 3 | 125 | 1.5428 |
| Wise 2 | 3 | 125 | 1.5428 |
| Martial 2 | 3 | 125 | 1.5428 |
| Tough 2 | 3 | 125 | 1.5428 |
| Affectionate 3 | 4 | 200 | 1.2464 |
| Intimidating 3 | 4 | 200 | 1.2464 |
| Sincere 3 | 4 | 200 | 1.2464 |
| Suave 3 | 4 | 200 | 1.2464 |
| Traitorous 3 | 4 | 200 | 1.2464 |
| Underhanded 3 | 4 | 200 | 1.2464 |
| Bright 3 | 4 | 200 | 1.2464 |
| Alluring 3 | 4 | 200 | 1.2464 |
| Beguiling 3 | 4 | 200 | 1.2464 |
| Enticing 3 | 4 | 200 | 1.2464 |
| Fertile 3 | 4 | 200 | 1.2464 |
| Hardy 3 | 4 | 200 | 1.2464 |
| Vigorous 3 | 4 | 200 | 1.2464 |
| Well Endowed 3 | 4 | 200 | 1.2464 |
| Affectionate 4 | 5 | 150 | 0.9348 |
| Intimidating 4 | 5 | 150 | 0.9348 |
| Sincere 4 | 5 | 150 | 0.9348 |
| Suave 4 | 5 | 150 | 0.9348 |
| Traitorous 4 | 5 | 150 | 0.9348 |
| Underhanded 4 | 5 | 150 | 0.9348 |
| Bright 4 | 5 | 150 | 0.9348 |
| Devious 4 | 5 | 150 | 0.9348 |
| Alluring 4 | 5 | 150 | 0.9348 |
| Beguiling 4 | 5 | 150 | 0.9348 |
| Enticing 4 | 5 | 150 | 0.9348 |
| Fertile 4 | 5 | 150 | 0.9348 |
| Hardy 4 | 5 | 150 | 0.9348 |
| Vigorous 4 | 5 | 150 | 0.9348 |
| Well Endowed 4 | 5 | 150 | 0.9348 |
| Affectionate 2 | 3 | 125 | 0.7790 |
| Aggressive 2 | 3 | 125 | 0.7790 |
| Chivalrous 2 | 3 | 125 | 0.7790 |
| Devoted 2 | 3 | 125 | 0.7790 |
| Engaging 2 | 3 | 125 | 0.7790 |
| Intimidating 2 | 3 | 125 | 0.7790 |
| Lawful 2 | 3 | 125 | 0.7790 |
| Sincere 2 | 3 | 125 | 0.7790 |
| Suave 2 | 3 | 125 | 0.7790 |
| Traitorous 2 | 3 | 125 | 0.7790 |
| Underhanded 2 | 3 | 125 | 0.7790 |
| Bright 2 | 3 | 125 | 0.7790 |
| Alluring 2 | 3 | 125 | 0.7790 |
| Beguiling 2 | 3 | 125 | 0.7790 |
| Enticing 2 | 3 | 125 | 0.7790 |
| Fertile 2 | 3 | 125 | 0.7790 |
| Hardy 2 | 3 | 125 | 0.7790 |
| Vigorous 2 | 3 | 125 | 0.7790 |
| Well Endowed 2 | 3 | 125 | 0.7790 |
| Inspiring | 2 | 25 | 0.3086 |
| Staunch | 2 | 25 | 0.3086 |
| Cunning | 2 | 25 | 0.3086 |
| Wise | 2 | 25 | 0.3086 |
| Martial | 2 | 25 | 0.3086 |
| Tough | 2 | 25 | 0.3086 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Knight — Q6 Mythical — PAID (47 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 3.1736 |
| Devoted 3 | 4 | 200 | 3.1736 |
| Fanatical 3 | 4 | 200 | 3.1736 |
| Inspiring 3 | 4 | 200 | 3.1736 |
| Staunch 3 | 4 | 200 | 3.1736 |
| Cunning 3 | 4 | 200 | 3.1736 |
| Wise 3 | 4 | 200 | 3.1736 |
| Martial 3 | 4 | 200 | 3.1736 |
| Tough 3 | 4 | 200 | 3.1736 |
| Chivalrous 4 | 5 | 150 | 2.3802 |
| Devoted 4 | 5 | 150 | 2.3802 |
| Fanatical 4 | 5 | 150 | 2.3802 |
| Inspiring 4 | 5 | 150 | 2.3802 |
| Staunch 4 | 5 | 150 | 2.3802 |
| Cunning 4 | 5 | 150 | 2.3802 |
| Wise 4 | 5 | 150 | 2.3802 |
| Martial 4 | 5 | 150 | 2.3802 |
| Tough 4 | 5 | 150 | 2.3802 |
| Affectionate 3 | 4 | 200 | 1.9808 |
| Intimidating 3 | 4 | 200 | 1.9808 |
| Sincere 3 | 4 | 200 | 1.9808 |
| Suave 3 | 4 | 200 | 1.9808 |
| Traitorous 3 | 4 | 200 | 1.9808 |
| Underhanded 3 | 4 | 200 | 1.9808 |
| Bright 3 | 4 | 200 | 1.9808 |
| Alluring 3 | 4 | 200 | 1.9808 |
| Beguiling 3 | 4 | 200 | 1.9808 |
| Enticing 3 | 4 | 200 | 1.9808 |
| Fertile 3 | 4 | 200 | 1.9808 |
| Hardy 3 | 4 | 200 | 1.9808 |
| Vigorous 3 | 4 | 200 | 1.9808 |
| Well Endowed 3 | 4 | 200 | 1.9808 |
| Affectionate 4 | 5 | 150 | 1.4856 |
| Intimidating 4 | 5 | 150 | 1.4856 |
| Sincere 4 | 5 | 150 | 1.4856 |
| Suave 4 | 5 | 150 | 1.4856 |
| Traitorous 4 | 5 | 150 | 1.4856 |
| Underhanded 4 | 5 | 150 | 1.4856 |
| Bright 4 | 5 | 150 | 1.4856 |
| Devious 4 | 5 | 150 | 1.4856 |
| Alluring 4 | 5 | 150 | 1.4856 |
| Beguiling 4 | 5 | 150 | 1.4856 |
| Enticing 4 | 5 | 150 | 1.4856 |
| Fertile 4 | 5 | 150 | 1.4856 |
| Hardy 4 | 5 | 150 | 1.4856 |
| Vigorous 4 | 5 | 150 | 1.4856 |
| Well Endowed 4 | 5 | 150 | 1.4856 |

## Marshal (`marshal`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 132 | Fanatical 2 (2.24%), Inspiring 2 (2.24%), Staunch 2 (2.24%) | 39 | Devoted 3 (5.76%) |
| 2 Normal | 146 | Fanatical 2 (2.15%), Inspiring 2 (2.15%), Staunch 2 (2.15%) | 54 | Chivalrous 3 (4.54%) |
| 3 Impressive | 145 | Fanatical 2 (1.97%), Inspiring 2 (1.97%), Staunch 2 (1.97%) | 54 | Chivalrous 3 (4.35%) |
| 4 Exceptional | 157 | Chivalrous 3 (1.88%), Devoted 3 (1.88%), Fanatical 3 (1.88%) | 66 | Chivalrous 3 (3.53%) |
| 5 Legendary | 100 | Chivalrous 3 (2.24%), Devoted 3 (2.24%), Fanatical 3 (2.24%) | 45 | Chivalrous 3 (3.24%) |
| 6 Mythical | 102 | Chivalrous 3 (2.47%), Devoted 3 (2.47%), Fanatical 3 (2.47%) | 47 | Chivalrous 3 (3.17%) |

### Marshal — Q1 Runt — FREE (132 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 225 | 2.2384 |
| Inspiring 2 | 3 | 225 | 2.2384 |
| Staunch 2 | 3 | 225 | 2.2384 |
| Cunning 2 | 3 | 225 | 2.2384 |
| Wise 2 | 3 | 225 | 2.2384 |
| Martial 2 | 3 | 225 | 2.2384 |
| Tough 2 | 3 | 225 | 2.2384 |
| Fanatical | 2 | 175 | 1.7409 |
| Foolish | 2 | 175 | 1.7409 |
| Inspiring | 2 | 175 | 1.7409 |
| Nervous | 2 | 175 | 1.7409 |
| Staunch | 2 | 175 | 1.7409 |
| Cunning | 2 | 175 | 1.7409 |
| Irrational | 2 | 175 | 1.7409 |
| Scattered | 2 | 175 | 1.7409 |
| Squeamish | 2 | 175 | 1.7409 |
| Wise | 2 | 175 | 1.7409 |
| Sociophobic | 2 | 175 | 1.7409 |
| Feeble | 2 | 175 | 1.7409 |
| Glass Jawed | 2 | 175 | 1.7409 |
| Martial | 2 | 175 | 1.7409 |
| Sickly | 2 | 175 | 1.7409 |
| Tough | 2 | 175 | 1.7409 |
| Devoted 3 | 4 | 75 | 0.7461 |
| Fanatical 3 | 4 | 75 | 0.7461 |
| Inspiring 3 | 4 | 75 | 0.7461 |
| Staunch 3 | 4 | 75 | 0.7461 |
| Cunning 3 | 4 | 75 | 0.7461 |
| Wise 3 | 4 | 75 | 0.7461 |
| Martial 3 | 4 | 75 | 0.7461 |
| Tough 3 | 4 | 75 | 0.7461 |
| Affectionate 2 | 3 | 225 | 0.7342 |
| Aggressive 2 | 3 | 225 | 0.7342 |
| Bashful 2 | 3 | 225 | 0.7342 |
| Boorish 2 | 3 | 225 | 0.7342 |
| Chivalrous 2 | 3 | 225 | 0.7342 |
| Corrupt 2 | 3 | 225 | 0.7342 |
| Devoted 2 | 3 | 225 | 0.7342 |
| Disingenuous 2 | 3 | 225 | 0.7342 |
| Engaging 2 | 3 | 225 | 0.7342 |
| Foul Mouthed 2 | 3 | 225 | 0.7342 |
| Intimidating 2 | 3 | 225 | 0.7342 |
| Lawful 2 | 3 | 225 | 0.7342 |
| Protective 2 | 3 | 225 | 0.7342 |
| Pugilistic 2 | 3 | 225 | 0.7342 |
| Shady 2 | 3 | 225 | 0.7342 |
| Sincere 2 | 3 | 225 | 0.7342 |
| Suave 2 | 3 | 225 | 0.7342 |
| Traitorous 2 | 3 | 225 | 0.7342 |
| Underhanded 2 | 3 | 225 | 0.7342 |
| Unfriendly 2 | 3 | 225 | 0.7342 |
| Bright 2 | 3 | 225 | 0.7342 |
| Devious 2 | 3 | 225 | 0.7342 |
| Alluring 2 | 3 | 225 | 0.7342 |
| Beguiling 2 | 3 | 225 | 0.7342 |
| Enticing 2 | 3 | 225 | 0.7342 |
| Fertile 2 | 3 | 225 | 0.7342 |
| Hardy 2 | 3 | 225 | 0.7342 |
| Vigorous 2 | 3 | 225 | 0.7342 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Fanatical 4 | 5 | 25 | 0.2487 |
| Staunch 4 | 5 | 25 | 0.2487 |
| Affectionate 3 | 4 | 75 | 0.2447 |
| Aggressive 3 | 4 | 75 | 0.2447 |
| Bashful 3 | 4 | 75 | 0.2447 |
| Boorish 3 | 4 | 75 | 0.2447 |
| Corrupt 3 | 4 | 75 | 0.2447 |
| Disingenuous 3 | 4 | 75 | 0.2447 |
| Foul Mouthed 3 | 4 | 75 | 0.2447 |
| Lawful 3 | 4 | 75 | 0.2447 |
| Pugilistic 3 | 4 | 75 | 0.2447 |
| Shady 3 | 4 | 75 | 0.2447 |
| Sincere 3 | 4 | 75 | 0.2447 |
| Underhanded 3 | 4 | 75 | 0.2447 |
| Unfriendly 3 | 4 | 75 | 0.2447 |
| Bright 3 | 4 | 75 | 0.2447 |
| Devious 3 | 4 | 75 | 0.2447 |
| Alluring 3 | 4 | 75 | 0.2447 |
| Beguiling 3 | 4 | 75 | 0.2447 |
| Fertile 3 | 4 | 75 | 0.2447 |
| Hardy 3 | 4 | 75 | 0.2447 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Marshal — Q1 Runt — PAID (39 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Devoted 3 | 4 | 75 | 5.7604 |
| Fanatical 3 | 4 | 75 | 5.7604 |
| Inspiring 3 | 4 | 75 | 5.7604 |
| Staunch 3 | 4 | 75 | 5.7604 |
| Cunning 3 | 4 | 75 | 5.7604 |
| Wise 3 | 4 | 75 | 5.7604 |
| Martial 3 | 4 | 75 | 5.7604 |
| Tough 3 | 4 | 75 | 5.7604 |
| Affectionate 3 | 4 | 75 | 2.2422 |
| Aggressive 3 | 4 | 75 | 2.2422 |
| Bashful 3 | 4 | 75 | 2.2422 |
| Boorish 3 | 4 | 75 | 2.2422 |
| Corrupt 3 | 4 | 75 | 2.2422 |
| Disingenuous 3 | 4 | 75 | 2.2422 |
| Foul Mouthed 3 | 4 | 75 | 2.2422 |
| Lawful 3 | 4 | 75 | 2.2422 |
| Pugilistic 3 | 4 | 75 | 2.2422 |
| Shady 3 | 4 | 75 | 2.2422 |
| Sincere 3 | 4 | 75 | 2.2422 |
| Underhanded 3 | 4 | 75 | 2.2422 |
| Unfriendly 3 | 4 | 75 | 2.2422 |
| Bright 3 | 4 | 75 | 2.2422 |
| Devious 3 | 4 | 75 | 2.2422 |
| Alluring 3 | 4 | 75 | 2.2422 |
| Beguiling 3 | 4 | 75 | 2.2422 |
| Fertile 3 | 4 | 75 | 2.2422 |
| Hardy 3 | 4 | 75 | 2.2422 |
| Fanatical 4 | 5 | 25 | 1.9201 |
| Staunch 4 | 5 | 25 | 1.9201 |
| Affectionate 4 | 5 | 25 | 0.7474 |
| Aggressive 4 | 5 | 25 | 0.7474 |
| Bashful 4 | 5 | 25 | 0.7474 |
| Boorish 4 | 5 | 25 | 0.7474 |
| Disingenuous 4 | 5 | 25 | 0.7474 |
| Foul Mouthed 4 | 5 | 25 | 0.7474 |
| Pugilistic 4 | 5 | 25 | 0.7474 |
| Underhanded 4 | 5 | 25 | 0.7474 |
| Unfriendly 4 | 5 | 25 | 0.7474 |
| Alluring 4 | 5 | 25 | 0.7474 |

### Marshal — Q2 Normal — FREE (146 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 200 | 2.1501 |
| Inspiring 2 | 3 | 200 | 2.1501 |
| Staunch 2 | 3 | 200 | 2.1501 |
| Cunning 2 | 3 | 200 | 2.1501 |
| Wise 2 | 3 | 200 | 2.1501 |
| Martial 2 | 3 | 200 | 2.1501 |
| Tough 2 | 3 | 200 | 2.1501 |
| Chivalrous 3 | 4 | 125 | 1.3438 |
| Devoted 3 | 4 | 125 | 1.3438 |
| Fanatical | 2 | 125 | 1.3438 |
| Fanatical 3 | 4 | 125 | 1.3438 |
| Foolish | 2 | 125 | 1.3438 |
| Inspiring | 2 | 125 | 1.3438 |
| Inspiring 3 | 4 | 125 | 1.3438 |
| Nervous | 2 | 125 | 1.3438 |
| Staunch | 2 | 125 | 1.3438 |
| Staunch 3 | 4 | 125 | 1.3438 |
| Cunning | 2 | 125 | 1.3438 |
| Cunning 3 | 4 | 125 | 1.3438 |
| Irrational | 2 | 125 | 1.3438 |
| Scattered | 2 | 125 | 1.3438 |
| Squeamish | 2 | 125 | 1.3438 |
| Wise | 2 | 125 | 1.3438 |
| Wise 3 | 4 | 125 | 1.3438 |
| Feeble | 2 | 125 | 1.3438 |
| Glass Jawed | 2 | 125 | 1.3438 |
| Martial | 2 | 125 | 1.3438 |
| Martial 3 | 4 | 125 | 1.3438 |
| Sickly | 2 | 125 | 1.3438 |
| Tough | 2 | 125 | 1.3438 |
| Tough 3 | 4 | 125 | 1.3438 |
| Affectionate 2 | 3 | 200 | 0.6793 |
| Aggressive 2 | 3 | 200 | 0.6793 |
| Bashful 2 | 3 | 200 | 0.6793 |
| Boorish 2 | 3 | 200 | 0.6793 |
| Chivalrous 2 | 3 | 200 | 0.6793 |
| Corrupt 2 | 3 | 200 | 0.6793 |
| Devoted 2 | 3 | 200 | 0.6793 |
| Disingenuous 2 | 3 | 200 | 0.6793 |
| Engaging 2 | 3 | 200 | 0.6793 |
| Foul Mouthed 2 | 3 | 200 | 0.6793 |
| Intimidating 2 | 3 | 200 | 0.6793 |
| Lawful 2 | 3 | 200 | 0.6793 |
| Protective 2 | 3 | 200 | 0.6793 |
| Pugilistic 2 | 3 | 200 | 0.6793 |
| Shady 2 | 3 | 200 | 0.6793 |
| Sincere 2 | 3 | 200 | 0.6793 |
| Suave 2 | 3 | 200 | 0.6793 |
| Traitorous 2 | 3 | 200 | 0.6793 |
| Underhanded 2 | 3 | 200 | 0.6793 |
| Unfriendly 2 | 3 | 200 | 0.6793 |
| Bright 2 | 3 | 200 | 0.6793 |
| Devious 2 | 3 | 200 | 0.6793 |
| Alluring 2 | 3 | 200 | 0.6793 |
| Beguiling 2 | 3 | 200 | 0.6793 |
| Enticing 2 | 3 | 200 | 0.6793 |
| Fertile 2 | 3 | 200 | 0.6793 |
| Hardy 2 | 3 | 200 | 0.6793 |
| Vigorous 2 | 3 | 200 | 0.6793 |
| Well Endowed 2 | 3 | 200 | 0.6793 |
| Devoted 4 | 5 | 50 | 0.5375 |
| Fanatical 4 | 5 | 50 | 0.5375 |
| Staunch 4 | 5 | 50 | 0.5375 |
| Cunning 4 | 5 | 50 | 0.5375 |
| Tough 4 | 5 | 50 | 0.5375 |
| Affectionate | 2 | 125 | 0.4245 |
| Affectionate 3 | 4 | 125 | 0.4245 |
| Aggressive | 2 | 125 | 0.4245 |
| Aggressive 3 | 4 | 125 | 0.4245 |
| Bashful | 2 | 125 | 0.4245 |
| Bashful 3 | 4 | 125 | 0.4245 |
| Boorish | 2 | 125 | 0.4245 |
| Boorish 3 | 4 | 125 | 0.4245 |
| Charismatic | 2 | 125 | 0.4245 |
| Chivalrous | 2 | 125 | 0.4245 |
| Corrupt | 2 | 125 | 0.4245 |
| Corrupt 3 | 4 | 125 | 0.4245 |
| Devoted | 2 | 125 | 0.4245 |
| Disingenuous | 2 | 125 | 0.4245 |
| Disingenuous 3 | 4 | 125 | 0.4245 |
| Engaging | 2 | 125 | 0.4245 |
| Foul Mouthed | 2 | 125 | 0.4245 |
| Foul Mouthed 3 | 4 | 125 | 0.4245 |
| Greedy | 2 | 125 | 0.4245 |
| Intimidating | 2 | 125 | 0.4245 |
| Intimidating 3 | 4 | 125 | 0.4245 |
| Lawful | 2 | 125 | 0.4245 |
| Lawful 3 | 4 | 125 | 0.4245 |
| Likeable | 2 | 125 | 0.4245 |
| Melancholic | 2 | 125 | 0.4245 |
| Persuasive | 2 | 125 | 0.4245 |
| Protective | 2 | 125 | 0.4245 |
| Protective 3 | 4 | 125 | 0.4245 |
| Pugilistic | 2 | 125 | 0.4245 |
| Pugilistic 3 | 4 | 125 | 0.4245 |
| Shady | 2 | 125 | 0.4245 |
| Shady 3 | 4 | 125 | 0.4245 |
| Sincere | 2 | 125 | 0.4245 |
| Sincere 3 | 4 | 125 | 0.4245 |
| Suave | 2 | 125 | 0.4245 |
| Suave 3 | 4 | 125 | 0.4245 |
| Traitorous | 2 | 125 | 0.4245 |
| Traitorous 3 | 4 | 125 | 0.4245 |
| Underhanded | 2 | 125 | 0.4245 |
| Underhanded 3 | 4 | 125 | 0.4245 |
| Unfriendly | 2 | 125 | 0.4245 |
| Unfriendly 3 | 4 | 125 | 0.4245 |
| Unreliable | 2 | 125 | 0.4245 |
| Bright | 2 | 125 | 0.4245 |
| Bright 3 | 4 | 125 | 0.4245 |
| Devious | 2 | 125 | 0.4245 |
| Devious 3 | 4 | 125 | 0.4245 |
| Impressionable | 2 | 125 | 0.4245 |
| Naive | 2 | 125 | 0.4245 |
| Genophobic | 2 | 125 | 0.4245 |
| Alluring | 2 | 125 | 0.4245 |
| Alluring 3 | 4 | 125 | 0.4245 |
| Beguiling | 2 | 125 | 0.4245 |
| Beguiling 3 | 4 | 125 | 0.4245 |
| Enticing | 2 | 125 | 0.4245 |
| Fertile | 2 | 125 | 0.4245 |
| Fertile 3 | 4 | 125 | 0.4245 |
| Hardy | 2 | 125 | 0.4245 |
| Hardy 3 | 4 | 125 | 0.4245 |
| Hemophilic | 2 | 125 | 0.4245 |
| Repulsive | 2 | 125 | 0.4245 |
| Unsightly | 2 | 125 | 0.4245 |
| Vigorous | 2 | 125 | 0.4245 |
| Vigorous 3 | 4 | 125 | 0.4245 |
| Well Endowed | 2 | 125 | 0.4245 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Marshal — Q2 Normal — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 125 | 4.5422 |
| Devoted 3 | 4 | 125 | 4.5422 |
| Fanatical 3 | 4 | 125 | 4.5422 |
| Inspiring 3 | 4 | 125 | 4.5422 |
| Staunch 3 | 4 | 125 | 4.5422 |
| Cunning 3 | 4 | 125 | 4.5422 |
| Wise 3 | 4 | 125 | 4.5422 |
| Martial 3 | 4 | 125 | 4.5422 |
| Tough 3 | 4 | 125 | 4.5422 |
| Devoted 4 | 5 | 50 | 1.8169 |
| Fanatical 4 | 5 | 50 | 1.8169 |
| Staunch 4 | 5 | 50 | 1.8169 |
| Cunning 4 | 5 | 50 | 1.8169 |
| Tough 4 | 5 | 50 | 1.8169 |
| Affectionate 3 | 4 | 125 | 1.6459 |
| Aggressive 3 | 4 | 125 | 1.6459 |
| Bashful 3 | 4 | 125 | 1.6459 |
| Boorish 3 | 4 | 125 | 1.6459 |
| Corrupt 3 | 4 | 125 | 1.6459 |
| Disingenuous 3 | 4 | 125 | 1.6459 |
| Foul Mouthed 3 | 4 | 125 | 1.6459 |
| Intimidating 3 | 4 | 125 | 1.6459 |
| Lawful 3 | 4 | 125 | 1.6459 |
| Protective 3 | 4 | 125 | 1.6459 |
| Pugilistic 3 | 4 | 125 | 1.6459 |
| Shady 3 | 4 | 125 | 1.6459 |
| Sincere 3 | 4 | 125 | 1.6459 |
| Suave 3 | 4 | 125 | 1.6459 |
| Traitorous 3 | 4 | 125 | 1.6459 |
| Underhanded 3 | 4 | 125 | 1.6459 |
| Unfriendly 3 | 4 | 125 | 1.6459 |
| Bright 3 | 4 | 125 | 1.6459 |
| Devious 3 | 4 | 125 | 1.6459 |
| Alluring 3 | 4 | 125 | 1.6459 |
| Beguiling 3 | 4 | 125 | 1.6459 |
| Fertile 3 | 4 | 125 | 1.6459 |
| Hardy 3 | 4 | 125 | 1.6459 |
| Vigorous 3 | 4 | 125 | 1.6459 |
| Affectionate 4 | 5 | 50 | 0.6584 |
| Aggressive 4 | 5 | 50 | 0.6584 |
| Bashful 4 | 5 | 50 | 0.6584 |
| Boorish 4 | 5 | 50 | 0.6584 |
| Disingenuous 4 | 5 | 50 | 0.6584 |
| Foul Mouthed 4 | 5 | 50 | 0.6584 |
| Pugilistic 4 | 5 | 50 | 0.6584 |
| Sincere 4 | 5 | 50 | 0.6584 |
| Underhanded 4 | 5 | 50 | 0.6584 |
| Unfriendly 4 | 5 | 50 | 0.6584 |
| Bright 4 | 5 | 50 | 0.6584 |
| Devious 4 | 5 | 50 | 0.6584 |
| Alluring 4 | 5 | 50 | 0.6584 |
| Beguiling 4 | 5 | 50 | 0.6584 |
| Fertile 4 | 5 | 50 | 0.6584 |
| Hardy 4 | 5 | 50 | 0.6584 |

### Marshal — Q3 Impressive — FREE (145 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 175 | 1.9659 |
| Inspiring 2 | 3 | 175 | 1.9659 |
| Staunch 2 | 3 | 175 | 1.9659 |
| Cunning 2 | 3 | 175 | 1.9659 |
| Wise 2 | 3 | 175 | 1.9659 |
| Martial 2 | 3 | 175 | 1.9659 |
| Tough 2 | 3 | 175 | 1.9659 |
| Chivalrous 3 | 4 | 150 | 1.6850 |
| Devoted 3 | 4 | 150 | 1.6850 |
| Fanatical 3 | 4 | 150 | 1.6850 |
| Inspiring 3 | 4 | 150 | 1.6850 |
| Staunch 3 | 4 | 150 | 1.6850 |
| Cunning 3 | 4 | 150 | 1.6850 |
| Wise 3 | 4 | 150 | 1.6850 |
| Martial 3 | 4 | 150 | 1.6850 |
| Tough 3 | 4 | 150 | 1.6850 |
| Fanatical | 2 | 100 | 1.1233 |
| Foolish | 2 | 100 | 1.1233 |
| Inspiring | 2 | 100 | 1.1233 |
| Nervous | 2 | 100 | 1.1233 |
| Staunch | 2 | 100 | 1.1233 |
| Cunning | 2 | 100 | 1.1233 |
| Irrational | 2 | 100 | 1.1233 |
| Scattered | 2 | 100 | 1.1233 |
| Squeamish | 2 | 100 | 1.1233 |
| Wise | 2 | 100 | 1.1233 |
| Feeble | 2 | 100 | 1.1233 |
| Glass Jawed | 2 | 100 | 1.1233 |
| Martial | 2 | 100 | 1.1233 |
| Sickly | 2 | 100 | 1.1233 |
| Tough | 2 | 100 | 1.1233 |
| Devoted 4 | 5 | 75 | 0.8425 |
| Fanatical 4 | 5 | 75 | 0.8425 |
| Staunch 4 | 5 | 75 | 0.8425 |
| Cunning 4 | 5 | 75 | 0.8425 |
| Tough 4 | 5 | 75 | 0.8425 |
| Affectionate 2 | 3 | 175 | 0.6308 |
| Aggressive 2 | 3 | 175 | 0.6308 |
| Bashful 2 | 3 | 175 | 0.6308 |
| Boorish 2 | 3 | 175 | 0.6308 |
| Chivalrous 2 | 3 | 175 | 0.6308 |
| Corrupt 2 | 3 | 175 | 0.6308 |
| Devoted 2 | 3 | 175 | 0.6308 |
| Disingenuous 2 | 3 | 175 | 0.6308 |
| Engaging 2 | 3 | 175 | 0.6308 |
| Foul Mouthed 2 | 3 | 175 | 0.6308 |
| Intimidating 2 | 3 | 175 | 0.6308 |
| Lawful 2 | 3 | 175 | 0.6308 |
| Protective 2 | 3 | 175 | 0.6308 |
| Pugilistic 2 | 3 | 175 | 0.6308 |
| Shady 2 | 3 | 175 | 0.6308 |
| Sincere 2 | 3 | 175 | 0.6308 |
| Suave 2 | 3 | 175 | 0.6308 |
| Traitorous 2 | 3 | 175 | 0.6308 |
| Underhanded 2 | 3 | 175 | 0.6308 |
| Unfriendly 2 | 3 | 175 | 0.6308 |
| Bright 2 | 3 | 175 | 0.6308 |
| Devious 2 | 3 | 175 | 0.6308 |
| Alluring 2 | 3 | 175 | 0.6308 |
| Beguiling 2 | 3 | 175 | 0.6308 |
| Enticing 2 | 3 | 175 | 0.6308 |
| Fertile 2 | 3 | 175 | 0.6308 |
| Hardy 2 | 3 | 175 | 0.6308 |
| Vigorous 2 | 3 | 175 | 0.6308 |
| Well Endowed 2 | 3 | 175 | 0.6308 |
| Affectionate 3 | 4 | 150 | 0.5407 |
| Aggressive 3 | 4 | 150 | 0.5407 |
| Bashful 3 | 4 | 150 | 0.5407 |
| Boorish 3 | 4 | 150 | 0.5407 |
| Corrupt 3 | 4 | 150 | 0.5407 |
| Disingenuous 3 | 4 | 150 | 0.5407 |
| Foul Mouthed 3 | 4 | 150 | 0.5407 |
| Intimidating 3 | 4 | 150 | 0.5407 |
| Lawful 3 | 4 | 150 | 0.5407 |
| Protective 3 | 4 | 150 | 0.5407 |
| Pugilistic 3 | 4 | 150 | 0.5407 |
| Shady 3 | 4 | 150 | 0.5407 |
| Sincere 3 | 4 | 150 | 0.5407 |
| Suave 3 | 4 | 150 | 0.5407 |
| Traitorous 3 | 4 | 150 | 0.5407 |
| Underhanded 3 | 4 | 150 | 0.5407 |
| Unfriendly 3 | 4 | 150 | 0.5407 |
| Bright 3 | 4 | 150 | 0.5407 |
| Devious 3 | 4 | 150 | 0.5407 |
| Alluring 3 | 4 | 150 | 0.5407 |
| Beguiling 3 | 4 | 150 | 0.5407 |
| Fertile 3 | 4 | 150 | 0.5407 |
| Hardy 3 | 4 | 150 | 0.5407 |
| Vigorous 3 | 4 | 150 | 0.5407 |
| Affectionate | 2 | 100 | 0.3604 |
| Aggressive | 2 | 100 | 0.3604 |
| Bashful | 2 | 100 | 0.3604 |
| Boorish | 2 | 100 | 0.3604 |
| Charismatic | 2 | 100 | 0.3604 |
| Chivalrous | 2 | 100 | 0.3604 |
| Corrupt | 2 | 100 | 0.3604 |
| Devoted | 2 | 100 | 0.3604 |
| Disingenuous | 2 | 100 | 0.3604 |
| Engaging | 2 | 100 | 0.3604 |
| Foul Mouthed | 2 | 100 | 0.3604 |
| Greedy | 2 | 100 | 0.3604 |
| Intimidating | 2 | 100 | 0.3604 |
| Lawful | 2 | 100 | 0.3604 |
| Likeable | 2 | 100 | 0.3604 |
| Melancholic | 2 | 100 | 0.3604 |
| Persuasive | 2 | 100 | 0.3604 |
| Protective | 2 | 100 | 0.3604 |
| Pugilistic | 2 | 100 | 0.3604 |
| Shady | 2 | 100 | 0.3604 |
| Sincere | 2 | 100 | 0.3604 |
| Suave | 2 | 100 | 0.3604 |
| Traitorous | 2 | 100 | 0.3604 |
| Underhanded | 2 | 100 | 0.3604 |
| Unfriendly | 2 | 100 | 0.3604 |
| Unreliable | 2 | 100 | 0.3604 |
| Bright | 2 | 100 | 0.3604 |
| Devious | 2 | 100 | 0.3604 |
| Impressionable | 2 | 100 | 0.3604 |
| Naive | 2 | 100 | 0.3604 |
| Alluring | 2 | 100 | 0.3604 |
| Beguiling | 2 | 100 | 0.3604 |
| Enticing | 2 | 100 | 0.3604 |
| Fertile | 2 | 100 | 0.3604 |
| Hardy | 2 | 100 | 0.3604 |
| Hemophilic | 2 | 100 | 0.3604 |
| Repulsive | 2 | 100 | 0.3604 |
| Unsightly | 2 | 100 | 0.3604 |
| Vigorous | 2 | 100 | 0.3604 |
| Well Endowed | 2 | 100 | 0.3604 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Marshal — Q3 Impressive — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 150 | 4.3453 |
| Devoted 3 | 4 | 150 | 4.3453 |
| Fanatical 3 | 4 | 150 | 4.3453 |
| Inspiring 3 | 4 | 150 | 4.3453 |
| Staunch 3 | 4 | 150 | 4.3453 |
| Cunning 3 | 4 | 150 | 4.3453 |
| Wise 3 | 4 | 150 | 4.3453 |
| Martial 3 | 4 | 150 | 4.3453 |
| Tough 3 | 4 | 150 | 4.3453 |
| Devoted 4 | 5 | 75 | 2.1727 |
| Fanatical 4 | 5 | 75 | 2.1727 |
| Staunch 4 | 5 | 75 | 2.1727 |
| Cunning 4 | 5 | 75 | 2.1727 |
| Tough 4 | 5 | 75 | 2.1727 |
| Affectionate 3 | 4 | 150 | 1.5634 |
| Aggressive 3 | 4 | 150 | 1.5634 |
| Bashful 3 | 4 | 150 | 1.5634 |
| Boorish 3 | 4 | 150 | 1.5634 |
| Corrupt 3 | 4 | 150 | 1.5634 |
| Disingenuous 3 | 4 | 150 | 1.5634 |
| Foul Mouthed 3 | 4 | 150 | 1.5634 |
| Intimidating 3 | 4 | 150 | 1.5634 |
| Lawful 3 | 4 | 150 | 1.5634 |
| Protective 3 | 4 | 150 | 1.5634 |
| Pugilistic 3 | 4 | 150 | 1.5634 |
| Shady 3 | 4 | 150 | 1.5634 |
| Sincere 3 | 4 | 150 | 1.5634 |
| Suave 3 | 4 | 150 | 1.5634 |
| Traitorous 3 | 4 | 150 | 1.5634 |
| Underhanded 3 | 4 | 150 | 1.5634 |
| Unfriendly 3 | 4 | 150 | 1.5634 |
| Bright 3 | 4 | 150 | 1.5634 |
| Devious 3 | 4 | 150 | 1.5634 |
| Alluring 3 | 4 | 150 | 1.5634 |
| Beguiling 3 | 4 | 150 | 1.5634 |
| Fertile 3 | 4 | 150 | 1.5634 |
| Hardy 3 | 4 | 150 | 1.5634 |
| Vigorous 3 | 4 | 150 | 1.5634 |
| Affectionate 4 | 5 | 75 | 0.7817 |
| Aggressive 4 | 5 | 75 | 0.7817 |
| Bashful 4 | 5 | 75 | 0.7817 |
| Boorish 4 | 5 | 75 | 0.7817 |
| Disingenuous 4 | 5 | 75 | 0.7817 |
| Foul Mouthed 4 | 5 | 75 | 0.7817 |
| Pugilistic 4 | 5 | 75 | 0.7817 |
| Sincere 4 | 5 | 75 | 0.7817 |
| Underhanded 4 | 5 | 75 | 0.7817 |
| Unfriendly 4 | 5 | 75 | 0.7817 |
| Bright 4 | 5 | 75 | 0.7817 |
| Devious 4 | 5 | 75 | 0.7817 |
| Alluring 4 | 5 | 75 | 0.7817 |
| Beguiling 4 | 5 | 75 | 0.7817 |
| Fertile 4 | 5 | 75 | 0.7817 |
| Hardy 4 | 5 | 75 | 0.7817 |

### Marshal — Q4 Exceptional — FREE (157 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 1.8813 |
| Devoted 3 | 4 | 175 | 1.8813 |
| Fanatical 3 | 4 | 175 | 1.8813 |
| Inspiring 3 | 4 | 175 | 1.8813 |
| Staunch 3 | 4 | 175 | 1.8813 |
| Cunning 3 | 4 | 175 | 1.8813 |
| Wise 3 | 4 | 175 | 1.8813 |
| Martial 3 | 4 | 175 | 1.8813 |
| Tough 3 | 4 | 175 | 1.8813 |
| Fanatical 2 | 3 | 150 | 1.6126 |
| Inspiring 2 | 3 | 150 | 1.6126 |
| Staunch 2 | 3 | 150 | 1.6126 |
| Cunning 2 | 3 | 150 | 1.6126 |
| Wise 2 | 3 | 150 | 1.6126 |
| Martial 2 | 3 | 150 | 1.6126 |
| Tough 2 | 3 | 150 | 1.6126 |
| Chivalrous 4 | 5 | 100 | 1.0750 |
| Devoted 4 | 5 | 100 | 1.0750 |
| Fanatical 4 | 5 | 100 | 1.0750 |
| Inspiring 4 | 5 | 100 | 1.0750 |
| Staunch 4 | 5 | 100 | 1.0750 |
| Cunning 4 | 5 | 100 | 1.0750 |
| Wise 4 | 5 | 100 | 1.0750 |
| Martial 4 | 5 | 100 | 1.0750 |
| Tough 4 | 5 | 100 | 1.0750 |
| Fanatical | 2 | 75 | 0.8063 |
| Foolish | 2 | 75 | 0.8063 |
| Inspiring | 2 | 75 | 0.8063 |
| Nervous | 2 | 75 | 0.8063 |
| Staunch | 2 | 75 | 0.8063 |
| Cunning | 2 | 75 | 0.8063 |
| Irrational | 2 | 75 | 0.8063 |
| Scattered | 2 | 75 | 0.8063 |
| Squeamish | 2 | 75 | 0.8063 |
| Wise | 2 | 75 | 0.8063 |
| Feeble | 2 | 75 | 0.8063 |
| Glass Jawed | 2 | 75 | 0.8063 |
| Martial | 2 | 75 | 0.8063 |
| Sickly | 2 | 75 | 0.8063 |
| Tough | 2 | 75 | 0.8063 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5320 |
| Aggressive 2 | 3 | 150 | 0.5320 |
| Bashful 2 | 3 | 150 | 0.5320 |
| Boorish 2 | 3 | 150 | 0.5320 |
| Chivalrous 2 | 3 | 150 | 0.5320 |
| Corrupt 2 | 3 | 150 | 0.5320 |
| Devoted 2 | 3 | 150 | 0.5320 |
| Disingenuous 2 | 3 | 150 | 0.5320 |
| Engaging 2 | 3 | 150 | 0.5320 |
| Foul Mouthed 2 | 3 | 150 | 0.5320 |
| Intimidating 2 | 3 | 150 | 0.5320 |
| Lawful 2 | 3 | 150 | 0.5320 |
| Protective 2 | 3 | 150 | 0.5320 |
| Pugilistic 2 | 3 | 150 | 0.5320 |
| Shady 2 | 3 | 150 | 0.5320 |
| Sincere 2 | 3 | 150 | 0.5320 |
| Suave 2 | 3 | 150 | 0.5320 |
| Traitorous 2 | 3 | 150 | 0.5320 |
| Underhanded 2 | 3 | 150 | 0.5320 |
| Unfriendly 2 | 3 | 150 | 0.5320 |
| Bright 2 | 3 | 150 | 0.5320 |
| Devious 2 | 3 | 150 | 0.5320 |
| Alluring 2 | 3 | 150 | 0.5320 |
| Beguiling 2 | 3 | 150 | 0.5320 |
| Enticing 2 | 3 | 150 | 0.5320 |
| Fertile 2 | 3 | 150 | 0.5320 |
| Hardy 2 | 3 | 150 | 0.5320 |
| Vigorous 2 | 3 | 150 | 0.5320 |
| Well Endowed 2 | 3 | 150 | 0.5320 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Marshal — Q4 Exceptional — PAID (66 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.5339 |
| Devoted 3 | 4 | 175 | 3.5339 |
| Fanatical 3 | 4 | 175 | 3.5339 |
| Inspiring 3 | 4 | 175 | 3.5339 |
| Staunch 3 | 4 | 175 | 3.5339 |
| Cunning 3 | 4 | 175 | 3.5339 |
| Wise 3 | 4 | 175 | 3.5339 |
| Martial 3 | 4 | 175 | 3.5339 |
| Tough 3 | 4 | 175 | 3.5339 |
| Chivalrous 4 | 5 | 100 | 2.0194 |
| Devoted 4 | 5 | 100 | 2.0194 |
| Fanatical 4 | 5 | 100 | 2.0194 |
| Inspiring 4 | 5 | 100 | 2.0194 |
| Staunch 4 | 5 | 100 | 2.0194 |
| Cunning 4 | 5 | 100 | 2.0194 |
| Wise 4 | 5 | 100 | 2.0194 |
| Martial 4 | 5 | 100 | 2.0194 |
| Tough 4 | 5 | 100 | 2.0194 |
| Affectionate 3 | 4 | 175 | 1.2968 |
| Aggressive 3 | 4 | 175 | 1.2968 |
| Bashful 3 | 4 | 175 | 1.2968 |
| Boorish 3 | 4 | 175 | 1.2968 |
| Corrupt 3 | 4 | 175 | 1.2968 |
| Disingenuous 3 | 4 | 175 | 1.2968 |
| Foul Mouthed 3 | 4 | 175 | 1.2968 |
| Intimidating 3 | 4 | 175 | 1.2968 |
| Lawful 3 | 4 | 175 | 1.2968 |
| Protective 3 | 4 | 175 | 1.2968 |
| Pugilistic 3 | 4 | 175 | 1.2968 |
| Shady 3 | 4 | 175 | 1.2968 |
| Sincere 3 | 4 | 175 | 1.2968 |
| Suave 3 | 4 | 175 | 1.2968 |
| Traitorous 3 | 4 | 175 | 1.2968 |
| Underhanded 3 | 4 | 175 | 1.2968 |
| Unfriendly 3 | 4 | 175 | 1.2968 |
| Bright 3 | 4 | 175 | 1.2968 |
| Devious 3 | 4 | 175 | 1.2968 |
| Alluring 3 | 4 | 175 | 1.2968 |
| Beguiling 3 | 4 | 175 | 1.2968 |
| Enticing 3 | 4 | 175 | 1.2968 |
| Fertile 3 | 4 | 175 | 1.2968 |
| Hardy 3 | 4 | 175 | 1.2968 |
| Vigorous 3 | 4 | 175 | 1.2968 |
| Well Endowed 3 | 4 | 175 | 1.2968 |
| Affectionate 4 | 5 | 100 | 0.7410 |
| Aggressive 4 | 5 | 100 | 0.7410 |
| Bashful 4 | 5 | 100 | 0.7410 |
| Boorish 4 | 5 | 100 | 0.7410 |
| Disingenuous 4 | 5 | 100 | 0.7410 |
| Foul Mouthed 4 | 5 | 100 | 0.7410 |
| Intimidating 4 | 5 | 100 | 0.7410 |
| Lawful 4 | 5 | 100 | 0.7410 |
| Pugilistic 4 | 5 | 100 | 0.7410 |
| Shady 4 | 5 | 100 | 0.7410 |
| Sincere 4 | 5 | 100 | 0.7410 |
| Suave 4 | 5 | 100 | 0.7410 |
| Underhanded 4 | 5 | 100 | 0.7410 |
| Unfriendly 4 | 5 | 100 | 0.7410 |
| Bright 4 | 5 | 100 | 0.7410 |
| Devious 4 | 5 | 100 | 0.7410 |
| Alluring 4 | 5 | 100 | 0.7410 |
| Beguiling 4 | 5 | 100 | 0.7410 |
| Fertile 4 | 5 | 100 | 0.7410 |
| Hardy 4 | 5 | 100 | 0.7410 |
| Vigorous 4 | 5 | 100 | 0.7410 |
| Well Endowed 4 | 5 | 100 | 0.7410 |

### Marshal — Q5 Legendary — FREE (100 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 2.2430 |
| Devoted 3 | 4 | 175 | 2.2430 |
| Fanatical 3 | 4 | 175 | 2.2430 |
| Inspiring 3 | 4 | 175 | 2.2430 |
| Staunch 3 | 4 | 175 | 2.2430 |
| Cunning 3 | 4 | 175 | 2.2430 |
| Wise 3 | 4 | 175 | 2.2430 |
| Martial 3 | 4 | 175 | 2.2430 |
| Tough 3 | 4 | 175 | 2.2430 |
| Inspiring 2 | 3 | 150 | 1.9226 |
| Staunch 2 | 3 | 150 | 1.9226 |
| Cunning 2 | 3 | 150 | 1.9226 |
| Wise 2 | 3 | 150 | 1.9226 |
| Martial 2 | 3 | 150 | 1.9226 |
| Tough 2 | 3 | 150 | 1.9226 |
| Chivalrous 4 | 5 | 125 | 1.6022 |
| Devoted 4 | 5 | 125 | 1.6022 |
| Fanatical 4 | 5 | 125 | 1.6022 |
| Inspiring 4 | 5 | 125 | 1.6022 |
| Staunch 4 | 5 | 125 | 1.6022 |
| Cunning 4 | 5 | 125 | 1.6022 |
| Wise 4 | 5 | 125 | 1.6022 |
| Martial 4 | 5 | 125 | 1.6022 |
| Tough 4 | 5 | 125 | 1.6022 |
| Affectionate 3 | 4 | 175 | 1.0772 |
| Intimidating 3 | 4 | 175 | 1.0772 |
| Sincere 3 | 4 | 175 | 1.0772 |
| Suave 3 | 4 | 175 | 1.0772 |
| Traitorous 3 | 4 | 175 | 1.0772 |
| Underhanded 3 | 4 | 175 | 1.0772 |
| Bright 3 | 4 | 175 | 1.0772 |
| Alluring 3 | 4 | 175 | 1.0772 |
| Beguiling 3 | 4 | 175 | 1.0772 |
| Enticing 3 | 4 | 175 | 1.0772 |
| Fertile 3 | 4 | 175 | 1.0772 |
| Hardy 3 | 4 | 175 | 1.0772 |
| Vigorous 3 | 4 | 175 | 1.0772 |
| Well Endowed 3 | 4 | 175 | 1.0772 |
| Affectionate 2 | 3 | 150 | 0.9233 |
| Aggressive 2 | 3 | 150 | 0.9233 |
| Chivalrous 2 | 3 | 150 | 0.9233 |
| Devoted 2 | 3 | 150 | 0.9233 |
| Engaging 2 | 3 | 150 | 0.9233 |
| Intimidating 2 | 3 | 150 | 0.9233 |
| Lawful 2 | 3 | 150 | 0.9233 |
| Sincere 2 | 3 | 150 | 0.9233 |
| Suave 2 | 3 | 150 | 0.9233 |
| Traitorous 2 | 3 | 150 | 0.9233 |
| Underhanded 2 | 3 | 150 | 0.9233 |
| Bright 2 | 3 | 150 | 0.9233 |
| Alluring 2 | 3 | 150 | 0.9233 |
| Beguiling 2 | 3 | 150 | 0.9233 |
| Enticing 2 | 3 | 150 | 0.9233 |
| Fertile 2 | 3 | 150 | 0.9233 |
| Hardy 2 | 3 | 150 | 0.9233 |
| Vigorous 2 | 3 | 150 | 0.9233 |
| Well Endowed 2 | 3 | 150 | 0.9233 |
| Affectionate 4 | 5 | 125 | 0.7694 |
| Intimidating 4 | 5 | 125 | 0.7694 |
| Sincere 4 | 5 | 125 | 0.7694 |
| Suave 4 | 5 | 125 | 0.7694 |
| Underhanded 4 | 5 | 125 | 0.7694 |
| Bright 4 | 5 | 125 | 0.7694 |
| Devious 4 | 5 | 125 | 0.7694 |
| Alluring 4 | 5 | 125 | 0.7694 |
| Beguiling 4 | 5 | 125 | 0.7694 |
| Fertile 4 | 5 | 125 | 0.7694 |
| Hardy 4 | 5 | 125 | 0.7694 |
| Vigorous 4 | 5 | 125 | 0.7694 |
| Well Endowed 4 | 5 | 125 | 0.7694 |
| Inspiring | 2 | 50 | 0.6409 |
| Staunch | 2 | 50 | 0.6409 |
| Cunning | 2 | 50 | 0.6409 |
| Wise | 2 | 50 | 0.6409 |
| Martial | 2 | 50 | 0.6409 |
| Tough | 2 | 50 | 0.6409 |
| Affectionate | 2 | 50 | 0.3078 |
| Aggressive | 2 | 50 | 0.3078 |
| Charismatic | 2 | 50 | 0.3078 |
| Chivalrous | 2 | 50 | 0.3078 |
| Devoted | 2 | 50 | 0.3078 |
| Engaging | 2 | 50 | 0.3078 |
| Greedy | 2 | 50 | 0.3078 |
| Intimidating | 2 | 50 | 0.3078 |
| Lawful | 2 | 50 | 0.3078 |
| Likeable | 2 | 50 | 0.3078 |
| Persuasive | 2 | 50 | 0.3078 |
| Protective | 2 | 50 | 0.3078 |
| Sincere | 2 | 50 | 0.3078 |
| Suave | 2 | 50 | 0.3078 |
| Traitorous | 2 | 50 | 0.3078 |
| Underhanded | 2 | 50 | 0.3078 |
| Bright | 2 | 50 | 0.3078 |
| Alluring | 2 | 50 | 0.3078 |
| Beguiling | 2 | 50 | 0.3078 |
| Enticing | 2 | 50 | 0.3078 |
| Fertile | 2 | 50 | 0.3078 |
| Hardy | 2 | 50 | 0.3078 |
| Vigorous | 2 | 50 | 0.3078 |
| Well Endowed | 2 | 50 | 0.3078 |

### Marshal — Q5 Legendary — PAID (45 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.2395 |
| Devoted 3 | 4 | 175 | 3.2395 |
| Fanatical 3 | 4 | 175 | 3.2395 |
| Inspiring 3 | 4 | 175 | 3.2395 |
| Staunch 3 | 4 | 175 | 3.2395 |
| Cunning 3 | 4 | 175 | 3.2395 |
| Wise 3 | 4 | 175 | 3.2395 |
| Martial 3 | 4 | 175 | 3.2395 |
| Tough 3 | 4 | 175 | 3.2395 |
| Chivalrous 4 | 5 | 125 | 2.3140 |
| Devoted 4 | 5 | 125 | 2.3140 |
| Fanatical 4 | 5 | 125 | 2.3140 |
| Inspiring 4 | 5 | 125 | 2.3140 |
| Staunch 4 | 5 | 125 | 2.3140 |
| Cunning 4 | 5 | 125 | 2.3140 |
| Wise 4 | 5 | 125 | 2.3140 |
| Martial 4 | 5 | 125 | 2.3140 |
| Tough 4 | 5 | 125 | 2.3140 |
| Affectionate 3 | 4 | 175 | 2.1480 |
| Intimidating 3 | 4 | 175 | 2.1480 |
| Sincere 3 | 4 | 175 | 2.1480 |
| Suave 3 | 4 | 175 | 2.1480 |
| Traitorous 3 | 4 | 175 | 2.1480 |
| Underhanded 3 | 4 | 175 | 2.1480 |
| Bright 3 | 4 | 175 | 2.1480 |
| Alluring 3 | 4 | 175 | 2.1480 |
| Beguiling 3 | 4 | 175 | 2.1480 |
| Enticing 3 | 4 | 175 | 2.1480 |
| Fertile 3 | 4 | 175 | 2.1480 |
| Hardy 3 | 4 | 175 | 2.1480 |
| Vigorous 3 | 4 | 175 | 2.1480 |
| Well Endowed 3 | 4 | 175 | 2.1480 |
| Affectionate 4 | 5 | 125 | 1.5343 |
| Intimidating 4 | 5 | 125 | 1.5343 |
| Sincere 4 | 5 | 125 | 1.5343 |
| Suave 4 | 5 | 125 | 1.5343 |
| Underhanded 4 | 5 | 125 | 1.5343 |
| Bright 4 | 5 | 125 | 1.5343 |
| Devious 4 | 5 | 125 | 1.5343 |
| Alluring 4 | 5 | 125 | 1.5343 |
| Beguiling 4 | 5 | 125 | 1.5343 |
| Fertile 4 | 5 | 125 | 1.5343 |
| Hardy 4 | 5 | 125 | 1.5343 |
| Vigorous 4 | 5 | 125 | 1.5343 |
| Well Endowed 4 | 5 | 125 | 1.5343 |

### Marshal — Q6 Mythical — FREE (102 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 2.4685 |
| Devoted 3 | 4 | 200 | 2.4685 |
| Fanatical 3 | 4 | 200 | 2.4685 |
| Inspiring 3 | 4 | 200 | 2.4685 |
| Staunch 3 | 4 | 200 | 2.4685 |
| Cunning 3 | 4 | 200 | 2.4685 |
| Wise 3 | 4 | 200 | 2.4685 |
| Martial 3 | 4 | 200 | 2.4685 |
| Tough 3 | 4 | 200 | 2.4685 |
| Chivalrous 4 | 5 | 150 | 1.8514 |
| Devoted 4 | 5 | 150 | 1.8514 |
| Fanatical 4 | 5 | 150 | 1.8514 |
| Inspiring 4 | 5 | 150 | 1.8514 |
| Staunch 4 | 5 | 150 | 1.8514 |
| Cunning 4 | 5 | 150 | 1.8514 |
| Wise 4 | 5 | 150 | 1.8514 |
| Martial 4 | 5 | 150 | 1.8514 |
| Tough 4 | 5 | 150 | 1.8514 |
| Inspiring 2 | 3 | 125 | 1.5428 |
| Staunch 2 | 3 | 125 | 1.5428 |
| Cunning 2 | 3 | 125 | 1.5428 |
| Wise 2 | 3 | 125 | 1.5428 |
| Martial 2 | 3 | 125 | 1.5428 |
| Tough 2 | 3 | 125 | 1.5428 |
| Affectionate 3 | 4 | 200 | 1.2464 |
| Intimidating 3 | 4 | 200 | 1.2464 |
| Sincere 3 | 4 | 200 | 1.2464 |
| Suave 3 | 4 | 200 | 1.2464 |
| Traitorous 3 | 4 | 200 | 1.2464 |
| Underhanded 3 | 4 | 200 | 1.2464 |
| Bright 3 | 4 | 200 | 1.2464 |
| Alluring 3 | 4 | 200 | 1.2464 |
| Beguiling 3 | 4 | 200 | 1.2464 |
| Enticing 3 | 4 | 200 | 1.2464 |
| Fertile 3 | 4 | 200 | 1.2464 |
| Hardy 3 | 4 | 200 | 1.2464 |
| Vigorous 3 | 4 | 200 | 1.2464 |
| Well Endowed 3 | 4 | 200 | 1.2464 |
| Affectionate 4 | 5 | 150 | 0.9348 |
| Intimidating 4 | 5 | 150 | 0.9348 |
| Sincere 4 | 5 | 150 | 0.9348 |
| Suave 4 | 5 | 150 | 0.9348 |
| Traitorous 4 | 5 | 150 | 0.9348 |
| Underhanded 4 | 5 | 150 | 0.9348 |
| Bright 4 | 5 | 150 | 0.9348 |
| Devious 4 | 5 | 150 | 0.9348 |
| Alluring 4 | 5 | 150 | 0.9348 |
| Beguiling 4 | 5 | 150 | 0.9348 |
| Enticing 4 | 5 | 150 | 0.9348 |
| Fertile 4 | 5 | 150 | 0.9348 |
| Hardy 4 | 5 | 150 | 0.9348 |
| Vigorous 4 | 5 | 150 | 0.9348 |
| Well Endowed 4 | 5 | 150 | 0.9348 |
| Affectionate 2 | 3 | 125 | 0.7790 |
| Aggressive 2 | 3 | 125 | 0.7790 |
| Chivalrous 2 | 3 | 125 | 0.7790 |
| Devoted 2 | 3 | 125 | 0.7790 |
| Engaging 2 | 3 | 125 | 0.7790 |
| Intimidating 2 | 3 | 125 | 0.7790 |
| Lawful 2 | 3 | 125 | 0.7790 |
| Sincere 2 | 3 | 125 | 0.7790 |
| Suave 2 | 3 | 125 | 0.7790 |
| Traitorous 2 | 3 | 125 | 0.7790 |
| Underhanded 2 | 3 | 125 | 0.7790 |
| Bright 2 | 3 | 125 | 0.7790 |
| Alluring 2 | 3 | 125 | 0.7790 |
| Beguiling 2 | 3 | 125 | 0.7790 |
| Enticing 2 | 3 | 125 | 0.7790 |
| Fertile 2 | 3 | 125 | 0.7790 |
| Hardy 2 | 3 | 125 | 0.7790 |
| Vigorous 2 | 3 | 125 | 0.7790 |
| Well Endowed 2 | 3 | 125 | 0.7790 |
| Inspiring | 2 | 25 | 0.3086 |
| Staunch | 2 | 25 | 0.3086 |
| Cunning | 2 | 25 | 0.3086 |
| Wise | 2 | 25 | 0.3086 |
| Martial | 2 | 25 | 0.3086 |
| Tough | 2 | 25 | 0.3086 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Marshal — Q6 Mythical — PAID (47 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 3.1736 |
| Devoted 3 | 4 | 200 | 3.1736 |
| Fanatical 3 | 4 | 200 | 3.1736 |
| Inspiring 3 | 4 | 200 | 3.1736 |
| Staunch 3 | 4 | 200 | 3.1736 |
| Cunning 3 | 4 | 200 | 3.1736 |
| Wise 3 | 4 | 200 | 3.1736 |
| Martial 3 | 4 | 200 | 3.1736 |
| Tough 3 | 4 | 200 | 3.1736 |
| Chivalrous 4 | 5 | 150 | 2.3802 |
| Devoted 4 | 5 | 150 | 2.3802 |
| Fanatical 4 | 5 | 150 | 2.3802 |
| Inspiring 4 | 5 | 150 | 2.3802 |
| Staunch 4 | 5 | 150 | 2.3802 |
| Cunning 4 | 5 | 150 | 2.3802 |
| Wise 4 | 5 | 150 | 2.3802 |
| Martial 4 | 5 | 150 | 2.3802 |
| Tough 4 | 5 | 150 | 2.3802 |
| Affectionate 3 | 4 | 200 | 1.9808 |
| Intimidating 3 | 4 | 200 | 1.9808 |
| Sincere 3 | 4 | 200 | 1.9808 |
| Suave 3 | 4 | 200 | 1.9808 |
| Traitorous 3 | 4 | 200 | 1.9808 |
| Underhanded 3 | 4 | 200 | 1.9808 |
| Bright 3 | 4 | 200 | 1.9808 |
| Alluring 3 | 4 | 200 | 1.9808 |
| Beguiling 3 | 4 | 200 | 1.9808 |
| Enticing 3 | 4 | 200 | 1.9808 |
| Fertile 3 | 4 | 200 | 1.9808 |
| Hardy 3 | 4 | 200 | 1.9808 |
| Vigorous 3 | 4 | 200 | 1.9808 |
| Well Endowed 3 | 4 | 200 | 1.9808 |
| Affectionate 4 | 5 | 150 | 1.4856 |
| Intimidating 4 | 5 | 150 | 1.4856 |
| Sincere 4 | 5 | 150 | 1.4856 |
| Suave 4 | 5 | 150 | 1.4856 |
| Traitorous 4 | 5 | 150 | 1.4856 |
| Underhanded 4 | 5 | 150 | 1.4856 |
| Bright 4 | 5 | 150 | 1.4856 |
| Devious 4 | 5 | 150 | 1.4856 |
| Alluring 4 | 5 | 150 | 1.4856 |
| Beguiling 4 | 5 | 150 | 1.4856 |
| Enticing 4 | 5 | 150 | 1.4856 |
| Fertile 4 | 5 | 150 | 1.4856 |
| Hardy 4 | 5 | 150 | 1.4856 |
| Vigorous 4 | 5 | 150 | 1.4856 |
| Well Endowed 4 | 5 | 150 | 1.4856 |

## Merchant (`merchant`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 120 | Astute 2 (3.49%), Charismatic 2 (3.49%), Engrossing 2 (3.49%) | 36 | Charismatic 3 (8.80%) |
| 2 Normal | 137 | Astute 2 (2.78%), Charismatic 2 (2.78%), Engrossing 2 (2.78%) | 53 | Astute 3 (5.00%) |
| 3 Impressive | 136 | Astute 2 (2.45%), Charismatic 2 (2.45%), Engrossing 2 (2.45%) | 53 | Astute 3 (4.76%) |
| 4 Exceptional | 146 | Astute 3 (2.29%), Charismatic 3 (2.29%), Engaging 3 (2.29%) | 63 | Astute 3 (4.02%) |
| 5 Legendary | 98 | Astute 3 (2.32%), Charismatic 3 (2.32%), Engaging 3 (2.32%) | 42 | Astute 3 (3.76%) |
| 6 Mythical | 103 | Astute 3 (2.34%), Charismatic 3 (2.34%), Engaging 3 (2.34%) | 47 | Astute 3 (3.17%) |

### Merchant — Q1 Runt — FREE (120 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 225 | 3.4873 |
| Charismatic 2 | 3 | 225 | 3.4873 |
| Engrossing 2 | 3 | 225 | 3.4873 |
| Likeable 2 | 3 | 225 | 3.4873 |
| Persuasive 2 | 3 | 225 | 3.4873 |
| Shrewd 2 | 3 | 225 | 3.4873 |
| Silver-tongued 2 | 3 | 225 | 3.4873 |
| Astute | 2 | 175 | 2.7123 |
| Engrossing | 2 | 175 | 2.7123 |
| Shrewd | 2 | 175 | 2.7123 |
| Silver-tongued | 2 | 175 | 2.7123 |
| Brilliant | 2 | 175 | 2.7123 |
| Dense | 2 | 175 | 2.7123 |
| Agoraphobic | 2 | 175 | 2.7123 |
| Charismatic 3 | 4 | 75 | 1.1624 |
| Engaging 3 | 4 | 75 | 1.1624 |
| Likeable 3 | 4 | 75 | 1.1624 |
| Shrewd 3 | 4 | 75 | 1.1624 |
| Silver-tongued 3 | 4 | 75 | 1.1624 |
| Affectionate 2 | 3 | 225 | 0.7343 |
| Aggressive 2 | 3 | 225 | 0.7343 |
| Bashful 2 | 3 | 225 | 0.7343 |
| Boorish 2 | 3 | 225 | 0.7343 |
| Chivalrous 2 | 3 | 225 | 0.7343 |
| Corrupt 2 | 3 | 225 | 0.7343 |
| Devoted 2 | 3 | 225 | 0.7343 |
| Disingenuous 2 | 3 | 225 | 0.7343 |
| Engaging 2 | 3 | 225 | 0.7343 |
| Foul Mouthed 2 | 3 | 225 | 0.7343 |
| Intimidating 2 | 3 | 225 | 0.7343 |
| Lawful 2 | 3 | 225 | 0.7343 |
| Protective 2 | 3 | 225 | 0.7343 |
| Pugilistic 2 | 3 | 225 | 0.7343 |
| Shady 2 | 3 | 225 | 0.7343 |
| Sincere 2 | 3 | 225 | 0.7343 |
| Suave 2 | 3 | 225 | 0.7343 |
| Traitorous 2 | 3 | 225 | 0.7343 |
| Underhanded 2 | 3 | 225 | 0.7343 |
| Unfriendly 2 | 3 | 225 | 0.7343 |
| Bright 2 | 3 | 225 | 0.7343 |
| Devious 2 | 3 | 225 | 0.7343 |
| Alluring 2 | 3 | 225 | 0.7343 |
| Beguiling 2 | 3 | 225 | 0.7343 |
| Enticing 2 | 3 | 225 | 0.7343 |
| Fertile 2 | 3 | 225 | 0.7343 |
| Hardy 2 | 3 | 225 | 0.7343 |
| Vigorous 2 | 3 | 225 | 0.7343 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Charismatic 4 | 5 | 25 | 0.3875 |
| Engaging 4 | 5 | 25 | 0.3875 |
| Affectionate 3 | 4 | 75 | 0.2448 |
| Aggressive 3 | 4 | 75 | 0.2448 |
| Bashful 3 | 4 | 75 | 0.2448 |
| Boorish 3 | 4 | 75 | 0.2448 |
| Corrupt 3 | 4 | 75 | 0.2448 |
| Disingenuous 3 | 4 | 75 | 0.2448 |
| Foul Mouthed 3 | 4 | 75 | 0.2448 |
| Lawful 3 | 4 | 75 | 0.2448 |
| Pugilistic 3 | 4 | 75 | 0.2448 |
| Shady 3 | 4 | 75 | 0.2448 |
| Sincere 3 | 4 | 75 | 0.2448 |
| Underhanded 3 | 4 | 75 | 0.2448 |
| Unfriendly 3 | 4 | 75 | 0.2448 |
| Bright 3 | 4 | 75 | 0.2448 |
| Devious 3 | 4 | 75 | 0.2448 |
| Alluring 3 | 4 | 75 | 0.2448 |
| Beguiling 3 | 4 | 75 | 0.2448 |
| Fertile 3 | 4 | 75 | 0.2448 |
| Hardy 3 | 4 | 75 | 0.2448 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Merchant — Q1 Runt — PAID (36 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Charismatic 3 | 4 | 75 | 8.8028 |
| Engaging 3 | 4 | 75 | 8.8028 |
| Likeable 3 | 4 | 75 | 8.8028 |
| Shrewd 3 | 4 | 75 | 8.8028 |
| Silver-tongued 3 | 4 | 75 | 8.8028 |
| Charismatic 4 | 5 | 25 | 2.9343 |
| Engaging 4 | 5 | 25 | 2.9343 |
| Affectionate 3 | 4 | 75 | 2.2441 |
| Aggressive 3 | 4 | 75 | 2.2441 |
| Bashful 3 | 4 | 75 | 2.2441 |
| Boorish 3 | 4 | 75 | 2.2441 |
| Corrupt 3 | 4 | 75 | 2.2441 |
| Disingenuous 3 | 4 | 75 | 2.2441 |
| Foul Mouthed 3 | 4 | 75 | 2.2441 |
| Lawful 3 | 4 | 75 | 2.2441 |
| Pugilistic 3 | 4 | 75 | 2.2441 |
| Shady 3 | 4 | 75 | 2.2441 |
| Sincere 3 | 4 | 75 | 2.2441 |
| Underhanded 3 | 4 | 75 | 2.2441 |
| Unfriendly 3 | 4 | 75 | 2.2441 |
| Bright 3 | 4 | 75 | 2.2441 |
| Devious 3 | 4 | 75 | 2.2441 |
| Alluring 3 | 4 | 75 | 2.2441 |
| Beguiling 3 | 4 | 75 | 2.2441 |
| Fertile 3 | 4 | 75 | 2.2441 |
| Hardy 3 | 4 | 75 | 2.2441 |
| Affectionate 4 | 5 | 25 | 0.7480 |
| Aggressive 4 | 5 | 25 | 0.7480 |
| Bashful 4 | 5 | 25 | 0.7480 |
| Boorish 4 | 5 | 25 | 0.7480 |
| Disingenuous 4 | 5 | 25 | 0.7480 |
| Foul Mouthed 4 | 5 | 25 | 0.7480 |
| Pugilistic 4 | 5 | 25 | 0.7480 |
| Underhanded 4 | 5 | 25 | 0.7480 |
| Unfriendly 4 | 5 | 25 | 0.7480 |
| Alluring 4 | 5 | 25 | 0.7480 |

### Merchant — Q2 Normal — FREE (137 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 200 | 2.7770 |
| Charismatic 2 | 3 | 200 | 2.7770 |
| Engrossing 2 | 3 | 200 | 2.7770 |
| Likeable 2 | 3 | 200 | 2.7770 |
| Persuasive 2 | 3 | 200 | 2.7770 |
| Shrewd 2 | 3 | 200 | 2.7770 |
| Silver-tongued 2 | 3 | 200 | 2.7770 |
| Brilliant 2 | 3 | 200 | 2.7770 |
| Astute | 2 | 125 | 1.7356 |
| Astute 3 | 4 | 125 | 1.7356 |
| Charismatic 3 | 4 | 125 | 1.7356 |
| Engaging 3 | 4 | 125 | 1.7356 |
| Engrossing | 2 | 125 | 1.7356 |
| Engrossing 3 | 4 | 125 | 1.7356 |
| Likeable 3 | 4 | 125 | 1.7356 |
| Persuasive 3 | 4 | 125 | 1.7356 |
| Shrewd | 2 | 125 | 1.7356 |
| Shrewd 3 | 4 | 125 | 1.7356 |
| Silver-tongued | 2 | 125 | 1.7356 |
| Silver-tongued 3 | 4 | 125 | 1.7356 |
| Brilliant | 2 | 125 | 1.7356 |
| Dense | 2 | 125 | 1.7356 |
| Charismatic 4 | 5 | 50 | 0.6943 |
| Engaging 4 | 5 | 50 | 0.6943 |
| Engrossing 4 | 5 | 50 | 0.6943 |
| Shrewd 4 | 5 | 50 | 0.6943 |
| Silver-tongued 4 | 5 | 50 | 0.6943 |
| Affectionate 2 | 3 | 200 | 0.6793 |
| Aggressive 2 | 3 | 200 | 0.6793 |
| Bashful 2 | 3 | 200 | 0.6793 |
| Boorish 2 | 3 | 200 | 0.6793 |
| Chivalrous 2 | 3 | 200 | 0.6793 |
| Corrupt 2 | 3 | 200 | 0.6793 |
| Devoted 2 | 3 | 200 | 0.6793 |
| Disingenuous 2 | 3 | 200 | 0.6793 |
| Engaging 2 | 3 | 200 | 0.6793 |
| Foul Mouthed 2 | 3 | 200 | 0.6793 |
| Intimidating 2 | 3 | 200 | 0.6793 |
| Lawful 2 | 3 | 200 | 0.6793 |
| Protective 2 | 3 | 200 | 0.6793 |
| Pugilistic 2 | 3 | 200 | 0.6793 |
| Shady 2 | 3 | 200 | 0.6793 |
| Sincere 2 | 3 | 200 | 0.6793 |
| Suave 2 | 3 | 200 | 0.6793 |
| Traitorous 2 | 3 | 200 | 0.6793 |
| Underhanded 2 | 3 | 200 | 0.6793 |
| Unfriendly 2 | 3 | 200 | 0.6793 |
| Bright 2 | 3 | 200 | 0.6793 |
| Devious 2 | 3 | 200 | 0.6793 |
| Alluring 2 | 3 | 200 | 0.6793 |
| Beguiling 2 | 3 | 200 | 0.6793 |
| Enticing 2 | 3 | 200 | 0.6793 |
| Fertile 2 | 3 | 200 | 0.6793 |
| Hardy 2 | 3 | 200 | 0.6793 |
| Vigorous 2 | 3 | 200 | 0.6793 |
| Well Endowed 2 | 3 | 200 | 0.6793 |
| Affectionate | 2 | 125 | 0.4246 |
| Affectionate 3 | 4 | 125 | 0.4246 |
| Aggressive | 2 | 125 | 0.4246 |
| Aggressive 3 | 4 | 125 | 0.4246 |
| Bashful | 2 | 125 | 0.4246 |
| Bashful 3 | 4 | 125 | 0.4246 |
| Boorish | 2 | 125 | 0.4246 |
| Boorish 3 | 4 | 125 | 0.4246 |
| Charismatic | 2 | 125 | 0.4246 |
| Chivalrous | 2 | 125 | 0.4246 |
| Corrupt | 2 | 125 | 0.4246 |
| Corrupt 3 | 4 | 125 | 0.4246 |
| Devoted | 2 | 125 | 0.4246 |
| Disingenuous | 2 | 125 | 0.4246 |
| Disingenuous 3 | 4 | 125 | 0.4246 |
| Engaging | 2 | 125 | 0.4246 |
| Foul Mouthed | 2 | 125 | 0.4246 |
| Foul Mouthed 3 | 4 | 125 | 0.4246 |
| Greedy | 2 | 125 | 0.4246 |
| Intimidating | 2 | 125 | 0.4246 |
| Intimidating 3 | 4 | 125 | 0.4246 |
| Lawful | 2 | 125 | 0.4246 |
| Lawful 3 | 4 | 125 | 0.4246 |
| Likeable | 2 | 125 | 0.4246 |
| Melancholic | 2 | 125 | 0.4246 |
| Persuasive | 2 | 125 | 0.4246 |
| Protective | 2 | 125 | 0.4246 |
| Protective 3 | 4 | 125 | 0.4246 |
| Pugilistic | 2 | 125 | 0.4246 |
| Pugilistic 3 | 4 | 125 | 0.4246 |
| Shady | 2 | 125 | 0.4246 |
| Shady 3 | 4 | 125 | 0.4246 |
| Sincere | 2 | 125 | 0.4246 |
| Sincere 3 | 4 | 125 | 0.4246 |
| Suave | 2 | 125 | 0.4246 |
| Suave 3 | 4 | 125 | 0.4246 |
| Traitorous | 2 | 125 | 0.4246 |
| Traitorous 3 | 4 | 125 | 0.4246 |
| Underhanded | 2 | 125 | 0.4246 |
| Underhanded 3 | 4 | 125 | 0.4246 |
| Unfriendly | 2 | 125 | 0.4246 |
| Unfriendly 3 | 4 | 125 | 0.4246 |
| Unreliable | 2 | 125 | 0.4246 |
| Bright | 2 | 125 | 0.4246 |
| Bright 3 | 4 | 125 | 0.4246 |
| Devious | 2 | 125 | 0.4246 |
| Devious 3 | 4 | 125 | 0.4246 |
| Impressionable | 2 | 125 | 0.4246 |
| Naive | 2 | 125 | 0.4246 |
| Genophobic | 2 | 125 | 0.4246 |
| Alluring | 2 | 125 | 0.4246 |
| Alluring 3 | 4 | 125 | 0.4246 |
| Beguiling | 2 | 125 | 0.4246 |
| Beguiling 3 | 4 | 125 | 0.4246 |
| Enticing | 2 | 125 | 0.4246 |
| Fertile | 2 | 125 | 0.4246 |
| Fertile 3 | 4 | 125 | 0.4246 |
| Hardy | 2 | 125 | 0.4246 |
| Hardy 3 | 4 | 125 | 0.4246 |
| Hemophilic | 2 | 125 | 0.4246 |
| Repulsive | 2 | 125 | 0.4246 |
| Unsightly | 2 | 125 | 0.4246 |
| Vigorous | 2 | 125 | 0.4246 |
| Vigorous 3 | 4 | 125 | 0.4246 |
| Well Endowed | 2 | 125 | 0.4246 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Merchant — Q2 Normal — PAID (53 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 125 | 4.9960 |
| Charismatic 3 | 4 | 125 | 4.9960 |
| Engaging 3 | 4 | 125 | 4.9960 |
| Engrossing 3 | 4 | 125 | 4.9960 |
| Likeable 3 | 4 | 125 | 4.9960 |
| Persuasive 3 | 4 | 125 | 4.9960 |
| Shrewd 3 | 4 | 125 | 4.9960 |
| Silver-tongued 3 | 4 | 125 | 4.9960 |
| Charismatic 4 | 5 | 50 | 1.9984 |
| Engaging 4 | 5 | 50 | 1.9984 |
| Engrossing 4 | 5 | 50 | 1.9984 |
| Shrewd 4 | 5 | 50 | 1.9984 |
| Silver-tongued 4 | 5 | 50 | 1.9984 |
| Affectionate 3 | 4 | 125 | 1.6461 |
| Aggressive 3 | 4 | 125 | 1.6461 |
| Bashful 3 | 4 | 125 | 1.6461 |
| Boorish 3 | 4 | 125 | 1.6461 |
| Corrupt 3 | 4 | 125 | 1.6461 |
| Disingenuous 3 | 4 | 125 | 1.6461 |
| Foul Mouthed 3 | 4 | 125 | 1.6461 |
| Intimidating 3 | 4 | 125 | 1.6461 |
| Lawful 3 | 4 | 125 | 1.6461 |
| Protective 3 | 4 | 125 | 1.6461 |
| Pugilistic 3 | 4 | 125 | 1.6461 |
| Shady 3 | 4 | 125 | 1.6461 |
| Sincere 3 | 4 | 125 | 1.6461 |
| Suave 3 | 4 | 125 | 1.6461 |
| Traitorous 3 | 4 | 125 | 1.6461 |
| Underhanded 3 | 4 | 125 | 1.6461 |
| Unfriendly 3 | 4 | 125 | 1.6461 |
| Bright 3 | 4 | 125 | 1.6461 |
| Devious 3 | 4 | 125 | 1.6461 |
| Alluring 3 | 4 | 125 | 1.6461 |
| Beguiling 3 | 4 | 125 | 1.6461 |
| Fertile 3 | 4 | 125 | 1.6461 |
| Hardy 3 | 4 | 125 | 1.6461 |
| Vigorous 3 | 4 | 125 | 1.6461 |
| Affectionate 4 | 5 | 50 | 0.6584 |
| Aggressive 4 | 5 | 50 | 0.6584 |
| Bashful 4 | 5 | 50 | 0.6584 |
| Boorish 4 | 5 | 50 | 0.6584 |
| Disingenuous 4 | 5 | 50 | 0.6584 |
| Foul Mouthed 4 | 5 | 50 | 0.6584 |
| Pugilistic 4 | 5 | 50 | 0.6584 |
| Sincere 4 | 5 | 50 | 0.6584 |
| Underhanded 4 | 5 | 50 | 0.6584 |
| Unfriendly 4 | 5 | 50 | 0.6584 |
| Bright 4 | 5 | 50 | 0.6584 |
| Devious 4 | 5 | 50 | 0.6584 |
| Alluring 4 | 5 | 50 | 0.6584 |
| Beguiling 4 | 5 | 50 | 0.6584 |
| Fertile 4 | 5 | 50 | 0.6584 |
| Hardy 4 | 5 | 50 | 0.6584 |

### Merchant — Q3 Impressive — FREE (136 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 175 | 2.4469 |
| Charismatic 2 | 3 | 175 | 2.4469 |
| Engrossing 2 | 3 | 175 | 2.4469 |
| Likeable 2 | 3 | 175 | 2.4469 |
| Persuasive 2 | 3 | 175 | 2.4469 |
| Shrewd 2 | 3 | 175 | 2.4469 |
| Silver-tongued 2 | 3 | 175 | 2.4469 |
| Brilliant 2 | 3 | 175 | 2.4469 |
| Astute 3 | 4 | 150 | 2.0973 |
| Charismatic 3 | 4 | 150 | 2.0973 |
| Engaging 3 | 4 | 150 | 2.0973 |
| Engrossing 3 | 4 | 150 | 2.0973 |
| Likeable 3 | 4 | 150 | 2.0973 |
| Persuasive 3 | 4 | 150 | 2.0973 |
| Shrewd 3 | 4 | 150 | 2.0973 |
| Silver-tongued 3 | 4 | 150 | 2.0973 |
| Astute | 2 | 100 | 1.3982 |
| Engrossing | 2 | 100 | 1.3982 |
| Shrewd | 2 | 100 | 1.3982 |
| Silver-tongued | 2 | 100 | 1.3982 |
| Brilliant | 2 | 100 | 1.3982 |
| Dense | 2 | 100 | 1.3982 |
| Charismatic 4 | 5 | 75 | 1.0487 |
| Engaging 4 | 5 | 75 | 1.0487 |
| Engrossing 4 | 5 | 75 | 1.0487 |
| Shrewd 4 | 5 | 75 | 1.0487 |
| Silver-tongued 4 | 5 | 75 | 1.0487 |
| Affectionate 2 | 3 | 175 | 0.6308 |
| Aggressive 2 | 3 | 175 | 0.6308 |
| Bashful 2 | 3 | 175 | 0.6308 |
| Boorish 2 | 3 | 175 | 0.6308 |
| Chivalrous 2 | 3 | 175 | 0.6308 |
| Corrupt 2 | 3 | 175 | 0.6308 |
| Devoted 2 | 3 | 175 | 0.6308 |
| Disingenuous 2 | 3 | 175 | 0.6308 |
| Engaging 2 | 3 | 175 | 0.6308 |
| Foul Mouthed 2 | 3 | 175 | 0.6308 |
| Intimidating 2 | 3 | 175 | 0.6308 |
| Lawful 2 | 3 | 175 | 0.6308 |
| Protective 2 | 3 | 175 | 0.6308 |
| Pugilistic 2 | 3 | 175 | 0.6308 |
| Shady 2 | 3 | 175 | 0.6308 |
| Sincere 2 | 3 | 175 | 0.6308 |
| Suave 2 | 3 | 175 | 0.6308 |
| Traitorous 2 | 3 | 175 | 0.6308 |
| Underhanded 2 | 3 | 175 | 0.6308 |
| Unfriendly 2 | 3 | 175 | 0.6308 |
| Bright 2 | 3 | 175 | 0.6308 |
| Devious 2 | 3 | 175 | 0.6308 |
| Alluring 2 | 3 | 175 | 0.6308 |
| Beguiling 2 | 3 | 175 | 0.6308 |
| Enticing 2 | 3 | 175 | 0.6308 |
| Fertile 2 | 3 | 175 | 0.6308 |
| Hardy 2 | 3 | 175 | 0.6308 |
| Vigorous 2 | 3 | 175 | 0.6308 |
| Well Endowed 2 | 3 | 175 | 0.6308 |
| Affectionate 3 | 4 | 150 | 0.5407 |
| Aggressive 3 | 4 | 150 | 0.5407 |
| Bashful 3 | 4 | 150 | 0.5407 |
| Boorish 3 | 4 | 150 | 0.5407 |
| Corrupt 3 | 4 | 150 | 0.5407 |
| Disingenuous 3 | 4 | 150 | 0.5407 |
| Foul Mouthed 3 | 4 | 150 | 0.5407 |
| Intimidating 3 | 4 | 150 | 0.5407 |
| Lawful 3 | 4 | 150 | 0.5407 |
| Protective 3 | 4 | 150 | 0.5407 |
| Pugilistic 3 | 4 | 150 | 0.5407 |
| Shady 3 | 4 | 150 | 0.5407 |
| Sincere 3 | 4 | 150 | 0.5407 |
| Suave 3 | 4 | 150 | 0.5407 |
| Traitorous 3 | 4 | 150 | 0.5407 |
| Underhanded 3 | 4 | 150 | 0.5407 |
| Unfriendly 3 | 4 | 150 | 0.5407 |
| Bright 3 | 4 | 150 | 0.5407 |
| Devious 3 | 4 | 150 | 0.5407 |
| Alluring 3 | 4 | 150 | 0.5407 |
| Beguiling 3 | 4 | 150 | 0.5407 |
| Fertile 3 | 4 | 150 | 0.5407 |
| Hardy 3 | 4 | 150 | 0.5407 |
| Vigorous 3 | 4 | 150 | 0.5407 |
| Affectionate | 2 | 100 | 0.3605 |
| Aggressive | 2 | 100 | 0.3605 |
| Bashful | 2 | 100 | 0.3605 |
| Boorish | 2 | 100 | 0.3605 |
| Charismatic | 2 | 100 | 0.3605 |
| Chivalrous | 2 | 100 | 0.3605 |
| Corrupt | 2 | 100 | 0.3605 |
| Devoted | 2 | 100 | 0.3605 |
| Disingenuous | 2 | 100 | 0.3605 |
| Engaging | 2 | 100 | 0.3605 |
| Foul Mouthed | 2 | 100 | 0.3605 |
| Greedy | 2 | 100 | 0.3605 |
| Intimidating | 2 | 100 | 0.3605 |
| Lawful | 2 | 100 | 0.3605 |
| Likeable | 2 | 100 | 0.3605 |
| Melancholic | 2 | 100 | 0.3605 |
| Persuasive | 2 | 100 | 0.3605 |
| Protective | 2 | 100 | 0.3605 |
| Pugilistic | 2 | 100 | 0.3605 |
| Shady | 2 | 100 | 0.3605 |
| Sincere | 2 | 100 | 0.3605 |
| Suave | 2 | 100 | 0.3605 |
| Traitorous | 2 | 100 | 0.3605 |
| Underhanded | 2 | 100 | 0.3605 |
| Unfriendly | 2 | 100 | 0.3605 |
| Unreliable | 2 | 100 | 0.3605 |
| Bright | 2 | 100 | 0.3605 |
| Devious | 2 | 100 | 0.3605 |
| Impressionable | 2 | 100 | 0.3605 |
| Naive | 2 | 100 | 0.3605 |
| Alluring | 2 | 100 | 0.3605 |
| Beguiling | 2 | 100 | 0.3605 |
| Enticing | 2 | 100 | 0.3605 |
| Fertile | 2 | 100 | 0.3605 |
| Hardy | 2 | 100 | 0.3605 |
| Hemophilic | 2 | 100 | 0.3605 |
| Repulsive | 2 | 100 | 0.3605 |
| Unsightly | 2 | 100 | 0.3605 |
| Vigorous | 2 | 100 | 0.3605 |
| Well Endowed | 2 | 100 | 0.3605 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Merchant — Q3 Impressive — PAID (53 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 150 | 4.7589 |
| Charismatic 3 | 4 | 150 | 4.7589 |
| Engaging 3 | 4 | 150 | 4.7589 |
| Engrossing 3 | 4 | 150 | 4.7589 |
| Likeable 3 | 4 | 150 | 4.7589 |
| Persuasive 3 | 4 | 150 | 4.7589 |
| Shrewd 3 | 4 | 150 | 4.7589 |
| Silver-tongued 3 | 4 | 150 | 4.7589 |
| Charismatic 4 | 5 | 75 | 2.3794 |
| Engaging 4 | 5 | 75 | 2.3794 |
| Engrossing 4 | 5 | 75 | 2.3794 |
| Shrewd 4 | 5 | 75 | 2.3794 |
| Silver-tongued 4 | 5 | 75 | 2.3794 |
| Affectionate 3 | 4 | 150 | 1.5635 |
| Aggressive 3 | 4 | 150 | 1.5635 |
| Bashful 3 | 4 | 150 | 1.5635 |
| Boorish 3 | 4 | 150 | 1.5635 |
| Corrupt 3 | 4 | 150 | 1.5635 |
| Disingenuous 3 | 4 | 150 | 1.5635 |
| Foul Mouthed 3 | 4 | 150 | 1.5635 |
| Intimidating 3 | 4 | 150 | 1.5635 |
| Lawful 3 | 4 | 150 | 1.5635 |
| Protective 3 | 4 | 150 | 1.5635 |
| Pugilistic 3 | 4 | 150 | 1.5635 |
| Shady 3 | 4 | 150 | 1.5635 |
| Sincere 3 | 4 | 150 | 1.5635 |
| Suave 3 | 4 | 150 | 1.5635 |
| Traitorous 3 | 4 | 150 | 1.5635 |
| Underhanded 3 | 4 | 150 | 1.5635 |
| Unfriendly 3 | 4 | 150 | 1.5635 |
| Bright 3 | 4 | 150 | 1.5635 |
| Devious 3 | 4 | 150 | 1.5635 |
| Alluring 3 | 4 | 150 | 1.5635 |
| Beguiling 3 | 4 | 150 | 1.5635 |
| Fertile 3 | 4 | 150 | 1.5635 |
| Hardy 3 | 4 | 150 | 1.5635 |
| Vigorous 3 | 4 | 150 | 1.5635 |
| Affectionate 4 | 5 | 75 | 0.7817 |
| Aggressive 4 | 5 | 75 | 0.7817 |
| Bashful 4 | 5 | 75 | 0.7817 |
| Boorish 4 | 5 | 75 | 0.7817 |
| Disingenuous 4 | 5 | 75 | 0.7817 |
| Foul Mouthed 4 | 5 | 75 | 0.7817 |
| Pugilistic 4 | 5 | 75 | 0.7817 |
| Sincere 4 | 5 | 75 | 0.7817 |
| Underhanded 4 | 5 | 75 | 0.7817 |
| Unfriendly 4 | 5 | 75 | 0.7817 |
| Bright 4 | 5 | 75 | 0.7817 |
| Devious 4 | 5 | 75 | 0.7817 |
| Alluring 4 | 5 | 75 | 0.7817 |
| Beguiling 4 | 5 | 75 | 0.7817 |
| Fertile 4 | 5 | 75 | 0.7817 |
| Hardy 4 | 5 | 75 | 0.7817 |

### Merchant — Q4 Exceptional — FREE (146 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 2.2870 |
| Charismatic 3 | 4 | 175 | 2.2870 |
| Engaging 3 | 4 | 175 | 2.2870 |
| Engrossing 3 | 4 | 175 | 2.2870 |
| Likeable 3 | 4 | 175 | 2.2870 |
| Persuasive 3 | 4 | 175 | 2.2870 |
| Shrewd 3 | 4 | 175 | 2.2870 |
| Silver-tongued 3 | 4 | 175 | 2.2870 |
| Brilliant 3 | 4 | 175 | 2.2870 |
| Astute 2 | 3 | 150 | 1.9603 |
| Charismatic 2 | 3 | 150 | 1.9603 |
| Engrossing 2 | 3 | 150 | 1.9603 |
| Likeable 2 | 3 | 150 | 1.9603 |
| Persuasive 2 | 3 | 150 | 1.9603 |
| Shrewd 2 | 3 | 150 | 1.9603 |
| Silver-tongued 2 | 3 | 150 | 1.9603 |
| Brilliant 2 | 3 | 150 | 1.9603 |
| Astute 4 | 5 | 100 | 1.3068 |
| Charismatic 4 | 5 | 100 | 1.3068 |
| Engaging 4 | 5 | 100 | 1.3068 |
| Engrossing 4 | 5 | 100 | 1.3068 |
| Shrewd 4 | 5 | 100 | 1.3068 |
| Silver-tongued 4 | 5 | 100 | 1.3068 |
| Astute | 2 | 75 | 0.9801 |
| Engrossing | 2 | 75 | 0.9801 |
| Shrewd | 2 | 75 | 0.9801 |
| Silver-tongued | 2 | 75 | 0.9801 |
| Brilliant | 2 | 75 | 0.9801 |
| Dense | 2 | 75 | 0.9801 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5321 |
| Aggressive 2 | 3 | 150 | 0.5321 |
| Bashful 2 | 3 | 150 | 0.5321 |
| Boorish 2 | 3 | 150 | 0.5321 |
| Chivalrous 2 | 3 | 150 | 0.5321 |
| Corrupt 2 | 3 | 150 | 0.5321 |
| Devoted 2 | 3 | 150 | 0.5321 |
| Disingenuous 2 | 3 | 150 | 0.5321 |
| Engaging 2 | 3 | 150 | 0.5321 |
| Foul Mouthed 2 | 3 | 150 | 0.5321 |
| Intimidating 2 | 3 | 150 | 0.5321 |
| Lawful 2 | 3 | 150 | 0.5321 |
| Protective 2 | 3 | 150 | 0.5321 |
| Pugilistic 2 | 3 | 150 | 0.5321 |
| Shady 2 | 3 | 150 | 0.5321 |
| Sincere 2 | 3 | 150 | 0.5321 |
| Suave 2 | 3 | 150 | 0.5321 |
| Traitorous 2 | 3 | 150 | 0.5321 |
| Underhanded 2 | 3 | 150 | 0.5321 |
| Unfriendly 2 | 3 | 150 | 0.5321 |
| Bright 2 | 3 | 150 | 0.5321 |
| Devious 2 | 3 | 150 | 0.5321 |
| Alluring 2 | 3 | 150 | 0.5321 |
| Beguiling 2 | 3 | 150 | 0.5321 |
| Enticing 2 | 3 | 150 | 0.5321 |
| Fertile 2 | 3 | 150 | 0.5321 |
| Hardy 2 | 3 | 150 | 0.5321 |
| Vigorous 2 | 3 | 150 | 0.5321 |
| Well Endowed 2 | 3 | 150 | 0.5321 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Merchant — Q4 Exceptional — PAID (63 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 4.0211 |
| Charismatic 3 | 4 | 175 | 4.0211 |
| Engaging 3 | 4 | 175 | 4.0211 |
| Engrossing 3 | 4 | 175 | 4.0211 |
| Likeable 3 | 4 | 175 | 4.0211 |
| Persuasive 3 | 4 | 175 | 4.0211 |
| Shrewd 3 | 4 | 175 | 4.0211 |
| Silver-tongued 3 | 4 | 175 | 4.0211 |
| Brilliant 3 | 4 | 175 | 4.0211 |
| Astute 4 | 5 | 100 | 2.2978 |
| Charismatic 4 | 5 | 100 | 2.2978 |
| Engaging 4 | 5 | 100 | 2.2978 |
| Engrossing 4 | 5 | 100 | 2.2978 |
| Shrewd 4 | 5 | 100 | 2.2978 |
| Silver-tongued 4 | 5 | 100 | 2.2978 |
| Affectionate 3 | 4 | 175 | 1.2969 |
| Aggressive 3 | 4 | 175 | 1.2969 |
| Bashful 3 | 4 | 175 | 1.2969 |
| Boorish 3 | 4 | 175 | 1.2969 |
| Corrupt 3 | 4 | 175 | 1.2969 |
| Disingenuous 3 | 4 | 175 | 1.2969 |
| Foul Mouthed 3 | 4 | 175 | 1.2969 |
| Intimidating 3 | 4 | 175 | 1.2969 |
| Lawful 3 | 4 | 175 | 1.2969 |
| Protective 3 | 4 | 175 | 1.2969 |
| Pugilistic 3 | 4 | 175 | 1.2969 |
| Shady 3 | 4 | 175 | 1.2969 |
| Sincere 3 | 4 | 175 | 1.2969 |
| Suave 3 | 4 | 175 | 1.2969 |
| Traitorous 3 | 4 | 175 | 1.2969 |
| Underhanded 3 | 4 | 175 | 1.2969 |
| Unfriendly 3 | 4 | 175 | 1.2969 |
| Bright 3 | 4 | 175 | 1.2969 |
| Devious 3 | 4 | 175 | 1.2969 |
| Alluring 3 | 4 | 175 | 1.2969 |
| Beguiling 3 | 4 | 175 | 1.2969 |
| Enticing 3 | 4 | 175 | 1.2969 |
| Fertile 3 | 4 | 175 | 1.2969 |
| Hardy 3 | 4 | 175 | 1.2969 |
| Vigorous 3 | 4 | 175 | 1.2969 |
| Well Endowed 3 | 4 | 175 | 1.2969 |
| Affectionate 4 | 5 | 100 | 0.7411 |
| Aggressive 4 | 5 | 100 | 0.7411 |
| Bashful 4 | 5 | 100 | 0.7411 |
| Boorish 4 | 5 | 100 | 0.7411 |
| Disingenuous 4 | 5 | 100 | 0.7411 |
| Foul Mouthed 4 | 5 | 100 | 0.7411 |
| Intimidating 4 | 5 | 100 | 0.7411 |
| Lawful 4 | 5 | 100 | 0.7411 |
| Pugilistic 4 | 5 | 100 | 0.7411 |
| Shady 4 | 5 | 100 | 0.7411 |
| Sincere 4 | 5 | 100 | 0.7411 |
| Suave 4 | 5 | 100 | 0.7411 |
| Underhanded 4 | 5 | 100 | 0.7411 |
| Unfriendly 4 | 5 | 100 | 0.7411 |
| Bright 4 | 5 | 100 | 0.7411 |
| Devious 4 | 5 | 100 | 0.7411 |
| Alluring 4 | 5 | 100 | 0.7411 |
| Beguiling 4 | 5 | 100 | 0.7411 |
| Fertile 4 | 5 | 100 | 0.7411 |
| Hardy 4 | 5 | 100 | 0.7411 |
| Vigorous 4 | 5 | 100 | 0.7411 |
| Well Endowed 4 | 5 | 100 | 0.7411 |

### Merchant — Q5 Legendary — FREE (98 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 2.3173 |
| Charismatic 3 | 4 | 175 | 2.3173 |
| Engaging 3 | 4 | 175 | 2.3173 |
| Engrossing 3 | 4 | 175 | 2.3173 |
| Likeable 3 | 4 | 175 | 2.3173 |
| Persuasive 3 | 4 | 175 | 2.3173 |
| Shrewd 3 | 4 | 175 | 2.3173 |
| Silver-tongued 3 | 4 | 175 | 2.3173 |
| Brilliant 3 | 4 | 175 | 2.3173 |
| Astute 2 | 3 | 150 | 1.9862 |
| Charismatic 2 | 3 | 150 | 1.9862 |
| Engrossing 2 | 3 | 150 | 1.9862 |
| Likeable 2 | 3 | 150 | 1.9862 |
| Persuasive 2 | 3 | 150 | 1.9862 |
| Shrewd 2 | 3 | 150 | 1.9862 |
| Silver-tongued 2 | 3 | 150 | 1.9862 |
| Brilliant 2 | 3 | 150 | 1.9862 |
| Astute 4 | 5 | 125 | 1.6552 |
| Charismatic 4 | 5 | 125 | 1.6552 |
| Engaging 4 | 5 | 125 | 1.6552 |
| Engrossing 4 | 5 | 125 | 1.6552 |
| Shrewd 4 | 5 | 125 | 1.6552 |
| Silver-tongued 4 | 5 | 125 | 1.6552 |
| Affectionate 3 | 4 | 175 | 1.0772 |
| Intimidating 3 | 4 | 175 | 1.0772 |
| Sincere 3 | 4 | 175 | 1.0772 |
| Suave 3 | 4 | 175 | 1.0772 |
| Traitorous 3 | 4 | 175 | 1.0772 |
| Underhanded 3 | 4 | 175 | 1.0772 |
| Bright 3 | 4 | 175 | 1.0772 |
| Alluring 3 | 4 | 175 | 1.0772 |
| Beguiling 3 | 4 | 175 | 1.0772 |
| Enticing 3 | 4 | 175 | 1.0772 |
| Fertile 3 | 4 | 175 | 1.0772 |
| Hardy 3 | 4 | 175 | 1.0772 |
| Vigorous 3 | 4 | 175 | 1.0772 |
| Well Endowed 3 | 4 | 175 | 1.0772 |
| Affectionate 2 | 3 | 150 | 0.9233 |
| Aggressive 2 | 3 | 150 | 0.9233 |
| Chivalrous 2 | 3 | 150 | 0.9233 |
| Devoted 2 | 3 | 150 | 0.9233 |
| Engaging 2 | 3 | 150 | 0.9233 |
| Intimidating 2 | 3 | 150 | 0.9233 |
| Lawful 2 | 3 | 150 | 0.9233 |
| Sincere 2 | 3 | 150 | 0.9233 |
| Suave 2 | 3 | 150 | 0.9233 |
| Traitorous 2 | 3 | 150 | 0.9233 |
| Underhanded 2 | 3 | 150 | 0.9233 |
| Bright 2 | 3 | 150 | 0.9233 |
| Alluring 2 | 3 | 150 | 0.9233 |
| Beguiling 2 | 3 | 150 | 0.9233 |
| Enticing 2 | 3 | 150 | 0.9233 |
| Fertile 2 | 3 | 150 | 0.9233 |
| Hardy 2 | 3 | 150 | 0.9233 |
| Vigorous 2 | 3 | 150 | 0.9233 |
| Well Endowed 2 | 3 | 150 | 0.9233 |
| Affectionate 4 | 5 | 125 | 0.7694 |
| Intimidating 4 | 5 | 125 | 0.7694 |
| Sincere 4 | 5 | 125 | 0.7694 |
| Suave 4 | 5 | 125 | 0.7694 |
| Underhanded 4 | 5 | 125 | 0.7694 |
| Bright 4 | 5 | 125 | 0.7694 |
| Devious 4 | 5 | 125 | 0.7694 |
| Alluring 4 | 5 | 125 | 0.7694 |
| Beguiling 4 | 5 | 125 | 0.7694 |
| Fertile 4 | 5 | 125 | 0.7694 |
| Hardy 4 | 5 | 125 | 0.7694 |
| Vigorous 4 | 5 | 125 | 0.7694 |
| Well Endowed 4 | 5 | 125 | 0.7694 |
| Astute | 2 | 50 | 0.6621 |
| Engrossing | 2 | 50 | 0.6621 |
| Shrewd | 2 | 50 | 0.6621 |
| Silver-tongued | 2 | 50 | 0.6621 |
| Brilliant | 2 | 50 | 0.6621 |
| Affectionate | 2 | 50 | 0.3078 |
| Aggressive | 2 | 50 | 0.3078 |
| Charismatic | 2 | 50 | 0.3078 |
| Chivalrous | 2 | 50 | 0.3078 |
| Devoted | 2 | 50 | 0.3078 |
| Engaging | 2 | 50 | 0.3078 |
| Greedy | 2 | 50 | 0.3078 |
| Intimidating | 2 | 50 | 0.3078 |
| Lawful | 2 | 50 | 0.3078 |
| Likeable | 2 | 50 | 0.3078 |
| Persuasive | 2 | 50 | 0.3078 |
| Protective | 2 | 50 | 0.3078 |
| Sincere | 2 | 50 | 0.3078 |
| Suave | 2 | 50 | 0.3078 |
| Traitorous | 2 | 50 | 0.3078 |
| Underhanded | 2 | 50 | 0.3078 |
| Bright | 2 | 50 | 0.3078 |
| Alluring | 2 | 50 | 0.3078 |
| Beguiling | 2 | 50 | 0.3078 |
| Enticing | 2 | 50 | 0.3078 |
| Fertile | 2 | 50 | 0.3078 |
| Hardy | 2 | 50 | 0.3078 |
| Vigorous | 2 | 50 | 0.3078 |
| Well Endowed | 2 | 50 | 0.3078 |

### Merchant — Q5 Legendary — PAID (42 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 3.7618 |
| Charismatic 3 | 4 | 175 | 3.7618 |
| Engaging 3 | 4 | 175 | 3.7618 |
| Engrossing 3 | 4 | 175 | 3.7618 |
| Likeable 3 | 4 | 175 | 3.7618 |
| Persuasive 3 | 4 | 175 | 3.7618 |
| Shrewd 3 | 4 | 175 | 3.7618 |
| Silver-tongued 3 | 4 | 175 | 3.7618 |
| Brilliant 3 | 4 | 175 | 3.7618 |
| Astute 4 | 5 | 125 | 2.6870 |
| Charismatic 4 | 5 | 125 | 2.6870 |
| Engaging 4 | 5 | 125 | 2.6870 |
| Engrossing 4 | 5 | 125 | 2.6870 |
| Shrewd 4 | 5 | 125 | 2.6870 |
| Silver-tongued 4 | 5 | 125 | 2.6870 |
| Affectionate 3 | 4 | 175 | 2.1482 |
| Intimidating 3 | 4 | 175 | 2.1482 |
| Sincere 3 | 4 | 175 | 2.1482 |
| Suave 3 | 4 | 175 | 2.1482 |
| Traitorous 3 | 4 | 175 | 2.1482 |
| Underhanded 3 | 4 | 175 | 2.1482 |
| Bright 3 | 4 | 175 | 2.1482 |
| Alluring 3 | 4 | 175 | 2.1482 |
| Beguiling 3 | 4 | 175 | 2.1482 |
| Enticing 3 | 4 | 175 | 2.1482 |
| Fertile 3 | 4 | 175 | 2.1482 |
| Hardy 3 | 4 | 175 | 2.1482 |
| Vigorous 3 | 4 | 175 | 2.1482 |
| Well Endowed 3 | 4 | 175 | 2.1482 |
| Affectionate 4 | 5 | 125 | 1.5344 |
| Intimidating 4 | 5 | 125 | 1.5344 |
| Sincere 4 | 5 | 125 | 1.5344 |
| Suave 4 | 5 | 125 | 1.5344 |
| Underhanded 4 | 5 | 125 | 1.5344 |
| Bright 4 | 5 | 125 | 1.5344 |
| Devious 4 | 5 | 125 | 1.5344 |
| Alluring 4 | 5 | 125 | 1.5344 |
| Beguiling 4 | 5 | 125 | 1.5344 |
| Fertile 4 | 5 | 125 | 1.5344 |
| Hardy 4 | 5 | 125 | 1.5344 |
| Vigorous 4 | 5 | 125 | 1.5344 |
| Well Endowed 4 | 5 | 125 | 1.5344 |

### Merchant — Q6 Mythical — FREE (103 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 200 | 2.3386 |
| Charismatic 3 | 4 | 200 | 2.3386 |
| Engaging 3 | 4 | 200 | 2.3386 |
| Engrossing 3 | 4 | 200 | 2.3386 |
| Likeable 3 | 4 | 200 | 2.3386 |
| Persuasive 3 | 4 | 200 | 2.3386 |
| Shrewd 3 | 4 | 200 | 2.3386 |
| Silver-tongued 3 | 4 | 200 | 2.3386 |
| Brilliant 3 | 4 | 200 | 2.3386 |
| Astute 4 | 5 | 150 | 1.7540 |
| Charismatic 4 | 5 | 150 | 1.7540 |
| Engaging 4 | 5 | 150 | 1.7540 |
| Engrossing 4 | 5 | 150 | 1.7540 |
| Likeable 4 | 5 | 150 | 1.7540 |
| Persuasive 4 | 5 | 150 | 1.7540 |
| Shrewd 4 | 5 | 150 | 1.7540 |
| Silver-tongued 4 | 5 | 150 | 1.7540 |
| Brilliant 4 | 5 | 150 | 1.7540 |
| Astute 2 | 3 | 125 | 1.4616 |
| Charismatic 2 | 3 | 125 | 1.4616 |
| Engrossing 2 | 3 | 125 | 1.4616 |
| Likeable 2 | 3 | 125 | 1.4616 |
| Persuasive 2 | 3 | 125 | 1.4616 |
| Shrewd 2 | 3 | 125 | 1.4616 |
| Silver-tongued 2 | 3 | 125 | 1.4616 |
| Brilliant 2 | 3 | 125 | 1.4616 |
| Affectionate 3 | 4 | 200 | 1.2464 |
| Intimidating 3 | 4 | 200 | 1.2464 |
| Sincere 3 | 4 | 200 | 1.2464 |
| Suave 3 | 4 | 200 | 1.2464 |
| Traitorous 3 | 4 | 200 | 1.2464 |
| Underhanded 3 | 4 | 200 | 1.2464 |
| Bright 3 | 4 | 200 | 1.2464 |
| Alluring 3 | 4 | 200 | 1.2464 |
| Beguiling 3 | 4 | 200 | 1.2464 |
| Enticing 3 | 4 | 200 | 1.2464 |
| Fertile 3 | 4 | 200 | 1.2464 |
| Hardy 3 | 4 | 200 | 1.2464 |
| Vigorous 3 | 4 | 200 | 1.2464 |
| Well Endowed 3 | 4 | 200 | 1.2464 |
| Affectionate 4 | 5 | 150 | 0.9348 |
| Intimidating 4 | 5 | 150 | 0.9348 |
| Sincere 4 | 5 | 150 | 0.9348 |
| Suave 4 | 5 | 150 | 0.9348 |
| Traitorous 4 | 5 | 150 | 0.9348 |
| Underhanded 4 | 5 | 150 | 0.9348 |
| Bright 4 | 5 | 150 | 0.9348 |
| Devious 4 | 5 | 150 | 0.9348 |
| Alluring 4 | 5 | 150 | 0.9348 |
| Beguiling 4 | 5 | 150 | 0.9348 |
| Enticing 4 | 5 | 150 | 0.9348 |
| Fertile 4 | 5 | 150 | 0.9348 |
| Hardy 4 | 5 | 150 | 0.9348 |
| Vigorous 4 | 5 | 150 | 0.9348 |
| Well Endowed 4 | 5 | 150 | 0.9348 |
| Affectionate 2 | 3 | 125 | 0.7790 |
| Aggressive 2 | 3 | 125 | 0.7790 |
| Chivalrous 2 | 3 | 125 | 0.7790 |
| Devoted 2 | 3 | 125 | 0.7790 |
| Engaging 2 | 3 | 125 | 0.7790 |
| Intimidating 2 | 3 | 125 | 0.7790 |
| Lawful 2 | 3 | 125 | 0.7790 |
| Sincere 2 | 3 | 125 | 0.7790 |
| Suave 2 | 3 | 125 | 0.7790 |
| Traitorous 2 | 3 | 125 | 0.7790 |
| Underhanded 2 | 3 | 125 | 0.7790 |
| Bright 2 | 3 | 125 | 0.7790 |
| Alluring 2 | 3 | 125 | 0.7790 |
| Beguiling 2 | 3 | 125 | 0.7790 |
| Enticing 2 | 3 | 125 | 0.7790 |
| Fertile 2 | 3 | 125 | 0.7790 |
| Hardy 2 | 3 | 125 | 0.7790 |
| Vigorous 2 | 3 | 125 | 0.7790 |
| Well Endowed 2 | 3 | 125 | 0.7790 |
| Astute | 2 | 25 | 0.2923 |
| Engrossing | 2 | 25 | 0.2923 |
| Shrewd | 2 | 25 | 0.2923 |
| Silver-tongued | 2 | 25 | 0.2923 |
| Brilliant | 2 | 25 | 0.2923 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Merchant — Q6 Mythical — PAID (47 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 200 | 3.1736 |
| Charismatic 3 | 4 | 200 | 3.1736 |
| Engaging 3 | 4 | 200 | 3.1736 |
| Engrossing 3 | 4 | 200 | 3.1736 |
| Likeable 3 | 4 | 200 | 3.1736 |
| Persuasive 3 | 4 | 200 | 3.1736 |
| Shrewd 3 | 4 | 200 | 3.1736 |
| Silver-tongued 3 | 4 | 200 | 3.1736 |
| Brilliant 3 | 4 | 200 | 3.1736 |
| Astute 4 | 5 | 150 | 2.3802 |
| Charismatic 4 | 5 | 150 | 2.3802 |
| Engaging 4 | 5 | 150 | 2.3802 |
| Engrossing 4 | 5 | 150 | 2.3802 |
| Likeable 4 | 5 | 150 | 2.3802 |
| Persuasive 4 | 5 | 150 | 2.3802 |
| Shrewd 4 | 5 | 150 | 2.3802 |
| Silver-tongued 4 | 5 | 150 | 2.3802 |
| Brilliant 4 | 5 | 150 | 2.3802 |
| Affectionate 3 | 4 | 200 | 1.9808 |
| Intimidating 3 | 4 | 200 | 1.9808 |
| Sincere 3 | 4 | 200 | 1.9808 |
| Suave 3 | 4 | 200 | 1.9808 |
| Traitorous 3 | 4 | 200 | 1.9808 |
| Underhanded 3 | 4 | 200 | 1.9808 |
| Bright 3 | 4 | 200 | 1.9808 |
| Alluring 3 | 4 | 200 | 1.9808 |
| Beguiling 3 | 4 | 200 | 1.9808 |
| Enticing 3 | 4 | 200 | 1.9808 |
| Fertile 3 | 4 | 200 | 1.9808 |
| Hardy 3 | 4 | 200 | 1.9808 |
| Vigorous 3 | 4 | 200 | 1.9808 |
| Well Endowed 3 | 4 | 200 | 1.9808 |
| Affectionate 4 | 5 | 150 | 1.4856 |
| Intimidating 4 | 5 | 150 | 1.4856 |
| Sincere 4 | 5 | 150 | 1.4856 |
| Suave 4 | 5 | 150 | 1.4856 |
| Traitorous 4 | 5 | 150 | 1.4856 |
| Underhanded 4 | 5 | 150 | 1.4856 |
| Bright 4 | 5 | 150 | 1.4856 |
| Devious 4 | 5 | 150 | 1.4856 |
| Alluring 4 | 5 | 150 | 1.4856 |
| Beguiling 4 | 5 | 150 | 1.4856 |
| Enticing 4 | 5 | 150 | 1.4856 |
| Fertile 4 | 5 | 150 | 1.4856 |
| Hardy 4 | 5 | 150 | 1.4856 |
| Vigorous 4 | 5 | 150 | 1.4856 |
| Well Endowed 4 | 5 | 150 | 1.4856 |

## Paladin (`paladin`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 130 | Fanatical 2 (2.41%), Inspiring 2 (2.41%), Staunch 2 (2.41%) | 39 | Devoted 3 (5.76%) |
| 2 Normal | 144 | Fanatical 2 (2.27%), Inspiring 2 (2.27%), Staunch 2 (2.27%) | 54 | Chivalrous 3 (4.54%) |
| 3 Impressive | 143 | Fanatical 2 (2.06%), Inspiring 2 (2.06%), Staunch 2 (2.06%) | 54 | Chivalrous 3 (4.35%) |
| 4 Exceptional | 155 | Chivalrous 3 (1.94%), Devoted 3 (1.94%), Fanatical 3 (1.94%) | 66 | Chivalrous 3 (3.53%) |
| 5 Legendary | 100 | Chivalrous 3 (2.24%), Devoted 3 (2.24%), Fanatical 3 (2.24%) | 45 | Chivalrous 3 (3.24%) |
| 6 Mythical | 102 | Chivalrous 3 (2.47%), Devoted 3 (2.47%), Fanatical 3 (2.47%) | 47 | Chivalrous 3 (3.17%) |

### Paladin — Q1 Runt — FREE (130 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 225 | 2.4059 |
| Inspiring 2 | 3 | 225 | 2.4059 |
| Staunch 2 | 3 | 225 | 2.4059 |
| Cunning 2 | 3 | 225 | 2.4059 |
| Wise 2 | 3 | 225 | 2.4059 |
| Martial 2 | 3 | 225 | 2.4059 |
| Tough 2 | 3 | 225 | 2.4059 |
| Fanatical | 2 | 175 | 1.8713 |
| Foolish | 2 | 175 | 1.8713 |
| Inspiring | 2 | 175 | 1.8713 |
| Nervous | 2 | 175 | 1.8713 |
| Staunch | 2 | 175 | 1.8713 |
| Cunning | 2 | 175 | 1.8713 |
| Irrational | 2 | 175 | 1.8713 |
| Scattered | 2 | 175 | 1.8713 |
| Squeamish | 2 | 175 | 1.8713 |
| Wise | 2 | 175 | 1.8713 |
| Sociophobic | 2 | 175 | 1.8713 |
| Martial | 2 | 175 | 1.8713 |
| Sickly | 2 | 175 | 1.8713 |
| Tough | 2 | 175 | 1.8713 |
| Devoted 3 | 4 | 75 | 0.8020 |
| Fanatical 3 | 4 | 75 | 0.8020 |
| Inspiring 3 | 4 | 75 | 0.8020 |
| Staunch 3 | 4 | 75 | 0.8020 |
| Cunning 3 | 4 | 75 | 0.8020 |
| Wise 3 | 4 | 75 | 0.8020 |
| Martial 3 | 4 | 75 | 0.8020 |
| Tough 3 | 4 | 75 | 0.8020 |
| Affectionate 2 | 3 | 225 | 0.7343 |
| Aggressive 2 | 3 | 225 | 0.7343 |
| Bashful 2 | 3 | 225 | 0.7343 |
| Boorish 2 | 3 | 225 | 0.7343 |
| Chivalrous 2 | 3 | 225 | 0.7343 |
| Corrupt 2 | 3 | 225 | 0.7343 |
| Devoted 2 | 3 | 225 | 0.7343 |
| Disingenuous 2 | 3 | 225 | 0.7343 |
| Engaging 2 | 3 | 225 | 0.7343 |
| Foul Mouthed 2 | 3 | 225 | 0.7343 |
| Intimidating 2 | 3 | 225 | 0.7343 |
| Lawful 2 | 3 | 225 | 0.7343 |
| Protective 2 | 3 | 225 | 0.7343 |
| Pugilistic 2 | 3 | 225 | 0.7343 |
| Shady 2 | 3 | 225 | 0.7343 |
| Sincere 2 | 3 | 225 | 0.7343 |
| Suave 2 | 3 | 225 | 0.7343 |
| Traitorous 2 | 3 | 225 | 0.7343 |
| Underhanded 2 | 3 | 225 | 0.7343 |
| Unfriendly 2 | 3 | 225 | 0.7343 |
| Bright 2 | 3 | 225 | 0.7343 |
| Devious 2 | 3 | 225 | 0.7343 |
| Alluring 2 | 3 | 225 | 0.7343 |
| Beguiling 2 | 3 | 225 | 0.7343 |
| Enticing 2 | 3 | 225 | 0.7343 |
| Fertile 2 | 3 | 225 | 0.7343 |
| Hardy 2 | 3 | 225 | 0.7343 |
| Vigorous 2 | 3 | 225 | 0.7343 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Fanatical 4 | 5 | 25 | 0.2673 |
| Staunch 4 | 5 | 25 | 0.2673 |
| Affectionate 3 | 4 | 75 | 0.2448 |
| Aggressive 3 | 4 | 75 | 0.2448 |
| Bashful 3 | 4 | 75 | 0.2448 |
| Boorish 3 | 4 | 75 | 0.2448 |
| Corrupt 3 | 4 | 75 | 0.2448 |
| Disingenuous 3 | 4 | 75 | 0.2448 |
| Foul Mouthed 3 | 4 | 75 | 0.2448 |
| Lawful 3 | 4 | 75 | 0.2448 |
| Pugilistic 3 | 4 | 75 | 0.2448 |
| Shady 3 | 4 | 75 | 0.2448 |
| Sincere 3 | 4 | 75 | 0.2448 |
| Underhanded 3 | 4 | 75 | 0.2448 |
| Unfriendly 3 | 4 | 75 | 0.2448 |
| Bright 3 | 4 | 75 | 0.2448 |
| Devious 3 | 4 | 75 | 0.2448 |
| Alluring 3 | 4 | 75 | 0.2448 |
| Beguiling 3 | 4 | 75 | 0.2448 |
| Fertile 3 | 4 | 75 | 0.2448 |
| Hardy 3 | 4 | 75 | 0.2448 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Paladin — Q1 Runt — PAID (39 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Devoted 3 | 4 | 75 | 5.7604 |
| Fanatical 3 | 4 | 75 | 5.7604 |
| Inspiring 3 | 4 | 75 | 5.7604 |
| Staunch 3 | 4 | 75 | 5.7604 |
| Cunning 3 | 4 | 75 | 5.7604 |
| Wise 3 | 4 | 75 | 5.7604 |
| Martial 3 | 4 | 75 | 5.7604 |
| Tough 3 | 4 | 75 | 5.7604 |
| Affectionate 3 | 4 | 75 | 2.2422 |
| Aggressive 3 | 4 | 75 | 2.2422 |
| Bashful 3 | 4 | 75 | 2.2422 |
| Boorish 3 | 4 | 75 | 2.2422 |
| Corrupt 3 | 4 | 75 | 2.2422 |
| Disingenuous 3 | 4 | 75 | 2.2422 |
| Foul Mouthed 3 | 4 | 75 | 2.2422 |
| Lawful 3 | 4 | 75 | 2.2422 |
| Pugilistic 3 | 4 | 75 | 2.2422 |
| Shady 3 | 4 | 75 | 2.2422 |
| Sincere 3 | 4 | 75 | 2.2422 |
| Underhanded 3 | 4 | 75 | 2.2422 |
| Unfriendly 3 | 4 | 75 | 2.2422 |
| Bright 3 | 4 | 75 | 2.2422 |
| Devious 3 | 4 | 75 | 2.2422 |
| Alluring 3 | 4 | 75 | 2.2422 |
| Beguiling 3 | 4 | 75 | 2.2422 |
| Fertile 3 | 4 | 75 | 2.2422 |
| Hardy 3 | 4 | 75 | 2.2422 |
| Fanatical 4 | 5 | 25 | 1.9201 |
| Staunch 4 | 5 | 25 | 1.9201 |
| Affectionate 4 | 5 | 25 | 0.7474 |
| Aggressive 4 | 5 | 25 | 0.7474 |
| Bashful 4 | 5 | 25 | 0.7474 |
| Boorish 4 | 5 | 25 | 0.7474 |
| Disingenuous 4 | 5 | 25 | 0.7474 |
| Foul Mouthed 4 | 5 | 25 | 0.7474 |
| Pugilistic 4 | 5 | 25 | 0.7474 |
| Underhanded 4 | 5 | 25 | 0.7474 |
| Unfriendly 4 | 5 | 25 | 0.7474 |
| Alluring 4 | 5 | 25 | 0.7474 |

### Paladin — Q2 Normal — FREE (144 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 200 | 2.2722 |
| Inspiring 2 | 3 | 200 | 2.2722 |
| Staunch 2 | 3 | 200 | 2.2722 |
| Cunning 2 | 3 | 200 | 2.2722 |
| Wise 2 | 3 | 200 | 2.2722 |
| Martial 2 | 3 | 200 | 2.2722 |
| Tough 2 | 3 | 200 | 2.2722 |
| Chivalrous 3 | 4 | 125 | 1.4201 |
| Devoted 3 | 4 | 125 | 1.4201 |
| Fanatical | 2 | 125 | 1.4201 |
| Fanatical 3 | 4 | 125 | 1.4201 |
| Foolish | 2 | 125 | 1.4201 |
| Inspiring | 2 | 125 | 1.4201 |
| Inspiring 3 | 4 | 125 | 1.4201 |
| Nervous | 2 | 125 | 1.4201 |
| Staunch | 2 | 125 | 1.4201 |
| Staunch 3 | 4 | 125 | 1.4201 |
| Cunning | 2 | 125 | 1.4201 |
| Cunning 3 | 4 | 125 | 1.4201 |
| Irrational | 2 | 125 | 1.4201 |
| Scattered | 2 | 125 | 1.4201 |
| Squeamish | 2 | 125 | 1.4201 |
| Wise | 2 | 125 | 1.4201 |
| Wise 3 | 4 | 125 | 1.4201 |
| Martial | 2 | 125 | 1.4201 |
| Martial 3 | 4 | 125 | 1.4201 |
| Sickly | 2 | 125 | 1.4201 |
| Tough | 2 | 125 | 1.4201 |
| Tough 3 | 4 | 125 | 1.4201 |
| Affectionate 2 | 3 | 200 | 0.6793 |
| Aggressive 2 | 3 | 200 | 0.6793 |
| Bashful 2 | 3 | 200 | 0.6793 |
| Boorish 2 | 3 | 200 | 0.6793 |
| Chivalrous 2 | 3 | 200 | 0.6793 |
| Corrupt 2 | 3 | 200 | 0.6793 |
| Devoted 2 | 3 | 200 | 0.6793 |
| Disingenuous 2 | 3 | 200 | 0.6793 |
| Engaging 2 | 3 | 200 | 0.6793 |
| Foul Mouthed 2 | 3 | 200 | 0.6793 |
| Intimidating 2 | 3 | 200 | 0.6793 |
| Lawful 2 | 3 | 200 | 0.6793 |
| Protective 2 | 3 | 200 | 0.6793 |
| Pugilistic 2 | 3 | 200 | 0.6793 |
| Shady 2 | 3 | 200 | 0.6793 |
| Sincere 2 | 3 | 200 | 0.6793 |
| Suave 2 | 3 | 200 | 0.6793 |
| Traitorous 2 | 3 | 200 | 0.6793 |
| Underhanded 2 | 3 | 200 | 0.6793 |
| Unfriendly 2 | 3 | 200 | 0.6793 |
| Bright 2 | 3 | 200 | 0.6793 |
| Devious 2 | 3 | 200 | 0.6793 |
| Alluring 2 | 3 | 200 | 0.6793 |
| Beguiling 2 | 3 | 200 | 0.6793 |
| Enticing 2 | 3 | 200 | 0.6793 |
| Fertile 2 | 3 | 200 | 0.6793 |
| Hardy 2 | 3 | 200 | 0.6793 |
| Vigorous 2 | 3 | 200 | 0.6793 |
| Well Endowed 2 | 3 | 200 | 0.6793 |
| Devoted 4 | 5 | 50 | 0.5681 |
| Fanatical 4 | 5 | 50 | 0.5681 |
| Staunch 4 | 5 | 50 | 0.5681 |
| Cunning 4 | 5 | 50 | 0.5681 |
| Tough 4 | 5 | 50 | 0.5681 |
| Affectionate | 2 | 125 | 0.4245 |
| Affectionate 3 | 4 | 125 | 0.4245 |
| Aggressive | 2 | 125 | 0.4245 |
| Aggressive 3 | 4 | 125 | 0.4245 |
| Bashful | 2 | 125 | 0.4245 |
| Bashful 3 | 4 | 125 | 0.4245 |
| Boorish | 2 | 125 | 0.4245 |
| Boorish 3 | 4 | 125 | 0.4245 |
| Charismatic | 2 | 125 | 0.4245 |
| Chivalrous | 2 | 125 | 0.4245 |
| Corrupt | 2 | 125 | 0.4245 |
| Corrupt 3 | 4 | 125 | 0.4245 |
| Devoted | 2 | 125 | 0.4245 |
| Disingenuous | 2 | 125 | 0.4245 |
| Disingenuous 3 | 4 | 125 | 0.4245 |
| Engaging | 2 | 125 | 0.4245 |
| Foul Mouthed | 2 | 125 | 0.4245 |
| Foul Mouthed 3 | 4 | 125 | 0.4245 |
| Greedy | 2 | 125 | 0.4245 |
| Intimidating | 2 | 125 | 0.4245 |
| Intimidating 3 | 4 | 125 | 0.4245 |
| Lawful | 2 | 125 | 0.4245 |
| Lawful 3 | 4 | 125 | 0.4245 |
| Likeable | 2 | 125 | 0.4245 |
| Melancholic | 2 | 125 | 0.4245 |
| Persuasive | 2 | 125 | 0.4245 |
| Protective | 2 | 125 | 0.4245 |
| Protective 3 | 4 | 125 | 0.4245 |
| Pugilistic | 2 | 125 | 0.4245 |
| Pugilistic 3 | 4 | 125 | 0.4245 |
| Shady | 2 | 125 | 0.4245 |
| Shady 3 | 4 | 125 | 0.4245 |
| Sincere | 2 | 125 | 0.4245 |
| Sincere 3 | 4 | 125 | 0.4245 |
| Suave | 2 | 125 | 0.4245 |
| Suave 3 | 4 | 125 | 0.4245 |
| Traitorous | 2 | 125 | 0.4245 |
| Traitorous 3 | 4 | 125 | 0.4245 |
| Underhanded | 2 | 125 | 0.4245 |
| Underhanded 3 | 4 | 125 | 0.4245 |
| Unfriendly | 2 | 125 | 0.4245 |
| Unfriendly 3 | 4 | 125 | 0.4245 |
| Unreliable | 2 | 125 | 0.4245 |
| Bright | 2 | 125 | 0.4245 |
| Bright 3 | 4 | 125 | 0.4245 |
| Devious | 2 | 125 | 0.4245 |
| Devious 3 | 4 | 125 | 0.4245 |
| Impressionable | 2 | 125 | 0.4245 |
| Naive | 2 | 125 | 0.4245 |
| Genophobic | 2 | 125 | 0.4245 |
| Alluring | 2 | 125 | 0.4245 |
| Alluring 3 | 4 | 125 | 0.4245 |
| Beguiling | 2 | 125 | 0.4245 |
| Beguiling 3 | 4 | 125 | 0.4245 |
| Enticing | 2 | 125 | 0.4245 |
| Fertile | 2 | 125 | 0.4245 |
| Fertile 3 | 4 | 125 | 0.4245 |
| Hardy | 2 | 125 | 0.4245 |
| Hardy 3 | 4 | 125 | 0.4245 |
| Hemophilic | 2 | 125 | 0.4245 |
| Repulsive | 2 | 125 | 0.4245 |
| Unsightly | 2 | 125 | 0.4245 |
| Vigorous | 2 | 125 | 0.4245 |
| Vigorous 3 | 4 | 125 | 0.4245 |
| Well Endowed | 2 | 125 | 0.4245 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Paladin — Q2 Normal — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 125 | 4.5422 |
| Devoted 3 | 4 | 125 | 4.5422 |
| Fanatical 3 | 4 | 125 | 4.5422 |
| Inspiring 3 | 4 | 125 | 4.5422 |
| Staunch 3 | 4 | 125 | 4.5422 |
| Cunning 3 | 4 | 125 | 4.5422 |
| Wise 3 | 4 | 125 | 4.5422 |
| Martial 3 | 4 | 125 | 4.5422 |
| Tough 3 | 4 | 125 | 4.5422 |
| Devoted 4 | 5 | 50 | 1.8169 |
| Fanatical 4 | 5 | 50 | 1.8169 |
| Staunch 4 | 5 | 50 | 1.8169 |
| Cunning 4 | 5 | 50 | 1.8169 |
| Tough 4 | 5 | 50 | 1.8169 |
| Affectionate 3 | 4 | 125 | 1.6459 |
| Aggressive 3 | 4 | 125 | 1.6459 |
| Bashful 3 | 4 | 125 | 1.6459 |
| Boorish 3 | 4 | 125 | 1.6459 |
| Corrupt 3 | 4 | 125 | 1.6459 |
| Disingenuous 3 | 4 | 125 | 1.6459 |
| Foul Mouthed 3 | 4 | 125 | 1.6459 |
| Intimidating 3 | 4 | 125 | 1.6459 |
| Lawful 3 | 4 | 125 | 1.6459 |
| Protective 3 | 4 | 125 | 1.6459 |
| Pugilistic 3 | 4 | 125 | 1.6459 |
| Shady 3 | 4 | 125 | 1.6459 |
| Sincere 3 | 4 | 125 | 1.6459 |
| Suave 3 | 4 | 125 | 1.6459 |
| Traitorous 3 | 4 | 125 | 1.6459 |
| Underhanded 3 | 4 | 125 | 1.6459 |
| Unfriendly 3 | 4 | 125 | 1.6459 |
| Bright 3 | 4 | 125 | 1.6459 |
| Devious 3 | 4 | 125 | 1.6459 |
| Alluring 3 | 4 | 125 | 1.6459 |
| Beguiling 3 | 4 | 125 | 1.6459 |
| Fertile 3 | 4 | 125 | 1.6459 |
| Hardy 3 | 4 | 125 | 1.6459 |
| Vigorous 3 | 4 | 125 | 1.6459 |
| Affectionate 4 | 5 | 50 | 0.6584 |
| Aggressive 4 | 5 | 50 | 0.6584 |
| Bashful 4 | 5 | 50 | 0.6584 |
| Boorish 4 | 5 | 50 | 0.6584 |
| Disingenuous 4 | 5 | 50 | 0.6584 |
| Foul Mouthed 4 | 5 | 50 | 0.6584 |
| Pugilistic 4 | 5 | 50 | 0.6584 |
| Sincere 4 | 5 | 50 | 0.6584 |
| Underhanded 4 | 5 | 50 | 0.6584 |
| Unfriendly 4 | 5 | 50 | 0.6584 |
| Bright 4 | 5 | 50 | 0.6584 |
| Devious 4 | 5 | 50 | 0.6584 |
| Alluring 4 | 5 | 50 | 0.6584 |
| Beguiling 4 | 5 | 50 | 0.6584 |
| Fertile 4 | 5 | 50 | 0.6584 |
| Hardy 4 | 5 | 50 | 0.6584 |

### Paladin — Q3 Impressive — FREE (143 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 175 | 2.0583 |
| Inspiring 2 | 3 | 175 | 2.0583 |
| Staunch 2 | 3 | 175 | 2.0583 |
| Cunning 2 | 3 | 175 | 2.0583 |
| Wise 2 | 3 | 175 | 2.0583 |
| Martial 2 | 3 | 175 | 2.0583 |
| Tough 2 | 3 | 175 | 2.0583 |
| Chivalrous 3 | 4 | 150 | 1.7643 |
| Devoted 3 | 4 | 150 | 1.7643 |
| Fanatical 3 | 4 | 150 | 1.7643 |
| Inspiring 3 | 4 | 150 | 1.7643 |
| Staunch 3 | 4 | 150 | 1.7643 |
| Cunning 3 | 4 | 150 | 1.7643 |
| Wise 3 | 4 | 150 | 1.7643 |
| Martial 3 | 4 | 150 | 1.7643 |
| Tough 3 | 4 | 150 | 1.7643 |
| Fanatical | 2 | 100 | 1.1762 |
| Foolish | 2 | 100 | 1.1762 |
| Inspiring | 2 | 100 | 1.1762 |
| Nervous | 2 | 100 | 1.1762 |
| Staunch | 2 | 100 | 1.1762 |
| Cunning | 2 | 100 | 1.1762 |
| Irrational | 2 | 100 | 1.1762 |
| Scattered | 2 | 100 | 1.1762 |
| Squeamish | 2 | 100 | 1.1762 |
| Wise | 2 | 100 | 1.1762 |
| Martial | 2 | 100 | 1.1762 |
| Sickly | 2 | 100 | 1.1762 |
| Tough | 2 | 100 | 1.1762 |
| Devoted 4 | 5 | 75 | 0.8821 |
| Fanatical 4 | 5 | 75 | 0.8821 |
| Staunch 4 | 5 | 75 | 0.8821 |
| Cunning 4 | 5 | 75 | 0.8821 |
| Tough 4 | 5 | 75 | 0.8821 |
| Affectionate 2 | 3 | 175 | 0.6308 |
| Aggressive 2 | 3 | 175 | 0.6308 |
| Bashful 2 | 3 | 175 | 0.6308 |
| Boorish 2 | 3 | 175 | 0.6308 |
| Chivalrous 2 | 3 | 175 | 0.6308 |
| Corrupt 2 | 3 | 175 | 0.6308 |
| Devoted 2 | 3 | 175 | 0.6308 |
| Disingenuous 2 | 3 | 175 | 0.6308 |
| Engaging 2 | 3 | 175 | 0.6308 |
| Foul Mouthed 2 | 3 | 175 | 0.6308 |
| Intimidating 2 | 3 | 175 | 0.6308 |
| Lawful 2 | 3 | 175 | 0.6308 |
| Protective 2 | 3 | 175 | 0.6308 |
| Pugilistic 2 | 3 | 175 | 0.6308 |
| Shady 2 | 3 | 175 | 0.6308 |
| Sincere 2 | 3 | 175 | 0.6308 |
| Suave 2 | 3 | 175 | 0.6308 |
| Traitorous 2 | 3 | 175 | 0.6308 |
| Underhanded 2 | 3 | 175 | 0.6308 |
| Unfriendly 2 | 3 | 175 | 0.6308 |
| Bright 2 | 3 | 175 | 0.6308 |
| Devious 2 | 3 | 175 | 0.6308 |
| Alluring 2 | 3 | 175 | 0.6308 |
| Beguiling 2 | 3 | 175 | 0.6308 |
| Enticing 2 | 3 | 175 | 0.6308 |
| Fertile 2 | 3 | 175 | 0.6308 |
| Hardy 2 | 3 | 175 | 0.6308 |
| Vigorous 2 | 3 | 175 | 0.6308 |
| Well Endowed 2 | 3 | 175 | 0.6308 |
| Affectionate 3 | 4 | 150 | 0.5407 |
| Aggressive 3 | 4 | 150 | 0.5407 |
| Bashful 3 | 4 | 150 | 0.5407 |
| Boorish 3 | 4 | 150 | 0.5407 |
| Corrupt 3 | 4 | 150 | 0.5407 |
| Disingenuous 3 | 4 | 150 | 0.5407 |
| Foul Mouthed 3 | 4 | 150 | 0.5407 |
| Intimidating 3 | 4 | 150 | 0.5407 |
| Lawful 3 | 4 | 150 | 0.5407 |
| Protective 3 | 4 | 150 | 0.5407 |
| Pugilistic 3 | 4 | 150 | 0.5407 |
| Shady 3 | 4 | 150 | 0.5407 |
| Sincere 3 | 4 | 150 | 0.5407 |
| Suave 3 | 4 | 150 | 0.5407 |
| Traitorous 3 | 4 | 150 | 0.5407 |
| Underhanded 3 | 4 | 150 | 0.5407 |
| Unfriendly 3 | 4 | 150 | 0.5407 |
| Bright 3 | 4 | 150 | 0.5407 |
| Devious 3 | 4 | 150 | 0.5407 |
| Alluring 3 | 4 | 150 | 0.5407 |
| Beguiling 3 | 4 | 150 | 0.5407 |
| Fertile 3 | 4 | 150 | 0.5407 |
| Hardy 3 | 4 | 150 | 0.5407 |
| Vigorous 3 | 4 | 150 | 0.5407 |
| Affectionate | 2 | 100 | 0.3604 |
| Aggressive | 2 | 100 | 0.3604 |
| Bashful | 2 | 100 | 0.3604 |
| Boorish | 2 | 100 | 0.3604 |
| Charismatic | 2 | 100 | 0.3604 |
| Chivalrous | 2 | 100 | 0.3604 |
| Corrupt | 2 | 100 | 0.3604 |
| Devoted | 2 | 100 | 0.3604 |
| Disingenuous | 2 | 100 | 0.3604 |
| Engaging | 2 | 100 | 0.3604 |
| Foul Mouthed | 2 | 100 | 0.3604 |
| Greedy | 2 | 100 | 0.3604 |
| Intimidating | 2 | 100 | 0.3604 |
| Lawful | 2 | 100 | 0.3604 |
| Likeable | 2 | 100 | 0.3604 |
| Melancholic | 2 | 100 | 0.3604 |
| Persuasive | 2 | 100 | 0.3604 |
| Protective | 2 | 100 | 0.3604 |
| Pugilistic | 2 | 100 | 0.3604 |
| Shady | 2 | 100 | 0.3604 |
| Sincere | 2 | 100 | 0.3604 |
| Suave | 2 | 100 | 0.3604 |
| Traitorous | 2 | 100 | 0.3604 |
| Underhanded | 2 | 100 | 0.3604 |
| Unfriendly | 2 | 100 | 0.3604 |
| Unreliable | 2 | 100 | 0.3604 |
| Bright | 2 | 100 | 0.3604 |
| Devious | 2 | 100 | 0.3604 |
| Impressionable | 2 | 100 | 0.3604 |
| Naive | 2 | 100 | 0.3604 |
| Alluring | 2 | 100 | 0.3604 |
| Beguiling | 2 | 100 | 0.3604 |
| Enticing | 2 | 100 | 0.3604 |
| Fertile | 2 | 100 | 0.3604 |
| Hardy | 2 | 100 | 0.3604 |
| Hemophilic | 2 | 100 | 0.3604 |
| Repulsive | 2 | 100 | 0.3604 |
| Unsightly | 2 | 100 | 0.3604 |
| Vigorous | 2 | 100 | 0.3604 |
| Well Endowed | 2 | 100 | 0.3604 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Paladin — Q3 Impressive — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 150 | 4.3453 |
| Devoted 3 | 4 | 150 | 4.3453 |
| Fanatical 3 | 4 | 150 | 4.3453 |
| Inspiring 3 | 4 | 150 | 4.3453 |
| Staunch 3 | 4 | 150 | 4.3453 |
| Cunning 3 | 4 | 150 | 4.3453 |
| Wise 3 | 4 | 150 | 4.3453 |
| Martial 3 | 4 | 150 | 4.3453 |
| Tough 3 | 4 | 150 | 4.3453 |
| Devoted 4 | 5 | 75 | 2.1727 |
| Fanatical 4 | 5 | 75 | 2.1727 |
| Staunch 4 | 5 | 75 | 2.1727 |
| Cunning 4 | 5 | 75 | 2.1727 |
| Tough 4 | 5 | 75 | 2.1727 |
| Affectionate 3 | 4 | 150 | 1.5634 |
| Aggressive 3 | 4 | 150 | 1.5634 |
| Bashful 3 | 4 | 150 | 1.5634 |
| Boorish 3 | 4 | 150 | 1.5634 |
| Corrupt 3 | 4 | 150 | 1.5634 |
| Disingenuous 3 | 4 | 150 | 1.5634 |
| Foul Mouthed 3 | 4 | 150 | 1.5634 |
| Intimidating 3 | 4 | 150 | 1.5634 |
| Lawful 3 | 4 | 150 | 1.5634 |
| Protective 3 | 4 | 150 | 1.5634 |
| Pugilistic 3 | 4 | 150 | 1.5634 |
| Shady 3 | 4 | 150 | 1.5634 |
| Sincere 3 | 4 | 150 | 1.5634 |
| Suave 3 | 4 | 150 | 1.5634 |
| Traitorous 3 | 4 | 150 | 1.5634 |
| Underhanded 3 | 4 | 150 | 1.5634 |
| Unfriendly 3 | 4 | 150 | 1.5634 |
| Bright 3 | 4 | 150 | 1.5634 |
| Devious 3 | 4 | 150 | 1.5634 |
| Alluring 3 | 4 | 150 | 1.5634 |
| Beguiling 3 | 4 | 150 | 1.5634 |
| Fertile 3 | 4 | 150 | 1.5634 |
| Hardy 3 | 4 | 150 | 1.5634 |
| Vigorous 3 | 4 | 150 | 1.5634 |
| Affectionate 4 | 5 | 75 | 0.7817 |
| Aggressive 4 | 5 | 75 | 0.7817 |
| Bashful 4 | 5 | 75 | 0.7817 |
| Boorish 4 | 5 | 75 | 0.7817 |
| Disingenuous 4 | 5 | 75 | 0.7817 |
| Foul Mouthed 4 | 5 | 75 | 0.7817 |
| Pugilistic 4 | 5 | 75 | 0.7817 |
| Sincere 4 | 5 | 75 | 0.7817 |
| Underhanded 4 | 5 | 75 | 0.7817 |
| Unfriendly 4 | 5 | 75 | 0.7817 |
| Bright 4 | 5 | 75 | 0.7817 |
| Devious 4 | 5 | 75 | 0.7817 |
| Alluring 4 | 5 | 75 | 0.7817 |
| Beguiling 4 | 5 | 75 | 0.7817 |
| Fertile 4 | 5 | 75 | 0.7817 |
| Hardy 4 | 5 | 75 | 0.7817 |

### Paladin — Q4 Exceptional — FREE (155 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 1.9440 |
| Devoted 3 | 4 | 175 | 1.9440 |
| Fanatical 3 | 4 | 175 | 1.9440 |
| Inspiring 3 | 4 | 175 | 1.9440 |
| Staunch 3 | 4 | 175 | 1.9440 |
| Cunning 3 | 4 | 175 | 1.9440 |
| Wise 3 | 4 | 175 | 1.9440 |
| Martial 3 | 4 | 175 | 1.9440 |
| Tough 3 | 4 | 175 | 1.9440 |
| Fanatical 2 | 3 | 150 | 1.6663 |
| Inspiring 2 | 3 | 150 | 1.6663 |
| Staunch 2 | 3 | 150 | 1.6663 |
| Cunning 2 | 3 | 150 | 1.6663 |
| Wise 2 | 3 | 150 | 1.6663 |
| Martial 2 | 3 | 150 | 1.6663 |
| Tough 2 | 3 | 150 | 1.6663 |
| Chivalrous 4 | 5 | 100 | 1.1109 |
| Devoted 4 | 5 | 100 | 1.1109 |
| Fanatical 4 | 5 | 100 | 1.1109 |
| Inspiring 4 | 5 | 100 | 1.1109 |
| Staunch 4 | 5 | 100 | 1.1109 |
| Cunning 4 | 5 | 100 | 1.1109 |
| Wise 4 | 5 | 100 | 1.1109 |
| Martial 4 | 5 | 100 | 1.1109 |
| Tough 4 | 5 | 100 | 1.1109 |
| Fanatical | 2 | 75 | 0.8331 |
| Foolish | 2 | 75 | 0.8331 |
| Inspiring | 2 | 75 | 0.8331 |
| Nervous | 2 | 75 | 0.8331 |
| Staunch | 2 | 75 | 0.8331 |
| Cunning | 2 | 75 | 0.8331 |
| Irrational | 2 | 75 | 0.8331 |
| Scattered | 2 | 75 | 0.8331 |
| Squeamish | 2 | 75 | 0.8331 |
| Wise | 2 | 75 | 0.8331 |
| Martial | 2 | 75 | 0.8331 |
| Sickly | 2 | 75 | 0.8331 |
| Tough | 2 | 75 | 0.8331 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5320 |
| Aggressive 2 | 3 | 150 | 0.5320 |
| Bashful 2 | 3 | 150 | 0.5320 |
| Boorish 2 | 3 | 150 | 0.5320 |
| Chivalrous 2 | 3 | 150 | 0.5320 |
| Corrupt 2 | 3 | 150 | 0.5320 |
| Devoted 2 | 3 | 150 | 0.5320 |
| Disingenuous 2 | 3 | 150 | 0.5320 |
| Engaging 2 | 3 | 150 | 0.5320 |
| Foul Mouthed 2 | 3 | 150 | 0.5320 |
| Intimidating 2 | 3 | 150 | 0.5320 |
| Lawful 2 | 3 | 150 | 0.5320 |
| Protective 2 | 3 | 150 | 0.5320 |
| Pugilistic 2 | 3 | 150 | 0.5320 |
| Shady 2 | 3 | 150 | 0.5320 |
| Sincere 2 | 3 | 150 | 0.5320 |
| Suave 2 | 3 | 150 | 0.5320 |
| Traitorous 2 | 3 | 150 | 0.5320 |
| Underhanded 2 | 3 | 150 | 0.5320 |
| Unfriendly 2 | 3 | 150 | 0.5320 |
| Bright 2 | 3 | 150 | 0.5320 |
| Devious 2 | 3 | 150 | 0.5320 |
| Alluring 2 | 3 | 150 | 0.5320 |
| Beguiling 2 | 3 | 150 | 0.5320 |
| Enticing 2 | 3 | 150 | 0.5320 |
| Fertile 2 | 3 | 150 | 0.5320 |
| Hardy 2 | 3 | 150 | 0.5320 |
| Vigorous 2 | 3 | 150 | 0.5320 |
| Well Endowed 2 | 3 | 150 | 0.5320 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Paladin — Q4 Exceptional — PAID (66 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.5339 |
| Devoted 3 | 4 | 175 | 3.5339 |
| Fanatical 3 | 4 | 175 | 3.5339 |
| Inspiring 3 | 4 | 175 | 3.5339 |
| Staunch 3 | 4 | 175 | 3.5339 |
| Cunning 3 | 4 | 175 | 3.5339 |
| Wise 3 | 4 | 175 | 3.5339 |
| Martial 3 | 4 | 175 | 3.5339 |
| Tough 3 | 4 | 175 | 3.5339 |
| Chivalrous 4 | 5 | 100 | 2.0194 |
| Devoted 4 | 5 | 100 | 2.0194 |
| Fanatical 4 | 5 | 100 | 2.0194 |
| Inspiring 4 | 5 | 100 | 2.0194 |
| Staunch 4 | 5 | 100 | 2.0194 |
| Cunning 4 | 5 | 100 | 2.0194 |
| Wise 4 | 5 | 100 | 2.0194 |
| Martial 4 | 5 | 100 | 2.0194 |
| Tough 4 | 5 | 100 | 2.0194 |
| Affectionate 3 | 4 | 175 | 1.2968 |
| Aggressive 3 | 4 | 175 | 1.2968 |
| Bashful 3 | 4 | 175 | 1.2968 |
| Boorish 3 | 4 | 175 | 1.2968 |
| Corrupt 3 | 4 | 175 | 1.2968 |
| Disingenuous 3 | 4 | 175 | 1.2968 |
| Foul Mouthed 3 | 4 | 175 | 1.2968 |
| Intimidating 3 | 4 | 175 | 1.2968 |
| Lawful 3 | 4 | 175 | 1.2968 |
| Protective 3 | 4 | 175 | 1.2968 |
| Pugilistic 3 | 4 | 175 | 1.2968 |
| Shady 3 | 4 | 175 | 1.2968 |
| Sincere 3 | 4 | 175 | 1.2968 |
| Suave 3 | 4 | 175 | 1.2968 |
| Traitorous 3 | 4 | 175 | 1.2968 |
| Underhanded 3 | 4 | 175 | 1.2968 |
| Unfriendly 3 | 4 | 175 | 1.2968 |
| Bright 3 | 4 | 175 | 1.2968 |
| Devious 3 | 4 | 175 | 1.2968 |
| Alluring 3 | 4 | 175 | 1.2968 |
| Beguiling 3 | 4 | 175 | 1.2968 |
| Enticing 3 | 4 | 175 | 1.2968 |
| Fertile 3 | 4 | 175 | 1.2968 |
| Hardy 3 | 4 | 175 | 1.2968 |
| Vigorous 3 | 4 | 175 | 1.2968 |
| Well Endowed 3 | 4 | 175 | 1.2968 |
| Affectionate 4 | 5 | 100 | 0.7410 |
| Aggressive 4 | 5 | 100 | 0.7410 |
| Bashful 4 | 5 | 100 | 0.7410 |
| Boorish 4 | 5 | 100 | 0.7410 |
| Disingenuous 4 | 5 | 100 | 0.7410 |
| Foul Mouthed 4 | 5 | 100 | 0.7410 |
| Intimidating 4 | 5 | 100 | 0.7410 |
| Lawful 4 | 5 | 100 | 0.7410 |
| Pugilistic 4 | 5 | 100 | 0.7410 |
| Shady 4 | 5 | 100 | 0.7410 |
| Sincere 4 | 5 | 100 | 0.7410 |
| Suave 4 | 5 | 100 | 0.7410 |
| Underhanded 4 | 5 | 100 | 0.7410 |
| Unfriendly 4 | 5 | 100 | 0.7410 |
| Bright 4 | 5 | 100 | 0.7410 |
| Devious 4 | 5 | 100 | 0.7410 |
| Alluring 4 | 5 | 100 | 0.7410 |
| Beguiling 4 | 5 | 100 | 0.7410 |
| Fertile 4 | 5 | 100 | 0.7410 |
| Hardy 4 | 5 | 100 | 0.7410 |
| Vigorous 4 | 5 | 100 | 0.7410 |
| Well Endowed 4 | 5 | 100 | 0.7410 |

### Paladin — Q5 Legendary — FREE (100 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 2.2430 |
| Devoted 3 | 4 | 175 | 2.2430 |
| Fanatical 3 | 4 | 175 | 2.2430 |
| Inspiring 3 | 4 | 175 | 2.2430 |
| Staunch 3 | 4 | 175 | 2.2430 |
| Cunning 3 | 4 | 175 | 2.2430 |
| Wise 3 | 4 | 175 | 2.2430 |
| Martial 3 | 4 | 175 | 2.2430 |
| Tough 3 | 4 | 175 | 2.2430 |
| Inspiring 2 | 3 | 150 | 1.9226 |
| Staunch 2 | 3 | 150 | 1.9226 |
| Cunning 2 | 3 | 150 | 1.9226 |
| Wise 2 | 3 | 150 | 1.9226 |
| Martial 2 | 3 | 150 | 1.9226 |
| Tough 2 | 3 | 150 | 1.9226 |
| Chivalrous 4 | 5 | 125 | 1.6022 |
| Devoted 4 | 5 | 125 | 1.6022 |
| Fanatical 4 | 5 | 125 | 1.6022 |
| Inspiring 4 | 5 | 125 | 1.6022 |
| Staunch 4 | 5 | 125 | 1.6022 |
| Cunning 4 | 5 | 125 | 1.6022 |
| Wise 4 | 5 | 125 | 1.6022 |
| Martial 4 | 5 | 125 | 1.6022 |
| Tough 4 | 5 | 125 | 1.6022 |
| Affectionate 3 | 4 | 175 | 1.0772 |
| Intimidating 3 | 4 | 175 | 1.0772 |
| Sincere 3 | 4 | 175 | 1.0772 |
| Suave 3 | 4 | 175 | 1.0772 |
| Traitorous 3 | 4 | 175 | 1.0772 |
| Underhanded 3 | 4 | 175 | 1.0772 |
| Bright 3 | 4 | 175 | 1.0772 |
| Alluring 3 | 4 | 175 | 1.0772 |
| Beguiling 3 | 4 | 175 | 1.0772 |
| Enticing 3 | 4 | 175 | 1.0772 |
| Fertile 3 | 4 | 175 | 1.0772 |
| Hardy 3 | 4 | 175 | 1.0772 |
| Vigorous 3 | 4 | 175 | 1.0772 |
| Well Endowed 3 | 4 | 175 | 1.0772 |
| Affectionate 2 | 3 | 150 | 0.9233 |
| Aggressive 2 | 3 | 150 | 0.9233 |
| Chivalrous 2 | 3 | 150 | 0.9233 |
| Devoted 2 | 3 | 150 | 0.9233 |
| Engaging 2 | 3 | 150 | 0.9233 |
| Intimidating 2 | 3 | 150 | 0.9233 |
| Lawful 2 | 3 | 150 | 0.9233 |
| Sincere 2 | 3 | 150 | 0.9233 |
| Suave 2 | 3 | 150 | 0.9233 |
| Traitorous 2 | 3 | 150 | 0.9233 |
| Underhanded 2 | 3 | 150 | 0.9233 |
| Bright 2 | 3 | 150 | 0.9233 |
| Alluring 2 | 3 | 150 | 0.9233 |
| Beguiling 2 | 3 | 150 | 0.9233 |
| Enticing 2 | 3 | 150 | 0.9233 |
| Fertile 2 | 3 | 150 | 0.9233 |
| Hardy 2 | 3 | 150 | 0.9233 |
| Vigorous 2 | 3 | 150 | 0.9233 |
| Well Endowed 2 | 3 | 150 | 0.9233 |
| Affectionate 4 | 5 | 125 | 0.7694 |
| Intimidating 4 | 5 | 125 | 0.7694 |
| Sincere 4 | 5 | 125 | 0.7694 |
| Suave 4 | 5 | 125 | 0.7694 |
| Underhanded 4 | 5 | 125 | 0.7694 |
| Bright 4 | 5 | 125 | 0.7694 |
| Devious 4 | 5 | 125 | 0.7694 |
| Alluring 4 | 5 | 125 | 0.7694 |
| Beguiling 4 | 5 | 125 | 0.7694 |
| Fertile 4 | 5 | 125 | 0.7694 |
| Hardy 4 | 5 | 125 | 0.7694 |
| Vigorous 4 | 5 | 125 | 0.7694 |
| Well Endowed 4 | 5 | 125 | 0.7694 |
| Inspiring | 2 | 50 | 0.6409 |
| Staunch | 2 | 50 | 0.6409 |
| Cunning | 2 | 50 | 0.6409 |
| Wise | 2 | 50 | 0.6409 |
| Martial | 2 | 50 | 0.6409 |
| Tough | 2 | 50 | 0.6409 |
| Affectionate | 2 | 50 | 0.3078 |
| Aggressive | 2 | 50 | 0.3078 |
| Charismatic | 2 | 50 | 0.3078 |
| Chivalrous | 2 | 50 | 0.3078 |
| Devoted | 2 | 50 | 0.3078 |
| Engaging | 2 | 50 | 0.3078 |
| Greedy | 2 | 50 | 0.3078 |
| Intimidating | 2 | 50 | 0.3078 |
| Lawful | 2 | 50 | 0.3078 |
| Likeable | 2 | 50 | 0.3078 |
| Persuasive | 2 | 50 | 0.3078 |
| Protective | 2 | 50 | 0.3078 |
| Sincere | 2 | 50 | 0.3078 |
| Suave | 2 | 50 | 0.3078 |
| Traitorous | 2 | 50 | 0.3078 |
| Underhanded | 2 | 50 | 0.3078 |
| Bright | 2 | 50 | 0.3078 |
| Alluring | 2 | 50 | 0.3078 |
| Beguiling | 2 | 50 | 0.3078 |
| Enticing | 2 | 50 | 0.3078 |
| Fertile | 2 | 50 | 0.3078 |
| Hardy | 2 | 50 | 0.3078 |
| Vigorous | 2 | 50 | 0.3078 |
| Well Endowed | 2 | 50 | 0.3078 |

### Paladin — Q5 Legendary — PAID (45 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.2395 |
| Devoted 3 | 4 | 175 | 3.2395 |
| Fanatical 3 | 4 | 175 | 3.2395 |
| Inspiring 3 | 4 | 175 | 3.2395 |
| Staunch 3 | 4 | 175 | 3.2395 |
| Cunning 3 | 4 | 175 | 3.2395 |
| Wise 3 | 4 | 175 | 3.2395 |
| Martial 3 | 4 | 175 | 3.2395 |
| Tough 3 | 4 | 175 | 3.2395 |
| Chivalrous 4 | 5 | 125 | 2.3140 |
| Devoted 4 | 5 | 125 | 2.3140 |
| Fanatical 4 | 5 | 125 | 2.3140 |
| Inspiring 4 | 5 | 125 | 2.3140 |
| Staunch 4 | 5 | 125 | 2.3140 |
| Cunning 4 | 5 | 125 | 2.3140 |
| Wise 4 | 5 | 125 | 2.3140 |
| Martial 4 | 5 | 125 | 2.3140 |
| Tough 4 | 5 | 125 | 2.3140 |
| Affectionate 3 | 4 | 175 | 2.1480 |
| Intimidating 3 | 4 | 175 | 2.1480 |
| Sincere 3 | 4 | 175 | 2.1480 |
| Suave 3 | 4 | 175 | 2.1480 |
| Traitorous 3 | 4 | 175 | 2.1480 |
| Underhanded 3 | 4 | 175 | 2.1480 |
| Bright 3 | 4 | 175 | 2.1480 |
| Alluring 3 | 4 | 175 | 2.1480 |
| Beguiling 3 | 4 | 175 | 2.1480 |
| Enticing 3 | 4 | 175 | 2.1480 |
| Fertile 3 | 4 | 175 | 2.1480 |
| Hardy 3 | 4 | 175 | 2.1480 |
| Vigorous 3 | 4 | 175 | 2.1480 |
| Well Endowed 3 | 4 | 175 | 2.1480 |
| Affectionate 4 | 5 | 125 | 1.5343 |
| Intimidating 4 | 5 | 125 | 1.5343 |
| Sincere 4 | 5 | 125 | 1.5343 |
| Suave 4 | 5 | 125 | 1.5343 |
| Underhanded 4 | 5 | 125 | 1.5343 |
| Bright 4 | 5 | 125 | 1.5343 |
| Devious 4 | 5 | 125 | 1.5343 |
| Alluring 4 | 5 | 125 | 1.5343 |
| Beguiling 4 | 5 | 125 | 1.5343 |
| Fertile 4 | 5 | 125 | 1.5343 |
| Hardy 4 | 5 | 125 | 1.5343 |
| Vigorous 4 | 5 | 125 | 1.5343 |
| Well Endowed 4 | 5 | 125 | 1.5343 |

### Paladin — Q6 Mythical — FREE (102 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 2.4685 |
| Devoted 3 | 4 | 200 | 2.4685 |
| Fanatical 3 | 4 | 200 | 2.4685 |
| Inspiring 3 | 4 | 200 | 2.4685 |
| Staunch 3 | 4 | 200 | 2.4685 |
| Cunning 3 | 4 | 200 | 2.4685 |
| Wise 3 | 4 | 200 | 2.4685 |
| Martial 3 | 4 | 200 | 2.4685 |
| Tough 3 | 4 | 200 | 2.4685 |
| Chivalrous 4 | 5 | 150 | 1.8514 |
| Devoted 4 | 5 | 150 | 1.8514 |
| Fanatical 4 | 5 | 150 | 1.8514 |
| Inspiring 4 | 5 | 150 | 1.8514 |
| Staunch 4 | 5 | 150 | 1.8514 |
| Cunning 4 | 5 | 150 | 1.8514 |
| Wise 4 | 5 | 150 | 1.8514 |
| Martial 4 | 5 | 150 | 1.8514 |
| Tough 4 | 5 | 150 | 1.8514 |
| Inspiring 2 | 3 | 125 | 1.5428 |
| Staunch 2 | 3 | 125 | 1.5428 |
| Cunning 2 | 3 | 125 | 1.5428 |
| Wise 2 | 3 | 125 | 1.5428 |
| Martial 2 | 3 | 125 | 1.5428 |
| Tough 2 | 3 | 125 | 1.5428 |
| Affectionate 3 | 4 | 200 | 1.2464 |
| Intimidating 3 | 4 | 200 | 1.2464 |
| Sincere 3 | 4 | 200 | 1.2464 |
| Suave 3 | 4 | 200 | 1.2464 |
| Traitorous 3 | 4 | 200 | 1.2464 |
| Underhanded 3 | 4 | 200 | 1.2464 |
| Bright 3 | 4 | 200 | 1.2464 |
| Alluring 3 | 4 | 200 | 1.2464 |
| Beguiling 3 | 4 | 200 | 1.2464 |
| Enticing 3 | 4 | 200 | 1.2464 |
| Fertile 3 | 4 | 200 | 1.2464 |
| Hardy 3 | 4 | 200 | 1.2464 |
| Vigorous 3 | 4 | 200 | 1.2464 |
| Well Endowed 3 | 4 | 200 | 1.2464 |
| Affectionate 4 | 5 | 150 | 0.9348 |
| Intimidating 4 | 5 | 150 | 0.9348 |
| Sincere 4 | 5 | 150 | 0.9348 |
| Suave 4 | 5 | 150 | 0.9348 |
| Traitorous 4 | 5 | 150 | 0.9348 |
| Underhanded 4 | 5 | 150 | 0.9348 |
| Bright 4 | 5 | 150 | 0.9348 |
| Devious 4 | 5 | 150 | 0.9348 |
| Alluring 4 | 5 | 150 | 0.9348 |
| Beguiling 4 | 5 | 150 | 0.9348 |
| Enticing 4 | 5 | 150 | 0.9348 |
| Fertile 4 | 5 | 150 | 0.9348 |
| Hardy 4 | 5 | 150 | 0.9348 |
| Vigorous 4 | 5 | 150 | 0.9348 |
| Well Endowed 4 | 5 | 150 | 0.9348 |
| Affectionate 2 | 3 | 125 | 0.7790 |
| Aggressive 2 | 3 | 125 | 0.7790 |
| Chivalrous 2 | 3 | 125 | 0.7790 |
| Devoted 2 | 3 | 125 | 0.7790 |
| Engaging 2 | 3 | 125 | 0.7790 |
| Intimidating 2 | 3 | 125 | 0.7790 |
| Lawful 2 | 3 | 125 | 0.7790 |
| Sincere 2 | 3 | 125 | 0.7790 |
| Suave 2 | 3 | 125 | 0.7790 |
| Traitorous 2 | 3 | 125 | 0.7790 |
| Underhanded 2 | 3 | 125 | 0.7790 |
| Bright 2 | 3 | 125 | 0.7790 |
| Alluring 2 | 3 | 125 | 0.7790 |
| Beguiling 2 | 3 | 125 | 0.7790 |
| Enticing 2 | 3 | 125 | 0.7790 |
| Fertile 2 | 3 | 125 | 0.7790 |
| Hardy 2 | 3 | 125 | 0.7790 |
| Vigorous 2 | 3 | 125 | 0.7790 |
| Well Endowed 2 | 3 | 125 | 0.7790 |
| Inspiring | 2 | 25 | 0.3086 |
| Staunch | 2 | 25 | 0.3086 |
| Cunning | 2 | 25 | 0.3086 |
| Wise | 2 | 25 | 0.3086 |
| Martial | 2 | 25 | 0.3086 |
| Tough | 2 | 25 | 0.3086 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Paladin — Q6 Mythical — PAID (47 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 3.1736 |
| Devoted 3 | 4 | 200 | 3.1736 |
| Fanatical 3 | 4 | 200 | 3.1736 |
| Inspiring 3 | 4 | 200 | 3.1736 |
| Staunch 3 | 4 | 200 | 3.1736 |
| Cunning 3 | 4 | 200 | 3.1736 |
| Wise 3 | 4 | 200 | 3.1736 |
| Martial 3 | 4 | 200 | 3.1736 |
| Tough 3 | 4 | 200 | 3.1736 |
| Chivalrous 4 | 5 | 150 | 2.3802 |
| Devoted 4 | 5 | 150 | 2.3802 |
| Fanatical 4 | 5 | 150 | 2.3802 |
| Inspiring 4 | 5 | 150 | 2.3802 |
| Staunch 4 | 5 | 150 | 2.3802 |
| Cunning 4 | 5 | 150 | 2.3802 |
| Wise 4 | 5 | 150 | 2.3802 |
| Martial 4 | 5 | 150 | 2.3802 |
| Tough 4 | 5 | 150 | 2.3802 |
| Affectionate 3 | 4 | 200 | 1.9808 |
| Intimidating 3 | 4 | 200 | 1.9808 |
| Sincere 3 | 4 | 200 | 1.9808 |
| Suave 3 | 4 | 200 | 1.9808 |
| Traitorous 3 | 4 | 200 | 1.9808 |
| Underhanded 3 | 4 | 200 | 1.9808 |
| Bright 3 | 4 | 200 | 1.9808 |
| Alluring 3 | 4 | 200 | 1.9808 |
| Beguiling 3 | 4 | 200 | 1.9808 |
| Enticing 3 | 4 | 200 | 1.9808 |
| Fertile 3 | 4 | 200 | 1.9808 |
| Hardy 3 | 4 | 200 | 1.9808 |
| Vigorous 3 | 4 | 200 | 1.9808 |
| Well Endowed 3 | 4 | 200 | 1.9808 |
| Affectionate 4 | 5 | 150 | 1.4856 |
| Intimidating 4 | 5 | 150 | 1.4856 |
| Sincere 4 | 5 | 150 | 1.4856 |
| Suave 4 | 5 | 150 | 1.4856 |
| Traitorous 4 | 5 | 150 | 1.4856 |
| Underhanded 4 | 5 | 150 | 1.4856 |
| Bright 4 | 5 | 150 | 1.4856 |
| Devious 4 | 5 | 150 | 1.4856 |
| Alluring 4 | 5 | 150 | 1.4856 |
| Beguiling 4 | 5 | 150 | 1.4856 |
| Enticing 4 | 5 | 150 | 1.4856 |
| Fertile 4 | 5 | 150 | 1.4856 |
| Hardy 4 | 5 | 150 | 1.4856 |
| Vigorous 4 | 5 | 150 | 1.4856 |
| Well Endowed 4 | 5 | 150 | 1.4856 |

## Prospector (`prospector`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 135 | Greedy 2 (1.77%), Exacting 2 (1.77%), Fixated (Bronze) 2 (1.77%) | 35 | Greedy 3 (9.35%) |
| 2 Normal | 158 | Greedy 2 (1.50%), Exacting 2 (1.50%), Fixated (Bronze) 2 (1.50%) | 59 | Greedy 3 (3.12%) |
| 3 Impressive | 157 | Greedy 2 (1.36%), Exacting 2 (1.36%), Fixated (Bronze) 2 (1.36%) | 59 | Greedy 3 (3.03%) |
| 4 Exceptional | 175 | Greedy 3 (1.22%), Exacting 3 (1.22%), Fixated (Bronze) 3 (1.22%) | 77 | Greedy 3 (2.21%) |
| 5 Legendary | 125 | Greedy 3 (1.26%), Exacting 3 (1.26%), Fixated (Bronze) 3 (1.26%) | 55 | Affectionate 3 (2.15%) |
| 6 Mythical | 127 | Greedy 3 (1.43%), Exacting 3 (1.43%), Fixated (Bronze) 3 (1.43%) | 57 | Greedy 3 (2.04%) |

### Prospector — Q1 Runt — FREE (135 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 2 | 3 | 225 | 1.7714 |
| Exacting 2 | 3 | 225 | 1.7714 |
| Fixated (Bronze) 2 | 3 | 225 | 1.7714 |
| Fixated (Emerald) 2 | 3 | 225 | 1.7714 |
| Fixated (Iron) 2 | 3 | 225 | 1.7714 |
| Fixated (Mercury) 2 | 3 | 225 | 1.7714 |
| Fixated (Ruby) 2 | 3 | 225 | 1.7714 |
| Fixated (Salt) 2 | 3 | 225 | 1.7714 |
| Fixated (Sapphire) 2 | 3 | 225 | 1.7714 |
| Fixated (Steel) 2 | 3 | 225 | 1.7714 |
| Fixated (Sulfur) 2 | 3 | 225 | 1.7714 |
| Meticulous (Gem) 2 | 3 | 225 | 1.7714 |
| Meticulous (Metal) 2 | 3 | 225 | 1.7714 |
| Meticulous (Mineral) 2 | 3 | 225 | 1.7714 |
| Careless | 2 | 175 | 1.3777 |
| Exacting | 2 | 175 | 1.3777 |
| Fixated (Bronze) | 2 | 175 | 1.3777 |
| Fixated (Emerald) | 2 | 175 | 1.3777 |
| Fixated (Iron) | 2 | 175 | 1.3777 |
| Fixated (Mercury) | 2 | 175 | 1.3777 |
| Fixated (Ruby) | 2 | 175 | 1.3777 |
| Fixated (Salt) | 2 | 175 | 1.3777 |
| Fixated (Sapphire) | 2 | 175 | 1.3777 |
| Fixated (Steel) | 2 | 175 | 1.3777 |
| Fixated (Sulfur) | 2 | 175 | 1.3777 |
| Meticulous (Gem) | 2 | 175 | 1.3777 |
| Meticulous (Metal) | 2 | 175 | 1.3777 |
| Meticulous (Mineral) | 2 | 175 | 1.3777 |
| Acrophobic | 2 | 175 | 1.3777 |
| Claustrophobic | 2 | 175 | 1.3777 |
| Affectionate 2 | 3 | 225 | 0.7342 |
| Aggressive 2 | 3 | 225 | 0.7342 |
| Bashful 2 | 3 | 225 | 0.7342 |
| Boorish 2 | 3 | 225 | 0.7342 |
| Chivalrous 2 | 3 | 225 | 0.7342 |
| Corrupt 2 | 3 | 225 | 0.7342 |
| Devoted 2 | 3 | 225 | 0.7342 |
| Disingenuous 2 | 3 | 225 | 0.7342 |
| Engaging 2 | 3 | 225 | 0.7342 |
| Foul Mouthed 2 | 3 | 225 | 0.7342 |
| Intimidating 2 | 3 | 225 | 0.7342 |
| Lawful 2 | 3 | 225 | 0.7342 |
| Protective 2 | 3 | 225 | 0.7342 |
| Pugilistic 2 | 3 | 225 | 0.7342 |
| Shady 2 | 3 | 225 | 0.7342 |
| Sincere 2 | 3 | 225 | 0.7342 |
| Suave 2 | 3 | 225 | 0.7342 |
| Traitorous 2 | 3 | 225 | 0.7342 |
| Underhanded 2 | 3 | 225 | 0.7342 |
| Unfriendly 2 | 3 | 225 | 0.7342 |
| Bright 2 | 3 | 225 | 0.7342 |
| Devious 2 | 3 | 225 | 0.7342 |
| Alluring 2 | 3 | 225 | 0.7342 |
| Beguiling 2 | 3 | 225 | 0.7342 |
| Enticing 2 | 3 | 225 | 0.7342 |
| Fertile 2 | 3 | 225 | 0.7342 |
| Hardy 2 | 3 | 225 | 0.7342 |
| Vigorous 2 | 3 | 225 | 0.7342 |
| Greedy 3 | 4 | 75 | 0.5905 |
| Exacting 3 | 4 | 75 | 0.5905 |
| Meticulous (Gem) 3 | 4 | 75 | 0.5905 |
| Meticulous (Metal) 3 | 4 | 75 | 0.5905 |
| Meticulous (Mineral) 3 | 4 | 75 | 0.5905 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Affectionate 3 | 4 | 75 | 0.2447 |
| Aggressive 3 | 4 | 75 | 0.2447 |
| Bashful 3 | 4 | 75 | 0.2447 |
| Boorish 3 | 4 | 75 | 0.2447 |
| Corrupt 3 | 4 | 75 | 0.2447 |
| Disingenuous 3 | 4 | 75 | 0.2447 |
| Foul Mouthed 3 | 4 | 75 | 0.2447 |
| Lawful 3 | 4 | 75 | 0.2447 |
| Pugilistic 3 | 4 | 75 | 0.2447 |
| Shady 3 | 4 | 75 | 0.2447 |
| Sincere 3 | 4 | 75 | 0.2447 |
| Underhanded 3 | 4 | 75 | 0.2447 |
| Unfriendly 3 | 4 | 75 | 0.2447 |
| Bright 3 | 4 | 75 | 0.2447 |
| Devious 3 | 4 | 75 | 0.2447 |
| Alluring 3 | 4 | 75 | 0.2447 |
| Beguiling 3 | 4 | 75 | 0.2447 |
| Fertile 3 | 4 | 75 | 0.2447 |
| Hardy 3 | 4 | 75 | 0.2447 |
| Exacting 4 | 5 | 25 | 0.1968 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Prospector — Q1 Runt — PAID (35 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 75 | 9.3516 |
| Exacting 3 | 4 | 75 | 9.3516 |
| Meticulous (Gem) 3 | 4 | 75 | 9.3516 |
| Meticulous (Metal) 3 | 4 | 75 | 9.3516 |
| Meticulous (Mineral) 3 | 4 | 75 | 9.3516 |
| Exacting 4 | 5 | 25 | 3.1172 |
| Affectionate 3 | 4 | 75 | 2.2444 |
| Aggressive 3 | 4 | 75 | 2.2444 |
| Bashful 3 | 4 | 75 | 2.2444 |
| Boorish 3 | 4 | 75 | 2.2444 |
| Corrupt 3 | 4 | 75 | 2.2444 |
| Disingenuous 3 | 4 | 75 | 2.2444 |
| Foul Mouthed 3 | 4 | 75 | 2.2444 |
| Lawful 3 | 4 | 75 | 2.2444 |
| Pugilistic 3 | 4 | 75 | 2.2444 |
| Shady 3 | 4 | 75 | 2.2444 |
| Sincere 3 | 4 | 75 | 2.2444 |
| Underhanded 3 | 4 | 75 | 2.2444 |
| Unfriendly 3 | 4 | 75 | 2.2444 |
| Bright 3 | 4 | 75 | 2.2444 |
| Devious 3 | 4 | 75 | 2.2444 |
| Alluring 3 | 4 | 75 | 2.2444 |
| Beguiling 3 | 4 | 75 | 2.2444 |
| Fertile 3 | 4 | 75 | 2.2444 |
| Hardy 3 | 4 | 75 | 2.2444 |
| Affectionate 4 | 5 | 25 | 0.7481 |
| Aggressive 4 | 5 | 25 | 0.7481 |
| Bashful 4 | 5 | 25 | 0.7481 |
| Boorish 4 | 5 | 25 | 0.7481 |
| Disingenuous 4 | 5 | 25 | 0.7481 |
| Foul Mouthed 4 | 5 | 25 | 0.7481 |
| Pugilistic 4 | 5 | 25 | 0.7481 |
| Underhanded 4 | 5 | 25 | 0.7481 |
| Unfriendly 4 | 5 | 25 | 0.7481 |
| Alluring 4 | 5 | 25 | 0.7481 |

### Prospector — Q2 Normal — FREE (158 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 2 | 3 | 200 | 1.4979 |
| Exacting 2 | 3 | 200 | 1.4979 |
| Fixated (Bronze) 2 | 3 | 200 | 1.4979 |
| Fixated (Emerald) 2 | 3 | 200 | 1.4979 |
| Fixated (Iron) 2 | 3 | 200 | 1.4979 |
| Fixated (Mercury) 2 | 3 | 200 | 1.4979 |
| Fixated (Ruby) 2 | 3 | 200 | 1.4979 |
| Fixated (Salt) 2 | 3 | 200 | 1.4979 |
| Fixated (Sapphire) 2 | 3 | 200 | 1.4979 |
| Fixated (Steel) 2 | 3 | 200 | 1.4979 |
| Fixated (Sulfur) 2 | 3 | 200 | 1.4979 |
| Meticulous (Gem) 2 | 3 | 200 | 1.4979 |
| Meticulous (Metal) 2 | 3 | 200 | 1.4979 |
| Meticulous (Mineral) 2 | 3 | 200 | 1.4979 |
| Careless | 2 | 125 | 0.9362 |
| Greedy 3 | 4 | 125 | 0.9362 |
| Exacting | 2 | 125 | 0.9362 |
| Exacting 3 | 4 | 125 | 0.9362 |
| Fixated (Bronze) | 2 | 125 | 0.9362 |
| Fixated (Bronze) 3 | 4 | 125 | 0.9362 |
| Fixated (Emerald) | 2 | 125 | 0.9362 |
| Fixated (Emerald) 3 | 4 | 125 | 0.9362 |
| Fixated (Iron) | 2 | 125 | 0.9362 |
| Fixated (Iron) 3 | 4 | 125 | 0.9362 |
| Fixated (Mercury) | 2 | 125 | 0.9362 |
| Fixated (Mercury) 3 | 4 | 125 | 0.9362 |
| Fixated (Ruby) | 2 | 125 | 0.9362 |
| Fixated (Ruby) 3 | 4 | 125 | 0.9362 |
| Fixated (Salt) | 2 | 125 | 0.9362 |
| Fixated (Salt) 3 | 4 | 125 | 0.9362 |
| Fixated (Sapphire) | 2 | 125 | 0.9362 |
| Fixated (Sapphire) 3 | 4 | 125 | 0.9362 |
| Fixated (Steel) | 2 | 125 | 0.9362 |
| Fixated (Steel) 3 | 4 | 125 | 0.9362 |
| Fixated (Sulfur) | 2 | 125 | 0.9362 |
| Fixated (Sulfur) 3 | 4 | 125 | 0.9362 |
| Meticulous (Gem) | 2 | 125 | 0.9362 |
| Meticulous (Gem) 3 | 4 | 125 | 0.9362 |
| Meticulous (Metal) | 2 | 125 | 0.9362 |
| Meticulous (Metal) 3 | 4 | 125 | 0.9362 |
| Meticulous (Mineral) | 2 | 125 | 0.9362 |
| Meticulous (Mineral) 3 | 4 | 125 | 0.9362 |
| Claustrophobic | 2 | 125 | 0.9362 |
| Affectionate 2 | 3 | 200 | 0.6792 |
| Aggressive 2 | 3 | 200 | 0.6792 |
| Bashful 2 | 3 | 200 | 0.6792 |
| Boorish 2 | 3 | 200 | 0.6792 |
| Chivalrous 2 | 3 | 200 | 0.6792 |
| Corrupt 2 | 3 | 200 | 0.6792 |
| Devoted 2 | 3 | 200 | 0.6792 |
| Disingenuous 2 | 3 | 200 | 0.6792 |
| Engaging 2 | 3 | 200 | 0.6792 |
| Foul Mouthed 2 | 3 | 200 | 0.6792 |
| Intimidating 2 | 3 | 200 | 0.6792 |
| Lawful 2 | 3 | 200 | 0.6792 |
| Protective 2 | 3 | 200 | 0.6792 |
| Pugilistic 2 | 3 | 200 | 0.6792 |
| Shady 2 | 3 | 200 | 0.6792 |
| Sincere 2 | 3 | 200 | 0.6792 |
| Suave 2 | 3 | 200 | 0.6792 |
| Traitorous 2 | 3 | 200 | 0.6792 |
| Underhanded 2 | 3 | 200 | 0.6792 |
| Unfriendly 2 | 3 | 200 | 0.6792 |
| Bright 2 | 3 | 200 | 0.6792 |
| Devious 2 | 3 | 200 | 0.6792 |
| Alluring 2 | 3 | 200 | 0.6792 |
| Beguiling 2 | 3 | 200 | 0.6792 |
| Enticing 2 | 3 | 200 | 0.6792 |
| Fertile 2 | 3 | 200 | 0.6792 |
| Hardy 2 | 3 | 200 | 0.6792 |
| Vigorous 2 | 3 | 200 | 0.6792 |
| Well Endowed 2 | 3 | 200 | 0.6792 |
| Affectionate | 2 | 125 | 0.4245 |
| Affectionate 3 | 4 | 125 | 0.4245 |
| Aggressive | 2 | 125 | 0.4245 |
| Aggressive 3 | 4 | 125 | 0.4245 |
| Bashful | 2 | 125 | 0.4245 |
| Bashful 3 | 4 | 125 | 0.4245 |
| Boorish | 2 | 125 | 0.4245 |
| Boorish 3 | 4 | 125 | 0.4245 |
| Charismatic | 2 | 125 | 0.4245 |
| Chivalrous | 2 | 125 | 0.4245 |
| Corrupt | 2 | 125 | 0.4245 |
| Corrupt 3 | 4 | 125 | 0.4245 |
| Devoted | 2 | 125 | 0.4245 |
| Disingenuous | 2 | 125 | 0.4245 |
| Disingenuous 3 | 4 | 125 | 0.4245 |
| Engaging | 2 | 125 | 0.4245 |
| Foul Mouthed | 2 | 125 | 0.4245 |
| Foul Mouthed 3 | 4 | 125 | 0.4245 |
| Greedy | 2 | 125 | 0.4245 |
| Intimidating | 2 | 125 | 0.4245 |
| Intimidating 3 | 4 | 125 | 0.4245 |
| Lawful | 2 | 125 | 0.4245 |
| Lawful 3 | 4 | 125 | 0.4245 |
| Likeable | 2 | 125 | 0.4245 |
| Melancholic | 2 | 125 | 0.4245 |
| Persuasive | 2 | 125 | 0.4245 |
| Protective | 2 | 125 | 0.4245 |
| Protective 3 | 4 | 125 | 0.4245 |
| Pugilistic | 2 | 125 | 0.4245 |
| Pugilistic 3 | 4 | 125 | 0.4245 |
| Shady | 2 | 125 | 0.4245 |
| Shady 3 | 4 | 125 | 0.4245 |
| Sincere | 2 | 125 | 0.4245 |
| Sincere 3 | 4 | 125 | 0.4245 |
| Suave | 2 | 125 | 0.4245 |
| Suave 3 | 4 | 125 | 0.4245 |
| Traitorous | 2 | 125 | 0.4245 |
| Traitorous 3 | 4 | 125 | 0.4245 |
| Underhanded | 2 | 125 | 0.4245 |
| Underhanded 3 | 4 | 125 | 0.4245 |
| Unfriendly | 2 | 125 | 0.4245 |
| Unfriendly 3 | 4 | 125 | 0.4245 |
| Unreliable | 2 | 125 | 0.4245 |
| Bright | 2 | 125 | 0.4245 |
| Bright 3 | 4 | 125 | 0.4245 |
| Devious | 2 | 125 | 0.4245 |
| Devious 3 | 4 | 125 | 0.4245 |
| Impressionable | 2 | 125 | 0.4245 |
| Naive | 2 | 125 | 0.4245 |
| Genophobic | 2 | 125 | 0.4245 |
| Alluring | 2 | 125 | 0.4245 |
| Alluring 3 | 4 | 125 | 0.4245 |
| Beguiling | 2 | 125 | 0.4245 |
| Beguiling 3 | 4 | 125 | 0.4245 |
| Enticing | 2 | 125 | 0.4245 |
| Fertile | 2 | 125 | 0.4245 |
| Fertile 3 | 4 | 125 | 0.4245 |
| Hardy | 2 | 125 | 0.4245 |
| Hardy 3 | 4 | 125 | 0.4245 |
| Hemophilic | 2 | 125 | 0.4245 |
| Repulsive | 2 | 125 | 0.4245 |
| Unsightly | 2 | 125 | 0.4245 |
| Vigorous | 2 | 125 | 0.4245 |
| Vigorous 3 | 4 | 125 | 0.4245 |
| Well Endowed | 2 | 125 | 0.4245 |
| Corrupt 4 | 5 | 50 | 0.3745 |
| Exacting 4 | 5 | 50 | 0.3745 |
| Meticulous (Gem) 4 | 5 | 50 | 0.3745 |
| Meticulous (Metal) 4 | 5 | 50 | 0.3745 |
| Meticulous (Mineral) 4 | 5 | 50 | 0.3745 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Prospector — Q2 Normal — PAID (59 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 125 | 3.1234 |
| Exacting 3 | 4 | 125 | 3.1234 |
| Fixated (Bronze) 3 | 4 | 125 | 3.1234 |
| Fixated (Emerald) 3 | 4 | 125 | 3.1234 |
| Fixated (Iron) 3 | 4 | 125 | 3.1234 |
| Fixated (Mercury) 3 | 4 | 125 | 3.1234 |
| Fixated (Ruby) 3 | 4 | 125 | 3.1234 |
| Fixated (Salt) 3 | 4 | 125 | 3.1234 |
| Fixated (Sapphire) 3 | 4 | 125 | 3.1234 |
| Fixated (Steel) 3 | 4 | 125 | 3.1234 |
| Fixated (Sulfur) 3 | 4 | 125 | 3.1234 |
| Meticulous (Gem) 3 | 4 | 125 | 3.1234 |
| Meticulous (Metal) 3 | 4 | 125 | 3.1234 |
| Meticulous (Mineral) 3 | 4 | 125 | 3.1234 |
| Affectionate 3 | 4 | 125 | 1.6456 |
| Aggressive 3 | 4 | 125 | 1.6456 |
| Bashful 3 | 4 | 125 | 1.6456 |
| Boorish 3 | 4 | 125 | 1.6456 |
| Corrupt 3 | 4 | 125 | 1.6456 |
| Disingenuous 3 | 4 | 125 | 1.6456 |
| Foul Mouthed 3 | 4 | 125 | 1.6456 |
| Intimidating 3 | 4 | 125 | 1.6456 |
| Lawful 3 | 4 | 125 | 1.6456 |
| Protective 3 | 4 | 125 | 1.6456 |
| Pugilistic 3 | 4 | 125 | 1.6456 |
| Shady 3 | 4 | 125 | 1.6456 |
| Sincere 3 | 4 | 125 | 1.6456 |
| Suave 3 | 4 | 125 | 1.6456 |
| Traitorous 3 | 4 | 125 | 1.6456 |
| Underhanded 3 | 4 | 125 | 1.6456 |
| Unfriendly 3 | 4 | 125 | 1.6456 |
| Bright 3 | 4 | 125 | 1.6456 |
| Devious 3 | 4 | 125 | 1.6456 |
| Alluring 3 | 4 | 125 | 1.6456 |
| Beguiling 3 | 4 | 125 | 1.6456 |
| Fertile 3 | 4 | 125 | 1.6456 |
| Hardy 3 | 4 | 125 | 1.6456 |
| Vigorous 3 | 4 | 125 | 1.6456 |
| Corrupt 4 | 5 | 50 | 1.2494 |
| Exacting 4 | 5 | 50 | 1.2494 |
| Meticulous (Gem) 4 | 5 | 50 | 1.2494 |
| Meticulous (Metal) 4 | 5 | 50 | 1.2494 |
| Meticulous (Mineral) 4 | 5 | 50 | 1.2494 |
| Affectionate 4 | 5 | 50 | 0.6582 |
| Aggressive 4 | 5 | 50 | 0.6582 |
| Bashful 4 | 5 | 50 | 0.6582 |
| Boorish 4 | 5 | 50 | 0.6582 |
| Disingenuous 4 | 5 | 50 | 0.6582 |
| Foul Mouthed 4 | 5 | 50 | 0.6582 |
| Pugilistic 4 | 5 | 50 | 0.6582 |
| Sincere 4 | 5 | 50 | 0.6582 |
| Underhanded 4 | 5 | 50 | 0.6582 |
| Unfriendly 4 | 5 | 50 | 0.6582 |
| Bright 4 | 5 | 50 | 0.6582 |
| Devious 4 | 5 | 50 | 0.6582 |
| Alluring 4 | 5 | 50 | 0.6582 |
| Beguiling 4 | 5 | 50 | 0.6582 |
| Fertile 4 | 5 | 50 | 0.6582 |
| Hardy 4 | 5 | 50 | 0.6582 |

### Prospector — Q3 Impressive — FREE (157 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 2 | 3 | 175 | 1.3617 |
| Exacting 2 | 3 | 175 | 1.3617 |
| Fixated (Bronze) 2 | 3 | 175 | 1.3617 |
| Fixated (Emerald) 2 | 3 | 175 | 1.3617 |
| Fixated (Iron) 2 | 3 | 175 | 1.3617 |
| Fixated (Mercury) 2 | 3 | 175 | 1.3617 |
| Fixated (Ruby) 2 | 3 | 175 | 1.3617 |
| Fixated (Salt) 2 | 3 | 175 | 1.3617 |
| Fixated (Sapphire) 2 | 3 | 175 | 1.3617 |
| Fixated (Steel) 2 | 3 | 175 | 1.3617 |
| Fixated (Sulfur) 2 | 3 | 175 | 1.3617 |
| Meticulous (Gem) 2 | 3 | 175 | 1.3617 |
| Meticulous (Metal) 2 | 3 | 175 | 1.3617 |
| Meticulous (Mineral) 2 | 3 | 175 | 1.3617 |
| Greedy 3 | 4 | 150 | 1.1671 |
| Exacting 3 | 4 | 150 | 1.1671 |
| Fixated (Bronze) 3 | 4 | 150 | 1.1671 |
| Fixated (Emerald) 3 | 4 | 150 | 1.1671 |
| Fixated (Iron) 3 | 4 | 150 | 1.1671 |
| Fixated (Mercury) 3 | 4 | 150 | 1.1671 |
| Fixated (Ruby) 3 | 4 | 150 | 1.1671 |
| Fixated (Salt) 3 | 4 | 150 | 1.1671 |
| Fixated (Sapphire) 3 | 4 | 150 | 1.1671 |
| Fixated (Steel) 3 | 4 | 150 | 1.1671 |
| Fixated (Sulfur) 3 | 4 | 150 | 1.1671 |
| Meticulous (Gem) 3 | 4 | 150 | 1.1671 |
| Meticulous (Metal) 3 | 4 | 150 | 1.1671 |
| Meticulous (Mineral) 3 | 4 | 150 | 1.1671 |
| Careless | 2 | 100 | 0.7781 |
| Exacting | 2 | 100 | 0.7781 |
| Fixated (Bronze) | 2 | 100 | 0.7781 |
| Fixated (Emerald) | 2 | 100 | 0.7781 |
| Fixated (Iron) | 2 | 100 | 0.7781 |
| Fixated (Mercury) | 2 | 100 | 0.7781 |
| Fixated (Ruby) | 2 | 100 | 0.7781 |
| Fixated (Salt) | 2 | 100 | 0.7781 |
| Fixated (Sapphire) | 2 | 100 | 0.7781 |
| Fixated (Steel) | 2 | 100 | 0.7781 |
| Fixated (Sulfur) | 2 | 100 | 0.7781 |
| Meticulous (Gem) | 2 | 100 | 0.7781 |
| Meticulous (Metal) | 2 | 100 | 0.7781 |
| Meticulous (Mineral) | 2 | 100 | 0.7781 |
| Claustrophobic | 2 | 100 | 0.7781 |
| Affectionate 2 | 3 | 175 | 0.6307 |
| Aggressive 2 | 3 | 175 | 0.6307 |
| Bashful 2 | 3 | 175 | 0.6307 |
| Boorish 2 | 3 | 175 | 0.6307 |
| Chivalrous 2 | 3 | 175 | 0.6307 |
| Corrupt 2 | 3 | 175 | 0.6307 |
| Devoted 2 | 3 | 175 | 0.6307 |
| Disingenuous 2 | 3 | 175 | 0.6307 |
| Engaging 2 | 3 | 175 | 0.6307 |
| Foul Mouthed 2 | 3 | 175 | 0.6307 |
| Intimidating 2 | 3 | 175 | 0.6307 |
| Lawful 2 | 3 | 175 | 0.6307 |
| Protective 2 | 3 | 175 | 0.6307 |
| Pugilistic 2 | 3 | 175 | 0.6307 |
| Shady 2 | 3 | 175 | 0.6307 |
| Sincere 2 | 3 | 175 | 0.6307 |
| Suave 2 | 3 | 175 | 0.6307 |
| Traitorous 2 | 3 | 175 | 0.6307 |
| Underhanded 2 | 3 | 175 | 0.6307 |
| Unfriendly 2 | 3 | 175 | 0.6307 |
| Bright 2 | 3 | 175 | 0.6307 |
| Devious 2 | 3 | 175 | 0.6307 |
| Alluring 2 | 3 | 175 | 0.6307 |
| Beguiling 2 | 3 | 175 | 0.6307 |
| Enticing 2 | 3 | 175 | 0.6307 |
| Fertile 2 | 3 | 175 | 0.6307 |
| Hardy 2 | 3 | 175 | 0.6307 |
| Vigorous 2 | 3 | 175 | 0.6307 |
| Well Endowed 2 | 3 | 175 | 0.6307 |
| Corrupt 4 | 5 | 75 | 0.5836 |
| Exacting 4 | 5 | 75 | 0.5836 |
| Meticulous (Gem) 4 | 5 | 75 | 0.5836 |
| Meticulous (Metal) 4 | 5 | 75 | 0.5836 |
| Meticulous (Mineral) 4 | 5 | 75 | 0.5836 |
| Affectionate 3 | 4 | 150 | 0.5406 |
| Aggressive 3 | 4 | 150 | 0.5406 |
| Bashful 3 | 4 | 150 | 0.5406 |
| Boorish 3 | 4 | 150 | 0.5406 |
| Corrupt 3 | 4 | 150 | 0.5406 |
| Disingenuous 3 | 4 | 150 | 0.5406 |
| Foul Mouthed 3 | 4 | 150 | 0.5406 |
| Intimidating 3 | 4 | 150 | 0.5406 |
| Lawful 3 | 4 | 150 | 0.5406 |
| Protective 3 | 4 | 150 | 0.5406 |
| Pugilistic 3 | 4 | 150 | 0.5406 |
| Shady 3 | 4 | 150 | 0.5406 |
| Sincere 3 | 4 | 150 | 0.5406 |
| Suave 3 | 4 | 150 | 0.5406 |
| Traitorous 3 | 4 | 150 | 0.5406 |
| Underhanded 3 | 4 | 150 | 0.5406 |
| Unfriendly 3 | 4 | 150 | 0.5406 |
| Bright 3 | 4 | 150 | 0.5406 |
| Devious 3 | 4 | 150 | 0.5406 |
| Alluring 3 | 4 | 150 | 0.5406 |
| Beguiling 3 | 4 | 150 | 0.5406 |
| Fertile 3 | 4 | 150 | 0.5406 |
| Hardy 3 | 4 | 150 | 0.5406 |
| Vigorous 3 | 4 | 150 | 0.5406 |
| Affectionate | 2 | 100 | 0.3604 |
| Aggressive | 2 | 100 | 0.3604 |
| Bashful | 2 | 100 | 0.3604 |
| Boorish | 2 | 100 | 0.3604 |
| Charismatic | 2 | 100 | 0.3604 |
| Chivalrous | 2 | 100 | 0.3604 |
| Corrupt | 2 | 100 | 0.3604 |
| Devoted | 2 | 100 | 0.3604 |
| Disingenuous | 2 | 100 | 0.3604 |
| Engaging | 2 | 100 | 0.3604 |
| Foul Mouthed | 2 | 100 | 0.3604 |
| Greedy | 2 | 100 | 0.3604 |
| Intimidating | 2 | 100 | 0.3604 |
| Lawful | 2 | 100 | 0.3604 |
| Likeable | 2 | 100 | 0.3604 |
| Melancholic | 2 | 100 | 0.3604 |
| Persuasive | 2 | 100 | 0.3604 |
| Protective | 2 | 100 | 0.3604 |
| Pugilistic | 2 | 100 | 0.3604 |
| Shady | 2 | 100 | 0.3604 |
| Sincere | 2 | 100 | 0.3604 |
| Suave | 2 | 100 | 0.3604 |
| Traitorous | 2 | 100 | 0.3604 |
| Underhanded | 2 | 100 | 0.3604 |
| Unfriendly | 2 | 100 | 0.3604 |
| Unreliable | 2 | 100 | 0.3604 |
| Bright | 2 | 100 | 0.3604 |
| Devious | 2 | 100 | 0.3604 |
| Impressionable | 2 | 100 | 0.3604 |
| Naive | 2 | 100 | 0.3604 |
| Alluring | 2 | 100 | 0.3604 |
| Beguiling | 2 | 100 | 0.3604 |
| Enticing | 2 | 100 | 0.3604 |
| Fertile | 2 | 100 | 0.3604 |
| Hardy | 2 | 100 | 0.3604 |
| Hemophilic | 2 | 100 | 0.3604 |
| Repulsive | 2 | 100 | 0.3604 |
| Unsightly | 2 | 100 | 0.3604 |
| Vigorous | 2 | 100 | 0.3604 |
| Well Endowed | 2 | 100 | 0.3604 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Prospector — Q3 Impressive — PAID (59 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 150 | 3.0291 |
| Exacting 3 | 4 | 150 | 3.0291 |
| Fixated (Bronze) 3 | 4 | 150 | 3.0291 |
| Fixated (Emerald) 3 | 4 | 150 | 3.0291 |
| Fixated (Iron) 3 | 4 | 150 | 3.0291 |
| Fixated (Mercury) 3 | 4 | 150 | 3.0291 |
| Fixated (Ruby) 3 | 4 | 150 | 3.0291 |
| Fixated (Salt) 3 | 4 | 150 | 3.0291 |
| Fixated (Sapphire) 3 | 4 | 150 | 3.0291 |
| Fixated (Steel) 3 | 4 | 150 | 3.0291 |
| Fixated (Sulfur) 3 | 4 | 150 | 3.0291 |
| Meticulous (Gem) 3 | 4 | 150 | 3.0291 |
| Meticulous (Metal) 3 | 4 | 150 | 3.0291 |
| Meticulous (Mineral) 3 | 4 | 150 | 3.0291 |
| Affectionate 3 | 4 | 150 | 1.5631 |
| Aggressive 3 | 4 | 150 | 1.5631 |
| Bashful 3 | 4 | 150 | 1.5631 |
| Boorish 3 | 4 | 150 | 1.5631 |
| Corrupt 3 | 4 | 150 | 1.5631 |
| Disingenuous 3 | 4 | 150 | 1.5631 |
| Foul Mouthed 3 | 4 | 150 | 1.5631 |
| Intimidating 3 | 4 | 150 | 1.5631 |
| Lawful 3 | 4 | 150 | 1.5631 |
| Protective 3 | 4 | 150 | 1.5631 |
| Pugilistic 3 | 4 | 150 | 1.5631 |
| Shady 3 | 4 | 150 | 1.5631 |
| Sincere 3 | 4 | 150 | 1.5631 |
| Suave 3 | 4 | 150 | 1.5631 |
| Traitorous 3 | 4 | 150 | 1.5631 |
| Underhanded 3 | 4 | 150 | 1.5631 |
| Unfriendly 3 | 4 | 150 | 1.5631 |
| Bright 3 | 4 | 150 | 1.5631 |
| Devious 3 | 4 | 150 | 1.5631 |
| Alluring 3 | 4 | 150 | 1.5631 |
| Beguiling 3 | 4 | 150 | 1.5631 |
| Fertile 3 | 4 | 150 | 1.5631 |
| Hardy 3 | 4 | 150 | 1.5631 |
| Vigorous 3 | 4 | 150 | 1.5631 |
| Corrupt 4 | 5 | 75 | 1.5145 |
| Exacting 4 | 5 | 75 | 1.5145 |
| Meticulous (Gem) 4 | 5 | 75 | 1.5145 |
| Meticulous (Metal) 4 | 5 | 75 | 1.5145 |
| Meticulous (Mineral) 4 | 5 | 75 | 1.5145 |
| Affectionate 4 | 5 | 75 | 0.7816 |
| Aggressive 4 | 5 | 75 | 0.7816 |
| Bashful 4 | 5 | 75 | 0.7816 |
| Boorish 4 | 5 | 75 | 0.7816 |
| Disingenuous 4 | 5 | 75 | 0.7816 |
| Foul Mouthed 4 | 5 | 75 | 0.7816 |
| Pugilistic 4 | 5 | 75 | 0.7816 |
| Sincere 4 | 5 | 75 | 0.7816 |
| Underhanded 4 | 5 | 75 | 0.7816 |
| Unfriendly 4 | 5 | 75 | 0.7816 |
| Bright 4 | 5 | 75 | 0.7816 |
| Devious 4 | 5 | 75 | 0.7816 |
| Alluring 4 | 5 | 75 | 0.7816 |
| Beguiling 4 | 5 | 75 | 0.7816 |
| Fertile 4 | 5 | 75 | 0.7816 |
| Hardy 4 | 5 | 75 | 0.7816 |

### Prospector — Q4 Exceptional — FREE (175 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 175 | 1.2193 |
| Exacting 3 | 4 | 175 | 1.2193 |
| Fixated (Bronze) 3 | 4 | 175 | 1.2193 |
| Fixated (Emerald) 3 | 4 | 175 | 1.2193 |
| Fixated (Iron) 3 | 4 | 175 | 1.2193 |
| Fixated (Mercury) 3 | 4 | 175 | 1.2193 |
| Fixated (Ruby) 3 | 4 | 175 | 1.2193 |
| Fixated (Salt) 3 | 4 | 175 | 1.2193 |
| Fixated (Sapphire) 3 | 4 | 175 | 1.2193 |
| Fixated (Steel) 3 | 4 | 175 | 1.2193 |
| Fixated (Sulfur) 3 | 4 | 175 | 1.2193 |
| Meticulous (Gem) 3 | 4 | 175 | 1.2193 |
| Meticulous (Metal) 3 | 4 | 175 | 1.2193 |
| Meticulous (Mineral) 3 | 4 | 175 | 1.2193 |
| Greedy 2 | 3 | 150 | 1.0452 |
| Exacting 2 | 3 | 150 | 1.0452 |
| Fixated (Bronze) 2 | 3 | 150 | 1.0452 |
| Fixated (Emerald) 2 | 3 | 150 | 1.0452 |
| Fixated (Iron) 2 | 3 | 150 | 1.0452 |
| Fixated (Mercury) 2 | 3 | 150 | 1.0452 |
| Fixated (Ruby) 2 | 3 | 150 | 1.0452 |
| Fixated (Salt) 2 | 3 | 150 | 1.0452 |
| Fixated (Sapphire) 2 | 3 | 150 | 1.0452 |
| Fixated (Steel) 2 | 3 | 150 | 1.0452 |
| Fixated (Sulfur) 2 | 3 | 150 | 1.0452 |
| Meticulous (Gem) 2 | 3 | 150 | 1.0452 |
| Meticulous (Metal) 2 | 3 | 150 | 1.0452 |
| Meticulous (Mineral) 2 | 3 | 150 | 1.0452 |
| Corrupt 4 | 5 | 100 | 0.6968 |
| Greedy 4 | 5 | 100 | 0.6968 |
| Exacting 4 | 5 | 100 | 0.6968 |
| Fixated (Bronze) 4 | 5 | 100 | 0.6968 |
| Fixated (Emerald) 4 | 5 | 100 | 0.6968 |
| Fixated (Iron) 4 | 5 | 100 | 0.6968 |
| Fixated (Mercury) 4 | 5 | 100 | 0.6968 |
| Fixated (Ruby) 4 | 5 | 100 | 0.6968 |
| Fixated (Salt) 4 | 5 | 100 | 0.6968 |
| Fixated (Sapphire) 4 | 5 | 100 | 0.6968 |
| Fixated (Steel) 4 | 5 | 100 | 0.6968 |
| Fixated (Sulfur) 4 | 5 | 100 | 0.6968 |
| Meticulous (Gem) 4 | 5 | 100 | 0.6968 |
| Meticulous (Metal) 4 | 5 | 100 | 0.6968 |
| Meticulous (Mineral) 4 | 5 | 100 | 0.6968 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5320 |
| Aggressive 2 | 3 | 150 | 0.5320 |
| Bashful 2 | 3 | 150 | 0.5320 |
| Boorish 2 | 3 | 150 | 0.5320 |
| Chivalrous 2 | 3 | 150 | 0.5320 |
| Corrupt 2 | 3 | 150 | 0.5320 |
| Devoted 2 | 3 | 150 | 0.5320 |
| Disingenuous 2 | 3 | 150 | 0.5320 |
| Engaging 2 | 3 | 150 | 0.5320 |
| Foul Mouthed 2 | 3 | 150 | 0.5320 |
| Intimidating 2 | 3 | 150 | 0.5320 |
| Lawful 2 | 3 | 150 | 0.5320 |
| Protective 2 | 3 | 150 | 0.5320 |
| Pugilistic 2 | 3 | 150 | 0.5320 |
| Shady 2 | 3 | 150 | 0.5320 |
| Sincere 2 | 3 | 150 | 0.5320 |
| Suave 2 | 3 | 150 | 0.5320 |
| Traitorous 2 | 3 | 150 | 0.5320 |
| Underhanded 2 | 3 | 150 | 0.5320 |
| Unfriendly 2 | 3 | 150 | 0.5320 |
| Bright 2 | 3 | 150 | 0.5320 |
| Devious 2 | 3 | 150 | 0.5320 |
| Alluring 2 | 3 | 150 | 0.5320 |
| Beguiling 2 | 3 | 150 | 0.5320 |
| Enticing 2 | 3 | 150 | 0.5320 |
| Fertile 2 | 3 | 150 | 0.5320 |
| Hardy 2 | 3 | 150 | 0.5320 |
| Vigorous 2 | 3 | 150 | 0.5320 |
| Well Endowed 2 | 3 | 150 | 0.5320 |
| Careless | 2 | 75 | 0.5226 |
| Exacting | 2 | 75 | 0.5226 |
| Fixated (Bronze) | 2 | 75 | 0.5226 |
| Fixated (Emerald) | 2 | 75 | 0.5226 |
| Fixated (Iron) | 2 | 75 | 0.5226 |
| Fixated (Mercury) | 2 | 75 | 0.5226 |
| Fixated (Ruby) | 2 | 75 | 0.5226 |
| Fixated (Salt) | 2 | 75 | 0.5226 |
| Fixated (Sapphire) | 2 | 75 | 0.5226 |
| Fixated (Steel) | 2 | 75 | 0.5226 |
| Fixated (Sulfur) | 2 | 75 | 0.5226 |
| Meticulous (Gem) | 2 | 75 | 0.5226 |
| Meticulous (Metal) | 2 | 75 | 0.5226 |
| Meticulous (Mineral) | 2 | 75 | 0.5226 |
| Claustrophobic | 2 | 75 | 0.5226 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Prospector — Q4 Exceptional — PAID (77 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 175 | 2.2146 |
| Exacting 3 | 4 | 175 | 2.2146 |
| Fixated (Bronze) 3 | 4 | 175 | 2.2146 |
| Fixated (Emerald) 3 | 4 | 175 | 2.2146 |
| Fixated (Iron) 3 | 4 | 175 | 2.2146 |
| Fixated (Mercury) 3 | 4 | 175 | 2.2146 |
| Fixated (Ruby) 3 | 4 | 175 | 2.2146 |
| Fixated (Salt) 3 | 4 | 175 | 2.2146 |
| Fixated (Sapphire) 3 | 4 | 175 | 2.2146 |
| Fixated (Steel) 3 | 4 | 175 | 2.2146 |
| Fixated (Sulfur) 3 | 4 | 175 | 2.2146 |
| Meticulous (Gem) 3 | 4 | 175 | 2.2146 |
| Meticulous (Metal) 3 | 4 | 175 | 2.2146 |
| Meticulous (Mineral) 3 | 4 | 175 | 2.2146 |
| Affectionate 3 | 4 | 175 | 1.2966 |
| Aggressive 3 | 4 | 175 | 1.2966 |
| Bashful 3 | 4 | 175 | 1.2966 |
| Boorish 3 | 4 | 175 | 1.2966 |
| Corrupt 3 | 4 | 175 | 1.2966 |
| Disingenuous 3 | 4 | 175 | 1.2966 |
| Foul Mouthed 3 | 4 | 175 | 1.2966 |
| Intimidating 3 | 4 | 175 | 1.2966 |
| Lawful 3 | 4 | 175 | 1.2966 |
| Protective 3 | 4 | 175 | 1.2966 |
| Pugilistic 3 | 4 | 175 | 1.2966 |
| Shady 3 | 4 | 175 | 1.2966 |
| Sincere 3 | 4 | 175 | 1.2966 |
| Suave 3 | 4 | 175 | 1.2966 |
| Traitorous 3 | 4 | 175 | 1.2966 |
| Underhanded 3 | 4 | 175 | 1.2966 |
| Unfriendly 3 | 4 | 175 | 1.2966 |
| Bright 3 | 4 | 175 | 1.2966 |
| Devious 3 | 4 | 175 | 1.2966 |
| Alluring 3 | 4 | 175 | 1.2966 |
| Beguiling 3 | 4 | 175 | 1.2966 |
| Enticing 3 | 4 | 175 | 1.2966 |
| Fertile 3 | 4 | 175 | 1.2966 |
| Hardy 3 | 4 | 175 | 1.2966 |
| Vigorous 3 | 4 | 175 | 1.2966 |
| Well Endowed 3 | 4 | 175 | 1.2966 |
| Corrupt 4 | 5 | 100 | 1.2655 |
| Greedy 4 | 5 | 100 | 1.2655 |
| Exacting 4 | 5 | 100 | 1.2655 |
| Fixated (Bronze) 4 | 5 | 100 | 1.2655 |
| Fixated (Emerald) 4 | 5 | 100 | 1.2655 |
| Fixated (Iron) 4 | 5 | 100 | 1.2655 |
| Fixated (Mercury) 4 | 5 | 100 | 1.2655 |
| Fixated (Ruby) 4 | 5 | 100 | 1.2655 |
| Fixated (Salt) 4 | 5 | 100 | 1.2655 |
| Fixated (Sapphire) 4 | 5 | 100 | 1.2655 |
| Fixated (Steel) 4 | 5 | 100 | 1.2655 |
| Fixated (Sulfur) 4 | 5 | 100 | 1.2655 |
| Meticulous (Gem) 4 | 5 | 100 | 1.2655 |
| Meticulous (Metal) 4 | 5 | 100 | 1.2655 |
| Meticulous (Mineral) 4 | 5 | 100 | 1.2655 |
| Affectionate 4 | 5 | 100 | 0.7409 |
| Aggressive 4 | 5 | 100 | 0.7409 |
| Bashful 4 | 5 | 100 | 0.7409 |
| Boorish 4 | 5 | 100 | 0.7409 |
| Disingenuous 4 | 5 | 100 | 0.7409 |
| Foul Mouthed 4 | 5 | 100 | 0.7409 |
| Intimidating 4 | 5 | 100 | 0.7409 |
| Lawful 4 | 5 | 100 | 0.7409 |
| Pugilistic 4 | 5 | 100 | 0.7409 |
| Shady 4 | 5 | 100 | 0.7409 |
| Sincere 4 | 5 | 100 | 0.7409 |
| Suave 4 | 5 | 100 | 0.7409 |
| Underhanded 4 | 5 | 100 | 0.7409 |
| Unfriendly 4 | 5 | 100 | 0.7409 |
| Bright 4 | 5 | 100 | 0.7409 |
| Devious 4 | 5 | 100 | 0.7409 |
| Alluring 4 | 5 | 100 | 0.7409 |
| Beguiling 4 | 5 | 100 | 0.7409 |
| Fertile 4 | 5 | 100 | 0.7409 |
| Hardy 4 | 5 | 100 | 0.7409 |
| Vigorous 4 | 5 | 100 | 0.7409 |
| Well Endowed 4 | 5 | 100 | 0.7409 |

### Prospector — Q5 Legendary — FREE (125 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 175 | 1.2588 |
| Exacting 3 | 4 | 175 | 1.2588 |
| Fixated (Bronze) 3 | 4 | 175 | 1.2588 |
| Fixated (Emerald) 3 | 4 | 175 | 1.2588 |
| Fixated (Iron) 3 | 4 | 175 | 1.2588 |
| Fixated (Mercury) 3 | 4 | 175 | 1.2588 |
| Fixated (Ruby) 3 | 4 | 175 | 1.2588 |
| Fixated (Salt) 3 | 4 | 175 | 1.2588 |
| Fixated (Sapphire) 3 | 4 | 175 | 1.2588 |
| Fixated (Steel) 3 | 4 | 175 | 1.2588 |
| Fixated (Sulfur) 3 | 4 | 175 | 1.2588 |
| Meticulous (Gem) 3 | 4 | 175 | 1.2588 |
| Meticulous (Metal) 3 | 4 | 175 | 1.2588 |
| Meticulous (Mineral) 3 | 4 | 175 | 1.2588 |
| Greedy 2 | 3 | 150 | 1.0790 |
| Exacting 2 | 3 | 150 | 1.0790 |
| Fixated (Bronze) 2 | 3 | 150 | 1.0790 |
| Fixated (Emerald) 2 | 3 | 150 | 1.0790 |
| Fixated (Iron) 2 | 3 | 150 | 1.0790 |
| Fixated (Mercury) 2 | 3 | 150 | 1.0790 |
| Fixated (Ruby) 2 | 3 | 150 | 1.0790 |
| Fixated (Salt) 2 | 3 | 150 | 1.0790 |
| Fixated (Sapphire) 2 | 3 | 150 | 1.0790 |
| Fixated (Steel) 2 | 3 | 150 | 1.0790 |
| Fixated (Sulfur) 2 | 3 | 150 | 1.0790 |
| Meticulous (Gem) 2 | 3 | 150 | 1.0790 |
| Meticulous (Metal) 2 | 3 | 150 | 1.0790 |
| Meticulous (Mineral) 2 | 3 | 150 | 1.0790 |
| Affectionate 3 | 4 | 175 | 1.0771 |
| Intimidating 3 | 4 | 175 | 1.0771 |
| Sincere 3 | 4 | 175 | 1.0771 |
| Suave 3 | 4 | 175 | 1.0771 |
| Traitorous 3 | 4 | 175 | 1.0771 |
| Underhanded 3 | 4 | 175 | 1.0771 |
| Bright 3 | 4 | 175 | 1.0771 |
| Alluring 3 | 4 | 175 | 1.0771 |
| Beguiling 3 | 4 | 175 | 1.0771 |
| Enticing 3 | 4 | 175 | 1.0771 |
| Fertile 3 | 4 | 175 | 1.0771 |
| Hardy 3 | 4 | 175 | 1.0771 |
| Vigorous 3 | 4 | 175 | 1.0771 |
| Well Endowed 3 | 4 | 175 | 1.0771 |
| Affectionate 2 | 3 | 150 | 0.9232 |
| Aggressive 2 | 3 | 150 | 0.9232 |
| Chivalrous 2 | 3 | 150 | 0.9232 |
| Devoted 2 | 3 | 150 | 0.9232 |
| Engaging 2 | 3 | 150 | 0.9232 |
| Intimidating 2 | 3 | 150 | 0.9232 |
| Lawful 2 | 3 | 150 | 0.9232 |
| Sincere 2 | 3 | 150 | 0.9232 |
| Suave 2 | 3 | 150 | 0.9232 |
| Traitorous 2 | 3 | 150 | 0.9232 |
| Underhanded 2 | 3 | 150 | 0.9232 |
| Bright 2 | 3 | 150 | 0.9232 |
| Alluring 2 | 3 | 150 | 0.9232 |
| Beguiling 2 | 3 | 150 | 0.9232 |
| Enticing 2 | 3 | 150 | 0.9232 |
| Fertile 2 | 3 | 150 | 0.9232 |
| Hardy 2 | 3 | 150 | 0.9232 |
| Vigorous 2 | 3 | 150 | 0.9232 |
| Well Endowed 2 | 3 | 150 | 0.9232 |
| Greedy 4 | 5 | 125 | 0.8992 |
| Exacting 4 | 5 | 125 | 0.8992 |
| Fixated (Bronze) 4 | 5 | 125 | 0.8992 |
| Fixated (Emerald) 4 | 5 | 125 | 0.8992 |
| Fixated (Iron) 4 | 5 | 125 | 0.8992 |
| Fixated (Mercury) 4 | 5 | 125 | 0.8992 |
| Fixated (Ruby) 4 | 5 | 125 | 0.8992 |
| Fixated (Salt) 4 | 5 | 125 | 0.8992 |
| Fixated (Sapphire) 4 | 5 | 125 | 0.8992 |
| Fixated (Steel) 4 | 5 | 125 | 0.8992 |
| Fixated (Sulfur) 4 | 5 | 125 | 0.8992 |
| Meticulous (Gem) 4 | 5 | 125 | 0.8992 |
| Meticulous (Metal) 4 | 5 | 125 | 0.8992 |
| Meticulous (Mineral) 4 | 5 | 125 | 0.8992 |
| Affectionate 4 | 5 | 125 | 0.7693 |
| Intimidating 4 | 5 | 125 | 0.7693 |
| Sincere 4 | 5 | 125 | 0.7693 |
| Suave 4 | 5 | 125 | 0.7693 |
| Underhanded 4 | 5 | 125 | 0.7693 |
| Bright 4 | 5 | 125 | 0.7693 |
| Devious 4 | 5 | 125 | 0.7693 |
| Alluring 4 | 5 | 125 | 0.7693 |
| Beguiling 4 | 5 | 125 | 0.7693 |
| Fertile 4 | 5 | 125 | 0.7693 |
| Hardy 4 | 5 | 125 | 0.7693 |
| Vigorous 4 | 5 | 125 | 0.7693 |
| Well Endowed 4 | 5 | 125 | 0.7693 |
| Exacting | 2 | 50 | 0.3597 |
| Fixated (Bronze) | 2 | 50 | 0.3597 |
| Fixated (Emerald) | 2 | 50 | 0.3597 |
| Fixated (Iron) | 2 | 50 | 0.3597 |
| Fixated (Mercury) | 2 | 50 | 0.3597 |
| Fixated (Ruby) | 2 | 50 | 0.3597 |
| Fixated (Salt) | 2 | 50 | 0.3597 |
| Fixated (Sapphire) | 2 | 50 | 0.3597 |
| Fixated (Steel) | 2 | 50 | 0.3597 |
| Fixated (Sulfur) | 2 | 50 | 0.3597 |
| Meticulous (Gem) | 2 | 50 | 0.3597 |
| Meticulous (Metal) | 2 | 50 | 0.3597 |
| Meticulous (Mineral) | 2 | 50 | 0.3597 |
| Affectionate | 2 | 50 | 0.3077 |
| Aggressive | 2 | 50 | 0.3077 |
| Charismatic | 2 | 50 | 0.3077 |
| Chivalrous | 2 | 50 | 0.3077 |
| Devoted | 2 | 50 | 0.3077 |
| Engaging | 2 | 50 | 0.3077 |
| Greedy | 2 | 50 | 0.3077 |
| Intimidating | 2 | 50 | 0.3077 |
| Lawful | 2 | 50 | 0.3077 |
| Likeable | 2 | 50 | 0.3077 |
| Persuasive | 2 | 50 | 0.3077 |
| Protective | 2 | 50 | 0.3077 |
| Sincere | 2 | 50 | 0.3077 |
| Suave | 2 | 50 | 0.3077 |
| Traitorous | 2 | 50 | 0.3077 |
| Underhanded | 2 | 50 | 0.3077 |
| Bright | 2 | 50 | 0.3077 |
| Alluring | 2 | 50 | 0.3077 |
| Beguiling | 2 | 50 | 0.3077 |
| Enticing | 2 | 50 | 0.3077 |
| Fertile | 2 | 50 | 0.3077 |
| Hardy | 2 | 50 | 0.3077 |
| Vigorous | 2 | 50 | 0.3077 |
| Well Endowed | 2 | 50 | 0.3077 |

### Prospector — Q5 Legendary — PAID (55 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Affectionate 3 | 4 | 175 | 2.1478 |
| Intimidating 3 | 4 | 175 | 2.1478 |
| Sincere 3 | 4 | 175 | 2.1478 |
| Suave 3 | 4 | 175 | 2.1478 |
| Traitorous 3 | 4 | 175 | 2.1478 |
| Underhanded 3 | 4 | 175 | 2.1478 |
| Bright 3 | 4 | 175 | 2.1478 |
| Alluring 3 | 4 | 175 | 2.1478 |
| Beguiling 3 | 4 | 175 | 2.1478 |
| Enticing 3 | 4 | 175 | 2.1478 |
| Fertile 3 | 4 | 175 | 2.1478 |
| Hardy 3 | 4 | 175 | 2.1478 |
| Vigorous 3 | 4 | 175 | 2.1478 |
| Well Endowed 3 | 4 | 175 | 2.1478 |
| Greedy 3 | 4 | 175 | 2.0828 |
| Exacting 3 | 4 | 175 | 2.0828 |
| Fixated (Bronze) 3 | 4 | 175 | 2.0828 |
| Fixated (Emerald) 3 | 4 | 175 | 2.0828 |
| Fixated (Iron) 3 | 4 | 175 | 2.0828 |
| Fixated (Mercury) 3 | 4 | 175 | 2.0828 |
| Fixated (Ruby) 3 | 4 | 175 | 2.0828 |
| Fixated (Salt) 3 | 4 | 175 | 2.0828 |
| Fixated (Sapphire) 3 | 4 | 175 | 2.0828 |
| Fixated (Steel) 3 | 4 | 175 | 2.0828 |
| Fixated (Sulfur) 3 | 4 | 175 | 2.0828 |
| Meticulous (Gem) 3 | 4 | 175 | 2.0828 |
| Meticulous (Metal) 3 | 4 | 175 | 2.0828 |
| Meticulous (Mineral) 3 | 4 | 175 | 2.0828 |
| Affectionate 4 | 5 | 125 | 1.5341 |
| Intimidating 4 | 5 | 125 | 1.5341 |
| Sincere 4 | 5 | 125 | 1.5341 |
| Suave 4 | 5 | 125 | 1.5341 |
| Underhanded 4 | 5 | 125 | 1.5341 |
| Bright 4 | 5 | 125 | 1.5341 |
| Devious 4 | 5 | 125 | 1.5341 |
| Alluring 4 | 5 | 125 | 1.5341 |
| Beguiling 4 | 5 | 125 | 1.5341 |
| Fertile 4 | 5 | 125 | 1.5341 |
| Hardy 4 | 5 | 125 | 1.5341 |
| Vigorous 4 | 5 | 125 | 1.5341 |
| Well Endowed 4 | 5 | 125 | 1.5341 |
| Greedy 4 | 5 | 125 | 1.4877 |
| Exacting 4 | 5 | 125 | 1.4877 |
| Fixated (Bronze) 4 | 5 | 125 | 1.4877 |
| Fixated (Emerald) 4 | 5 | 125 | 1.4877 |
| Fixated (Iron) 4 | 5 | 125 | 1.4877 |
| Fixated (Mercury) 4 | 5 | 125 | 1.4877 |
| Fixated (Ruby) 4 | 5 | 125 | 1.4877 |
| Fixated (Salt) 4 | 5 | 125 | 1.4877 |
| Fixated (Sapphire) 4 | 5 | 125 | 1.4877 |
| Fixated (Steel) 4 | 5 | 125 | 1.4877 |
| Fixated (Sulfur) 4 | 5 | 125 | 1.4877 |
| Meticulous (Gem) 4 | 5 | 125 | 1.4877 |
| Meticulous (Metal) 4 | 5 | 125 | 1.4877 |
| Meticulous (Mineral) 4 | 5 | 125 | 1.4877 |

### Prospector — Q6 Mythical — FREE (127 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 200 | 1.4335 |
| Exacting 3 | 4 | 200 | 1.4335 |
| Fixated (Bronze) 3 | 4 | 200 | 1.4335 |
| Fixated (Emerald) 3 | 4 | 200 | 1.4335 |
| Fixated (Iron) 3 | 4 | 200 | 1.4335 |
| Fixated (Mercury) 3 | 4 | 200 | 1.4335 |
| Fixated (Ruby) 3 | 4 | 200 | 1.4335 |
| Fixated (Salt) 3 | 4 | 200 | 1.4335 |
| Fixated (Sapphire) 3 | 4 | 200 | 1.4335 |
| Fixated (Steel) 3 | 4 | 200 | 1.4335 |
| Fixated (Sulfur) 3 | 4 | 200 | 1.4335 |
| Meticulous (Gem) 3 | 4 | 200 | 1.4335 |
| Meticulous (Metal) 3 | 4 | 200 | 1.4335 |
| Meticulous (Mineral) 3 | 4 | 200 | 1.4335 |
| Affectionate 3 | 4 | 200 | 1.2463 |
| Intimidating 3 | 4 | 200 | 1.2463 |
| Sincere 3 | 4 | 200 | 1.2463 |
| Suave 3 | 4 | 200 | 1.2463 |
| Traitorous 3 | 4 | 200 | 1.2463 |
| Underhanded 3 | 4 | 200 | 1.2463 |
| Bright 3 | 4 | 200 | 1.2463 |
| Alluring 3 | 4 | 200 | 1.2463 |
| Beguiling 3 | 4 | 200 | 1.2463 |
| Enticing 3 | 4 | 200 | 1.2463 |
| Fertile 3 | 4 | 200 | 1.2463 |
| Hardy 3 | 4 | 200 | 1.2463 |
| Vigorous 3 | 4 | 200 | 1.2463 |
| Well Endowed 3 | 4 | 200 | 1.2463 |
| Greedy 4 | 5 | 150 | 1.0751 |
| Exacting 4 | 5 | 150 | 1.0751 |
| Fixated (Bronze) 4 | 5 | 150 | 1.0751 |
| Fixated (Emerald) 4 | 5 | 150 | 1.0751 |
| Fixated (Iron) 4 | 5 | 150 | 1.0751 |
| Fixated (Mercury) 4 | 5 | 150 | 1.0751 |
| Fixated (Ruby) 4 | 5 | 150 | 1.0751 |
| Fixated (Salt) 4 | 5 | 150 | 1.0751 |
| Fixated (Sapphire) 4 | 5 | 150 | 1.0751 |
| Fixated (Steel) 4 | 5 | 150 | 1.0751 |
| Fixated (Sulfur) 4 | 5 | 150 | 1.0751 |
| Meticulous (Gem) 4 | 5 | 150 | 1.0751 |
| Meticulous (Metal) 4 | 5 | 150 | 1.0751 |
| Meticulous (Mineral) 4 | 5 | 150 | 1.0751 |
| Affectionate 4 | 5 | 150 | 0.9347 |
| Intimidating 4 | 5 | 150 | 0.9347 |
| Sincere 4 | 5 | 150 | 0.9347 |
| Suave 4 | 5 | 150 | 0.9347 |
| Traitorous 4 | 5 | 150 | 0.9347 |
| Underhanded 4 | 5 | 150 | 0.9347 |
| Bright 4 | 5 | 150 | 0.9347 |
| Devious 4 | 5 | 150 | 0.9347 |
| Alluring 4 | 5 | 150 | 0.9347 |
| Beguiling 4 | 5 | 150 | 0.9347 |
| Enticing 4 | 5 | 150 | 0.9347 |
| Fertile 4 | 5 | 150 | 0.9347 |
| Hardy 4 | 5 | 150 | 0.9347 |
| Vigorous 4 | 5 | 150 | 0.9347 |
| Well Endowed 4 | 5 | 150 | 0.9347 |
| Greedy 2 | 3 | 125 | 0.8959 |
| Exacting 2 | 3 | 125 | 0.8959 |
| Fixated (Bronze) 2 | 3 | 125 | 0.8959 |
| Fixated (Emerald) 2 | 3 | 125 | 0.8959 |
| Fixated (Iron) 2 | 3 | 125 | 0.8959 |
| Fixated (Mercury) 2 | 3 | 125 | 0.8959 |
| Fixated (Ruby) 2 | 3 | 125 | 0.8959 |
| Fixated (Salt) 2 | 3 | 125 | 0.8959 |
| Fixated (Sapphire) 2 | 3 | 125 | 0.8959 |
| Fixated (Steel) 2 | 3 | 125 | 0.8959 |
| Fixated (Sulfur) 2 | 3 | 125 | 0.8959 |
| Meticulous (Gem) 2 | 3 | 125 | 0.8959 |
| Meticulous (Metal) 2 | 3 | 125 | 0.8959 |
| Meticulous (Mineral) 2 | 3 | 125 | 0.8959 |
| Affectionate 2 | 3 | 125 | 0.7789 |
| Aggressive 2 | 3 | 125 | 0.7789 |
| Chivalrous 2 | 3 | 125 | 0.7789 |
| Devoted 2 | 3 | 125 | 0.7789 |
| Engaging 2 | 3 | 125 | 0.7789 |
| Intimidating 2 | 3 | 125 | 0.7789 |
| Lawful 2 | 3 | 125 | 0.7789 |
| Sincere 2 | 3 | 125 | 0.7789 |
| Suave 2 | 3 | 125 | 0.7789 |
| Traitorous 2 | 3 | 125 | 0.7789 |
| Underhanded 2 | 3 | 125 | 0.7789 |
| Bright 2 | 3 | 125 | 0.7789 |
| Alluring 2 | 3 | 125 | 0.7789 |
| Beguiling 2 | 3 | 125 | 0.7789 |
| Enticing 2 | 3 | 125 | 0.7789 |
| Fertile 2 | 3 | 125 | 0.7789 |
| Hardy 2 | 3 | 125 | 0.7789 |
| Vigorous 2 | 3 | 125 | 0.7789 |
| Well Endowed 2 | 3 | 125 | 0.7789 |
| Exacting | 2 | 25 | 0.1792 |
| Fixated (Bronze) | 2 | 25 | 0.1792 |
| Fixated (Emerald) | 2 | 25 | 0.1792 |
| Fixated (Iron) | 2 | 25 | 0.1792 |
| Fixated (Mercury) | 2 | 25 | 0.1792 |
| Fixated (Ruby) | 2 | 25 | 0.1792 |
| Fixated (Salt) | 2 | 25 | 0.1792 |
| Fixated (Sapphire) | 2 | 25 | 0.1792 |
| Fixated (Steel) | 2 | 25 | 0.1792 |
| Fixated (Sulfur) | 2 | 25 | 0.1792 |
| Meticulous (Gem) | 2 | 25 | 0.1792 |
| Meticulous (Metal) | 2 | 25 | 0.1792 |
| Meticulous (Mineral) | 2 | 25 | 0.1792 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Prospector — Q6 Mythical — PAID (57 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 200 | 2.0404 |
| Exacting 3 | 4 | 200 | 2.0404 |
| Fixated (Bronze) 3 | 4 | 200 | 2.0404 |
| Fixated (Emerald) 3 | 4 | 200 | 2.0404 |
| Fixated (Iron) 3 | 4 | 200 | 2.0404 |
| Fixated (Mercury) 3 | 4 | 200 | 2.0404 |
| Fixated (Ruby) 3 | 4 | 200 | 2.0404 |
| Fixated (Salt) 3 | 4 | 200 | 2.0404 |
| Fixated (Sapphire) 3 | 4 | 200 | 2.0404 |
| Fixated (Steel) 3 | 4 | 200 | 2.0404 |
| Fixated (Sulfur) 3 | 4 | 200 | 2.0404 |
| Meticulous (Gem) 3 | 4 | 200 | 2.0404 |
| Meticulous (Metal) 3 | 4 | 200 | 2.0404 |
| Meticulous (Mineral) 3 | 4 | 200 | 2.0404 |
| Affectionate 3 | 4 | 200 | 1.9806 |
| Intimidating 3 | 4 | 200 | 1.9806 |
| Sincere 3 | 4 | 200 | 1.9806 |
| Suave 3 | 4 | 200 | 1.9806 |
| Traitorous 3 | 4 | 200 | 1.9806 |
| Underhanded 3 | 4 | 200 | 1.9806 |
| Bright 3 | 4 | 200 | 1.9806 |
| Alluring 3 | 4 | 200 | 1.9806 |
| Beguiling 3 | 4 | 200 | 1.9806 |
| Enticing 3 | 4 | 200 | 1.9806 |
| Fertile 3 | 4 | 200 | 1.9806 |
| Hardy 3 | 4 | 200 | 1.9806 |
| Vigorous 3 | 4 | 200 | 1.9806 |
| Well Endowed 3 | 4 | 200 | 1.9806 |
| Greedy 4 | 5 | 150 | 1.5303 |
| Exacting 4 | 5 | 150 | 1.5303 |
| Fixated (Bronze) 4 | 5 | 150 | 1.5303 |
| Fixated (Emerald) 4 | 5 | 150 | 1.5303 |
| Fixated (Iron) 4 | 5 | 150 | 1.5303 |
| Fixated (Mercury) 4 | 5 | 150 | 1.5303 |
| Fixated (Ruby) 4 | 5 | 150 | 1.5303 |
| Fixated (Salt) 4 | 5 | 150 | 1.5303 |
| Fixated (Sapphire) 4 | 5 | 150 | 1.5303 |
| Fixated (Steel) 4 | 5 | 150 | 1.5303 |
| Fixated (Sulfur) 4 | 5 | 150 | 1.5303 |
| Meticulous (Gem) 4 | 5 | 150 | 1.5303 |
| Meticulous (Metal) 4 | 5 | 150 | 1.5303 |
| Meticulous (Mineral) 4 | 5 | 150 | 1.5303 |
| Affectionate 4 | 5 | 150 | 1.4855 |
| Intimidating 4 | 5 | 150 | 1.4855 |
| Sincere 4 | 5 | 150 | 1.4855 |
| Suave 4 | 5 | 150 | 1.4855 |
| Traitorous 4 | 5 | 150 | 1.4855 |
| Underhanded 4 | 5 | 150 | 1.4855 |
| Bright 4 | 5 | 150 | 1.4855 |
| Devious 4 | 5 | 150 | 1.4855 |
| Alluring 4 | 5 | 150 | 1.4855 |
| Beguiling 4 | 5 | 150 | 1.4855 |
| Enticing 4 | 5 | 150 | 1.4855 |
| Fertile 4 | 5 | 150 | 1.4855 |
| Hardy 4 | 5 | 150 | 1.4855 |
| Vigorous 4 | 5 | 150 | 1.4855 |
| Well Endowed 4 | 5 | 150 | 1.4855 |

## Ranger (`ranger`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 136 | Astute 2 (1.87%), Intrepid 2 (1.87%), Observant 2 (1.87%) | 38 | Perceptive 3 (6.51%) |
| 2 Normal | 157 | Astute 2 (1.66%), Intrepid 2 (1.66%), Observant 2 (1.66%) | 60 | Astute 3 (3.42%) |
| 3 Impressive | 155 | Astute 2 (1.52%), Intrepid 2 (1.52%), Observant 2 (1.52%) | 60 | Astute 3 (3.22%) |
| 4 Exceptional | 164 | Astute 3 (1.53%), Intrepid 3 (1.53%), Observant 3 (1.53%) | 69 | Astute 3 (2.99%) |
| 5 Legendary | 95 | Astute 3 (2.80%), Intrepid 3 (2.80%), Observant 3 (2.80%) | 42 | Astute 3 (4.12%) |
| 6 Mythical | 98 | Astute 3 (2.94%), Intrepid 3 (2.94%), Observant 3 (2.94%) | 45 | Astute 3 (3.77%) |

### Ranger — Q1 Runt — FREE (136 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 225 | 1.8669 |
| Intrepid 2 | 3 | 225 | 1.8669 |
| Observant 2 | 3 | 225 | 1.8669 |
| Perceptive 2 | 3 | 225 | 1.8669 |
| Thrillseeking 2 | 3 | 225 | 1.8669 |
| Worldly 2 | 3 | 225 | 1.8669 |
| Discerning (Grass) 2 | 3 | 225 | 1.8669 |
| Discerning (Lava) 2 | 3 | 225 | 1.8669 |
| Discerning (Sand) 2 | 3 | 225 | 1.8669 |
| Discerning (Snow) 2 | 3 | 225 | 1.8669 |
| Lightfooted 2 | 3 | 225 | 1.8669 |
| Astute | 2 | 175 | 1.4520 |
| Careless | 2 | 175 | 1.4520 |
| Cowardly | 2 | 175 | 1.4520 |
| Intrepid | 2 | 175 | 1.4520 |
| Nervous | 2 | 175 | 1.4520 |
| Observant | 2 | 175 | 1.4520 |
| Perceptive | 2 | 175 | 1.4520 |
| Thrillseeking | 2 | 175 | 1.4520 |
| Worldly | 2 | 175 | 1.4520 |
| Discerning (Grass) | 2 | 175 | 1.4520 |
| Discerning (Lava) | 2 | 175 | 1.4520 |
| Discerning (Sand) | 2 | 175 | 1.4520 |
| Discerning (Snow) | 2 | 175 | 1.4520 |
| Acrophobic | 2 | 175 | 1.4520 |
| Koinoniphobic | 2 | 175 | 1.4520 |
| Nyctophobic | 2 | 175 | 1.4520 |
| Lightfooted | 2 | 175 | 1.4520 |
| Affectionate 2 | 3 | 225 | 0.7342 |
| Aggressive 2 | 3 | 225 | 0.7342 |
| Bashful 2 | 3 | 225 | 0.7342 |
| Boorish 2 | 3 | 225 | 0.7342 |
| Chivalrous 2 | 3 | 225 | 0.7342 |
| Corrupt 2 | 3 | 225 | 0.7342 |
| Devoted 2 | 3 | 225 | 0.7342 |
| Disingenuous 2 | 3 | 225 | 0.7342 |
| Engaging 2 | 3 | 225 | 0.7342 |
| Foul Mouthed 2 | 3 | 225 | 0.7342 |
| Intimidating 2 | 3 | 225 | 0.7342 |
| Lawful 2 | 3 | 225 | 0.7342 |
| Protective 2 | 3 | 225 | 0.7342 |
| Pugilistic 2 | 3 | 225 | 0.7342 |
| Shady 2 | 3 | 225 | 0.7342 |
| Sincere 2 | 3 | 225 | 0.7342 |
| Suave 2 | 3 | 225 | 0.7342 |
| Traitorous 2 | 3 | 225 | 0.7342 |
| Underhanded 2 | 3 | 225 | 0.7342 |
| Unfriendly 2 | 3 | 225 | 0.7342 |
| Bright 2 | 3 | 225 | 0.7342 |
| Devious 2 | 3 | 225 | 0.7342 |
| Alluring 2 | 3 | 225 | 0.7342 |
| Beguiling 2 | 3 | 225 | 0.7342 |
| Enticing 2 | 3 | 225 | 0.7342 |
| Fertile 2 | 3 | 225 | 0.7342 |
| Hardy 2 | 3 | 225 | 0.7342 |
| Vigorous 2 | 3 | 225 | 0.7342 |
| Perceptive 3 | 4 | 75 | 0.6223 |
| Thrillseeking 3 | 4 | 75 | 0.6223 |
| Discerning (Grass) 3 | 4 | 75 | 0.6223 |
| Discerning (Lava) 3 | 4 | 75 | 0.6223 |
| Discerning (Sand) 3 | 4 | 75 | 0.6223 |
| Discerning (Snow) 3 | 4 | 75 | 0.6223 |
| Lightfooted 3 | 4 | 75 | 0.6223 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Affectionate 3 | 4 | 75 | 0.2447 |
| Aggressive 3 | 4 | 75 | 0.2447 |
| Bashful 3 | 4 | 75 | 0.2447 |
| Boorish 3 | 4 | 75 | 0.2447 |
| Corrupt 3 | 4 | 75 | 0.2447 |
| Disingenuous 3 | 4 | 75 | 0.2447 |
| Foul Mouthed 3 | 4 | 75 | 0.2447 |
| Lawful 3 | 4 | 75 | 0.2447 |
| Pugilistic 3 | 4 | 75 | 0.2447 |
| Shady 3 | 4 | 75 | 0.2447 |
| Sincere 3 | 4 | 75 | 0.2447 |
| Underhanded 3 | 4 | 75 | 0.2447 |
| Unfriendly 3 | 4 | 75 | 0.2447 |
| Bright 3 | 4 | 75 | 0.2447 |
| Devious 3 | 4 | 75 | 0.2447 |
| Alluring 3 | 4 | 75 | 0.2447 |
| Beguiling 3 | 4 | 75 | 0.2447 |
| Fertile 3 | 4 | 75 | 0.2447 |
| Hardy 3 | 4 | 75 | 0.2447 |
| Observant 4 | 5 | 25 | 0.2074 |
| Perceptive 4 | 5 | 25 | 0.2074 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Ranger — Q1 Runt — PAID (38 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Perceptive 3 | 4 | 75 | 6.5104 |
| Thrillseeking 3 | 4 | 75 | 6.5104 |
| Discerning (Grass) 3 | 4 | 75 | 6.5104 |
| Discerning (Lava) 3 | 4 | 75 | 6.5104 |
| Discerning (Sand) 3 | 4 | 75 | 6.5104 |
| Discerning (Snow) 3 | 4 | 75 | 6.5104 |
| Lightfooted 3 | 4 | 75 | 6.5104 |
| Affectionate 3 | 4 | 75 | 2.2427 |
| Aggressive 3 | 4 | 75 | 2.2427 |
| Bashful 3 | 4 | 75 | 2.2427 |
| Boorish 3 | 4 | 75 | 2.2427 |
| Corrupt 3 | 4 | 75 | 2.2427 |
| Disingenuous 3 | 4 | 75 | 2.2427 |
| Foul Mouthed 3 | 4 | 75 | 2.2427 |
| Lawful 3 | 4 | 75 | 2.2427 |
| Pugilistic 3 | 4 | 75 | 2.2427 |
| Shady 3 | 4 | 75 | 2.2427 |
| Sincere 3 | 4 | 75 | 2.2427 |
| Underhanded 3 | 4 | 75 | 2.2427 |
| Unfriendly 3 | 4 | 75 | 2.2427 |
| Bright 3 | 4 | 75 | 2.2427 |
| Devious 3 | 4 | 75 | 2.2427 |
| Alluring 3 | 4 | 75 | 2.2427 |
| Beguiling 3 | 4 | 75 | 2.2427 |
| Fertile 3 | 4 | 75 | 2.2427 |
| Hardy 3 | 4 | 75 | 2.2427 |
| Observant 4 | 5 | 25 | 2.1701 |
| Perceptive 4 | 5 | 25 | 2.1701 |
| Affectionate 4 | 5 | 25 | 0.7476 |
| Aggressive 4 | 5 | 25 | 0.7476 |
| Bashful 4 | 5 | 25 | 0.7476 |
| Boorish 4 | 5 | 25 | 0.7476 |
| Disingenuous 4 | 5 | 25 | 0.7476 |
| Foul Mouthed 4 | 5 | 25 | 0.7476 |
| Pugilistic 4 | 5 | 25 | 0.7476 |
| Underhanded 4 | 5 | 25 | 0.7476 |
| Unfriendly 4 | 5 | 25 | 0.7476 |
| Alluring 4 | 5 | 25 | 0.7476 |

### Ranger — Q2 Normal — FREE (157 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 200 | 1.6595 |
| Intrepid 2 | 3 | 200 | 1.6595 |
| Observant 2 | 3 | 200 | 1.6595 |
| Perceptive 2 | 3 | 200 | 1.6595 |
| Thrillseeking 2 | 3 | 200 | 1.6595 |
| Worldly 2 | 3 | 200 | 1.6595 |
| Discerning (Grass) 2 | 3 | 200 | 1.6595 |
| Discerning (Lava) 2 | 3 | 200 | 1.6595 |
| Discerning (Sand) 2 | 3 | 200 | 1.6595 |
| Discerning (Snow) 2 | 3 | 200 | 1.6595 |
| Lightfooted 2 | 3 | 200 | 1.6595 |
| Astute | 2 | 125 | 1.0372 |
| Astute 3 | 4 | 125 | 1.0372 |
| Careless | 2 | 125 | 1.0372 |
| Cowardly | 2 | 125 | 1.0372 |
| Intrepid | 2 | 125 | 1.0372 |
| Intrepid 3 | 4 | 125 | 1.0372 |
| Nervous | 2 | 125 | 1.0372 |
| Observant | 2 | 125 | 1.0372 |
| Observant 3 | 4 | 125 | 1.0372 |
| Perceptive | 2 | 125 | 1.0372 |
| Perceptive 3 | 4 | 125 | 1.0372 |
| Thrillseeking | 2 | 125 | 1.0372 |
| Thrillseeking 3 | 4 | 125 | 1.0372 |
| Worldly | 2 | 125 | 1.0372 |
| Worldly 3 | 4 | 125 | 1.0372 |
| Discerning (Grass) | 2 | 125 | 1.0372 |
| Discerning (Grass) 3 | 4 | 125 | 1.0372 |
| Discerning (Lava) | 2 | 125 | 1.0372 |
| Discerning (Lava) 3 | 4 | 125 | 1.0372 |
| Discerning (Sand) | 2 | 125 | 1.0372 |
| Discerning (Sand) 3 | 4 | 125 | 1.0372 |
| Discerning (Snow) | 2 | 125 | 1.0372 |
| Discerning (Snow) 3 | 4 | 125 | 1.0372 |
| Koinoniphobic | 2 | 125 | 1.0372 |
| Nyctophobic | 2 | 125 | 1.0372 |
| Lightfooted | 2 | 125 | 1.0372 |
| Lightfooted 3 | 4 | 125 | 1.0372 |
| Affectionate 2 | 3 | 200 | 0.6792 |
| Aggressive 2 | 3 | 200 | 0.6792 |
| Bashful 2 | 3 | 200 | 0.6792 |
| Boorish 2 | 3 | 200 | 0.6792 |
| Chivalrous 2 | 3 | 200 | 0.6792 |
| Corrupt 2 | 3 | 200 | 0.6792 |
| Devoted 2 | 3 | 200 | 0.6792 |
| Disingenuous 2 | 3 | 200 | 0.6792 |
| Engaging 2 | 3 | 200 | 0.6792 |
| Foul Mouthed 2 | 3 | 200 | 0.6792 |
| Intimidating 2 | 3 | 200 | 0.6792 |
| Lawful 2 | 3 | 200 | 0.6792 |
| Protective 2 | 3 | 200 | 0.6792 |
| Pugilistic 2 | 3 | 200 | 0.6792 |
| Shady 2 | 3 | 200 | 0.6792 |
| Sincere 2 | 3 | 200 | 0.6792 |
| Suave 2 | 3 | 200 | 0.6792 |
| Traitorous 2 | 3 | 200 | 0.6792 |
| Underhanded 2 | 3 | 200 | 0.6792 |
| Unfriendly 2 | 3 | 200 | 0.6792 |
| Bright 2 | 3 | 200 | 0.6792 |
| Devious 2 | 3 | 200 | 0.6792 |
| Alluring 2 | 3 | 200 | 0.6792 |
| Beguiling 2 | 3 | 200 | 0.6792 |
| Enticing 2 | 3 | 200 | 0.6792 |
| Fertile 2 | 3 | 200 | 0.6792 |
| Hardy 2 | 3 | 200 | 0.6792 |
| Vigorous 2 | 3 | 200 | 0.6792 |
| Well Endowed 2 | 3 | 200 | 0.6792 |
| Affectionate | 2 | 125 | 0.4245 |
| Affectionate 3 | 4 | 125 | 0.4245 |
| Aggressive | 2 | 125 | 0.4245 |
| Aggressive 3 | 4 | 125 | 0.4245 |
| Bashful | 2 | 125 | 0.4245 |
| Bashful 3 | 4 | 125 | 0.4245 |
| Boorish | 2 | 125 | 0.4245 |
| Boorish 3 | 4 | 125 | 0.4245 |
| Charismatic | 2 | 125 | 0.4245 |
| Chivalrous | 2 | 125 | 0.4245 |
| Corrupt | 2 | 125 | 0.4245 |
| Corrupt 3 | 4 | 125 | 0.4245 |
| Devoted | 2 | 125 | 0.4245 |
| Disingenuous | 2 | 125 | 0.4245 |
| Disingenuous 3 | 4 | 125 | 0.4245 |
| Engaging | 2 | 125 | 0.4245 |
| Foul Mouthed | 2 | 125 | 0.4245 |
| Foul Mouthed 3 | 4 | 125 | 0.4245 |
| Greedy | 2 | 125 | 0.4245 |
| Intimidating | 2 | 125 | 0.4245 |
| Intimidating 3 | 4 | 125 | 0.4245 |
| Lawful | 2 | 125 | 0.4245 |
| Lawful 3 | 4 | 125 | 0.4245 |
| Likeable | 2 | 125 | 0.4245 |
| Melancholic | 2 | 125 | 0.4245 |
| Persuasive | 2 | 125 | 0.4245 |
| Protective | 2 | 125 | 0.4245 |
| Protective 3 | 4 | 125 | 0.4245 |
| Pugilistic | 2 | 125 | 0.4245 |
| Pugilistic 3 | 4 | 125 | 0.4245 |
| Shady | 2 | 125 | 0.4245 |
| Shady 3 | 4 | 125 | 0.4245 |
| Sincere | 2 | 125 | 0.4245 |
| Sincere 3 | 4 | 125 | 0.4245 |
| Suave | 2 | 125 | 0.4245 |
| Suave 3 | 4 | 125 | 0.4245 |
| Traitorous | 2 | 125 | 0.4245 |
| Traitorous 3 | 4 | 125 | 0.4245 |
| Underhanded | 2 | 125 | 0.4245 |
| Underhanded 3 | 4 | 125 | 0.4245 |
| Unfriendly | 2 | 125 | 0.4245 |
| Unfriendly 3 | 4 | 125 | 0.4245 |
| Unreliable | 2 | 125 | 0.4245 |
| Bright | 2 | 125 | 0.4245 |
| Bright 3 | 4 | 125 | 0.4245 |
| Devious | 2 | 125 | 0.4245 |
| Devious 3 | 4 | 125 | 0.4245 |
| Impressionable | 2 | 125 | 0.4245 |
| Naive | 2 | 125 | 0.4245 |
| Genophobic | 2 | 125 | 0.4245 |
| Alluring | 2 | 125 | 0.4245 |
| Alluring 3 | 4 | 125 | 0.4245 |
| Beguiling | 2 | 125 | 0.4245 |
| Beguiling 3 | 4 | 125 | 0.4245 |
| Enticing | 2 | 125 | 0.4245 |
| Fertile | 2 | 125 | 0.4245 |
| Fertile 3 | 4 | 125 | 0.4245 |
| Hardy | 2 | 125 | 0.4245 |
| Hardy 3 | 4 | 125 | 0.4245 |
| Hemophilic | 2 | 125 | 0.4245 |
| Repulsive | 2 | 125 | 0.4245 |
| Unsightly | 2 | 125 | 0.4245 |
| Vigorous | 2 | 125 | 0.4245 |
| Vigorous 3 | 4 | 125 | 0.4245 |
| Well Endowed | 2 | 125 | 0.4245 |
| Observant 4 | 5 | 50 | 0.4149 |
| Perceptive 4 | 5 | 50 | 0.4149 |
| Thrillseeking 4 | 5 | 50 | 0.4149 |
| Worldly 4 | 5 | 50 | 0.4149 |
| Discerning (Grass) 4 | 5 | 50 | 0.4149 |
| Discerning (Lava) 4 | 5 | 50 | 0.4149 |
| Discerning (Sand) 4 | 5 | 50 | 0.4149 |
| Discerning (Snow) 4 | 5 | 50 | 0.4149 |
| Lightfooted 4 | 5 | 50 | 0.4149 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Ranger — Q2 Normal — PAID (60 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 125 | 3.4228 |
| Intrepid 3 | 4 | 125 | 3.4228 |
| Observant 3 | 4 | 125 | 3.4228 |
| Perceptive 3 | 4 | 125 | 3.4228 |
| Thrillseeking 3 | 4 | 125 | 3.4228 |
| Worldly 3 | 4 | 125 | 3.4228 |
| Discerning (Grass) 3 | 4 | 125 | 3.4228 |
| Discerning (Lava) 3 | 4 | 125 | 3.4228 |
| Discerning (Sand) 3 | 4 | 125 | 3.4228 |
| Discerning (Snow) 3 | 4 | 125 | 3.4228 |
| Lightfooted 3 | 4 | 125 | 3.4228 |
| Affectionate 3 | 4 | 125 | 1.6456 |
| Aggressive 3 | 4 | 125 | 1.6456 |
| Bashful 3 | 4 | 125 | 1.6456 |
| Boorish 3 | 4 | 125 | 1.6456 |
| Corrupt 3 | 4 | 125 | 1.6456 |
| Disingenuous 3 | 4 | 125 | 1.6456 |
| Foul Mouthed 3 | 4 | 125 | 1.6456 |
| Intimidating 3 | 4 | 125 | 1.6456 |
| Lawful 3 | 4 | 125 | 1.6456 |
| Protective 3 | 4 | 125 | 1.6456 |
| Pugilistic 3 | 4 | 125 | 1.6456 |
| Shady 3 | 4 | 125 | 1.6456 |
| Sincere 3 | 4 | 125 | 1.6456 |
| Suave 3 | 4 | 125 | 1.6456 |
| Traitorous 3 | 4 | 125 | 1.6456 |
| Underhanded 3 | 4 | 125 | 1.6456 |
| Unfriendly 3 | 4 | 125 | 1.6456 |
| Bright 3 | 4 | 125 | 1.6456 |
| Devious 3 | 4 | 125 | 1.6456 |
| Alluring 3 | 4 | 125 | 1.6456 |
| Beguiling 3 | 4 | 125 | 1.6456 |
| Fertile 3 | 4 | 125 | 1.6456 |
| Hardy 3 | 4 | 125 | 1.6456 |
| Vigorous 3 | 4 | 125 | 1.6456 |
| Observant 4 | 5 | 50 | 1.3691 |
| Perceptive 4 | 5 | 50 | 1.3691 |
| Thrillseeking 4 | 5 | 50 | 1.3691 |
| Worldly 4 | 5 | 50 | 1.3691 |
| Discerning (Grass) 4 | 5 | 50 | 1.3691 |
| Discerning (Lava) 4 | 5 | 50 | 1.3691 |
| Discerning (Sand) 4 | 5 | 50 | 1.3691 |
| Discerning (Snow) 4 | 5 | 50 | 1.3691 |
| Lightfooted 4 | 5 | 50 | 1.3691 |
| Affectionate 4 | 5 | 50 | 0.6583 |
| Aggressive 4 | 5 | 50 | 0.6583 |
| Bashful 4 | 5 | 50 | 0.6583 |
| Boorish 4 | 5 | 50 | 0.6583 |
| Disingenuous 4 | 5 | 50 | 0.6583 |
| Foul Mouthed 4 | 5 | 50 | 0.6583 |
| Pugilistic 4 | 5 | 50 | 0.6583 |
| Sincere 4 | 5 | 50 | 0.6583 |
| Underhanded 4 | 5 | 50 | 0.6583 |
| Unfriendly 4 | 5 | 50 | 0.6583 |
| Bright 4 | 5 | 50 | 0.6583 |
| Devious 4 | 5 | 50 | 0.6583 |
| Alluring 4 | 5 | 50 | 0.6583 |
| Beguiling 4 | 5 | 50 | 0.6583 |
| Fertile 4 | 5 | 50 | 0.6583 |
| Hardy 4 | 5 | 50 | 0.6583 |

### Ranger — Q3 Impressive — FREE (155 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 2 | 3 | 175 | 1.5215 |
| Intrepid 2 | 3 | 175 | 1.5215 |
| Observant 2 | 3 | 175 | 1.5215 |
| Perceptive 2 | 3 | 175 | 1.5215 |
| Thrillseeking 2 | 3 | 175 | 1.5215 |
| Worldly 2 | 3 | 175 | 1.5215 |
| Discerning (Grass) 2 | 3 | 175 | 1.5215 |
| Discerning (Lava) 2 | 3 | 175 | 1.5215 |
| Discerning (Sand) 2 | 3 | 175 | 1.5215 |
| Discerning (Snow) 2 | 3 | 175 | 1.5215 |
| Lightfooted 2 | 3 | 175 | 1.5215 |
| Astute 3 | 4 | 150 | 1.3041 |
| Intrepid 3 | 4 | 150 | 1.3041 |
| Observant 3 | 4 | 150 | 1.3041 |
| Perceptive 3 | 4 | 150 | 1.3041 |
| Thrillseeking 3 | 4 | 150 | 1.3041 |
| Worldly 3 | 4 | 150 | 1.3041 |
| Discerning (Grass) 3 | 4 | 150 | 1.3041 |
| Discerning (Lava) 3 | 4 | 150 | 1.3041 |
| Discerning (Sand) 3 | 4 | 150 | 1.3041 |
| Discerning (Snow) 3 | 4 | 150 | 1.3041 |
| Lightfooted 3 | 4 | 150 | 1.3041 |
| Astute | 2 | 100 | 0.8694 |
| Careless | 2 | 100 | 0.8694 |
| Cowardly | 2 | 100 | 0.8694 |
| Intrepid | 2 | 100 | 0.8694 |
| Nervous | 2 | 100 | 0.8694 |
| Observant | 2 | 100 | 0.8694 |
| Perceptive | 2 | 100 | 0.8694 |
| Thrillseeking | 2 | 100 | 0.8694 |
| Worldly | 2 | 100 | 0.8694 |
| Discerning (Grass) | 2 | 100 | 0.8694 |
| Discerning (Lava) | 2 | 100 | 0.8694 |
| Discerning (Sand) | 2 | 100 | 0.8694 |
| Discerning (Snow) | 2 | 100 | 0.8694 |
| Koinoniphobic | 2 | 100 | 0.8694 |
| Lightfooted | 2 | 100 | 0.8694 |
| Observant 4 | 5 | 75 | 0.6521 |
| Perceptive 4 | 5 | 75 | 0.6521 |
| Thrillseeking 4 | 5 | 75 | 0.6521 |
| Worldly 4 | 5 | 75 | 0.6521 |
| Discerning (Grass) 4 | 5 | 75 | 0.6521 |
| Discerning (Lava) 4 | 5 | 75 | 0.6521 |
| Discerning (Sand) 4 | 5 | 75 | 0.6521 |
| Discerning (Snow) 4 | 5 | 75 | 0.6521 |
| Lightfooted 4 | 5 | 75 | 0.6521 |
| Affectionate 2 | 3 | 175 | 0.6307 |
| Aggressive 2 | 3 | 175 | 0.6307 |
| Bashful 2 | 3 | 175 | 0.6307 |
| Boorish 2 | 3 | 175 | 0.6307 |
| Chivalrous 2 | 3 | 175 | 0.6307 |
| Corrupt 2 | 3 | 175 | 0.6307 |
| Devoted 2 | 3 | 175 | 0.6307 |
| Disingenuous 2 | 3 | 175 | 0.6307 |
| Engaging 2 | 3 | 175 | 0.6307 |
| Foul Mouthed 2 | 3 | 175 | 0.6307 |
| Intimidating 2 | 3 | 175 | 0.6307 |
| Lawful 2 | 3 | 175 | 0.6307 |
| Protective 2 | 3 | 175 | 0.6307 |
| Pugilistic 2 | 3 | 175 | 0.6307 |
| Shady 2 | 3 | 175 | 0.6307 |
| Sincere 2 | 3 | 175 | 0.6307 |
| Suave 2 | 3 | 175 | 0.6307 |
| Traitorous 2 | 3 | 175 | 0.6307 |
| Underhanded 2 | 3 | 175 | 0.6307 |
| Unfriendly 2 | 3 | 175 | 0.6307 |
| Bright 2 | 3 | 175 | 0.6307 |
| Devious 2 | 3 | 175 | 0.6307 |
| Alluring 2 | 3 | 175 | 0.6307 |
| Beguiling 2 | 3 | 175 | 0.6307 |
| Enticing 2 | 3 | 175 | 0.6307 |
| Fertile 2 | 3 | 175 | 0.6307 |
| Hardy 2 | 3 | 175 | 0.6307 |
| Vigorous 2 | 3 | 175 | 0.6307 |
| Well Endowed 2 | 3 | 175 | 0.6307 |
| Affectionate 3 | 4 | 150 | 0.5406 |
| Aggressive 3 | 4 | 150 | 0.5406 |
| Bashful 3 | 4 | 150 | 0.5406 |
| Boorish 3 | 4 | 150 | 0.5406 |
| Corrupt 3 | 4 | 150 | 0.5406 |
| Disingenuous 3 | 4 | 150 | 0.5406 |
| Foul Mouthed 3 | 4 | 150 | 0.5406 |
| Intimidating 3 | 4 | 150 | 0.5406 |
| Lawful 3 | 4 | 150 | 0.5406 |
| Protective 3 | 4 | 150 | 0.5406 |
| Pugilistic 3 | 4 | 150 | 0.5406 |
| Shady 3 | 4 | 150 | 0.5406 |
| Sincere 3 | 4 | 150 | 0.5406 |
| Suave 3 | 4 | 150 | 0.5406 |
| Traitorous 3 | 4 | 150 | 0.5406 |
| Underhanded 3 | 4 | 150 | 0.5406 |
| Unfriendly 3 | 4 | 150 | 0.5406 |
| Bright 3 | 4 | 150 | 0.5406 |
| Devious 3 | 4 | 150 | 0.5406 |
| Alluring 3 | 4 | 150 | 0.5406 |
| Beguiling 3 | 4 | 150 | 0.5406 |
| Fertile 3 | 4 | 150 | 0.5406 |
| Hardy 3 | 4 | 150 | 0.5406 |
| Vigorous 3 | 4 | 150 | 0.5406 |
| Affectionate | 2 | 100 | 0.3604 |
| Aggressive | 2 | 100 | 0.3604 |
| Bashful | 2 | 100 | 0.3604 |
| Boorish | 2 | 100 | 0.3604 |
| Charismatic | 2 | 100 | 0.3604 |
| Chivalrous | 2 | 100 | 0.3604 |
| Corrupt | 2 | 100 | 0.3604 |
| Devoted | 2 | 100 | 0.3604 |
| Disingenuous | 2 | 100 | 0.3604 |
| Engaging | 2 | 100 | 0.3604 |
| Foul Mouthed | 2 | 100 | 0.3604 |
| Greedy | 2 | 100 | 0.3604 |
| Intimidating | 2 | 100 | 0.3604 |
| Lawful | 2 | 100 | 0.3604 |
| Likeable | 2 | 100 | 0.3604 |
| Melancholic | 2 | 100 | 0.3604 |
| Persuasive | 2 | 100 | 0.3604 |
| Protective | 2 | 100 | 0.3604 |
| Pugilistic | 2 | 100 | 0.3604 |
| Shady | 2 | 100 | 0.3604 |
| Sincere | 2 | 100 | 0.3604 |
| Suave | 2 | 100 | 0.3604 |
| Traitorous | 2 | 100 | 0.3604 |
| Underhanded | 2 | 100 | 0.3604 |
| Unfriendly | 2 | 100 | 0.3604 |
| Unreliable | 2 | 100 | 0.3604 |
| Bright | 2 | 100 | 0.3604 |
| Devious | 2 | 100 | 0.3604 |
| Impressionable | 2 | 100 | 0.3604 |
| Naive | 2 | 100 | 0.3604 |
| Alluring | 2 | 100 | 0.3604 |
| Beguiling | 2 | 100 | 0.3604 |
| Enticing | 2 | 100 | 0.3604 |
| Fertile | 2 | 100 | 0.3604 |
| Hardy | 2 | 100 | 0.3604 |
| Hemophilic | 2 | 100 | 0.3604 |
| Repulsive | 2 | 100 | 0.3604 |
| Unsightly | 2 | 100 | 0.3604 |
| Vigorous | 2 | 100 | 0.3604 |
| Well Endowed | 2 | 100 | 0.3604 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Ranger — Q3 Impressive — PAID (60 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 150 | 3.2244 |
| Intrepid 3 | 4 | 150 | 3.2244 |
| Observant 3 | 4 | 150 | 3.2244 |
| Perceptive 3 | 4 | 150 | 3.2244 |
| Thrillseeking 3 | 4 | 150 | 3.2244 |
| Worldly 3 | 4 | 150 | 3.2244 |
| Discerning (Grass) 3 | 4 | 150 | 3.2244 |
| Discerning (Lava) 3 | 4 | 150 | 3.2244 |
| Discerning (Sand) 3 | 4 | 150 | 3.2244 |
| Discerning (Snow) 3 | 4 | 150 | 3.2244 |
| Lightfooted 3 | 4 | 150 | 3.2244 |
| Observant 4 | 5 | 75 | 1.6122 |
| Perceptive 4 | 5 | 75 | 1.6122 |
| Thrillseeking 4 | 5 | 75 | 1.6122 |
| Worldly 4 | 5 | 75 | 1.6122 |
| Discerning (Grass) 4 | 5 | 75 | 1.6122 |
| Discerning (Lava) 4 | 5 | 75 | 1.6122 |
| Discerning (Sand) 4 | 5 | 75 | 1.6122 |
| Discerning (Snow) 4 | 5 | 75 | 1.6122 |
| Lightfooted 4 | 5 | 75 | 1.6122 |
| Affectionate 3 | 4 | 150 | 1.5632 |
| Aggressive 3 | 4 | 150 | 1.5632 |
| Bashful 3 | 4 | 150 | 1.5632 |
| Boorish 3 | 4 | 150 | 1.5632 |
| Corrupt 3 | 4 | 150 | 1.5632 |
| Disingenuous 3 | 4 | 150 | 1.5632 |
| Foul Mouthed 3 | 4 | 150 | 1.5632 |
| Intimidating 3 | 4 | 150 | 1.5632 |
| Lawful 3 | 4 | 150 | 1.5632 |
| Protective 3 | 4 | 150 | 1.5632 |
| Pugilistic 3 | 4 | 150 | 1.5632 |
| Shady 3 | 4 | 150 | 1.5632 |
| Sincere 3 | 4 | 150 | 1.5632 |
| Suave 3 | 4 | 150 | 1.5632 |
| Traitorous 3 | 4 | 150 | 1.5632 |
| Underhanded 3 | 4 | 150 | 1.5632 |
| Unfriendly 3 | 4 | 150 | 1.5632 |
| Bright 3 | 4 | 150 | 1.5632 |
| Devious 3 | 4 | 150 | 1.5632 |
| Alluring 3 | 4 | 150 | 1.5632 |
| Beguiling 3 | 4 | 150 | 1.5632 |
| Fertile 3 | 4 | 150 | 1.5632 |
| Hardy 3 | 4 | 150 | 1.5632 |
| Vigorous 3 | 4 | 150 | 1.5632 |
| Affectionate 4 | 5 | 75 | 0.7816 |
| Aggressive 4 | 5 | 75 | 0.7816 |
| Bashful 4 | 5 | 75 | 0.7816 |
| Boorish 4 | 5 | 75 | 0.7816 |
| Disingenuous 4 | 5 | 75 | 0.7816 |
| Foul Mouthed 4 | 5 | 75 | 0.7816 |
| Pugilistic 4 | 5 | 75 | 0.7816 |
| Sincere 4 | 5 | 75 | 0.7816 |
| Underhanded 4 | 5 | 75 | 0.7816 |
| Unfriendly 4 | 5 | 75 | 0.7816 |
| Bright 4 | 5 | 75 | 0.7816 |
| Devious 4 | 5 | 75 | 0.7816 |
| Alluring 4 | 5 | 75 | 0.7816 |
| Beguiling 4 | 5 | 75 | 0.7816 |
| Fertile 4 | 5 | 75 | 0.7816 |
| Hardy 4 | 5 | 75 | 0.7816 |

### Ranger — Q4 Exceptional — FREE (164 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 1.5348 |
| Intrepid 3 | 4 | 175 | 1.5348 |
| Observant 3 | 4 | 175 | 1.5348 |
| Perceptive 3 | 4 | 175 | 1.5348 |
| Thrillseeking 3 | 4 | 175 | 1.5348 |
| Worldly 3 | 4 | 175 | 1.5348 |
| Discerning (Grass) 3 | 4 | 175 | 1.5348 |
| Discerning (Lava) 3 | 4 | 175 | 1.5348 |
| Discerning (Sand) 3 | 4 | 175 | 1.5348 |
| Discerning (Snow) 3 | 4 | 175 | 1.5348 |
| Lightfooted 3 | 4 | 175 | 1.5348 |
| Astute 2 | 3 | 150 | 1.3156 |
| Intrepid 2 | 3 | 150 | 1.3156 |
| Observant 2 | 3 | 150 | 1.3156 |
| Perceptive 2 | 3 | 150 | 1.3156 |
| Thrillseeking 2 | 3 | 150 | 1.3156 |
| Worldly 2 | 3 | 150 | 1.3156 |
| Discerning (Grass) 2 | 3 | 150 | 1.3156 |
| Discerning (Lava) 2 | 3 | 150 | 1.3156 |
| Discerning (Sand) 2 | 3 | 150 | 1.3156 |
| Discerning (Snow) 2 | 3 | 150 | 1.3156 |
| Lightfooted 2 | 3 | 150 | 1.3156 |
| Astute 4 | 5 | 100 | 0.8770 |
| Observant 4 | 5 | 100 | 0.8770 |
| Perceptive 4 | 5 | 100 | 0.8770 |
| Thrillseeking 4 | 5 | 100 | 0.8770 |
| Worldly 4 | 5 | 100 | 0.8770 |
| Discerning (Grass) 4 | 5 | 100 | 0.8770 |
| Discerning (Lava) 4 | 5 | 100 | 0.8770 |
| Discerning (Sand) 4 | 5 | 100 | 0.8770 |
| Discerning (Snow) 4 | 5 | 100 | 0.8770 |
| Lightfooted 4 | 5 | 100 | 0.8770 |
| Astute | 2 | 75 | 0.6578 |
| Careless | 2 | 75 | 0.6578 |
| Cowardly | 2 | 75 | 0.6578 |
| Intrepid | 2 | 75 | 0.6578 |
| Nervous | 2 | 75 | 0.6578 |
| Observant | 2 | 75 | 0.6578 |
| Perceptive | 2 | 75 | 0.6578 |
| Thrillseeking | 2 | 75 | 0.6578 |
| Worldly | 2 | 75 | 0.6578 |
| Discerning (Grass) | 2 | 75 | 0.6578 |
| Discerning (Lava) | 2 | 75 | 0.6578 |
| Discerning (Sand) | 2 | 75 | 0.6578 |
| Discerning (Snow) | 2 | 75 | 0.6578 |
| Koinoniphobic | 2 | 75 | 0.6578 |
| Lightfooted | 2 | 75 | 0.6578 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5320 |
| Aggressive 2 | 3 | 150 | 0.5320 |
| Bashful 2 | 3 | 150 | 0.5320 |
| Boorish 2 | 3 | 150 | 0.5320 |
| Chivalrous 2 | 3 | 150 | 0.5320 |
| Corrupt 2 | 3 | 150 | 0.5320 |
| Devoted 2 | 3 | 150 | 0.5320 |
| Disingenuous 2 | 3 | 150 | 0.5320 |
| Engaging 2 | 3 | 150 | 0.5320 |
| Foul Mouthed 2 | 3 | 150 | 0.5320 |
| Intimidating 2 | 3 | 150 | 0.5320 |
| Lawful 2 | 3 | 150 | 0.5320 |
| Protective 2 | 3 | 150 | 0.5320 |
| Pugilistic 2 | 3 | 150 | 0.5320 |
| Shady 2 | 3 | 150 | 0.5320 |
| Sincere 2 | 3 | 150 | 0.5320 |
| Suave 2 | 3 | 150 | 0.5320 |
| Traitorous 2 | 3 | 150 | 0.5320 |
| Underhanded 2 | 3 | 150 | 0.5320 |
| Unfriendly 2 | 3 | 150 | 0.5320 |
| Bright 2 | 3 | 150 | 0.5320 |
| Devious 2 | 3 | 150 | 0.5320 |
| Alluring 2 | 3 | 150 | 0.5320 |
| Beguiling 2 | 3 | 150 | 0.5320 |
| Enticing 2 | 3 | 150 | 0.5320 |
| Fertile 2 | 3 | 150 | 0.5320 |
| Hardy 2 | 3 | 150 | 0.5320 |
| Vigorous 2 | 3 | 150 | 0.5320 |
| Well Endowed 2 | 3 | 150 | 0.5320 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Ranger — Q4 Exceptional — PAID (69 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 2.9904 |
| Intrepid 3 | 4 | 175 | 2.9904 |
| Observant 3 | 4 | 175 | 2.9904 |
| Perceptive 3 | 4 | 175 | 2.9904 |
| Thrillseeking 3 | 4 | 175 | 2.9904 |
| Worldly 3 | 4 | 175 | 2.9904 |
| Discerning (Grass) 3 | 4 | 175 | 2.9904 |
| Discerning (Lava) 3 | 4 | 175 | 2.9904 |
| Discerning (Sand) 3 | 4 | 175 | 2.9904 |
| Discerning (Snow) 3 | 4 | 175 | 2.9904 |
| Lightfooted 3 | 4 | 175 | 2.9904 |
| Astute 4 | 5 | 100 | 1.7088 |
| Observant 4 | 5 | 100 | 1.7088 |
| Perceptive 4 | 5 | 100 | 1.7088 |
| Thrillseeking 4 | 5 | 100 | 1.7088 |
| Worldly 4 | 5 | 100 | 1.7088 |
| Discerning (Grass) 4 | 5 | 100 | 1.7088 |
| Discerning (Lava) 4 | 5 | 100 | 1.7088 |
| Discerning (Sand) 4 | 5 | 100 | 1.7088 |
| Discerning (Snow) 4 | 5 | 100 | 1.7088 |
| Lightfooted 4 | 5 | 100 | 1.7088 |
| Affectionate 3 | 4 | 175 | 1.2967 |
| Aggressive 3 | 4 | 175 | 1.2967 |
| Bashful 3 | 4 | 175 | 1.2967 |
| Boorish 3 | 4 | 175 | 1.2967 |
| Corrupt 3 | 4 | 175 | 1.2967 |
| Disingenuous 3 | 4 | 175 | 1.2967 |
| Foul Mouthed 3 | 4 | 175 | 1.2967 |
| Intimidating 3 | 4 | 175 | 1.2967 |
| Lawful 3 | 4 | 175 | 1.2967 |
| Protective 3 | 4 | 175 | 1.2967 |
| Pugilistic 3 | 4 | 175 | 1.2967 |
| Shady 3 | 4 | 175 | 1.2967 |
| Sincere 3 | 4 | 175 | 1.2967 |
| Suave 3 | 4 | 175 | 1.2967 |
| Traitorous 3 | 4 | 175 | 1.2967 |
| Underhanded 3 | 4 | 175 | 1.2967 |
| Unfriendly 3 | 4 | 175 | 1.2967 |
| Bright 3 | 4 | 175 | 1.2967 |
| Devious 3 | 4 | 175 | 1.2967 |
| Alluring 3 | 4 | 175 | 1.2967 |
| Beguiling 3 | 4 | 175 | 1.2967 |
| Enticing 3 | 4 | 175 | 1.2967 |
| Fertile 3 | 4 | 175 | 1.2967 |
| Hardy 3 | 4 | 175 | 1.2967 |
| Vigorous 3 | 4 | 175 | 1.2967 |
| Well Endowed 3 | 4 | 175 | 1.2967 |
| Affectionate 4 | 5 | 100 | 0.7410 |
| Aggressive 4 | 5 | 100 | 0.7410 |
| Bashful 4 | 5 | 100 | 0.7410 |
| Boorish 4 | 5 | 100 | 0.7410 |
| Disingenuous 4 | 5 | 100 | 0.7410 |
| Foul Mouthed 4 | 5 | 100 | 0.7410 |
| Intimidating 4 | 5 | 100 | 0.7410 |
| Lawful 4 | 5 | 100 | 0.7410 |
| Pugilistic 4 | 5 | 100 | 0.7410 |
| Shady 4 | 5 | 100 | 0.7410 |
| Sincere 4 | 5 | 100 | 0.7410 |
| Suave 4 | 5 | 100 | 0.7410 |
| Underhanded 4 | 5 | 100 | 0.7410 |
| Unfriendly 4 | 5 | 100 | 0.7410 |
| Bright 4 | 5 | 100 | 0.7410 |
| Devious 4 | 5 | 100 | 0.7410 |
| Alluring 4 | 5 | 100 | 0.7410 |
| Beguiling 4 | 5 | 100 | 0.7410 |
| Fertile 4 | 5 | 100 | 0.7410 |
| Hardy 4 | 5 | 100 | 0.7410 |
| Vigorous 4 | 5 | 100 | 0.7410 |
| Well Endowed 4 | 5 | 100 | 0.7410 |

### Ranger — Q5 Legendary — FREE (95 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 2.7991 |
| Intrepid 3 | 4 | 175 | 2.7991 |
| Observant 3 | 4 | 175 | 2.7991 |
| Worldly 3 | 4 | 175 | 2.7991 |
| Lightfooted 3 | 4 | 175 | 2.7991 |
| Astute 2 | 3 | 150 | 2.3992 |
| Intrepid 2 | 3 | 150 | 2.3992 |
| Observant 2 | 3 | 150 | 2.3992 |
| Worldly 2 | 3 | 150 | 2.3992 |
| Lightfooted 2 | 3 | 150 | 2.3992 |
| Astute 4 | 5 | 125 | 1.9994 |
| Observant 4 | 5 | 125 | 1.9994 |
| Perceptive 4 | 5 | 125 | 1.9994 |
| Thrillseeking 4 | 5 | 125 | 1.9994 |
| Worldly 4 | 5 | 125 | 1.9994 |
| Discerning (Grass) 4 | 5 | 125 | 1.9994 |
| Discerning (Lava) 4 | 5 | 125 | 1.9994 |
| Discerning (Sand) 4 | 5 | 125 | 1.9994 |
| Discerning (Snow) 4 | 5 | 125 | 1.9994 |
| Lightfooted 4 | 5 | 125 | 1.9994 |
| Affectionate 3 | 4 | 175 | 1.0773 |
| Intimidating 3 | 4 | 175 | 1.0773 |
| Sincere 3 | 4 | 175 | 1.0773 |
| Suave 3 | 4 | 175 | 1.0773 |
| Traitorous 3 | 4 | 175 | 1.0773 |
| Underhanded 3 | 4 | 175 | 1.0773 |
| Bright 3 | 4 | 175 | 1.0773 |
| Alluring 3 | 4 | 175 | 1.0773 |
| Beguiling 3 | 4 | 175 | 1.0773 |
| Enticing 3 | 4 | 175 | 1.0773 |
| Fertile 3 | 4 | 175 | 1.0773 |
| Hardy 3 | 4 | 175 | 1.0773 |
| Vigorous 3 | 4 | 175 | 1.0773 |
| Well Endowed 3 | 4 | 175 | 1.0773 |
| Affectionate 2 | 3 | 150 | 0.9234 |
| Aggressive 2 | 3 | 150 | 0.9234 |
| Chivalrous 2 | 3 | 150 | 0.9234 |
| Devoted 2 | 3 | 150 | 0.9234 |
| Engaging 2 | 3 | 150 | 0.9234 |
| Intimidating 2 | 3 | 150 | 0.9234 |
| Lawful 2 | 3 | 150 | 0.9234 |
| Sincere 2 | 3 | 150 | 0.9234 |
| Suave 2 | 3 | 150 | 0.9234 |
| Traitorous 2 | 3 | 150 | 0.9234 |
| Underhanded 2 | 3 | 150 | 0.9234 |
| Bright 2 | 3 | 150 | 0.9234 |
| Alluring 2 | 3 | 150 | 0.9234 |
| Beguiling 2 | 3 | 150 | 0.9234 |
| Enticing 2 | 3 | 150 | 0.9234 |
| Fertile 2 | 3 | 150 | 0.9234 |
| Hardy 2 | 3 | 150 | 0.9234 |
| Vigorous 2 | 3 | 150 | 0.9234 |
| Well Endowed 2 | 3 | 150 | 0.9234 |
| Astute | 2 | 50 | 0.7997 |
| Intrepid | 2 | 50 | 0.7997 |
| Observant | 2 | 50 | 0.7997 |
| Worldly | 2 | 50 | 0.7997 |
| Lightfooted | 2 | 50 | 0.7997 |
| Affectionate 4 | 5 | 125 | 0.7695 |
| Intimidating 4 | 5 | 125 | 0.7695 |
| Sincere 4 | 5 | 125 | 0.7695 |
| Suave 4 | 5 | 125 | 0.7695 |
| Underhanded 4 | 5 | 125 | 0.7695 |
| Bright 4 | 5 | 125 | 0.7695 |
| Devious 4 | 5 | 125 | 0.7695 |
| Alluring 4 | 5 | 125 | 0.7695 |
| Beguiling 4 | 5 | 125 | 0.7695 |
| Fertile 4 | 5 | 125 | 0.7695 |
| Hardy 4 | 5 | 125 | 0.7695 |
| Vigorous 4 | 5 | 125 | 0.7695 |
| Well Endowed 4 | 5 | 125 | 0.7695 |
| Affectionate | 2 | 50 | 0.3078 |
| Aggressive | 2 | 50 | 0.3078 |
| Charismatic | 2 | 50 | 0.3078 |
| Chivalrous | 2 | 50 | 0.3078 |
| Devoted | 2 | 50 | 0.3078 |
| Engaging | 2 | 50 | 0.3078 |
| Greedy | 2 | 50 | 0.3078 |
| Intimidating | 2 | 50 | 0.3078 |
| Lawful | 2 | 50 | 0.3078 |
| Likeable | 2 | 50 | 0.3078 |
| Persuasive | 2 | 50 | 0.3078 |
| Protective | 2 | 50 | 0.3078 |
| Sincere | 2 | 50 | 0.3078 |
| Suave | 2 | 50 | 0.3078 |
| Traitorous | 2 | 50 | 0.3078 |
| Underhanded | 2 | 50 | 0.3078 |
| Bright | 2 | 50 | 0.3078 |
| Alluring | 2 | 50 | 0.3078 |
| Beguiling | 2 | 50 | 0.3078 |
| Enticing | 2 | 50 | 0.3078 |
| Fertile | 2 | 50 | 0.3078 |
| Hardy | 2 | 50 | 0.3078 |
| Vigorous | 2 | 50 | 0.3078 |
| Well Endowed | 2 | 50 | 0.3078 |

### Ranger — Q5 Legendary — PAID (42 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 175 | 4.1157 |
| Intrepid 3 | 4 | 175 | 4.1157 |
| Observant 3 | 4 | 175 | 4.1157 |
| Worldly 3 | 4 | 175 | 4.1157 |
| Lightfooted 3 | 4 | 175 | 4.1157 |
| Astute 4 | 5 | 125 | 2.9398 |
| Observant 4 | 5 | 125 | 2.9398 |
| Perceptive 4 | 5 | 125 | 2.9398 |
| Thrillseeking 4 | 5 | 125 | 2.9398 |
| Worldly 4 | 5 | 125 | 2.9398 |
| Discerning (Grass) 4 | 5 | 125 | 2.9398 |
| Discerning (Lava) 4 | 5 | 125 | 2.9398 |
| Discerning (Sand) 4 | 5 | 125 | 2.9398 |
| Discerning (Snow) 4 | 5 | 125 | 2.9398 |
| Lightfooted 4 | 5 | 125 | 2.9398 |
| Affectionate 3 | 4 | 175 | 2.1482 |
| Intimidating 3 | 4 | 175 | 2.1482 |
| Sincere 3 | 4 | 175 | 2.1482 |
| Suave 3 | 4 | 175 | 2.1482 |
| Traitorous 3 | 4 | 175 | 2.1482 |
| Underhanded 3 | 4 | 175 | 2.1482 |
| Bright 3 | 4 | 175 | 2.1482 |
| Alluring 3 | 4 | 175 | 2.1482 |
| Beguiling 3 | 4 | 175 | 2.1482 |
| Enticing 3 | 4 | 175 | 2.1482 |
| Fertile 3 | 4 | 175 | 2.1482 |
| Hardy 3 | 4 | 175 | 2.1482 |
| Vigorous 3 | 4 | 175 | 2.1482 |
| Well Endowed 3 | 4 | 175 | 2.1482 |
| Affectionate 4 | 5 | 125 | 1.5345 |
| Intimidating 4 | 5 | 125 | 1.5345 |
| Sincere 4 | 5 | 125 | 1.5345 |
| Suave 4 | 5 | 125 | 1.5345 |
| Underhanded 4 | 5 | 125 | 1.5345 |
| Bright 4 | 5 | 125 | 1.5345 |
| Devious 4 | 5 | 125 | 1.5345 |
| Alluring 4 | 5 | 125 | 1.5345 |
| Beguiling 4 | 5 | 125 | 1.5345 |
| Fertile 4 | 5 | 125 | 1.5345 |
| Hardy 4 | 5 | 125 | 1.5345 |
| Vigorous 4 | 5 | 125 | 1.5345 |
| Well Endowed 4 | 5 | 125 | 1.5345 |

### Ranger — Q6 Mythical — FREE (98 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 200 | 2.9403 |
| Intrepid 3 | 4 | 200 | 2.9403 |
| Observant 3 | 4 | 200 | 2.9403 |
| Worldly 3 | 4 | 200 | 2.9403 |
| Lightfooted 3 | 4 | 200 | 2.9403 |
| Astute 4 | 5 | 150 | 2.2052 |
| Intrepid 4 | 5 | 150 | 2.2052 |
| Observant 4 | 5 | 150 | 2.2052 |
| Perceptive 4 | 5 | 150 | 2.2052 |
| Thrillseeking 4 | 5 | 150 | 2.2052 |
| Worldly 4 | 5 | 150 | 2.2052 |
| Discerning (Grass) 4 | 5 | 150 | 2.2052 |
| Discerning (Lava) 4 | 5 | 150 | 2.2052 |
| Discerning (Sand) 4 | 5 | 150 | 2.2052 |
| Discerning (Snow) 4 | 5 | 150 | 2.2052 |
| Lightfooted 4 | 5 | 150 | 2.2052 |
| Astute 2 | 3 | 125 | 1.8377 |
| Intrepid 2 | 3 | 125 | 1.8377 |
| Observant 2 | 3 | 125 | 1.8377 |
| Worldly 2 | 3 | 125 | 1.8377 |
| Lightfooted 2 | 3 | 125 | 1.8377 |
| Affectionate 3 | 4 | 200 | 1.2465 |
| Intimidating 3 | 4 | 200 | 1.2465 |
| Sincere 3 | 4 | 200 | 1.2465 |
| Suave 3 | 4 | 200 | 1.2465 |
| Traitorous 3 | 4 | 200 | 1.2465 |
| Underhanded 3 | 4 | 200 | 1.2465 |
| Bright 3 | 4 | 200 | 1.2465 |
| Alluring 3 | 4 | 200 | 1.2465 |
| Beguiling 3 | 4 | 200 | 1.2465 |
| Enticing 3 | 4 | 200 | 1.2465 |
| Fertile 3 | 4 | 200 | 1.2465 |
| Hardy 3 | 4 | 200 | 1.2465 |
| Vigorous 3 | 4 | 200 | 1.2465 |
| Well Endowed 3 | 4 | 200 | 1.2465 |
| Affectionate 4 | 5 | 150 | 0.9349 |
| Intimidating 4 | 5 | 150 | 0.9349 |
| Sincere 4 | 5 | 150 | 0.9349 |
| Suave 4 | 5 | 150 | 0.9349 |
| Traitorous 4 | 5 | 150 | 0.9349 |
| Underhanded 4 | 5 | 150 | 0.9349 |
| Bright 4 | 5 | 150 | 0.9349 |
| Devious 4 | 5 | 150 | 0.9349 |
| Alluring 4 | 5 | 150 | 0.9349 |
| Beguiling 4 | 5 | 150 | 0.9349 |
| Enticing 4 | 5 | 150 | 0.9349 |
| Fertile 4 | 5 | 150 | 0.9349 |
| Hardy 4 | 5 | 150 | 0.9349 |
| Vigorous 4 | 5 | 150 | 0.9349 |
| Well Endowed 4 | 5 | 150 | 0.9349 |
| Affectionate 2 | 3 | 125 | 0.7790 |
| Aggressive 2 | 3 | 125 | 0.7790 |
| Chivalrous 2 | 3 | 125 | 0.7790 |
| Devoted 2 | 3 | 125 | 0.7790 |
| Engaging 2 | 3 | 125 | 0.7790 |
| Intimidating 2 | 3 | 125 | 0.7790 |
| Lawful 2 | 3 | 125 | 0.7790 |
| Sincere 2 | 3 | 125 | 0.7790 |
| Suave 2 | 3 | 125 | 0.7790 |
| Traitorous 2 | 3 | 125 | 0.7790 |
| Underhanded 2 | 3 | 125 | 0.7790 |
| Bright 2 | 3 | 125 | 0.7790 |
| Alluring 2 | 3 | 125 | 0.7790 |
| Beguiling 2 | 3 | 125 | 0.7790 |
| Enticing 2 | 3 | 125 | 0.7790 |
| Fertile 2 | 3 | 125 | 0.7790 |
| Hardy 2 | 3 | 125 | 0.7790 |
| Vigorous 2 | 3 | 125 | 0.7790 |
| Well Endowed 2 | 3 | 125 | 0.7790 |
| Astute | 2 | 25 | 0.3675 |
| Intrepid | 2 | 25 | 0.3675 |
| Observant | 2 | 25 | 0.3675 |
| Worldly | 2 | 25 | 0.3675 |
| Lightfooted | 2 | 25 | 0.3675 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Ranger — Q6 Mythical — PAID (45 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Astute 3 | 4 | 200 | 3.7722 |
| Intrepid 3 | 4 | 200 | 3.7722 |
| Observant 3 | 4 | 200 | 3.7722 |
| Worldly 3 | 4 | 200 | 3.7722 |
| Lightfooted 3 | 4 | 200 | 3.7722 |
| Astute 4 | 5 | 150 | 2.8291 |
| Intrepid 4 | 5 | 150 | 2.8291 |
| Observant 4 | 5 | 150 | 2.8291 |
| Perceptive 4 | 5 | 150 | 2.8291 |
| Thrillseeking 4 | 5 | 150 | 2.8291 |
| Worldly 4 | 5 | 150 | 2.8291 |
| Discerning (Grass) 4 | 5 | 150 | 2.8291 |
| Discerning (Lava) 4 | 5 | 150 | 2.8291 |
| Discerning (Sand) 4 | 5 | 150 | 2.8291 |
| Discerning (Snow) 4 | 5 | 150 | 2.8291 |
| Lightfooted 4 | 5 | 150 | 2.8291 |
| Affectionate 3 | 4 | 200 | 1.9809 |
| Intimidating 3 | 4 | 200 | 1.9809 |
| Sincere 3 | 4 | 200 | 1.9809 |
| Suave 3 | 4 | 200 | 1.9809 |
| Traitorous 3 | 4 | 200 | 1.9809 |
| Underhanded 3 | 4 | 200 | 1.9809 |
| Bright 3 | 4 | 200 | 1.9809 |
| Alluring 3 | 4 | 200 | 1.9809 |
| Beguiling 3 | 4 | 200 | 1.9809 |
| Enticing 3 | 4 | 200 | 1.9809 |
| Fertile 3 | 4 | 200 | 1.9809 |
| Hardy 3 | 4 | 200 | 1.9809 |
| Vigorous 3 | 4 | 200 | 1.9809 |
| Well Endowed 3 | 4 | 200 | 1.9809 |
| Affectionate 4 | 5 | 150 | 1.4857 |
| Intimidating 4 | 5 | 150 | 1.4857 |
| Sincere 4 | 5 | 150 | 1.4857 |
| Suave 4 | 5 | 150 | 1.4857 |
| Traitorous 4 | 5 | 150 | 1.4857 |
| Underhanded 4 | 5 | 150 | 1.4857 |
| Bright 4 | 5 | 150 | 1.4857 |
| Devious 4 | 5 | 150 | 1.4857 |
| Alluring 4 | 5 | 150 | 1.4857 |
| Beguiling 4 | 5 | 150 | 1.4857 |
| Enticing 4 | 5 | 150 | 1.4857 |
| Fertile 4 | 5 | 150 | 1.4857 |
| Hardy 4 | 5 | 150 | 1.4857 |
| Vigorous 4 | 5 | 150 | 1.4857 |
| Well Endowed 4 | 5 | 150 | 1.4857 |

## Subjugator (`rogue`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 133 | Fanatical 2 (2.16%), Inspiring 2 (2.16%), Staunch 2 (2.16%) | 39 | Devoted 3 (5.76%) |
| 2 Normal | 146 | Fanatical 2 (2.15%), Inspiring 2 (2.15%), Staunch 2 (2.15%) | 54 | Chivalrous 3 (4.54%) |
| 3 Impressive | 145 | Fanatical 2 (1.97%), Inspiring 2 (1.97%), Staunch 2 (1.97%) | 54 | Chivalrous 3 (4.35%) |
| 4 Exceptional | 156 | Chivalrous 3 (1.91%), Devoted 3 (1.91%), Fanatical 3 (1.91%) | 66 | Chivalrous 3 (3.53%) |
| 5 Legendary | 100 | Chivalrous 3 (2.24%), Devoted 3 (2.24%), Fanatical 3 (2.24%) | 45 | Chivalrous 3 (3.24%) |
| 6 Mythical | 102 | Chivalrous 3 (2.47%), Devoted 3 (2.47%), Fanatical 3 (2.47%) | 47 | Chivalrous 3 (3.17%) |

### Subjugator — Q1 Runt — FREE (133 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 225 | 2.1630 |
| Inspiring 2 | 3 | 225 | 2.1630 |
| Staunch 2 | 3 | 225 | 2.1630 |
| Cunning 2 | 3 | 225 | 2.1630 |
| Wise 2 | 3 | 225 | 2.1630 |
| Martial 2 | 3 | 225 | 2.1630 |
| Tough 2 | 3 | 225 | 2.1630 |
| Fanatical | 2 | 175 | 1.6824 |
| Foolish | 2 | 175 | 1.6824 |
| Inspiring | 2 | 175 | 1.6824 |
| Pacifistic | 2 | 175 | 1.6824 |
| Staunch | 2 | 175 | 1.6824 |
| Cunning | 2 | 175 | 1.6824 |
| Irrational | 2 | 175 | 1.6824 |
| Scattered | 2 | 175 | 1.6824 |
| Squeamish | 2 | 175 | 1.6824 |
| Wise | 2 | 175 | 1.6824 |
| Algophobic | 2 | 175 | 1.6824 |
| Sociophobic | 2 | 175 | 1.6824 |
| Feeble | 2 | 175 | 1.6824 |
| Glass Jawed | 2 | 175 | 1.6824 |
| Martial | 2 | 175 | 1.6824 |
| Sickly | 2 | 175 | 1.6824 |
| Tough | 2 | 175 | 1.6824 |
| Affectionate 2 | 3 | 225 | 0.7342 |
| Aggressive 2 | 3 | 225 | 0.7342 |
| Bashful 2 | 3 | 225 | 0.7342 |
| Boorish 2 | 3 | 225 | 0.7342 |
| Chivalrous 2 | 3 | 225 | 0.7342 |
| Corrupt 2 | 3 | 225 | 0.7342 |
| Devoted 2 | 3 | 225 | 0.7342 |
| Disingenuous 2 | 3 | 225 | 0.7342 |
| Engaging 2 | 3 | 225 | 0.7342 |
| Foul Mouthed 2 | 3 | 225 | 0.7342 |
| Intimidating 2 | 3 | 225 | 0.7342 |
| Lawful 2 | 3 | 225 | 0.7342 |
| Protective 2 | 3 | 225 | 0.7342 |
| Pugilistic 2 | 3 | 225 | 0.7342 |
| Shady 2 | 3 | 225 | 0.7342 |
| Sincere 2 | 3 | 225 | 0.7342 |
| Suave 2 | 3 | 225 | 0.7342 |
| Traitorous 2 | 3 | 225 | 0.7342 |
| Underhanded 2 | 3 | 225 | 0.7342 |
| Unfriendly 2 | 3 | 225 | 0.7342 |
| Bright 2 | 3 | 225 | 0.7342 |
| Devious 2 | 3 | 225 | 0.7342 |
| Alluring 2 | 3 | 225 | 0.7342 |
| Beguiling 2 | 3 | 225 | 0.7342 |
| Enticing 2 | 3 | 225 | 0.7342 |
| Fertile 2 | 3 | 225 | 0.7342 |
| Hardy 2 | 3 | 225 | 0.7342 |
| Vigorous 2 | 3 | 225 | 0.7342 |
| Devoted 3 | 4 | 75 | 0.7210 |
| Fanatical 3 | 4 | 75 | 0.7210 |
| Inspiring 3 | 4 | 75 | 0.7210 |
| Staunch 3 | 4 | 75 | 0.7210 |
| Cunning 3 | 4 | 75 | 0.7210 |
| Wise 3 | 4 | 75 | 0.7210 |
| Martial 3 | 4 | 75 | 0.7210 |
| Tough 3 | 4 | 75 | 0.7210 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Affectionate 3 | 4 | 75 | 0.2447 |
| Aggressive 3 | 4 | 75 | 0.2447 |
| Bashful 3 | 4 | 75 | 0.2447 |
| Boorish 3 | 4 | 75 | 0.2447 |
| Corrupt 3 | 4 | 75 | 0.2447 |
| Disingenuous 3 | 4 | 75 | 0.2447 |
| Foul Mouthed 3 | 4 | 75 | 0.2447 |
| Lawful 3 | 4 | 75 | 0.2447 |
| Pugilistic 3 | 4 | 75 | 0.2447 |
| Shady 3 | 4 | 75 | 0.2447 |
| Sincere 3 | 4 | 75 | 0.2447 |
| Underhanded 3 | 4 | 75 | 0.2447 |
| Unfriendly 3 | 4 | 75 | 0.2447 |
| Bright 3 | 4 | 75 | 0.2447 |
| Devious 3 | 4 | 75 | 0.2447 |
| Alluring 3 | 4 | 75 | 0.2447 |
| Beguiling 3 | 4 | 75 | 0.2447 |
| Fertile 3 | 4 | 75 | 0.2447 |
| Hardy 3 | 4 | 75 | 0.2447 |
| Fanatical 4 | 5 | 25 | 0.2403 |
| Staunch 4 | 5 | 25 | 0.2403 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Subjugator — Q1 Runt — PAID (39 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Devoted 3 | 4 | 75 | 5.7604 |
| Fanatical 3 | 4 | 75 | 5.7604 |
| Inspiring 3 | 4 | 75 | 5.7604 |
| Staunch 3 | 4 | 75 | 5.7604 |
| Cunning 3 | 4 | 75 | 5.7604 |
| Wise 3 | 4 | 75 | 5.7604 |
| Martial 3 | 4 | 75 | 5.7604 |
| Tough 3 | 4 | 75 | 5.7604 |
| Affectionate 3 | 4 | 75 | 2.2422 |
| Aggressive 3 | 4 | 75 | 2.2422 |
| Bashful 3 | 4 | 75 | 2.2422 |
| Boorish 3 | 4 | 75 | 2.2422 |
| Corrupt 3 | 4 | 75 | 2.2422 |
| Disingenuous 3 | 4 | 75 | 2.2422 |
| Foul Mouthed 3 | 4 | 75 | 2.2422 |
| Lawful 3 | 4 | 75 | 2.2422 |
| Pugilistic 3 | 4 | 75 | 2.2422 |
| Shady 3 | 4 | 75 | 2.2422 |
| Sincere 3 | 4 | 75 | 2.2422 |
| Underhanded 3 | 4 | 75 | 2.2422 |
| Unfriendly 3 | 4 | 75 | 2.2422 |
| Bright 3 | 4 | 75 | 2.2422 |
| Devious 3 | 4 | 75 | 2.2422 |
| Alluring 3 | 4 | 75 | 2.2422 |
| Beguiling 3 | 4 | 75 | 2.2422 |
| Fertile 3 | 4 | 75 | 2.2422 |
| Hardy 3 | 4 | 75 | 2.2422 |
| Fanatical 4 | 5 | 25 | 1.9201 |
| Staunch 4 | 5 | 25 | 1.9201 |
| Affectionate 4 | 5 | 25 | 0.7474 |
| Aggressive 4 | 5 | 25 | 0.7474 |
| Bashful 4 | 5 | 25 | 0.7474 |
| Boorish 4 | 5 | 25 | 0.7474 |
| Disingenuous 4 | 5 | 25 | 0.7474 |
| Foul Mouthed 4 | 5 | 25 | 0.7474 |
| Pugilistic 4 | 5 | 25 | 0.7474 |
| Underhanded 4 | 5 | 25 | 0.7474 |
| Unfriendly 4 | 5 | 25 | 0.7474 |
| Alluring 4 | 5 | 25 | 0.7474 |

### Subjugator — Q2 Normal — FREE (146 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 200 | 2.1501 |
| Inspiring 2 | 3 | 200 | 2.1501 |
| Staunch 2 | 3 | 200 | 2.1501 |
| Cunning 2 | 3 | 200 | 2.1501 |
| Wise 2 | 3 | 200 | 2.1501 |
| Martial 2 | 3 | 200 | 2.1501 |
| Tough 2 | 3 | 200 | 2.1501 |
| Chivalrous 3 | 4 | 125 | 1.3438 |
| Devoted 3 | 4 | 125 | 1.3438 |
| Fanatical | 2 | 125 | 1.3438 |
| Fanatical 3 | 4 | 125 | 1.3438 |
| Foolish | 2 | 125 | 1.3438 |
| Inspiring | 2 | 125 | 1.3438 |
| Inspiring 3 | 4 | 125 | 1.3438 |
| Pacifistic | 2 | 125 | 1.3438 |
| Staunch | 2 | 125 | 1.3438 |
| Staunch 3 | 4 | 125 | 1.3438 |
| Cunning | 2 | 125 | 1.3438 |
| Cunning 3 | 4 | 125 | 1.3438 |
| Irrational | 2 | 125 | 1.3438 |
| Scattered | 2 | 125 | 1.3438 |
| Squeamish | 2 | 125 | 1.3438 |
| Wise | 2 | 125 | 1.3438 |
| Wise 3 | 4 | 125 | 1.3438 |
| Feeble | 2 | 125 | 1.3438 |
| Glass Jawed | 2 | 125 | 1.3438 |
| Martial | 2 | 125 | 1.3438 |
| Martial 3 | 4 | 125 | 1.3438 |
| Sickly | 2 | 125 | 1.3438 |
| Tough | 2 | 125 | 1.3438 |
| Tough 3 | 4 | 125 | 1.3438 |
| Affectionate 2 | 3 | 200 | 0.6793 |
| Aggressive 2 | 3 | 200 | 0.6793 |
| Bashful 2 | 3 | 200 | 0.6793 |
| Boorish 2 | 3 | 200 | 0.6793 |
| Chivalrous 2 | 3 | 200 | 0.6793 |
| Corrupt 2 | 3 | 200 | 0.6793 |
| Devoted 2 | 3 | 200 | 0.6793 |
| Disingenuous 2 | 3 | 200 | 0.6793 |
| Engaging 2 | 3 | 200 | 0.6793 |
| Foul Mouthed 2 | 3 | 200 | 0.6793 |
| Intimidating 2 | 3 | 200 | 0.6793 |
| Lawful 2 | 3 | 200 | 0.6793 |
| Protective 2 | 3 | 200 | 0.6793 |
| Pugilistic 2 | 3 | 200 | 0.6793 |
| Shady 2 | 3 | 200 | 0.6793 |
| Sincere 2 | 3 | 200 | 0.6793 |
| Suave 2 | 3 | 200 | 0.6793 |
| Traitorous 2 | 3 | 200 | 0.6793 |
| Underhanded 2 | 3 | 200 | 0.6793 |
| Unfriendly 2 | 3 | 200 | 0.6793 |
| Bright 2 | 3 | 200 | 0.6793 |
| Devious 2 | 3 | 200 | 0.6793 |
| Alluring 2 | 3 | 200 | 0.6793 |
| Beguiling 2 | 3 | 200 | 0.6793 |
| Enticing 2 | 3 | 200 | 0.6793 |
| Fertile 2 | 3 | 200 | 0.6793 |
| Hardy 2 | 3 | 200 | 0.6793 |
| Vigorous 2 | 3 | 200 | 0.6793 |
| Well Endowed 2 | 3 | 200 | 0.6793 |
| Devoted 4 | 5 | 50 | 0.5375 |
| Fanatical 4 | 5 | 50 | 0.5375 |
| Staunch 4 | 5 | 50 | 0.5375 |
| Cunning 4 | 5 | 50 | 0.5375 |
| Tough 4 | 5 | 50 | 0.5375 |
| Affectionate | 2 | 125 | 0.4245 |
| Affectionate 3 | 4 | 125 | 0.4245 |
| Aggressive | 2 | 125 | 0.4245 |
| Aggressive 3 | 4 | 125 | 0.4245 |
| Bashful | 2 | 125 | 0.4245 |
| Bashful 3 | 4 | 125 | 0.4245 |
| Boorish | 2 | 125 | 0.4245 |
| Boorish 3 | 4 | 125 | 0.4245 |
| Charismatic | 2 | 125 | 0.4245 |
| Chivalrous | 2 | 125 | 0.4245 |
| Corrupt | 2 | 125 | 0.4245 |
| Corrupt 3 | 4 | 125 | 0.4245 |
| Devoted | 2 | 125 | 0.4245 |
| Disingenuous | 2 | 125 | 0.4245 |
| Disingenuous 3 | 4 | 125 | 0.4245 |
| Engaging | 2 | 125 | 0.4245 |
| Foul Mouthed | 2 | 125 | 0.4245 |
| Foul Mouthed 3 | 4 | 125 | 0.4245 |
| Greedy | 2 | 125 | 0.4245 |
| Intimidating | 2 | 125 | 0.4245 |
| Intimidating 3 | 4 | 125 | 0.4245 |
| Lawful | 2 | 125 | 0.4245 |
| Lawful 3 | 4 | 125 | 0.4245 |
| Likeable | 2 | 125 | 0.4245 |
| Melancholic | 2 | 125 | 0.4245 |
| Persuasive | 2 | 125 | 0.4245 |
| Protective | 2 | 125 | 0.4245 |
| Protective 3 | 4 | 125 | 0.4245 |
| Pugilistic | 2 | 125 | 0.4245 |
| Pugilistic 3 | 4 | 125 | 0.4245 |
| Shady | 2 | 125 | 0.4245 |
| Shady 3 | 4 | 125 | 0.4245 |
| Sincere | 2 | 125 | 0.4245 |
| Sincere 3 | 4 | 125 | 0.4245 |
| Suave | 2 | 125 | 0.4245 |
| Suave 3 | 4 | 125 | 0.4245 |
| Traitorous | 2 | 125 | 0.4245 |
| Traitorous 3 | 4 | 125 | 0.4245 |
| Underhanded | 2 | 125 | 0.4245 |
| Underhanded 3 | 4 | 125 | 0.4245 |
| Unfriendly | 2 | 125 | 0.4245 |
| Unfriendly 3 | 4 | 125 | 0.4245 |
| Unreliable | 2 | 125 | 0.4245 |
| Bright | 2 | 125 | 0.4245 |
| Bright 3 | 4 | 125 | 0.4245 |
| Devious | 2 | 125 | 0.4245 |
| Devious 3 | 4 | 125 | 0.4245 |
| Impressionable | 2 | 125 | 0.4245 |
| Naive | 2 | 125 | 0.4245 |
| Genophobic | 2 | 125 | 0.4245 |
| Alluring | 2 | 125 | 0.4245 |
| Alluring 3 | 4 | 125 | 0.4245 |
| Beguiling | 2 | 125 | 0.4245 |
| Beguiling 3 | 4 | 125 | 0.4245 |
| Enticing | 2 | 125 | 0.4245 |
| Fertile | 2 | 125 | 0.4245 |
| Fertile 3 | 4 | 125 | 0.4245 |
| Hardy | 2 | 125 | 0.4245 |
| Hardy 3 | 4 | 125 | 0.4245 |
| Hemophilic | 2 | 125 | 0.4245 |
| Repulsive | 2 | 125 | 0.4245 |
| Unsightly | 2 | 125 | 0.4245 |
| Vigorous | 2 | 125 | 0.4245 |
| Vigorous 3 | 4 | 125 | 0.4245 |
| Well Endowed | 2 | 125 | 0.4245 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Subjugator — Q2 Normal — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 125 | 4.5422 |
| Devoted 3 | 4 | 125 | 4.5422 |
| Fanatical 3 | 4 | 125 | 4.5422 |
| Inspiring 3 | 4 | 125 | 4.5422 |
| Staunch 3 | 4 | 125 | 4.5422 |
| Cunning 3 | 4 | 125 | 4.5422 |
| Wise 3 | 4 | 125 | 4.5422 |
| Martial 3 | 4 | 125 | 4.5422 |
| Tough 3 | 4 | 125 | 4.5422 |
| Devoted 4 | 5 | 50 | 1.8169 |
| Fanatical 4 | 5 | 50 | 1.8169 |
| Staunch 4 | 5 | 50 | 1.8169 |
| Cunning 4 | 5 | 50 | 1.8169 |
| Tough 4 | 5 | 50 | 1.8169 |
| Affectionate 3 | 4 | 125 | 1.6459 |
| Aggressive 3 | 4 | 125 | 1.6459 |
| Bashful 3 | 4 | 125 | 1.6459 |
| Boorish 3 | 4 | 125 | 1.6459 |
| Corrupt 3 | 4 | 125 | 1.6459 |
| Disingenuous 3 | 4 | 125 | 1.6459 |
| Foul Mouthed 3 | 4 | 125 | 1.6459 |
| Intimidating 3 | 4 | 125 | 1.6459 |
| Lawful 3 | 4 | 125 | 1.6459 |
| Protective 3 | 4 | 125 | 1.6459 |
| Pugilistic 3 | 4 | 125 | 1.6459 |
| Shady 3 | 4 | 125 | 1.6459 |
| Sincere 3 | 4 | 125 | 1.6459 |
| Suave 3 | 4 | 125 | 1.6459 |
| Traitorous 3 | 4 | 125 | 1.6459 |
| Underhanded 3 | 4 | 125 | 1.6459 |
| Unfriendly 3 | 4 | 125 | 1.6459 |
| Bright 3 | 4 | 125 | 1.6459 |
| Devious 3 | 4 | 125 | 1.6459 |
| Alluring 3 | 4 | 125 | 1.6459 |
| Beguiling 3 | 4 | 125 | 1.6459 |
| Fertile 3 | 4 | 125 | 1.6459 |
| Hardy 3 | 4 | 125 | 1.6459 |
| Vigorous 3 | 4 | 125 | 1.6459 |
| Affectionate 4 | 5 | 50 | 0.6584 |
| Aggressive 4 | 5 | 50 | 0.6584 |
| Bashful 4 | 5 | 50 | 0.6584 |
| Boorish 4 | 5 | 50 | 0.6584 |
| Disingenuous 4 | 5 | 50 | 0.6584 |
| Foul Mouthed 4 | 5 | 50 | 0.6584 |
| Pugilistic 4 | 5 | 50 | 0.6584 |
| Sincere 4 | 5 | 50 | 0.6584 |
| Underhanded 4 | 5 | 50 | 0.6584 |
| Unfriendly 4 | 5 | 50 | 0.6584 |
| Bright 4 | 5 | 50 | 0.6584 |
| Devious 4 | 5 | 50 | 0.6584 |
| Alluring 4 | 5 | 50 | 0.6584 |
| Beguiling 4 | 5 | 50 | 0.6584 |
| Fertile 4 | 5 | 50 | 0.6584 |
| Hardy 4 | 5 | 50 | 0.6584 |

### Subjugator — Q3 Impressive — FREE (145 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 175 | 1.9659 |
| Inspiring 2 | 3 | 175 | 1.9659 |
| Staunch 2 | 3 | 175 | 1.9659 |
| Cunning 2 | 3 | 175 | 1.9659 |
| Wise 2 | 3 | 175 | 1.9659 |
| Martial 2 | 3 | 175 | 1.9659 |
| Tough 2 | 3 | 175 | 1.9659 |
| Chivalrous 3 | 4 | 150 | 1.6850 |
| Devoted 3 | 4 | 150 | 1.6850 |
| Fanatical 3 | 4 | 150 | 1.6850 |
| Inspiring 3 | 4 | 150 | 1.6850 |
| Staunch 3 | 4 | 150 | 1.6850 |
| Cunning 3 | 4 | 150 | 1.6850 |
| Wise 3 | 4 | 150 | 1.6850 |
| Martial 3 | 4 | 150 | 1.6850 |
| Tough 3 | 4 | 150 | 1.6850 |
| Fanatical | 2 | 100 | 1.1233 |
| Foolish | 2 | 100 | 1.1233 |
| Inspiring | 2 | 100 | 1.1233 |
| Pacifistic | 2 | 100 | 1.1233 |
| Staunch | 2 | 100 | 1.1233 |
| Cunning | 2 | 100 | 1.1233 |
| Irrational | 2 | 100 | 1.1233 |
| Scattered | 2 | 100 | 1.1233 |
| Squeamish | 2 | 100 | 1.1233 |
| Wise | 2 | 100 | 1.1233 |
| Feeble | 2 | 100 | 1.1233 |
| Glass Jawed | 2 | 100 | 1.1233 |
| Martial | 2 | 100 | 1.1233 |
| Sickly | 2 | 100 | 1.1233 |
| Tough | 2 | 100 | 1.1233 |
| Devoted 4 | 5 | 75 | 0.8425 |
| Fanatical 4 | 5 | 75 | 0.8425 |
| Staunch 4 | 5 | 75 | 0.8425 |
| Cunning 4 | 5 | 75 | 0.8425 |
| Tough 4 | 5 | 75 | 0.8425 |
| Affectionate 2 | 3 | 175 | 0.6308 |
| Aggressive 2 | 3 | 175 | 0.6308 |
| Bashful 2 | 3 | 175 | 0.6308 |
| Boorish 2 | 3 | 175 | 0.6308 |
| Chivalrous 2 | 3 | 175 | 0.6308 |
| Corrupt 2 | 3 | 175 | 0.6308 |
| Devoted 2 | 3 | 175 | 0.6308 |
| Disingenuous 2 | 3 | 175 | 0.6308 |
| Engaging 2 | 3 | 175 | 0.6308 |
| Foul Mouthed 2 | 3 | 175 | 0.6308 |
| Intimidating 2 | 3 | 175 | 0.6308 |
| Lawful 2 | 3 | 175 | 0.6308 |
| Protective 2 | 3 | 175 | 0.6308 |
| Pugilistic 2 | 3 | 175 | 0.6308 |
| Shady 2 | 3 | 175 | 0.6308 |
| Sincere 2 | 3 | 175 | 0.6308 |
| Suave 2 | 3 | 175 | 0.6308 |
| Traitorous 2 | 3 | 175 | 0.6308 |
| Underhanded 2 | 3 | 175 | 0.6308 |
| Unfriendly 2 | 3 | 175 | 0.6308 |
| Bright 2 | 3 | 175 | 0.6308 |
| Devious 2 | 3 | 175 | 0.6308 |
| Alluring 2 | 3 | 175 | 0.6308 |
| Beguiling 2 | 3 | 175 | 0.6308 |
| Enticing 2 | 3 | 175 | 0.6308 |
| Fertile 2 | 3 | 175 | 0.6308 |
| Hardy 2 | 3 | 175 | 0.6308 |
| Vigorous 2 | 3 | 175 | 0.6308 |
| Well Endowed 2 | 3 | 175 | 0.6308 |
| Affectionate 3 | 4 | 150 | 0.5407 |
| Aggressive 3 | 4 | 150 | 0.5407 |
| Bashful 3 | 4 | 150 | 0.5407 |
| Boorish 3 | 4 | 150 | 0.5407 |
| Corrupt 3 | 4 | 150 | 0.5407 |
| Disingenuous 3 | 4 | 150 | 0.5407 |
| Foul Mouthed 3 | 4 | 150 | 0.5407 |
| Intimidating 3 | 4 | 150 | 0.5407 |
| Lawful 3 | 4 | 150 | 0.5407 |
| Protective 3 | 4 | 150 | 0.5407 |
| Pugilistic 3 | 4 | 150 | 0.5407 |
| Shady 3 | 4 | 150 | 0.5407 |
| Sincere 3 | 4 | 150 | 0.5407 |
| Suave 3 | 4 | 150 | 0.5407 |
| Traitorous 3 | 4 | 150 | 0.5407 |
| Underhanded 3 | 4 | 150 | 0.5407 |
| Unfriendly 3 | 4 | 150 | 0.5407 |
| Bright 3 | 4 | 150 | 0.5407 |
| Devious 3 | 4 | 150 | 0.5407 |
| Alluring 3 | 4 | 150 | 0.5407 |
| Beguiling 3 | 4 | 150 | 0.5407 |
| Fertile 3 | 4 | 150 | 0.5407 |
| Hardy 3 | 4 | 150 | 0.5407 |
| Vigorous 3 | 4 | 150 | 0.5407 |
| Affectionate | 2 | 100 | 0.3604 |
| Aggressive | 2 | 100 | 0.3604 |
| Bashful | 2 | 100 | 0.3604 |
| Boorish | 2 | 100 | 0.3604 |
| Charismatic | 2 | 100 | 0.3604 |
| Chivalrous | 2 | 100 | 0.3604 |
| Corrupt | 2 | 100 | 0.3604 |
| Devoted | 2 | 100 | 0.3604 |
| Disingenuous | 2 | 100 | 0.3604 |
| Engaging | 2 | 100 | 0.3604 |
| Foul Mouthed | 2 | 100 | 0.3604 |
| Greedy | 2 | 100 | 0.3604 |
| Intimidating | 2 | 100 | 0.3604 |
| Lawful | 2 | 100 | 0.3604 |
| Likeable | 2 | 100 | 0.3604 |
| Melancholic | 2 | 100 | 0.3604 |
| Persuasive | 2 | 100 | 0.3604 |
| Protective | 2 | 100 | 0.3604 |
| Pugilistic | 2 | 100 | 0.3604 |
| Shady | 2 | 100 | 0.3604 |
| Sincere | 2 | 100 | 0.3604 |
| Suave | 2 | 100 | 0.3604 |
| Traitorous | 2 | 100 | 0.3604 |
| Underhanded | 2 | 100 | 0.3604 |
| Unfriendly | 2 | 100 | 0.3604 |
| Unreliable | 2 | 100 | 0.3604 |
| Bright | 2 | 100 | 0.3604 |
| Devious | 2 | 100 | 0.3604 |
| Impressionable | 2 | 100 | 0.3604 |
| Naive | 2 | 100 | 0.3604 |
| Alluring | 2 | 100 | 0.3604 |
| Beguiling | 2 | 100 | 0.3604 |
| Enticing | 2 | 100 | 0.3604 |
| Fertile | 2 | 100 | 0.3604 |
| Hardy | 2 | 100 | 0.3604 |
| Hemophilic | 2 | 100 | 0.3604 |
| Repulsive | 2 | 100 | 0.3604 |
| Unsightly | 2 | 100 | 0.3604 |
| Vigorous | 2 | 100 | 0.3604 |
| Well Endowed | 2 | 100 | 0.3604 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Subjugator — Q3 Impressive — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 150 | 4.3453 |
| Devoted 3 | 4 | 150 | 4.3453 |
| Fanatical 3 | 4 | 150 | 4.3453 |
| Inspiring 3 | 4 | 150 | 4.3453 |
| Staunch 3 | 4 | 150 | 4.3453 |
| Cunning 3 | 4 | 150 | 4.3453 |
| Wise 3 | 4 | 150 | 4.3453 |
| Martial 3 | 4 | 150 | 4.3453 |
| Tough 3 | 4 | 150 | 4.3453 |
| Devoted 4 | 5 | 75 | 2.1727 |
| Fanatical 4 | 5 | 75 | 2.1727 |
| Staunch 4 | 5 | 75 | 2.1727 |
| Cunning 4 | 5 | 75 | 2.1727 |
| Tough 4 | 5 | 75 | 2.1727 |
| Affectionate 3 | 4 | 150 | 1.5634 |
| Aggressive 3 | 4 | 150 | 1.5634 |
| Bashful 3 | 4 | 150 | 1.5634 |
| Boorish 3 | 4 | 150 | 1.5634 |
| Corrupt 3 | 4 | 150 | 1.5634 |
| Disingenuous 3 | 4 | 150 | 1.5634 |
| Foul Mouthed 3 | 4 | 150 | 1.5634 |
| Intimidating 3 | 4 | 150 | 1.5634 |
| Lawful 3 | 4 | 150 | 1.5634 |
| Protective 3 | 4 | 150 | 1.5634 |
| Pugilistic 3 | 4 | 150 | 1.5634 |
| Shady 3 | 4 | 150 | 1.5634 |
| Sincere 3 | 4 | 150 | 1.5634 |
| Suave 3 | 4 | 150 | 1.5634 |
| Traitorous 3 | 4 | 150 | 1.5634 |
| Underhanded 3 | 4 | 150 | 1.5634 |
| Unfriendly 3 | 4 | 150 | 1.5634 |
| Bright 3 | 4 | 150 | 1.5634 |
| Devious 3 | 4 | 150 | 1.5634 |
| Alluring 3 | 4 | 150 | 1.5634 |
| Beguiling 3 | 4 | 150 | 1.5634 |
| Fertile 3 | 4 | 150 | 1.5634 |
| Hardy 3 | 4 | 150 | 1.5634 |
| Vigorous 3 | 4 | 150 | 1.5634 |
| Affectionate 4 | 5 | 75 | 0.7817 |
| Aggressive 4 | 5 | 75 | 0.7817 |
| Bashful 4 | 5 | 75 | 0.7817 |
| Boorish 4 | 5 | 75 | 0.7817 |
| Disingenuous 4 | 5 | 75 | 0.7817 |
| Foul Mouthed 4 | 5 | 75 | 0.7817 |
| Pugilistic 4 | 5 | 75 | 0.7817 |
| Sincere 4 | 5 | 75 | 0.7817 |
| Underhanded 4 | 5 | 75 | 0.7817 |
| Unfriendly 4 | 5 | 75 | 0.7817 |
| Bright 4 | 5 | 75 | 0.7817 |
| Devious 4 | 5 | 75 | 0.7817 |
| Alluring 4 | 5 | 75 | 0.7817 |
| Beguiling 4 | 5 | 75 | 0.7817 |
| Fertile 4 | 5 | 75 | 0.7817 |
| Hardy 4 | 5 | 75 | 0.7817 |

### Subjugator — Q4 Exceptional — FREE (156 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 1.9122 |
| Devoted 3 | 4 | 175 | 1.9122 |
| Fanatical 3 | 4 | 175 | 1.9122 |
| Inspiring 3 | 4 | 175 | 1.9122 |
| Staunch 3 | 4 | 175 | 1.9122 |
| Cunning 3 | 4 | 175 | 1.9122 |
| Wise 3 | 4 | 175 | 1.9122 |
| Martial 3 | 4 | 175 | 1.9122 |
| Tough 3 | 4 | 175 | 1.9122 |
| Fanatical 2 | 3 | 150 | 1.6390 |
| Inspiring 2 | 3 | 150 | 1.6390 |
| Staunch 2 | 3 | 150 | 1.6390 |
| Cunning 2 | 3 | 150 | 1.6390 |
| Wise 2 | 3 | 150 | 1.6390 |
| Martial 2 | 3 | 150 | 1.6390 |
| Tough 2 | 3 | 150 | 1.6390 |
| Chivalrous 4 | 5 | 100 | 1.0927 |
| Devoted 4 | 5 | 100 | 1.0927 |
| Fanatical 4 | 5 | 100 | 1.0927 |
| Inspiring 4 | 5 | 100 | 1.0927 |
| Staunch 4 | 5 | 100 | 1.0927 |
| Cunning 4 | 5 | 100 | 1.0927 |
| Wise 4 | 5 | 100 | 1.0927 |
| Martial 4 | 5 | 100 | 1.0927 |
| Tough 4 | 5 | 100 | 1.0927 |
| Fanatical | 2 | 75 | 0.8195 |
| Foolish | 2 | 75 | 0.8195 |
| Inspiring | 2 | 75 | 0.8195 |
| Staunch | 2 | 75 | 0.8195 |
| Cunning | 2 | 75 | 0.8195 |
| Irrational | 2 | 75 | 0.8195 |
| Scattered | 2 | 75 | 0.8195 |
| Squeamish | 2 | 75 | 0.8195 |
| Wise | 2 | 75 | 0.8195 |
| Feeble | 2 | 75 | 0.8195 |
| Glass Jawed | 2 | 75 | 0.8195 |
| Martial | 2 | 75 | 0.8195 |
| Sickly | 2 | 75 | 0.8195 |
| Tough | 2 | 75 | 0.8195 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5320 |
| Aggressive 2 | 3 | 150 | 0.5320 |
| Bashful 2 | 3 | 150 | 0.5320 |
| Boorish 2 | 3 | 150 | 0.5320 |
| Chivalrous 2 | 3 | 150 | 0.5320 |
| Corrupt 2 | 3 | 150 | 0.5320 |
| Devoted 2 | 3 | 150 | 0.5320 |
| Disingenuous 2 | 3 | 150 | 0.5320 |
| Engaging 2 | 3 | 150 | 0.5320 |
| Foul Mouthed 2 | 3 | 150 | 0.5320 |
| Intimidating 2 | 3 | 150 | 0.5320 |
| Lawful 2 | 3 | 150 | 0.5320 |
| Protective 2 | 3 | 150 | 0.5320 |
| Pugilistic 2 | 3 | 150 | 0.5320 |
| Shady 2 | 3 | 150 | 0.5320 |
| Sincere 2 | 3 | 150 | 0.5320 |
| Suave 2 | 3 | 150 | 0.5320 |
| Traitorous 2 | 3 | 150 | 0.5320 |
| Underhanded 2 | 3 | 150 | 0.5320 |
| Unfriendly 2 | 3 | 150 | 0.5320 |
| Bright 2 | 3 | 150 | 0.5320 |
| Devious 2 | 3 | 150 | 0.5320 |
| Alluring 2 | 3 | 150 | 0.5320 |
| Beguiling 2 | 3 | 150 | 0.5320 |
| Enticing 2 | 3 | 150 | 0.5320 |
| Fertile 2 | 3 | 150 | 0.5320 |
| Hardy 2 | 3 | 150 | 0.5320 |
| Vigorous 2 | 3 | 150 | 0.5320 |
| Well Endowed 2 | 3 | 150 | 0.5320 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Subjugator — Q4 Exceptional — PAID (66 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.5339 |
| Devoted 3 | 4 | 175 | 3.5339 |
| Fanatical 3 | 4 | 175 | 3.5339 |
| Inspiring 3 | 4 | 175 | 3.5339 |
| Staunch 3 | 4 | 175 | 3.5339 |
| Cunning 3 | 4 | 175 | 3.5339 |
| Wise 3 | 4 | 175 | 3.5339 |
| Martial 3 | 4 | 175 | 3.5339 |
| Tough 3 | 4 | 175 | 3.5339 |
| Chivalrous 4 | 5 | 100 | 2.0194 |
| Devoted 4 | 5 | 100 | 2.0194 |
| Fanatical 4 | 5 | 100 | 2.0194 |
| Inspiring 4 | 5 | 100 | 2.0194 |
| Staunch 4 | 5 | 100 | 2.0194 |
| Cunning 4 | 5 | 100 | 2.0194 |
| Wise 4 | 5 | 100 | 2.0194 |
| Martial 4 | 5 | 100 | 2.0194 |
| Tough 4 | 5 | 100 | 2.0194 |
| Affectionate 3 | 4 | 175 | 1.2968 |
| Aggressive 3 | 4 | 175 | 1.2968 |
| Bashful 3 | 4 | 175 | 1.2968 |
| Boorish 3 | 4 | 175 | 1.2968 |
| Corrupt 3 | 4 | 175 | 1.2968 |
| Disingenuous 3 | 4 | 175 | 1.2968 |
| Foul Mouthed 3 | 4 | 175 | 1.2968 |
| Intimidating 3 | 4 | 175 | 1.2968 |
| Lawful 3 | 4 | 175 | 1.2968 |
| Protective 3 | 4 | 175 | 1.2968 |
| Pugilistic 3 | 4 | 175 | 1.2968 |
| Shady 3 | 4 | 175 | 1.2968 |
| Sincere 3 | 4 | 175 | 1.2968 |
| Suave 3 | 4 | 175 | 1.2968 |
| Traitorous 3 | 4 | 175 | 1.2968 |
| Underhanded 3 | 4 | 175 | 1.2968 |
| Unfriendly 3 | 4 | 175 | 1.2968 |
| Bright 3 | 4 | 175 | 1.2968 |
| Devious 3 | 4 | 175 | 1.2968 |
| Alluring 3 | 4 | 175 | 1.2968 |
| Beguiling 3 | 4 | 175 | 1.2968 |
| Enticing 3 | 4 | 175 | 1.2968 |
| Fertile 3 | 4 | 175 | 1.2968 |
| Hardy 3 | 4 | 175 | 1.2968 |
| Vigorous 3 | 4 | 175 | 1.2968 |
| Well Endowed 3 | 4 | 175 | 1.2968 |
| Affectionate 4 | 5 | 100 | 0.7410 |
| Aggressive 4 | 5 | 100 | 0.7410 |
| Bashful 4 | 5 | 100 | 0.7410 |
| Boorish 4 | 5 | 100 | 0.7410 |
| Disingenuous 4 | 5 | 100 | 0.7410 |
| Foul Mouthed 4 | 5 | 100 | 0.7410 |
| Intimidating 4 | 5 | 100 | 0.7410 |
| Lawful 4 | 5 | 100 | 0.7410 |
| Pugilistic 4 | 5 | 100 | 0.7410 |
| Shady 4 | 5 | 100 | 0.7410 |
| Sincere 4 | 5 | 100 | 0.7410 |
| Suave 4 | 5 | 100 | 0.7410 |
| Underhanded 4 | 5 | 100 | 0.7410 |
| Unfriendly 4 | 5 | 100 | 0.7410 |
| Bright 4 | 5 | 100 | 0.7410 |
| Devious 4 | 5 | 100 | 0.7410 |
| Alluring 4 | 5 | 100 | 0.7410 |
| Beguiling 4 | 5 | 100 | 0.7410 |
| Fertile 4 | 5 | 100 | 0.7410 |
| Hardy 4 | 5 | 100 | 0.7410 |
| Vigorous 4 | 5 | 100 | 0.7410 |
| Well Endowed 4 | 5 | 100 | 0.7410 |

### Subjugator — Q5 Legendary — FREE (100 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 2.2430 |
| Devoted 3 | 4 | 175 | 2.2430 |
| Fanatical 3 | 4 | 175 | 2.2430 |
| Inspiring 3 | 4 | 175 | 2.2430 |
| Staunch 3 | 4 | 175 | 2.2430 |
| Cunning 3 | 4 | 175 | 2.2430 |
| Wise 3 | 4 | 175 | 2.2430 |
| Martial 3 | 4 | 175 | 2.2430 |
| Tough 3 | 4 | 175 | 2.2430 |
| Inspiring 2 | 3 | 150 | 1.9226 |
| Staunch 2 | 3 | 150 | 1.9226 |
| Cunning 2 | 3 | 150 | 1.9226 |
| Wise 2 | 3 | 150 | 1.9226 |
| Martial 2 | 3 | 150 | 1.9226 |
| Tough 2 | 3 | 150 | 1.9226 |
| Chivalrous 4 | 5 | 125 | 1.6022 |
| Devoted 4 | 5 | 125 | 1.6022 |
| Fanatical 4 | 5 | 125 | 1.6022 |
| Inspiring 4 | 5 | 125 | 1.6022 |
| Staunch 4 | 5 | 125 | 1.6022 |
| Cunning 4 | 5 | 125 | 1.6022 |
| Wise 4 | 5 | 125 | 1.6022 |
| Martial 4 | 5 | 125 | 1.6022 |
| Tough 4 | 5 | 125 | 1.6022 |
| Affectionate 3 | 4 | 175 | 1.0772 |
| Intimidating 3 | 4 | 175 | 1.0772 |
| Sincere 3 | 4 | 175 | 1.0772 |
| Suave 3 | 4 | 175 | 1.0772 |
| Traitorous 3 | 4 | 175 | 1.0772 |
| Underhanded 3 | 4 | 175 | 1.0772 |
| Bright 3 | 4 | 175 | 1.0772 |
| Alluring 3 | 4 | 175 | 1.0772 |
| Beguiling 3 | 4 | 175 | 1.0772 |
| Enticing 3 | 4 | 175 | 1.0772 |
| Fertile 3 | 4 | 175 | 1.0772 |
| Hardy 3 | 4 | 175 | 1.0772 |
| Vigorous 3 | 4 | 175 | 1.0772 |
| Well Endowed 3 | 4 | 175 | 1.0772 |
| Affectionate 2 | 3 | 150 | 0.9233 |
| Aggressive 2 | 3 | 150 | 0.9233 |
| Chivalrous 2 | 3 | 150 | 0.9233 |
| Devoted 2 | 3 | 150 | 0.9233 |
| Engaging 2 | 3 | 150 | 0.9233 |
| Intimidating 2 | 3 | 150 | 0.9233 |
| Lawful 2 | 3 | 150 | 0.9233 |
| Sincere 2 | 3 | 150 | 0.9233 |
| Suave 2 | 3 | 150 | 0.9233 |
| Traitorous 2 | 3 | 150 | 0.9233 |
| Underhanded 2 | 3 | 150 | 0.9233 |
| Bright 2 | 3 | 150 | 0.9233 |
| Alluring 2 | 3 | 150 | 0.9233 |
| Beguiling 2 | 3 | 150 | 0.9233 |
| Enticing 2 | 3 | 150 | 0.9233 |
| Fertile 2 | 3 | 150 | 0.9233 |
| Hardy 2 | 3 | 150 | 0.9233 |
| Vigorous 2 | 3 | 150 | 0.9233 |
| Well Endowed 2 | 3 | 150 | 0.9233 |
| Affectionate 4 | 5 | 125 | 0.7694 |
| Intimidating 4 | 5 | 125 | 0.7694 |
| Sincere 4 | 5 | 125 | 0.7694 |
| Suave 4 | 5 | 125 | 0.7694 |
| Underhanded 4 | 5 | 125 | 0.7694 |
| Bright 4 | 5 | 125 | 0.7694 |
| Devious 4 | 5 | 125 | 0.7694 |
| Alluring 4 | 5 | 125 | 0.7694 |
| Beguiling 4 | 5 | 125 | 0.7694 |
| Fertile 4 | 5 | 125 | 0.7694 |
| Hardy 4 | 5 | 125 | 0.7694 |
| Vigorous 4 | 5 | 125 | 0.7694 |
| Well Endowed 4 | 5 | 125 | 0.7694 |
| Inspiring | 2 | 50 | 0.6409 |
| Staunch | 2 | 50 | 0.6409 |
| Cunning | 2 | 50 | 0.6409 |
| Wise | 2 | 50 | 0.6409 |
| Martial | 2 | 50 | 0.6409 |
| Tough | 2 | 50 | 0.6409 |
| Affectionate | 2 | 50 | 0.3078 |
| Aggressive | 2 | 50 | 0.3078 |
| Charismatic | 2 | 50 | 0.3078 |
| Chivalrous | 2 | 50 | 0.3078 |
| Devoted | 2 | 50 | 0.3078 |
| Engaging | 2 | 50 | 0.3078 |
| Greedy | 2 | 50 | 0.3078 |
| Intimidating | 2 | 50 | 0.3078 |
| Lawful | 2 | 50 | 0.3078 |
| Likeable | 2 | 50 | 0.3078 |
| Persuasive | 2 | 50 | 0.3078 |
| Protective | 2 | 50 | 0.3078 |
| Sincere | 2 | 50 | 0.3078 |
| Suave | 2 | 50 | 0.3078 |
| Traitorous | 2 | 50 | 0.3078 |
| Underhanded | 2 | 50 | 0.3078 |
| Bright | 2 | 50 | 0.3078 |
| Alluring | 2 | 50 | 0.3078 |
| Beguiling | 2 | 50 | 0.3078 |
| Enticing | 2 | 50 | 0.3078 |
| Fertile | 2 | 50 | 0.3078 |
| Hardy | 2 | 50 | 0.3078 |
| Vigorous | 2 | 50 | 0.3078 |
| Well Endowed | 2 | 50 | 0.3078 |

### Subjugator — Q5 Legendary — PAID (45 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.2395 |
| Devoted 3 | 4 | 175 | 3.2395 |
| Fanatical 3 | 4 | 175 | 3.2395 |
| Inspiring 3 | 4 | 175 | 3.2395 |
| Staunch 3 | 4 | 175 | 3.2395 |
| Cunning 3 | 4 | 175 | 3.2395 |
| Wise 3 | 4 | 175 | 3.2395 |
| Martial 3 | 4 | 175 | 3.2395 |
| Tough 3 | 4 | 175 | 3.2395 |
| Chivalrous 4 | 5 | 125 | 2.3140 |
| Devoted 4 | 5 | 125 | 2.3140 |
| Fanatical 4 | 5 | 125 | 2.3140 |
| Inspiring 4 | 5 | 125 | 2.3140 |
| Staunch 4 | 5 | 125 | 2.3140 |
| Cunning 4 | 5 | 125 | 2.3140 |
| Wise 4 | 5 | 125 | 2.3140 |
| Martial 4 | 5 | 125 | 2.3140 |
| Tough 4 | 5 | 125 | 2.3140 |
| Affectionate 3 | 4 | 175 | 2.1480 |
| Intimidating 3 | 4 | 175 | 2.1480 |
| Sincere 3 | 4 | 175 | 2.1480 |
| Suave 3 | 4 | 175 | 2.1480 |
| Traitorous 3 | 4 | 175 | 2.1480 |
| Underhanded 3 | 4 | 175 | 2.1480 |
| Bright 3 | 4 | 175 | 2.1480 |
| Alluring 3 | 4 | 175 | 2.1480 |
| Beguiling 3 | 4 | 175 | 2.1480 |
| Enticing 3 | 4 | 175 | 2.1480 |
| Fertile 3 | 4 | 175 | 2.1480 |
| Hardy 3 | 4 | 175 | 2.1480 |
| Vigorous 3 | 4 | 175 | 2.1480 |
| Well Endowed 3 | 4 | 175 | 2.1480 |
| Affectionate 4 | 5 | 125 | 1.5343 |
| Intimidating 4 | 5 | 125 | 1.5343 |
| Sincere 4 | 5 | 125 | 1.5343 |
| Suave 4 | 5 | 125 | 1.5343 |
| Underhanded 4 | 5 | 125 | 1.5343 |
| Bright 4 | 5 | 125 | 1.5343 |
| Devious 4 | 5 | 125 | 1.5343 |
| Alluring 4 | 5 | 125 | 1.5343 |
| Beguiling 4 | 5 | 125 | 1.5343 |
| Fertile 4 | 5 | 125 | 1.5343 |
| Hardy 4 | 5 | 125 | 1.5343 |
| Vigorous 4 | 5 | 125 | 1.5343 |
| Well Endowed 4 | 5 | 125 | 1.5343 |

### Subjugator — Q6 Mythical — FREE (102 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 2.4685 |
| Devoted 3 | 4 | 200 | 2.4685 |
| Fanatical 3 | 4 | 200 | 2.4685 |
| Inspiring 3 | 4 | 200 | 2.4685 |
| Staunch 3 | 4 | 200 | 2.4685 |
| Cunning 3 | 4 | 200 | 2.4685 |
| Wise 3 | 4 | 200 | 2.4685 |
| Martial 3 | 4 | 200 | 2.4685 |
| Tough 3 | 4 | 200 | 2.4685 |
| Chivalrous 4 | 5 | 150 | 1.8514 |
| Devoted 4 | 5 | 150 | 1.8514 |
| Fanatical 4 | 5 | 150 | 1.8514 |
| Inspiring 4 | 5 | 150 | 1.8514 |
| Staunch 4 | 5 | 150 | 1.8514 |
| Cunning 4 | 5 | 150 | 1.8514 |
| Wise 4 | 5 | 150 | 1.8514 |
| Martial 4 | 5 | 150 | 1.8514 |
| Tough 4 | 5 | 150 | 1.8514 |
| Inspiring 2 | 3 | 125 | 1.5428 |
| Staunch 2 | 3 | 125 | 1.5428 |
| Cunning 2 | 3 | 125 | 1.5428 |
| Wise 2 | 3 | 125 | 1.5428 |
| Martial 2 | 3 | 125 | 1.5428 |
| Tough 2 | 3 | 125 | 1.5428 |
| Affectionate 3 | 4 | 200 | 1.2464 |
| Intimidating 3 | 4 | 200 | 1.2464 |
| Sincere 3 | 4 | 200 | 1.2464 |
| Suave 3 | 4 | 200 | 1.2464 |
| Traitorous 3 | 4 | 200 | 1.2464 |
| Underhanded 3 | 4 | 200 | 1.2464 |
| Bright 3 | 4 | 200 | 1.2464 |
| Alluring 3 | 4 | 200 | 1.2464 |
| Beguiling 3 | 4 | 200 | 1.2464 |
| Enticing 3 | 4 | 200 | 1.2464 |
| Fertile 3 | 4 | 200 | 1.2464 |
| Hardy 3 | 4 | 200 | 1.2464 |
| Vigorous 3 | 4 | 200 | 1.2464 |
| Well Endowed 3 | 4 | 200 | 1.2464 |
| Affectionate 4 | 5 | 150 | 0.9348 |
| Intimidating 4 | 5 | 150 | 0.9348 |
| Sincere 4 | 5 | 150 | 0.9348 |
| Suave 4 | 5 | 150 | 0.9348 |
| Traitorous 4 | 5 | 150 | 0.9348 |
| Underhanded 4 | 5 | 150 | 0.9348 |
| Bright 4 | 5 | 150 | 0.9348 |
| Devious 4 | 5 | 150 | 0.9348 |
| Alluring 4 | 5 | 150 | 0.9348 |
| Beguiling 4 | 5 | 150 | 0.9348 |
| Enticing 4 | 5 | 150 | 0.9348 |
| Fertile 4 | 5 | 150 | 0.9348 |
| Hardy 4 | 5 | 150 | 0.9348 |
| Vigorous 4 | 5 | 150 | 0.9348 |
| Well Endowed 4 | 5 | 150 | 0.9348 |
| Affectionate 2 | 3 | 125 | 0.7790 |
| Aggressive 2 | 3 | 125 | 0.7790 |
| Chivalrous 2 | 3 | 125 | 0.7790 |
| Devoted 2 | 3 | 125 | 0.7790 |
| Engaging 2 | 3 | 125 | 0.7790 |
| Intimidating 2 | 3 | 125 | 0.7790 |
| Lawful 2 | 3 | 125 | 0.7790 |
| Sincere 2 | 3 | 125 | 0.7790 |
| Suave 2 | 3 | 125 | 0.7790 |
| Traitorous 2 | 3 | 125 | 0.7790 |
| Underhanded 2 | 3 | 125 | 0.7790 |
| Bright 2 | 3 | 125 | 0.7790 |
| Alluring 2 | 3 | 125 | 0.7790 |
| Beguiling 2 | 3 | 125 | 0.7790 |
| Enticing 2 | 3 | 125 | 0.7790 |
| Fertile 2 | 3 | 125 | 0.7790 |
| Hardy 2 | 3 | 125 | 0.7790 |
| Vigorous 2 | 3 | 125 | 0.7790 |
| Well Endowed 2 | 3 | 125 | 0.7790 |
| Inspiring | 2 | 25 | 0.3086 |
| Staunch | 2 | 25 | 0.3086 |
| Cunning | 2 | 25 | 0.3086 |
| Wise | 2 | 25 | 0.3086 |
| Martial | 2 | 25 | 0.3086 |
| Tough | 2 | 25 | 0.3086 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Subjugator — Q6 Mythical — PAID (47 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 3.1736 |
| Devoted 3 | 4 | 200 | 3.1736 |
| Fanatical 3 | 4 | 200 | 3.1736 |
| Inspiring 3 | 4 | 200 | 3.1736 |
| Staunch 3 | 4 | 200 | 3.1736 |
| Cunning 3 | 4 | 200 | 3.1736 |
| Wise 3 | 4 | 200 | 3.1736 |
| Martial 3 | 4 | 200 | 3.1736 |
| Tough 3 | 4 | 200 | 3.1736 |
| Chivalrous 4 | 5 | 150 | 2.3802 |
| Devoted 4 | 5 | 150 | 2.3802 |
| Fanatical 4 | 5 | 150 | 2.3802 |
| Inspiring 4 | 5 | 150 | 2.3802 |
| Staunch 4 | 5 | 150 | 2.3802 |
| Cunning 4 | 5 | 150 | 2.3802 |
| Wise 4 | 5 | 150 | 2.3802 |
| Martial 4 | 5 | 150 | 2.3802 |
| Tough 4 | 5 | 150 | 2.3802 |
| Affectionate 3 | 4 | 200 | 1.9808 |
| Intimidating 3 | 4 | 200 | 1.9808 |
| Sincere 3 | 4 | 200 | 1.9808 |
| Suave 3 | 4 | 200 | 1.9808 |
| Traitorous 3 | 4 | 200 | 1.9808 |
| Underhanded 3 | 4 | 200 | 1.9808 |
| Bright 3 | 4 | 200 | 1.9808 |
| Alluring 3 | 4 | 200 | 1.9808 |
| Beguiling 3 | 4 | 200 | 1.9808 |
| Enticing 3 | 4 | 200 | 1.9808 |
| Fertile 3 | 4 | 200 | 1.9808 |
| Hardy 3 | 4 | 200 | 1.9808 |
| Vigorous 3 | 4 | 200 | 1.9808 |
| Well Endowed 3 | 4 | 200 | 1.9808 |
| Affectionate 4 | 5 | 150 | 1.4856 |
| Intimidating 4 | 5 | 150 | 1.4856 |
| Sincere 4 | 5 | 150 | 1.4856 |
| Suave 4 | 5 | 150 | 1.4856 |
| Traitorous 4 | 5 | 150 | 1.4856 |
| Underhanded 4 | 5 | 150 | 1.4856 |
| Bright 4 | 5 | 150 | 1.4856 |
| Devious 4 | 5 | 150 | 1.4856 |
| Alluring 4 | 5 | 150 | 1.4856 |
| Beguiling 4 | 5 | 150 | 1.4856 |
| Enticing 4 | 5 | 150 | 1.4856 |
| Fertile 4 | 5 | 150 | 1.4856 |
| Hardy 4 | 5 | 150 | 1.4856 |
| Vigorous 4 | 5 | 150 | 1.4856 |
| Well Endowed 4 | 5 | 150 | 1.4856 |

## Sentinel (`sentinel`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 131 | Devoted 3 (1.56%), Fanatical (1.56%), Fanatical 2 (1.56%) | 39 | Devoted 3 (5.76%) |
| 2 Normal | 145 | Chivalrous 3 (1.43%), Devoted 3 (1.43%), Devoted 4 (1.43%) | 54 | Chivalrous 3 (4.54%) |
| 3 Impressive | 144 | Chivalrous 3 (1.43%), Devoted 3 (1.43%), Devoted 4 (1.43%) | 54 | Chivalrous 3 (4.35%) |
| 4 Exceptional | 156 | Chivalrous 3 (1.28%), Chivalrous 4 (1.28%), Devoted 3 (1.28%) | 66 | Chivalrous 3 (3.53%) |
| 5 Legendary | 98 | Chivalrous 3 (1.79%), Chivalrous 4 (1.79%), Devoted 3 (1.79%) | 45 | Chivalrous 3 (3.24%) |
| 6 Mythical | 100 | Chivalrous 3 (1.79%), Chivalrous 4 (1.79%), Devoted 3 (1.79%) | 47 | Chivalrous 3 (3.17%) |

### Sentinel — Q1 Runt — FREE (131 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Devoted 3 | 4 | 100 | 1.5620 |
| Fanatical | 2 | 100 | 1.5620 |
| Fanatical 2 | 3 | 100 | 1.5620 |
| Fanatical 3 | 4 | 100 | 1.5620 |
| Fanatical 4 | 5 | 100 | 1.5620 |
| Foolish | 2 | 100 | 1.5620 |
| Inspiring | 2 | 100 | 1.5620 |
| Inspiring 2 | 3 | 100 | 1.5620 |
| Inspiring 3 | 4 | 100 | 1.5620 |
| Nervous | 2 | 100 | 1.5620 |
| Staunch | 2 | 100 | 1.5620 |
| Staunch 2 | 3 | 100 | 1.5620 |
| Staunch 3 | 4 | 100 | 1.5620 |
| Staunch 4 | 5 | 100 | 1.5620 |
| Cunning | 2 | 100 | 1.5620 |
| Cunning 2 | 3 | 100 | 1.5620 |
| Cunning 3 | 4 | 100 | 1.5620 |
| Irrational | 2 | 100 | 1.5620 |
| Scattered | 2 | 100 | 1.5620 |
| Wise | 2 | 100 | 1.5620 |
| Wise 2 | 3 | 100 | 1.5620 |
| Wise 3 | 4 | 100 | 1.5620 |
| Sociophobic | 2 | 100 | 1.5620 |
| Feeble | 2 | 100 | 1.5620 |
| Glass Jawed | 2 | 100 | 1.5620 |
| Martial | 2 | 100 | 1.5620 |
| Martial 2 | 3 | 100 | 1.5620 |
| Martial 3 | 4 | 100 | 1.5620 |
| Sickly | 2 | 100 | 1.5620 |
| Tough | 2 | 100 | 1.5620 |
| Tough 2 | 3 | 100 | 1.5620 |
| Tough 3 | 4 | 100 | 1.5620 |
| Affectionate 2 | 3 | 225 | 0.7343 |
| Aggressive 2 | 3 | 225 | 0.7343 |
| Bashful 2 | 3 | 225 | 0.7343 |
| Boorish 2 | 3 | 225 | 0.7343 |
| Chivalrous 2 | 3 | 225 | 0.7343 |
| Corrupt 2 | 3 | 225 | 0.7343 |
| Devoted 2 | 3 | 225 | 0.7343 |
| Disingenuous 2 | 3 | 225 | 0.7343 |
| Engaging 2 | 3 | 225 | 0.7343 |
| Foul Mouthed 2 | 3 | 225 | 0.7343 |
| Intimidating 2 | 3 | 225 | 0.7343 |
| Lawful 2 | 3 | 225 | 0.7343 |
| Protective 2 | 3 | 225 | 0.7343 |
| Pugilistic 2 | 3 | 225 | 0.7343 |
| Shady 2 | 3 | 225 | 0.7343 |
| Sincere 2 | 3 | 225 | 0.7343 |
| Suave 2 | 3 | 225 | 0.7343 |
| Traitorous 2 | 3 | 225 | 0.7343 |
| Underhanded 2 | 3 | 225 | 0.7343 |
| Unfriendly 2 | 3 | 225 | 0.7343 |
| Bright 2 | 3 | 225 | 0.7343 |
| Devious 2 | 3 | 225 | 0.7343 |
| Alluring 2 | 3 | 225 | 0.7343 |
| Beguiling 2 | 3 | 225 | 0.7343 |
| Enticing 2 | 3 | 225 | 0.7343 |
| Fertile 2 | 3 | 225 | 0.7343 |
| Hardy 2 | 3 | 225 | 0.7343 |
| Vigorous 2 | 3 | 225 | 0.7343 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Affectionate 3 | 4 | 75 | 0.2448 |
| Aggressive 3 | 4 | 75 | 0.2448 |
| Bashful 3 | 4 | 75 | 0.2448 |
| Boorish 3 | 4 | 75 | 0.2448 |
| Corrupt 3 | 4 | 75 | 0.2448 |
| Disingenuous 3 | 4 | 75 | 0.2448 |
| Foul Mouthed 3 | 4 | 75 | 0.2448 |
| Lawful 3 | 4 | 75 | 0.2448 |
| Pugilistic 3 | 4 | 75 | 0.2448 |
| Shady 3 | 4 | 75 | 0.2448 |
| Sincere 3 | 4 | 75 | 0.2448 |
| Underhanded 3 | 4 | 75 | 0.2448 |
| Unfriendly 3 | 4 | 75 | 0.2448 |
| Bright 3 | 4 | 75 | 0.2448 |
| Devious 3 | 4 | 75 | 0.2448 |
| Alluring 3 | 4 | 75 | 0.2448 |
| Beguiling 3 | 4 | 75 | 0.2448 |
| Fertile 3 | 4 | 75 | 0.2448 |
| Hardy 3 | 4 | 75 | 0.2448 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Sentinel — Q1 Runt — PAID (39 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Devoted 3 | 4 | 75 | 5.7604 |
| Fanatical 3 | 4 | 75 | 5.7604 |
| Inspiring 3 | 4 | 75 | 5.7604 |
| Staunch 3 | 4 | 75 | 5.7604 |
| Cunning 3 | 4 | 75 | 5.7604 |
| Wise 3 | 4 | 75 | 5.7604 |
| Martial 3 | 4 | 75 | 5.7604 |
| Tough 3 | 4 | 75 | 5.7604 |
| Affectionate 3 | 4 | 75 | 2.2422 |
| Aggressive 3 | 4 | 75 | 2.2422 |
| Bashful 3 | 4 | 75 | 2.2422 |
| Boorish 3 | 4 | 75 | 2.2422 |
| Corrupt 3 | 4 | 75 | 2.2422 |
| Disingenuous 3 | 4 | 75 | 2.2422 |
| Foul Mouthed 3 | 4 | 75 | 2.2422 |
| Lawful 3 | 4 | 75 | 2.2422 |
| Pugilistic 3 | 4 | 75 | 2.2422 |
| Shady 3 | 4 | 75 | 2.2422 |
| Sincere 3 | 4 | 75 | 2.2422 |
| Underhanded 3 | 4 | 75 | 2.2422 |
| Unfriendly 3 | 4 | 75 | 2.2422 |
| Bright 3 | 4 | 75 | 2.2422 |
| Devious 3 | 4 | 75 | 2.2422 |
| Alluring 3 | 4 | 75 | 2.2422 |
| Beguiling 3 | 4 | 75 | 2.2422 |
| Fertile 3 | 4 | 75 | 2.2422 |
| Hardy 3 | 4 | 75 | 2.2422 |
| Fanatical 4 | 5 | 25 | 1.9201 |
| Staunch 4 | 5 | 25 | 1.9201 |
| Affectionate 4 | 5 | 25 | 0.7474 |
| Aggressive 4 | 5 | 25 | 0.7474 |
| Bashful 4 | 5 | 25 | 0.7474 |
| Boorish 4 | 5 | 25 | 0.7474 |
| Disingenuous 4 | 5 | 25 | 0.7474 |
| Foul Mouthed 4 | 5 | 25 | 0.7474 |
| Pugilistic 4 | 5 | 25 | 0.7474 |
| Underhanded 4 | 5 | 25 | 0.7474 |
| Unfriendly 4 | 5 | 25 | 0.7474 |
| Alluring 4 | 5 | 25 | 0.7474 |

### Sentinel — Q2 Normal — FREE (145 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 100 | 1.4282 |
| Devoted 3 | 4 | 100 | 1.4282 |
| Devoted 4 | 5 | 100 | 1.4282 |
| Fanatical | 2 | 100 | 1.4282 |
| Fanatical 2 | 3 | 100 | 1.4282 |
| Fanatical 3 | 4 | 100 | 1.4282 |
| Fanatical 4 | 5 | 100 | 1.4282 |
| Foolish | 2 | 100 | 1.4282 |
| Inspiring | 2 | 100 | 1.4282 |
| Inspiring 2 | 3 | 100 | 1.4282 |
| Inspiring 3 | 4 | 100 | 1.4282 |
| Nervous | 2 | 100 | 1.4282 |
| Staunch | 2 | 100 | 1.4282 |
| Staunch 2 | 3 | 100 | 1.4282 |
| Staunch 3 | 4 | 100 | 1.4282 |
| Staunch 4 | 5 | 100 | 1.4282 |
| Cunning | 2 | 100 | 1.4282 |
| Cunning 2 | 3 | 100 | 1.4282 |
| Cunning 3 | 4 | 100 | 1.4282 |
| Cunning 4 | 5 | 100 | 1.4282 |
| Irrational | 2 | 100 | 1.4282 |
| Scattered | 2 | 100 | 1.4282 |
| Wise | 2 | 100 | 1.4282 |
| Wise 2 | 3 | 100 | 1.4282 |
| Wise 3 | 4 | 100 | 1.4282 |
| Feeble | 2 | 100 | 1.4282 |
| Glass Jawed | 2 | 100 | 1.4282 |
| Martial | 2 | 100 | 1.4282 |
| Martial 2 | 3 | 100 | 1.4282 |
| Martial 3 | 4 | 100 | 1.4282 |
| Sickly | 2 | 100 | 1.4282 |
| Tough | 2 | 100 | 1.4282 |
| Tough 2 | 3 | 100 | 1.4282 |
| Tough 3 | 4 | 100 | 1.4282 |
| Tough 4 | 5 | 100 | 1.4282 |
| Affectionate 2 | 3 | 200 | 0.6793 |
| Aggressive 2 | 3 | 200 | 0.6793 |
| Bashful 2 | 3 | 200 | 0.6793 |
| Boorish 2 | 3 | 200 | 0.6793 |
| Chivalrous 2 | 3 | 200 | 0.6793 |
| Corrupt 2 | 3 | 200 | 0.6793 |
| Devoted 2 | 3 | 200 | 0.6793 |
| Disingenuous 2 | 3 | 200 | 0.6793 |
| Engaging 2 | 3 | 200 | 0.6793 |
| Foul Mouthed 2 | 3 | 200 | 0.6793 |
| Intimidating 2 | 3 | 200 | 0.6793 |
| Lawful 2 | 3 | 200 | 0.6793 |
| Protective 2 | 3 | 200 | 0.6793 |
| Pugilistic 2 | 3 | 200 | 0.6793 |
| Shady 2 | 3 | 200 | 0.6793 |
| Sincere 2 | 3 | 200 | 0.6793 |
| Suave 2 | 3 | 200 | 0.6793 |
| Traitorous 2 | 3 | 200 | 0.6793 |
| Underhanded 2 | 3 | 200 | 0.6793 |
| Unfriendly 2 | 3 | 200 | 0.6793 |
| Bright 2 | 3 | 200 | 0.6793 |
| Devious 2 | 3 | 200 | 0.6793 |
| Alluring 2 | 3 | 200 | 0.6793 |
| Beguiling 2 | 3 | 200 | 0.6793 |
| Enticing 2 | 3 | 200 | 0.6793 |
| Fertile 2 | 3 | 200 | 0.6793 |
| Hardy 2 | 3 | 200 | 0.6793 |
| Vigorous 2 | 3 | 200 | 0.6793 |
| Well Endowed 2 | 3 | 200 | 0.6793 |
| Affectionate | 2 | 125 | 0.4246 |
| Affectionate 3 | 4 | 125 | 0.4246 |
| Aggressive | 2 | 125 | 0.4246 |
| Aggressive 3 | 4 | 125 | 0.4246 |
| Bashful | 2 | 125 | 0.4246 |
| Bashful 3 | 4 | 125 | 0.4246 |
| Boorish | 2 | 125 | 0.4246 |
| Boorish 3 | 4 | 125 | 0.4246 |
| Charismatic | 2 | 125 | 0.4246 |
| Chivalrous | 2 | 125 | 0.4246 |
| Corrupt | 2 | 125 | 0.4246 |
| Corrupt 3 | 4 | 125 | 0.4246 |
| Devoted | 2 | 125 | 0.4246 |
| Disingenuous | 2 | 125 | 0.4246 |
| Disingenuous 3 | 4 | 125 | 0.4246 |
| Engaging | 2 | 125 | 0.4246 |
| Foul Mouthed | 2 | 125 | 0.4246 |
| Foul Mouthed 3 | 4 | 125 | 0.4246 |
| Greedy | 2 | 125 | 0.4246 |
| Intimidating | 2 | 125 | 0.4246 |
| Intimidating 3 | 4 | 125 | 0.4246 |
| Lawful | 2 | 125 | 0.4246 |
| Lawful 3 | 4 | 125 | 0.4246 |
| Likeable | 2 | 125 | 0.4246 |
| Melancholic | 2 | 125 | 0.4246 |
| Persuasive | 2 | 125 | 0.4246 |
| Protective | 2 | 125 | 0.4246 |
| Protective 3 | 4 | 125 | 0.4246 |
| Pugilistic | 2 | 125 | 0.4246 |
| Pugilistic 3 | 4 | 125 | 0.4246 |
| Shady | 2 | 125 | 0.4246 |
| Shady 3 | 4 | 125 | 0.4246 |
| Sincere | 2 | 125 | 0.4246 |
| Sincere 3 | 4 | 125 | 0.4246 |
| Suave | 2 | 125 | 0.4246 |
| Suave 3 | 4 | 125 | 0.4246 |
| Traitorous | 2 | 125 | 0.4246 |
| Traitorous 3 | 4 | 125 | 0.4246 |
| Underhanded | 2 | 125 | 0.4246 |
| Underhanded 3 | 4 | 125 | 0.4246 |
| Unfriendly | 2 | 125 | 0.4246 |
| Unfriendly 3 | 4 | 125 | 0.4246 |
| Unreliable | 2 | 125 | 0.4246 |
| Bright | 2 | 125 | 0.4246 |
| Bright 3 | 4 | 125 | 0.4246 |
| Devious | 2 | 125 | 0.4246 |
| Devious 3 | 4 | 125 | 0.4246 |
| Impressionable | 2 | 125 | 0.4246 |
| Naive | 2 | 125 | 0.4246 |
| Genophobic | 2 | 125 | 0.4246 |
| Alluring | 2 | 125 | 0.4246 |
| Alluring 3 | 4 | 125 | 0.4246 |
| Beguiling | 2 | 125 | 0.4246 |
| Beguiling 3 | 4 | 125 | 0.4246 |
| Enticing | 2 | 125 | 0.4246 |
| Fertile | 2 | 125 | 0.4246 |
| Fertile 3 | 4 | 125 | 0.4246 |
| Hardy | 2 | 125 | 0.4246 |
| Hardy 3 | 4 | 125 | 0.4246 |
| Hemophilic | 2 | 125 | 0.4246 |
| Repulsive | 2 | 125 | 0.4246 |
| Unsightly | 2 | 125 | 0.4246 |
| Vigorous | 2 | 125 | 0.4246 |
| Vigorous 3 | 4 | 125 | 0.4246 |
| Well Endowed | 2 | 125 | 0.4246 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Sentinel — Q2 Normal — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 125 | 4.5422 |
| Devoted 3 | 4 | 125 | 4.5422 |
| Fanatical 3 | 4 | 125 | 4.5422 |
| Inspiring 3 | 4 | 125 | 4.5422 |
| Staunch 3 | 4 | 125 | 4.5422 |
| Cunning 3 | 4 | 125 | 4.5422 |
| Wise 3 | 4 | 125 | 4.5422 |
| Martial 3 | 4 | 125 | 4.5422 |
| Tough 3 | 4 | 125 | 4.5422 |
| Devoted 4 | 5 | 50 | 1.8169 |
| Fanatical 4 | 5 | 50 | 1.8169 |
| Staunch 4 | 5 | 50 | 1.8169 |
| Cunning 4 | 5 | 50 | 1.8169 |
| Tough 4 | 5 | 50 | 1.8169 |
| Affectionate 3 | 4 | 125 | 1.6459 |
| Aggressive 3 | 4 | 125 | 1.6459 |
| Bashful 3 | 4 | 125 | 1.6459 |
| Boorish 3 | 4 | 125 | 1.6459 |
| Corrupt 3 | 4 | 125 | 1.6459 |
| Disingenuous 3 | 4 | 125 | 1.6459 |
| Foul Mouthed 3 | 4 | 125 | 1.6459 |
| Intimidating 3 | 4 | 125 | 1.6459 |
| Lawful 3 | 4 | 125 | 1.6459 |
| Protective 3 | 4 | 125 | 1.6459 |
| Pugilistic 3 | 4 | 125 | 1.6459 |
| Shady 3 | 4 | 125 | 1.6459 |
| Sincere 3 | 4 | 125 | 1.6459 |
| Suave 3 | 4 | 125 | 1.6459 |
| Traitorous 3 | 4 | 125 | 1.6459 |
| Underhanded 3 | 4 | 125 | 1.6459 |
| Unfriendly 3 | 4 | 125 | 1.6459 |
| Bright 3 | 4 | 125 | 1.6459 |
| Devious 3 | 4 | 125 | 1.6459 |
| Alluring 3 | 4 | 125 | 1.6459 |
| Beguiling 3 | 4 | 125 | 1.6459 |
| Fertile 3 | 4 | 125 | 1.6459 |
| Hardy 3 | 4 | 125 | 1.6459 |
| Vigorous 3 | 4 | 125 | 1.6459 |
| Affectionate 4 | 5 | 50 | 0.6584 |
| Aggressive 4 | 5 | 50 | 0.6584 |
| Bashful 4 | 5 | 50 | 0.6584 |
| Boorish 4 | 5 | 50 | 0.6584 |
| Disingenuous 4 | 5 | 50 | 0.6584 |
| Foul Mouthed 4 | 5 | 50 | 0.6584 |
| Pugilistic 4 | 5 | 50 | 0.6584 |
| Sincere 4 | 5 | 50 | 0.6584 |
| Underhanded 4 | 5 | 50 | 0.6584 |
| Unfriendly 4 | 5 | 50 | 0.6584 |
| Bright 4 | 5 | 50 | 0.6584 |
| Devious 4 | 5 | 50 | 0.6584 |
| Alluring 4 | 5 | 50 | 0.6584 |
| Beguiling 4 | 5 | 50 | 0.6584 |
| Fertile 4 | 5 | 50 | 0.6584 |
| Hardy 4 | 5 | 50 | 0.6584 |

### Sentinel — Q3 Impressive — FREE (144 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 100 | 1.4282 |
| Devoted 3 | 4 | 100 | 1.4282 |
| Devoted 4 | 5 | 100 | 1.4282 |
| Fanatical | 2 | 100 | 1.4282 |
| Fanatical 2 | 3 | 100 | 1.4282 |
| Fanatical 3 | 4 | 100 | 1.4282 |
| Fanatical 4 | 5 | 100 | 1.4282 |
| Foolish | 2 | 100 | 1.4282 |
| Inspiring | 2 | 100 | 1.4282 |
| Inspiring 2 | 3 | 100 | 1.4282 |
| Inspiring 3 | 4 | 100 | 1.4282 |
| Nervous | 2 | 100 | 1.4282 |
| Staunch | 2 | 100 | 1.4282 |
| Staunch 2 | 3 | 100 | 1.4282 |
| Staunch 3 | 4 | 100 | 1.4282 |
| Staunch 4 | 5 | 100 | 1.4282 |
| Cunning | 2 | 100 | 1.4282 |
| Cunning 2 | 3 | 100 | 1.4282 |
| Cunning 3 | 4 | 100 | 1.4282 |
| Cunning 4 | 5 | 100 | 1.4282 |
| Irrational | 2 | 100 | 1.4282 |
| Scattered | 2 | 100 | 1.4282 |
| Wise | 2 | 100 | 1.4282 |
| Wise 2 | 3 | 100 | 1.4282 |
| Wise 3 | 4 | 100 | 1.4282 |
| Feeble | 2 | 100 | 1.4282 |
| Glass Jawed | 2 | 100 | 1.4282 |
| Martial | 2 | 100 | 1.4282 |
| Martial 2 | 3 | 100 | 1.4282 |
| Martial 3 | 4 | 100 | 1.4282 |
| Sickly | 2 | 100 | 1.4282 |
| Tough | 2 | 100 | 1.4282 |
| Tough 2 | 3 | 100 | 1.4282 |
| Tough 3 | 4 | 100 | 1.4282 |
| Tough 4 | 5 | 100 | 1.4282 |
| Affectionate 2 | 3 | 175 | 0.6308 |
| Aggressive 2 | 3 | 175 | 0.6308 |
| Bashful 2 | 3 | 175 | 0.6308 |
| Boorish 2 | 3 | 175 | 0.6308 |
| Chivalrous 2 | 3 | 175 | 0.6308 |
| Corrupt 2 | 3 | 175 | 0.6308 |
| Devoted 2 | 3 | 175 | 0.6308 |
| Disingenuous 2 | 3 | 175 | 0.6308 |
| Engaging 2 | 3 | 175 | 0.6308 |
| Foul Mouthed 2 | 3 | 175 | 0.6308 |
| Intimidating 2 | 3 | 175 | 0.6308 |
| Lawful 2 | 3 | 175 | 0.6308 |
| Protective 2 | 3 | 175 | 0.6308 |
| Pugilistic 2 | 3 | 175 | 0.6308 |
| Shady 2 | 3 | 175 | 0.6308 |
| Sincere 2 | 3 | 175 | 0.6308 |
| Suave 2 | 3 | 175 | 0.6308 |
| Traitorous 2 | 3 | 175 | 0.6308 |
| Underhanded 2 | 3 | 175 | 0.6308 |
| Unfriendly 2 | 3 | 175 | 0.6308 |
| Bright 2 | 3 | 175 | 0.6308 |
| Devious 2 | 3 | 175 | 0.6308 |
| Alluring 2 | 3 | 175 | 0.6308 |
| Beguiling 2 | 3 | 175 | 0.6308 |
| Enticing 2 | 3 | 175 | 0.6308 |
| Fertile 2 | 3 | 175 | 0.6308 |
| Hardy 2 | 3 | 175 | 0.6308 |
| Vigorous 2 | 3 | 175 | 0.6308 |
| Well Endowed 2 | 3 | 175 | 0.6308 |
| Affectionate 3 | 4 | 150 | 0.5407 |
| Aggressive 3 | 4 | 150 | 0.5407 |
| Bashful 3 | 4 | 150 | 0.5407 |
| Boorish 3 | 4 | 150 | 0.5407 |
| Corrupt 3 | 4 | 150 | 0.5407 |
| Disingenuous 3 | 4 | 150 | 0.5407 |
| Foul Mouthed 3 | 4 | 150 | 0.5407 |
| Intimidating 3 | 4 | 150 | 0.5407 |
| Lawful 3 | 4 | 150 | 0.5407 |
| Protective 3 | 4 | 150 | 0.5407 |
| Pugilistic 3 | 4 | 150 | 0.5407 |
| Shady 3 | 4 | 150 | 0.5407 |
| Sincere 3 | 4 | 150 | 0.5407 |
| Suave 3 | 4 | 150 | 0.5407 |
| Traitorous 3 | 4 | 150 | 0.5407 |
| Underhanded 3 | 4 | 150 | 0.5407 |
| Unfriendly 3 | 4 | 150 | 0.5407 |
| Bright 3 | 4 | 150 | 0.5407 |
| Devious 3 | 4 | 150 | 0.5407 |
| Alluring 3 | 4 | 150 | 0.5407 |
| Beguiling 3 | 4 | 150 | 0.5407 |
| Fertile 3 | 4 | 150 | 0.5407 |
| Hardy 3 | 4 | 150 | 0.5407 |
| Vigorous 3 | 4 | 150 | 0.5407 |
| Affectionate | 2 | 100 | 0.3605 |
| Aggressive | 2 | 100 | 0.3605 |
| Bashful | 2 | 100 | 0.3605 |
| Boorish | 2 | 100 | 0.3605 |
| Charismatic | 2 | 100 | 0.3605 |
| Chivalrous | 2 | 100 | 0.3605 |
| Corrupt | 2 | 100 | 0.3605 |
| Devoted | 2 | 100 | 0.3605 |
| Disingenuous | 2 | 100 | 0.3605 |
| Engaging | 2 | 100 | 0.3605 |
| Foul Mouthed | 2 | 100 | 0.3605 |
| Greedy | 2 | 100 | 0.3605 |
| Intimidating | 2 | 100 | 0.3605 |
| Lawful | 2 | 100 | 0.3605 |
| Likeable | 2 | 100 | 0.3605 |
| Melancholic | 2 | 100 | 0.3605 |
| Persuasive | 2 | 100 | 0.3605 |
| Protective | 2 | 100 | 0.3605 |
| Pugilistic | 2 | 100 | 0.3605 |
| Shady | 2 | 100 | 0.3605 |
| Sincere | 2 | 100 | 0.3605 |
| Suave | 2 | 100 | 0.3605 |
| Traitorous | 2 | 100 | 0.3605 |
| Underhanded | 2 | 100 | 0.3605 |
| Unfriendly | 2 | 100 | 0.3605 |
| Unreliable | 2 | 100 | 0.3605 |
| Bright | 2 | 100 | 0.3605 |
| Devious | 2 | 100 | 0.3605 |
| Impressionable | 2 | 100 | 0.3605 |
| Naive | 2 | 100 | 0.3605 |
| Alluring | 2 | 100 | 0.3605 |
| Beguiling | 2 | 100 | 0.3605 |
| Enticing | 2 | 100 | 0.3605 |
| Fertile | 2 | 100 | 0.3605 |
| Hardy | 2 | 100 | 0.3605 |
| Hemophilic | 2 | 100 | 0.3605 |
| Repulsive | 2 | 100 | 0.3605 |
| Unsightly | 2 | 100 | 0.3605 |
| Vigorous | 2 | 100 | 0.3605 |
| Well Endowed | 2 | 100 | 0.3605 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Sentinel — Q3 Impressive — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 150 | 4.3453 |
| Devoted 3 | 4 | 150 | 4.3453 |
| Fanatical 3 | 4 | 150 | 4.3453 |
| Inspiring 3 | 4 | 150 | 4.3453 |
| Staunch 3 | 4 | 150 | 4.3453 |
| Cunning 3 | 4 | 150 | 4.3453 |
| Wise 3 | 4 | 150 | 4.3453 |
| Martial 3 | 4 | 150 | 4.3453 |
| Tough 3 | 4 | 150 | 4.3453 |
| Devoted 4 | 5 | 75 | 2.1727 |
| Fanatical 4 | 5 | 75 | 2.1727 |
| Staunch 4 | 5 | 75 | 2.1727 |
| Cunning 4 | 5 | 75 | 2.1727 |
| Tough 4 | 5 | 75 | 2.1727 |
| Affectionate 3 | 4 | 150 | 1.5634 |
| Aggressive 3 | 4 | 150 | 1.5634 |
| Bashful 3 | 4 | 150 | 1.5634 |
| Boorish 3 | 4 | 150 | 1.5634 |
| Corrupt 3 | 4 | 150 | 1.5634 |
| Disingenuous 3 | 4 | 150 | 1.5634 |
| Foul Mouthed 3 | 4 | 150 | 1.5634 |
| Intimidating 3 | 4 | 150 | 1.5634 |
| Lawful 3 | 4 | 150 | 1.5634 |
| Protective 3 | 4 | 150 | 1.5634 |
| Pugilistic 3 | 4 | 150 | 1.5634 |
| Shady 3 | 4 | 150 | 1.5634 |
| Sincere 3 | 4 | 150 | 1.5634 |
| Suave 3 | 4 | 150 | 1.5634 |
| Traitorous 3 | 4 | 150 | 1.5634 |
| Underhanded 3 | 4 | 150 | 1.5634 |
| Unfriendly 3 | 4 | 150 | 1.5634 |
| Bright 3 | 4 | 150 | 1.5634 |
| Devious 3 | 4 | 150 | 1.5634 |
| Alluring 3 | 4 | 150 | 1.5634 |
| Beguiling 3 | 4 | 150 | 1.5634 |
| Fertile 3 | 4 | 150 | 1.5634 |
| Hardy 3 | 4 | 150 | 1.5634 |
| Vigorous 3 | 4 | 150 | 1.5634 |
| Affectionate 4 | 5 | 75 | 0.7817 |
| Aggressive 4 | 5 | 75 | 0.7817 |
| Bashful 4 | 5 | 75 | 0.7817 |
| Boorish 4 | 5 | 75 | 0.7817 |
| Disingenuous 4 | 5 | 75 | 0.7817 |
| Foul Mouthed 4 | 5 | 75 | 0.7817 |
| Pugilistic 4 | 5 | 75 | 0.7817 |
| Sincere 4 | 5 | 75 | 0.7817 |
| Underhanded 4 | 5 | 75 | 0.7817 |
| Unfriendly 4 | 5 | 75 | 0.7817 |
| Bright 4 | 5 | 75 | 0.7817 |
| Devious 4 | 5 | 75 | 0.7817 |
| Alluring 4 | 5 | 75 | 0.7817 |
| Beguiling 4 | 5 | 75 | 0.7817 |
| Fertile 4 | 5 | 75 | 0.7817 |
| Hardy 4 | 5 | 75 | 0.7817 |

### Sentinel — Q4 Exceptional — FREE (156 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 100 | 1.2817 |
| Chivalrous 4 | 5 | 100 | 1.2817 |
| Devoted 3 | 4 | 100 | 1.2817 |
| Devoted 4 | 5 | 100 | 1.2817 |
| Fanatical | 2 | 100 | 1.2817 |
| Fanatical 2 | 3 | 100 | 1.2817 |
| Fanatical 3 | 4 | 100 | 1.2817 |
| Fanatical 4 | 5 | 100 | 1.2817 |
| Foolish | 2 | 100 | 1.2817 |
| Inspiring | 2 | 100 | 1.2817 |
| Inspiring 2 | 3 | 100 | 1.2817 |
| Inspiring 3 | 4 | 100 | 1.2817 |
| Inspiring 4 | 5 | 100 | 1.2817 |
| Nervous | 2 | 100 | 1.2817 |
| Staunch | 2 | 100 | 1.2817 |
| Staunch 2 | 3 | 100 | 1.2817 |
| Staunch 3 | 4 | 100 | 1.2817 |
| Staunch 4 | 5 | 100 | 1.2817 |
| Cunning | 2 | 100 | 1.2817 |
| Cunning 2 | 3 | 100 | 1.2817 |
| Cunning 3 | 4 | 100 | 1.2817 |
| Cunning 4 | 5 | 100 | 1.2817 |
| Irrational | 2 | 100 | 1.2817 |
| Scattered | 2 | 100 | 1.2817 |
| Wise | 2 | 100 | 1.2817 |
| Wise 2 | 3 | 100 | 1.2817 |
| Wise 3 | 4 | 100 | 1.2817 |
| Wise 4 | 5 | 100 | 1.2817 |
| Feeble | 2 | 100 | 1.2817 |
| Glass Jawed | 2 | 100 | 1.2817 |
| Martial | 2 | 100 | 1.2817 |
| Martial 2 | 3 | 100 | 1.2817 |
| Martial 3 | 4 | 100 | 1.2817 |
| Martial 4 | 5 | 100 | 1.2817 |
| Sickly | 2 | 100 | 1.2817 |
| Tough | 2 | 100 | 1.2817 |
| Tough 2 | 3 | 100 | 1.2817 |
| Tough 3 | 4 | 100 | 1.2817 |
| Tough 4 | 5 | 100 | 1.2817 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5321 |
| Aggressive 2 | 3 | 150 | 0.5321 |
| Bashful 2 | 3 | 150 | 0.5321 |
| Boorish 2 | 3 | 150 | 0.5321 |
| Chivalrous 2 | 3 | 150 | 0.5321 |
| Corrupt 2 | 3 | 150 | 0.5321 |
| Devoted 2 | 3 | 150 | 0.5321 |
| Disingenuous 2 | 3 | 150 | 0.5321 |
| Engaging 2 | 3 | 150 | 0.5321 |
| Foul Mouthed 2 | 3 | 150 | 0.5321 |
| Intimidating 2 | 3 | 150 | 0.5321 |
| Lawful 2 | 3 | 150 | 0.5321 |
| Protective 2 | 3 | 150 | 0.5321 |
| Pugilistic 2 | 3 | 150 | 0.5321 |
| Shady 2 | 3 | 150 | 0.5321 |
| Sincere 2 | 3 | 150 | 0.5321 |
| Suave 2 | 3 | 150 | 0.5321 |
| Traitorous 2 | 3 | 150 | 0.5321 |
| Underhanded 2 | 3 | 150 | 0.5321 |
| Unfriendly 2 | 3 | 150 | 0.5321 |
| Bright 2 | 3 | 150 | 0.5321 |
| Devious 2 | 3 | 150 | 0.5321 |
| Alluring 2 | 3 | 150 | 0.5321 |
| Beguiling 2 | 3 | 150 | 0.5321 |
| Enticing 2 | 3 | 150 | 0.5321 |
| Fertile 2 | 3 | 150 | 0.5321 |
| Hardy 2 | 3 | 150 | 0.5321 |
| Vigorous 2 | 3 | 150 | 0.5321 |
| Well Endowed 2 | 3 | 150 | 0.5321 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Sentinel — Q4 Exceptional — PAID (66 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.5339 |
| Devoted 3 | 4 | 175 | 3.5339 |
| Fanatical 3 | 4 | 175 | 3.5339 |
| Inspiring 3 | 4 | 175 | 3.5339 |
| Staunch 3 | 4 | 175 | 3.5339 |
| Cunning 3 | 4 | 175 | 3.5339 |
| Wise 3 | 4 | 175 | 3.5339 |
| Martial 3 | 4 | 175 | 3.5339 |
| Tough 3 | 4 | 175 | 3.5339 |
| Chivalrous 4 | 5 | 100 | 2.0194 |
| Devoted 4 | 5 | 100 | 2.0194 |
| Fanatical 4 | 5 | 100 | 2.0194 |
| Inspiring 4 | 5 | 100 | 2.0194 |
| Staunch 4 | 5 | 100 | 2.0194 |
| Cunning 4 | 5 | 100 | 2.0194 |
| Wise 4 | 5 | 100 | 2.0194 |
| Martial 4 | 5 | 100 | 2.0194 |
| Tough 4 | 5 | 100 | 2.0194 |
| Affectionate 3 | 4 | 175 | 1.2968 |
| Aggressive 3 | 4 | 175 | 1.2968 |
| Bashful 3 | 4 | 175 | 1.2968 |
| Boorish 3 | 4 | 175 | 1.2968 |
| Corrupt 3 | 4 | 175 | 1.2968 |
| Disingenuous 3 | 4 | 175 | 1.2968 |
| Foul Mouthed 3 | 4 | 175 | 1.2968 |
| Intimidating 3 | 4 | 175 | 1.2968 |
| Lawful 3 | 4 | 175 | 1.2968 |
| Protective 3 | 4 | 175 | 1.2968 |
| Pugilistic 3 | 4 | 175 | 1.2968 |
| Shady 3 | 4 | 175 | 1.2968 |
| Sincere 3 | 4 | 175 | 1.2968 |
| Suave 3 | 4 | 175 | 1.2968 |
| Traitorous 3 | 4 | 175 | 1.2968 |
| Underhanded 3 | 4 | 175 | 1.2968 |
| Unfriendly 3 | 4 | 175 | 1.2968 |
| Bright 3 | 4 | 175 | 1.2968 |
| Devious 3 | 4 | 175 | 1.2968 |
| Alluring 3 | 4 | 175 | 1.2968 |
| Beguiling 3 | 4 | 175 | 1.2968 |
| Enticing 3 | 4 | 175 | 1.2968 |
| Fertile 3 | 4 | 175 | 1.2968 |
| Hardy 3 | 4 | 175 | 1.2968 |
| Vigorous 3 | 4 | 175 | 1.2968 |
| Well Endowed 3 | 4 | 175 | 1.2968 |
| Affectionate 4 | 5 | 100 | 0.7410 |
| Aggressive 4 | 5 | 100 | 0.7410 |
| Bashful 4 | 5 | 100 | 0.7410 |
| Boorish 4 | 5 | 100 | 0.7410 |
| Disingenuous 4 | 5 | 100 | 0.7410 |
| Foul Mouthed 4 | 5 | 100 | 0.7410 |
| Intimidating 4 | 5 | 100 | 0.7410 |
| Lawful 4 | 5 | 100 | 0.7410 |
| Pugilistic 4 | 5 | 100 | 0.7410 |
| Shady 4 | 5 | 100 | 0.7410 |
| Sincere 4 | 5 | 100 | 0.7410 |
| Suave 4 | 5 | 100 | 0.7410 |
| Underhanded 4 | 5 | 100 | 0.7410 |
| Unfriendly 4 | 5 | 100 | 0.7410 |
| Bright 4 | 5 | 100 | 0.7410 |
| Devious 4 | 5 | 100 | 0.7410 |
| Alluring 4 | 5 | 100 | 0.7410 |
| Beguiling 4 | 5 | 100 | 0.7410 |
| Fertile 4 | 5 | 100 | 0.7410 |
| Hardy 4 | 5 | 100 | 0.7410 |
| Vigorous 4 | 5 | 100 | 0.7410 |
| Well Endowed 4 | 5 | 100 | 0.7410 |

### Sentinel — Q5 Legendary — FREE (98 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 100 | 1.7851 |
| Chivalrous 4 | 5 | 100 | 1.7851 |
| Devoted 3 | 4 | 100 | 1.7851 |
| Devoted 4 | 5 | 100 | 1.7851 |
| Inspiring | 2 | 100 | 1.7851 |
| Inspiring 2 | 3 | 100 | 1.7851 |
| Inspiring 3 | 4 | 100 | 1.7851 |
| Inspiring 4 | 5 | 100 | 1.7851 |
| Staunch | 2 | 100 | 1.7851 |
| Staunch 2 | 3 | 100 | 1.7851 |
| Staunch 3 | 4 | 100 | 1.7851 |
| Staunch 4 | 5 | 100 | 1.7851 |
| Cunning | 2 | 100 | 1.7851 |
| Cunning 2 | 3 | 100 | 1.7851 |
| Cunning 3 | 4 | 100 | 1.7851 |
| Cunning 4 | 5 | 100 | 1.7851 |
| Wise | 2 | 100 | 1.7851 |
| Wise 2 | 3 | 100 | 1.7851 |
| Wise 3 | 4 | 100 | 1.7851 |
| Wise 4 | 5 | 100 | 1.7851 |
| Martial | 2 | 100 | 1.7851 |
| Martial 2 | 3 | 100 | 1.7851 |
| Martial 3 | 4 | 100 | 1.7851 |
| Martial 4 | 5 | 100 | 1.7851 |
| Tough | 2 | 100 | 1.7851 |
| Tough 2 | 3 | 100 | 1.7851 |
| Tough 3 | 4 | 100 | 1.7851 |
| Tough 4 | 5 | 100 | 1.7851 |
| Affectionate 3 | 4 | 175 | 1.0773 |
| Intimidating 3 | 4 | 175 | 1.0773 |
| Sincere 3 | 4 | 175 | 1.0773 |
| Suave 3 | 4 | 175 | 1.0773 |
| Traitorous 3 | 4 | 175 | 1.0773 |
| Underhanded 3 | 4 | 175 | 1.0773 |
| Bright 3 | 4 | 175 | 1.0773 |
| Alluring 3 | 4 | 175 | 1.0773 |
| Beguiling 3 | 4 | 175 | 1.0773 |
| Enticing 3 | 4 | 175 | 1.0773 |
| Fertile 3 | 4 | 175 | 1.0773 |
| Hardy 3 | 4 | 175 | 1.0773 |
| Vigorous 3 | 4 | 175 | 1.0773 |
| Well Endowed 3 | 4 | 175 | 1.0773 |
| Affectionate 2 | 3 | 150 | 0.9234 |
| Aggressive 2 | 3 | 150 | 0.9234 |
| Chivalrous 2 | 3 | 150 | 0.9234 |
| Devoted 2 | 3 | 150 | 0.9234 |
| Engaging 2 | 3 | 150 | 0.9234 |
| Intimidating 2 | 3 | 150 | 0.9234 |
| Lawful 2 | 3 | 150 | 0.9234 |
| Sincere 2 | 3 | 150 | 0.9234 |
| Suave 2 | 3 | 150 | 0.9234 |
| Traitorous 2 | 3 | 150 | 0.9234 |
| Underhanded 2 | 3 | 150 | 0.9234 |
| Bright 2 | 3 | 150 | 0.9234 |
| Alluring 2 | 3 | 150 | 0.9234 |
| Beguiling 2 | 3 | 150 | 0.9234 |
| Enticing 2 | 3 | 150 | 0.9234 |
| Fertile 2 | 3 | 150 | 0.9234 |
| Hardy 2 | 3 | 150 | 0.9234 |
| Vigorous 2 | 3 | 150 | 0.9234 |
| Well Endowed 2 | 3 | 150 | 0.9234 |
| Affectionate 4 | 5 | 125 | 0.7695 |
| Intimidating 4 | 5 | 125 | 0.7695 |
| Sincere 4 | 5 | 125 | 0.7695 |
| Suave 4 | 5 | 125 | 0.7695 |
| Underhanded 4 | 5 | 125 | 0.7695 |
| Bright 4 | 5 | 125 | 0.7695 |
| Devious 4 | 5 | 125 | 0.7695 |
| Alluring 4 | 5 | 125 | 0.7695 |
| Beguiling 4 | 5 | 125 | 0.7695 |
| Fertile 4 | 5 | 125 | 0.7695 |
| Hardy 4 | 5 | 125 | 0.7695 |
| Vigorous 4 | 5 | 125 | 0.7695 |
| Well Endowed 4 | 5 | 125 | 0.7695 |
| Affectionate | 2 | 50 | 0.3078 |
| Aggressive | 2 | 50 | 0.3078 |
| Charismatic | 2 | 50 | 0.3078 |
| Chivalrous | 2 | 50 | 0.3078 |
| Devoted | 2 | 50 | 0.3078 |
| Engaging | 2 | 50 | 0.3078 |
| Greedy | 2 | 50 | 0.3078 |
| Intimidating | 2 | 50 | 0.3078 |
| Lawful | 2 | 50 | 0.3078 |
| Likeable | 2 | 50 | 0.3078 |
| Persuasive | 2 | 50 | 0.3078 |
| Protective | 2 | 50 | 0.3078 |
| Sincere | 2 | 50 | 0.3078 |
| Suave | 2 | 50 | 0.3078 |
| Traitorous | 2 | 50 | 0.3078 |
| Underhanded | 2 | 50 | 0.3078 |
| Bright | 2 | 50 | 0.3078 |
| Alluring | 2 | 50 | 0.3078 |
| Beguiling | 2 | 50 | 0.3078 |
| Enticing | 2 | 50 | 0.3078 |
| Fertile | 2 | 50 | 0.3078 |
| Hardy | 2 | 50 | 0.3078 |
| Vigorous | 2 | 50 | 0.3078 |
| Well Endowed | 2 | 50 | 0.3078 |

### Sentinel — Q5 Legendary — PAID (45 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.2395 |
| Devoted 3 | 4 | 175 | 3.2395 |
| Fanatical 3 | 4 | 175 | 3.2395 |
| Inspiring 3 | 4 | 175 | 3.2395 |
| Staunch 3 | 4 | 175 | 3.2395 |
| Cunning 3 | 4 | 175 | 3.2395 |
| Wise 3 | 4 | 175 | 3.2395 |
| Martial 3 | 4 | 175 | 3.2395 |
| Tough 3 | 4 | 175 | 3.2395 |
| Chivalrous 4 | 5 | 125 | 2.3140 |
| Devoted 4 | 5 | 125 | 2.3140 |
| Fanatical 4 | 5 | 125 | 2.3140 |
| Inspiring 4 | 5 | 125 | 2.3140 |
| Staunch 4 | 5 | 125 | 2.3140 |
| Cunning 4 | 5 | 125 | 2.3140 |
| Wise 4 | 5 | 125 | 2.3140 |
| Martial 4 | 5 | 125 | 2.3140 |
| Tough 4 | 5 | 125 | 2.3140 |
| Affectionate 3 | 4 | 175 | 2.1480 |
| Intimidating 3 | 4 | 175 | 2.1480 |
| Sincere 3 | 4 | 175 | 2.1480 |
| Suave 3 | 4 | 175 | 2.1480 |
| Traitorous 3 | 4 | 175 | 2.1480 |
| Underhanded 3 | 4 | 175 | 2.1480 |
| Bright 3 | 4 | 175 | 2.1480 |
| Alluring 3 | 4 | 175 | 2.1480 |
| Beguiling 3 | 4 | 175 | 2.1480 |
| Enticing 3 | 4 | 175 | 2.1480 |
| Fertile 3 | 4 | 175 | 2.1480 |
| Hardy 3 | 4 | 175 | 2.1480 |
| Vigorous 3 | 4 | 175 | 2.1480 |
| Well Endowed 3 | 4 | 175 | 2.1480 |
| Affectionate 4 | 5 | 125 | 1.5343 |
| Intimidating 4 | 5 | 125 | 1.5343 |
| Sincere 4 | 5 | 125 | 1.5343 |
| Suave 4 | 5 | 125 | 1.5343 |
| Underhanded 4 | 5 | 125 | 1.5343 |
| Bright 4 | 5 | 125 | 1.5343 |
| Devious 4 | 5 | 125 | 1.5343 |
| Alluring 4 | 5 | 125 | 1.5343 |
| Beguiling 4 | 5 | 125 | 1.5343 |
| Fertile 4 | 5 | 125 | 1.5343 |
| Hardy 4 | 5 | 125 | 1.5343 |
| Vigorous 4 | 5 | 125 | 1.5343 |
| Well Endowed 4 | 5 | 125 | 1.5343 |

### Sentinel — Q6 Mythical — FREE (100 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 100 | 1.7851 |
| Chivalrous 4 | 5 | 100 | 1.7851 |
| Devoted 3 | 4 | 100 | 1.7851 |
| Devoted 4 | 5 | 100 | 1.7851 |
| Inspiring | 2 | 100 | 1.7851 |
| Inspiring 2 | 3 | 100 | 1.7851 |
| Inspiring 3 | 4 | 100 | 1.7851 |
| Inspiring 4 | 5 | 100 | 1.7851 |
| Staunch | 2 | 100 | 1.7851 |
| Staunch 2 | 3 | 100 | 1.7851 |
| Staunch 3 | 4 | 100 | 1.7851 |
| Staunch 4 | 5 | 100 | 1.7851 |
| Cunning | 2 | 100 | 1.7851 |
| Cunning 2 | 3 | 100 | 1.7851 |
| Cunning 3 | 4 | 100 | 1.7851 |
| Cunning 4 | 5 | 100 | 1.7851 |
| Wise | 2 | 100 | 1.7851 |
| Wise 2 | 3 | 100 | 1.7851 |
| Wise 3 | 4 | 100 | 1.7851 |
| Wise 4 | 5 | 100 | 1.7851 |
| Martial | 2 | 100 | 1.7851 |
| Martial 2 | 3 | 100 | 1.7851 |
| Martial 3 | 4 | 100 | 1.7851 |
| Martial 4 | 5 | 100 | 1.7851 |
| Tough | 2 | 100 | 1.7851 |
| Tough 2 | 3 | 100 | 1.7851 |
| Tough 3 | 4 | 100 | 1.7851 |
| Tough 4 | 5 | 100 | 1.7851 |
| Affectionate 3 | 4 | 200 | 1.2466 |
| Intimidating 3 | 4 | 200 | 1.2466 |
| Sincere 3 | 4 | 200 | 1.2466 |
| Suave 3 | 4 | 200 | 1.2466 |
| Traitorous 3 | 4 | 200 | 1.2466 |
| Underhanded 3 | 4 | 200 | 1.2466 |
| Bright 3 | 4 | 200 | 1.2466 |
| Alluring 3 | 4 | 200 | 1.2466 |
| Beguiling 3 | 4 | 200 | 1.2466 |
| Enticing 3 | 4 | 200 | 1.2466 |
| Fertile 3 | 4 | 200 | 1.2466 |
| Hardy 3 | 4 | 200 | 1.2466 |
| Vigorous 3 | 4 | 200 | 1.2466 |
| Well Endowed 3 | 4 | 200 | 1.2466 |
| Affectionate 4 | 5 | 150 | 0.9349 |
| Intimidating 4 | 5 | 150 | 0.9349 |
| Sincere 4 | 5 | 150 | 0.9349 |
| Suave 4 | 5 | 150 | 0.9349 |
| Traitorous 4 | 5 | 150 | 0.9349 |
| Underhanded 4 | 5 | 150 | 0.9349 |
| Bright 4 | 5 | 150 | 0.9349 |
| Devious 4 | 5 | 150 | 0.9349 |
| Alluring 4 | 5 | 150 | 0.9349 |
| Beguiling 4 | 5 | 150 | 0.9349 |
| Enticing 4 | 5 | 150 | 0.9349 |
| Fertile 4 | 5 | 150 | 0.9349 |
| Hardy 4 | 5 | 150 | 0.9349 |
| Vigorous 4 | 5 | 150 | 0.9349 |
| Well Endowed 4 | 5 | 150 | 0.9349 |
| Affectionate 2 | 3 | 125 | 0.7791 |
| Aggressive 2 | 3 | 125 | 0.7791 |
| Chivalrous 2 | 3 | 125 | 0.7791 |
| Devoted 2 | 3 | 125 | 0.7791 |
| Engaging 2 | 3 | 125 | 0.7791 |
| Intimidating 2 | 3 | 125 | 0.7791 |
| Lawful 2 | 3 | 125 | 0.7791 |
| Sincere 2 | 3 | 125 | 0.7791 |
| Suave 2 | 3 | 125 | 0.7791 |
| Traitorous 2 | 3 | 125 | 0.7791 |
| Underhanded 2 | 3 | 125 | 0.7791 |
| Bright 2 | 3 | 125 | 0.7791 |
| Alluring 2 | 3 | 125 | 0.7791 |
| Beguiling 2 | 3 | 125 | 0.7791 |
| Enticing 2 | 3 | 125 | 0.7791 |
| Fertile 2 | 3 | 125 | 0.7791 |
| Hardy 2 | 3 | 125 | 0.7791 |
| Vigorous 2 | 3 | 125 | 0.7791 |
| Well Endowed 2 | 3 | 125 | 0.7791 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Sentinel — Q6 Mythical — PAID (47 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 3.1736 |
| Devoted 3 | 4 | 200 | 3.1736 |
| Fanatical 3 | 4 | 200 | 3.1736 |
| Inspiring 3 | 4 | 200 | 3.1736 |
| Staunch 3 | 4 | 200 | 3.1736 |
| Cunning 3 | 4 | 200 | 3.1736 |
| Wise 3 | 4 | 200 | 3.1736 |
| Martial 3 | 4 | 200 | 3.1736 |
| Tough 3 | 4 | 200 | 3.1736 |
| Chivalrous 4 | 5 | 150 | 2.3802 |
| Devoted 4 | 5 | 150 | 2.3802 |
| Fanatical 4 | 5 | 150 | 2.3802 |
| Inspiring 4 | 5 | 150 | 2.3802 |
| Staunch 4 | 5 | 150 | 2.3802 |
| Cunning 4 | 5 | 150 | 2.3802 |
| Wise 4 | 5 | 150 | 2.3802 |
| Martial 4 | 5 | 150 | 2.3802 |
| Tough 4 | 5 | 150 | 2.3802 |
| Affectionate 3 | 4 | 200 | 1.9808 |
| Intimidating 3 | 4 | 200 | 1.9808 |
| Sincere 3 | 4 | 200 | 1.9808 |
| Suave 3 | 4 | 200 | 1.9808 |
| Traitorous 3 | 4 | 200 | 1.9808 |
| Underhanded 3 | 4 | 200 | 1.9808 |
| Bright 3 | 4 | 200 | 1.9808 |
| Alluring 3 | 4 | 200 | 1.9808 |
| Beguiling 3 | 4 | 200 | 1.9808 |
| Enticing 3 | 4 | 200 | 1.9808 |
| Fertile 3 | 4 | 200 | 1.9808 |
| Hardy 3 | 4 | 200 | 1.9808 |
| Vigorous 3 | 4 | 200 | 1.9808 |
| Well Endowed 3 | 4 | 200 | 1.9808 |
| Affectionate 4 | 5 | 150 | 1.4856 |
| Intimidating 4 | 5 | 150 | 1.4856 |
| Sincere 4 | 5 | 150 | 1.4856 |
| Suave 4 | 5 | 150 | 1.4856 |
| Traitorous 4 | 5 | 150 | 1.4856 |
| Underhanded 4 | 5 | 150 | 1.4856 |
| Bright 4 | 5 | 150 | 1.4856 |
| Devious 4 | 5 | 150 | 1.4856 |
| Alluring 4 | 5 | 150 | 1.4856 |
| Beguiling 4 | 5 | 150 | 1.4856 |
| Enticing 4 | 5 | 150 | 1.4856 |
| Fertile 4 | 5 | 150 | 1.4856 |
| Hardy 4 | 5 | 150 | 1.4856 |
| Vigorous 4 | 5 | 150 | 1.4856 |
| Well Endowed 4 | 5 | 150 | 1.4856 |

## Surveyor (`surveyor`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 138 | Greedy 2 (1.71%), Exacting 2 (1.71%), Excavator (Gem) 2 (1.71%) | 38 | Greedy 3 (5.99%) |
| 2 Normal | 161 | Greedy 2 (1.47%), Exacting 2 (1.47%), Excavator (Gem) 2 (1.47%) | 61 | Greedy 3 (2.97%) |
| 3 Impressive | 160 | Greedy 2 (1.32%), Exacting 2 (1.32%), Excavator (Gem) 2 (1.32%) | 61 | Greedy 3 (2.86%) |
| 4 Exceptional | 175 | Greedy 3 (1.22%), Exacting 3 (1.22%), Excavator (Gem) 3 (1.22%) | 76 | Greedy 3 (2.27%) |
| 5 Legendary | 125 | Greedy 3 (1.26%), Exacting 3 (1.26%), Excavator (Gem) 3 (1.26%) | 55 | Affectionate 3 (2.15%) |
| 6 Mythical | 127 | Greedy 3 (1.43%), Exacting 3 (1.43%), Excavator (Gem) 3 (1.43%) | 57 | Greedy 3 (2.04%) |

### Surveyor — Q1 Runt — FREE (138 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 2 | 3 | 225 | 1.7108 |
| Exacting 2 | 3 | 225 | 1.7108 |
| Excavator (Gem) 2 | 3 | 225 | 1.7108 |
| Excavator (Metal) 2 | 3 | 225 | 1.7108 |
| Excavator (Mineral) 2 | 3 | 225 | 1.7108 |
| Fixated (Emerald) 2 | 3 | 225 | 1.7108 |
| Fixated (Iron) 2 | 3 | 225 | 1.7108 |
| Fixated (Mercury) 2 | 3 | 225 | 1.7108 |
| Fixated (Sapphire) 2 | 3 | 225 | 1.7108 |
| Fixated (Steel) 2 | 3 | 225 | 1.7108 |
| Fixated (Sulfur) 2 | 3 | 225 | 1.7108 |
| Meticulous (Gem) 2 | 3 | 225 | 1.7108 |
| Meticulous (Metal) 2 | 3 | 225 | 1.7108 |
| Meticulous (Mineral) 2 | 3 | 225 | 1.7108 |
| Careless | 2 | 175 | 1.3306 |
| Exacting | 2 | 175 | 1.3306 |
| Excavator (Gem) | 2 | 175 | 1.3306 |
| Excavator (Metal) | 2 | 175 | 1.3306 |
| Excavator (Mineral) | 2 | 175 | 1.3306 |
| Fixated (Emerald) | 2 | 175 | 1.3306 |
| Fixated (Iron) | 2 | 175 | 1.3306 |
| Fixated (Mercury) | 2 | 175 | 1.3306 |
| Fixated (Sapphire) | 2 | 175 | 1.3306 |
| Fixated (Steel) | 2 | 175 | 1.3306 |
| Fixated (Sulfur) | 2 | 175 | 1.3306 |
| Meticulous (Gem) | 2 | 175 | 1.3306 |
| Meticulous (Metal) | 2 | 175 | 1.3306 |
| Meticulous (Mineral) | 2 | 175 | 1.3306 |
| Acrophobic | 2 | 175 | 1.3306 |
| Claustrophobic | 2 | 175 | 1.3306 |
| Affectionate 2 | 3 | 225 | 0.7342 |
| Aggressive 2 | 3 | 225 | 0.7342 |
| Bashful 2 | 3 | 225 | 0.7342 |
| Boorish 2 | 3 | 225 | 0.7342 |
| Chivalrous 2 | 3 | 225 | 0.7342 |
| Corrupt 2 | 3 | 225 | 0.7342 |
| Devoted 2 | 3 | 225 | 0.7342 |
| Disingenuous 2 | 3 | 225 | 0.7342 |
| Engaging 2 | 3 | 225 | 0.7342 |
| Foul Mouthed 2 | 3 | 225 | 0.7342 |
| Intimidating 2 | 3 | 225 | 0.7342 |
| Lawful 2 | 3 | 225 | 0.7342 |
| Protective 2 | 3 | 225 | 0.7342 |
| Pugilistic 2 | 3 | 225 | 0.7342 |
| Shady 2 | 3 | 225 | 0.7342 |
| Sincere 2 | 3 | 225 | 0.7342 |
| Suave 2 | 3 | 225 | 0.7342 |
| Traitorous 2 | 3 | 225 | 0.7342 |
| Underhanded 2 | 3 | 225 | 0.7342 |
| Unfriendly 2 | 3 | 225 | 0.7342 |
| Bright 2 | 3 | 225 | 0.7342 |
| Devious 2 | 3 | 225 | 0.7342 |
| Alluring 2 | 3 | 225 | 0.7342 |
| Beguiling 2 | 3 | 225 | 0.7342 |
| Enticing 2 | 3 | 225 | 0.7342 |
| Fertile 2 | 3 | 225 | 0.7342 |
| Hardy 2 | 3 | 225 | 0.7342 |
| Vigorous 2 | 3 | 225 | 0.7342 |
| Affectionate | 2 | 175 | 0.5710 |
| Aggressive | 2 | 175 | 0.5710 |
| Bashful | 2 | 175 | 0.5710 |
| Boorish | 2 | 175 | 0.5710 |
| Charismatic | 2 | 175 | 0.5710 |
| Chivalrous | 2 | 175 | 0.5710 |
| Corrupt | 2 | 175 | 0.5710 |
| Devoted | 2 | 175 | 0.5710 |
| Disingenuous | 2 | 175 | 0.5710 |
| Engaging | 2 | 175 | 0.5710 |
| Foul Mouthed | 2 | 175 | 0.5710 |
| Greedy | 2 | 175 | 0.5710 |
| Intimidating | 2 | 175 | 0.5710 |
| Lawful | 2 | 175 | 0.5710 |
| Likeable | 2 | 175 | 0.5710 |
| Melancholic | 2 | 175 | 0.5710 |
| Persuasive | 2 | 175 | 0.5710 |
| Protective | 2 | 175 | 0.5710 |
| Pugilistic | 2 | 175 | 0.5710 |
| Shady | 2 | 175 | 0.5710 |
| Sincere | 2 | 175 | 0.5710 |
| Suave | 2 | 175 | 0.5710 |
| Traitorous | 2 | 175 | 0.5710 |
| Underhanded | 2 | 175 | 0.5710 |
| Unfriendly | 2 | 175 | 0.5710 |
| Unreliable | 2 | 175 | 0.5710 |
| Bright | 2 | 175 | 0.5710 |
| Devious | 2 | 175 | 0.5710 |
| Impressionable | 2 | 175 | 0.5710 |
| Naive | 2 | 175 | 0.5710 |
| Gamophobic | 2 | 175 | 0.5710 |
| Genophobic | 2 | 175 | 0.5710 |
| Alluring | 2 | 175 | 0.5710 |
| Beguiling | 2 | 175 | 0.5710 |
| Enticing | 2 | 175 | 0.5710 |
| Fertile | 2 | 175 | 0.5710 |
| Hardy | 2 | 175 | 0.5710 |
| Hemophilic | 2 | 175 | 0.5710 |
| Repulsive | 2 | 175 | 0.5710 |
| Unsightly | 2 | 175 | 0.5710 |
| Vigorous | 2 | 175 | 0.5710 |
| Well Endowed | 2 | 175 | 0.5710 |
| Greedy 3 | 4 | 75 | 0.5703 |
| Exacting 3 | 4 | 75 | 0.5703 |
| Excavator (Gem) 3 | 4 | 75 | 0.5703 |
| Excavator (Metal) 3 | 4 | 75 | 0.5703 |
| Excavator (Mineral) 3 | 4 | 75 | 0.5703 |
| Meticulous (Gem) 3 | 4 | 75 | 0.5703 |
| Meticulous (Metal) 3 | 4 | 75 | 0.5703 |
| Meticulous (Mineral) 3 | 4 | 75 | 0.5703 |
| Affectionate 3 | 4 | 75 | 0.2447 |
| Aggressive 3 | 4 | 75 | 0.2447 |
| Bashful 3 | 4 | 75 | 0.2447 |
| Boorish 3 | 4 | 75 | 0.2447 |
| Corrupt 3 | 4 | 75 | 0.2447 |
| Disingenuous 3 | 4 | 75 | 0.2447 |
| Foul Mouthed 3 | 4 | 75 | 0.2447 |
| Lawful 3 | 4 | 75 | 0.2447 |
| Pugilistic 3 | 4 | 75 | 0.2447 |
| Shady 3 | 4 | 75 | 0.2447 |
| Sincere 3 | 4 | 75 | 0.2447 |
| Underhanded 3 | 4 | 75 | 0.2447 |
| Unfriendly 3 | 4 | 75 | 0.2447 |
| Bright 3 | 4 | 75 | 0.2447 |
| Devious 3 | 4 | 75 | 0.2447 |
| Alluring 3 | 4 | 75 | 0.2447 |
| Beguiling 3 | 4 | 75 | 0.2447 |
| Fertile 3 | 4 | 75 | 0.2447 |
| Hardy 3 | 4 | 75 | 0.2447 |
| Exacting 4 | 5 | 25 | 0.1901 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Surveyor — Q1 Runt — PAID (38 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 75 | 5.9904 |
| Exacting 3 | 4 | 75 | 5.9904 |
| Excavator (Gem) 3 | 4 | 75 | 5.9904 |
| Excavator (Metal) 3 | 4 | 75 | 5.9904 |
| Excavator (Mineral) 3 | 4 | 75 | 5.9904 |
| Meticulous (Gem) 3 | 4 | 75 | 5.9904 |
| Meticulous (Metal) 3 | 4 | 75 | 5.9904 |
| Meticulous (Mineral) 3 | 4 | 75 | 5.9904 |
| Affectionate 3 | 4 | 75 | 2.2424 |
| Aggressive 3 | 4 | 75 | 2.2424 |
| Bashful 3 | 4 | 75 | 2.2424 |
| Boorish 3 | 4 | 75 | 2.2424 |
| Corrupt 3 | 4 | 75 | 2.2424 |
| Disingenuous 3 | 4 | 75 | 2.2424 |
| Foul Mouthed 3 | 4 | 75 | 2.2424 |
| Lawful 3 | 4 | 75 | 2.2424 |
| Pugilistic 3 | 4 | 75 | 2.2424 |
| Shady 3 | 4 | 75 | 2.2424 |
| Sincere 3 | 4 | 75 | 2.2424 |
| Underhanded 3 | 4 | 75 | 2.2424 |
| Unfriendly 3 | 4 | 75 | 2.2424 |
| Bright 3 | 4 | 75 | 2.2424 |
| Devious 3 | 4 | 75 | 2.2424 |
| Alluring 3 | 4 | 75 | 2.2424 |
| Beguiling 3 | 4 | 75 | 2.2424 |
| Fertile 3 | 4 | 75 | 2.2424 |
| Hardy 3 | 4 | 75 | 2.2424 |
| Exacting 4 | 5 | 25 | 1.9968 |
| Affectionate 4 | 5 | 25 | 0.7475 |
| Aggressive 4 | 5 | 25 | 0.7475 |
| Bashful 4 | 5 | 25 | 0.7475 |
| Boorish 4 | 5 | 25 | 0.7475 |
| Disingenuous 4 | 5 | 25 | 0.7475 |
| Foul Mouthed 4 | 5 | 25 | 0.7475 |
| Pugilistic 4 | 5 | 25 | 0.7475 |
| Underhanded 4 | 5 | 25 | 0.7475 |
| Unfriendly 4 | 5 | 25 | 0.7475 |
| Alluring 4 | 5 | 25 | 0.7475 |

### Surveyor — Q2 Normal — FREE (161 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 2 | 3 | 200 | 1.4650 |
| Exacting 2 | 3 | 200 | 1.4650 |
| Excavator (Gem) 2 | 3 | 200 | 1.4650 |
| Excavator (Metal) 2 | 3 | 200 | 1.4650 |
| Excavator (Mineral) 2 | 3 | 200 | 1.4650 |
| Fixated (Emerald) 2 | 3 | 200 | 1.4650 |
| Fixated (Iron) 2 | 3 | 200 | 1.4650 |
| Fixated (Mercury) 2 | 3 | 200 | 1.4650 |
| Fixated (Sapphire) 2 | 3 | 200 | 1.4650 |
| Fixated (Steel) 2 | 3 | 200 | 1.4650 |
| Fixated (Sulfur) 2 | 3 | 200 | 1.4650 |
| Meticulous (Gem) 2 | 3 | 200 | 1.4650 |
| Meticulous (Metal) 2 | 3 | 200 | 1.4650 |
| Meticulous (Mineral) 2 | 3 | 200 | 1.4650 |
| Careless | 2 | 125 | 0.9156 |
| Greedy 3 | 4 | 125 | 0.9156 |
| Exacting | 2 | 125 | 0.9156 |
| Exacting 3 | 4 | 125 | 0.9156 |
| Excavator (Gem) | 2 | 125 | 0.9156 |
| Excavator (Gem) 3 | 4 | 125 | 0.9156 |
| Excavator (Metal) | 2 | 125 | 0.9156 |
| Excavator (Metal) 3 | 4 | 125 | 0.9156 |
| Excavator (Mineral) | 2 | 125 | 0.9156 |
| Excavator (Mineral) 3 | 4 | 125 | 0.9156 |
| Fixated (Emerald) | 2 | 125 | 0.9156 |
| Fixated (Emerald) 3 | 4 | 125 | 0.9156 |
| Fixated (Iron) | 2 | 125 | 0.9156 |
| Fixated (Iron) 3 | 4 | 125 | 0.9156 |
| Fixated (Mercury) | 2 | 125 | 0.9156 |
| Fixated (Mercury) 3 | 4 | 125 | 0.9156 |
| Fixated (Sapphire) | 2 | 125 | 0.9156 |
| Fixated (Sapphire) 3 | 4 | 125 | 0.9156 |
| Fixated (Steel) | 2 | 125 | 0.9156 |
| Fixated (Steel) 3 | 4 | 125 | 0.9156 |
| Fixated (Sulfur) | 2 | 125 | 0.9156 |
| Fixated (Sulfur) 3 | 4 | 125 | 0.9156 |
| Meticulous (Gem) | 2 | 125 | 0.9156 |
| Meticulous (Gem) 3 | 4 | 125 | 0.9156 |
| Meticulous (Metal) | 2 | 125 | 0.9156 |
| Meticulous (Metal) 3 | 4 | 125 | 0.9156 |
| Meticulous (Mineral) | 2 | 125 | 0.9156 |
| Meticulous (Mineral) 3 | 4 | 125 | 0.9156 |
| Claustrophobic | 2 | 125 | 0.9156 |
| Affectionate 2 | 3 | 200 | 0.6792 |
| Aggressive 2 | 3 | 200 | 0.6792 |
| Bashful 2 | 3 | 200 | 0.6792 |
| Boorish 2 | 3 | 200 | 0.6792 |
| Chivalrous 2 | 3 | 200 | 0.6792 |
| Corrupt 2 | 3 | 200 | 0.6792 |
| Devoted 2 | 3 | 200 | 0.6792 |
| Disingenuous 2 | 3 | 200 | 0.6792 |
| Engaging 2 | 3 | 200 | 0.6792 |
| Foul Mouthed 2 | 3 | 200 | 0.6792 |
| Intimidating 2 | 3 | 200 | 0.6792 |
| Lawful 2 | 3 | 200 | 0.6792 |
| Protective 2 | 3 | 200 | 0.6792 |
| Pugilistic 2 | 3 | 200 | 0.6792 |
| Shady 2 | 3 | 200 | 0.6792 |
| Sincere 2 | 3 | 200 | 0.6792 |
| Suave 2 | 3 | 200 | 0.6792 |
| Traitorous 2 | 3 | 200 | 0.6792 |
| Underhanded 2 | 3 | 200 | 0.6792 |
| Unfriendly 2 | 3 | 200 | 0.6792 |
| Bright 2 | 3 | 200 | 0.6792 |
| Devious 2 | 3 | 200 | 0.6792 |
| Alluring 2 | 3 | 200 | 0.6792 |
| Beguiling 2 | 3 | 200 | 0.6792 |
| Enticing 2 | 3 | 200 | 0.6792 |
| Fertile 2 | 3 | 200 | 0.6792 |
| Hardy 2 | 3 | 200 | 0.6792 |
| Vigorous 2 | 3 | 200 | 0.6792 |
| Well Endowed 2 | 3 | 200 | 0.6792 |
| Affectionate | 2 | 125 | 0.4245 |
| Affectionate 3 | 4 | 125 | 0.4245 |
| Aggressive | 2 | 125 | 0.4245 |
| Aggressive 3 | 4 | 125 | 0.4245 |
| Bashful | 2 | 125 | 0.4245 |
| Bashful 3 | 4 | 125 | 0.4245 |
| Boorish | 2 | 125 | 0.4245 |
| Boorish 3 | 4 | 125 | 0.4245 |
| Charismatic | 2 | 125 | 0.4245 |
| Chivalrous | 2 | 125 | 0.4245 |
| Corrupt | 2 | 125 | 0.4245 |
| Corrupt 3 | 4 | 125 | 0.4245 |
| Devoted | 2 | 125 | 0.4245 |
| Disingenuous | 2 | 125 | 0.4245 |
| Disingenuous 3 | 4 | 125 | 0.4245 |
| Engaging | 2 | 125 | 0.4245 |
| Foul Mouthed | 2 | 125 | 0.4245 |
| Foul Mouthed 3 | 4 | 125 | 0.4245 |
| Greedy | 2 | 125 | 0.4245 |
| Intimidating | 2 | 125 | 0.4245 |
| Intimidating 3 | 4 | 125 | 0.4245 |
| Lawful | 2 | 125 | 0.4245 |
| Lawful 3 | 4 | 125 | 0.4245 |
| Likeable | 2 | 125 | 0.4245 |
| Melancholic | 2 | 125 | 0.4245 |
| Persuasive | 2 | 125 | 0.4245 |
| Protective | 2 | 125 | 0.4245 |
| Protective 3 | 4 | 125 | 0.4245 |
| Pugilistic | 2 | 125 | 0.4245 |
| Pugilistic 3 | 4 | 125 | 0.4245 |
| Shady | 2 | 125 | 0.4245 |
| Shady 3 | 4 | 125 | 0.4245 |
| Sincere | 2 | 125 | 0.4245 |
| Sincere 3 | 4 | 125 | 0.4245 |
| Suave | 2 | 125 | 0.4245 |
| Suave 3 | 4 | 125 | 0.4245 |
| Traitorous | 2 | 125 | 0.4245 |
| Traitorous 3 | 4 | 125 | 0.4245 |
| Underhanded | 2 | 125 | 0.4245 |
| Underhanded 3 | 4 | 125 | 0.4245 |
| Unfriendly | 2 | 125 | 0.4245 |
| Unfriendly 3 | 4 | 125 | 0.4245 |
| Unreliable | 2 | 125 | 0.4245 |
| Bright | 2 | 125 | 0.4245 |
| Bright 3 | 4 | 125 | 0.4245 |
| Devious | 2 | 125 | 0.4245 |
| Devious 3 | 4 | 125 | 0.4245 |
| Impressionable | 2 | 125 | 0.4245 |
| Naive | 2 | 125 | 0.4245 |
| Genophobic | 2 | 125 | 0.4245 |
| Alluring | 2 | 125 | 0.4245 |
| Alluring 3 | 4 | 125 | 0.4245 |
| Beguiling | 2 | 125 | 0.4245 |
| Beguiling 3 | 4 | 125 | 0.4245 |
| Enticing | 2 | 125 | 0.4245 |
| Fertile | 2 | 125 | 0.4245 |
| Fertile 3 | 4 | 125 | 0.4245 |
| Hardy | 2 | 125 | 0.4245 |
| Hardy 3 | 4 | 125 | 0.4245 |
| Hemophilic | 2 | 125 | 0.4245 |
| Repulsive | 2 | 125 | 0.4245 |
| Unsightly | 2 | 125 | 0.4245 |
| Vigorous | 2 | 125 | 0.4245 |
| Vigorous 3 | 4 | 125 | 0.4245 |
| Well Endowed | 2 | 125 | 0.4245 |
| Corrupt 4 | 5 | 50 | 0.3662 |
| Exacting 4 | 5 | 50 | 0.3662 |
| Excavator (Gem) 4 | 5 | 50 | 0.3662 |
| Excavator (Metal) 4 | 5 | 50 | 0.3662 |
| Excavator (Mineral) 4 | 5 | 50 | 0.3662 |
| Meticulous (Gem) 4 | 5 | 50 | 0.3662 |
| Meticulous (Metal) 4 | 5 | 50 | 0.3662 |
| Meticulous (Mineral) 4 | 5 | 50 | 0.3662 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Surveyor — Q2 Normal — PAID (61 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 125 | 2.9748 |
| Exacting 3 | 4 | 125 | 2.9748 |
| Excavator (Gem) 3 | 4 | 125 | 2.9748 |
| Excavator (Metal) 3 | 4 | 125 | 2.9748 |
| Excavator (Mineral) 3 | 4 | 125 | 2.9748 |
| Fixated (Emerald) 3 | 4 | 125 | 2.9748 |
| Fixated (Iron) 3 | 4 | 125 | 2.9748 |
| Fixated (Mercury) 3 | 4 | 125 | 2.9748 |
| Fixated (Sapphire) 3 | 4 | 125 | 2.9748 |
| Fixated (Steel) 3 | 4 | 125 | 2.9748 |
| Fixated (Sulfur) 3 | 4 | 125 | 2.9748 |
| Meticulous (Gem) 3 | 4 | 125 | 2.9748 |
| Meticulous (Metal) 3 | 4 | 125 | 2.9748 |
| Meticulous (Mineral) 3 | 4 | 125 | 2.9748 |
| Affectionate 3 | 4 | 125 | 1.6455 |
| Aggressive 3 | 4 | 125 | 1.6455 |
| Bashful 3 | 4 | 125 | 1.6455 |
| Boorish 3 | 4 | 125 | 1.6455 |
| Corrupt 3 | 4 | 125 | 1.6455 |
| Disingenuous 3 | 4 | 125 | 1.6455 |
| Foul Mouthed 3 | 4 | 125 | 1.6455 |
| Intimidating 3 | 4 | 125 | 1.6455 |
| Lawful 3 | 4 | 125 | 1.6455 |
| Protective 3 | 4 | 125 | 1.6455 |
| Pugilistic 3 | 4 | 125 | 1.6455 |
| Shady 3 | 4 | 125 | 1.6455 |
| Sincere 3 | 4 | 125 | 1.6455 |
| Suave 3 | 4 | 125 | 1.6455 |
| Traitorous 3 | 4 | 125 | 1.6455 |
| Underhanded 3 | 4 | 125 | 1.6455 |
| Unfriendly 3 | 4 | 125 | 1.6455 |
| Bright 3 | 4 | 125 | 1.6455 |
| Devious 3 | 4 | 125 | 1.6455 |
| Alluring 3 | 4 | 125 | 1.6455 |
| Beguiling 3 | 4 | 125 | 1.6455 |
| Fertile 3 | 4 | 125 | 1.6455 |
| Hardy 3 | 4 | 125 | 1.6455 |
| Vigorous 3 | 4 | 125 | 1.6455 |
| Exacting 4 | 5 | 50 | 1.1899 |
| Excavator (Gem) 4 | 5 | 50 | 1.1899 |
| Excavator (Metal) 4 | 5 | 50 | 1.1899 |
| Excavator (Mineral) 4 | 5 | 50 | 1.1899 |
| Meticulous (Gem) 4 | 5 | 50 | 1.1899 |
| Meticulous (Metal) 4 | 5 | 50 | 1.1899 |
| Meticulous (Mineral) 4 | 5 | 50 | 1.1899 |
| Affectionate 4 | 5 | 50 | 0.6582 |
| Aggressive 4 | 5 | 50 | 0.6582 |
| Bashful 4 | 5 | 50 | 0.6582 |
| Boorish 4 | 5 | 50 | 0.6582 |
| Disingenuous 4 | 5 | 50 | 0.6582 |
| Foul Mouthed 4 | 5 | 50 | 0.6582 |
| Pugilistic 4 | 5 | 50 | 0.6582 |
| Sincere 4 | 5 | 50 | 0.6582 |
| Underhanded 4 | 5 | 50 | 0.6582 |
| Unfriendly 4 | 5 | 50 | 0.6582 |
| Bright 4 | 5 | 50 | 0.6582 |
| Devious 4 | 5 | 50 | 0.6582 |
| Alluring 4 | 5 | 50 | 0.6582 |
| Beguiling 4 | 5 | 50 | 0.6582 |
| Fertile 4 | 5 | 50 | 0.6582 |
| Hardy 4 | 5 | 50 | 0.6582 |

### Surveyor — Q3 Impressive — FREE (160 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 2 | 3 | 175 | 1.3156 |
| Exacting 2 | 3 | 175 | 1.3156 |
| Excavator (Gem) 2 | 3 | 175 | 1.3156 |
| Excavator (Metal) 2 | 3 | 175 | 1.3156 |
| Excavator (Mineral) 2 | 3 | 175 | 1.3156 |
| Fixated (Emerald) 2 | 3 | 175 | 1.3156 |
| Fixated (Iron) 2 | 3 | 175 | 1.3156 |
| Fixated (Mercury) 2 | 3 | 175 | 1.3156 |
| Fixated (Sapphire) 2 | 3 | 175 | 1.3156 |
| Fixated (Steel) 2 | 3 | 175 | 1.3156 |
| Fixated (Sulfur) 2 | 3 | 175 | 1.3156 |
| Meticulous (Gem) 2 | 3 | 175 | 1.3156 |
| Meticulous (Metal) 2 | 3 | 175 | 1.3156 |
| Meticulous (Mineral) 2 | 3 | 175 | 1.3156 |
| Greedy 3 | 4 | 150 | 1.1276 |
| Exacting 3 | 4 | 150 | 1.1276 |
| Excavator (Gem) 3 | 4 | 150 | 1.1276 |
| Excavator (Metal) 3 | 4 | 150 | 1.1276 |
| Excavator (Mineral) 3 | 4 | 150 | 1.1276 |
| Fixated (Emerald) 3 | 4 | 150 | 1.1276 |
| Fixated (Iron) 3 | 4 | 150 | 1.1276 |
| Fixated (Mercury) 3 | 4 | 150 | 1.1276 |
| Fixated (Sapphire) 3 | 4 | 150 | 1.1276 |
| Fixated (Steel) 3 | 4 | 150 | 1.1276 |
| Fixated (Sulfur) 3 | 4 | 150 | 1.1276 |
| Meticulous (Gem) 3 | 4 | 150 | 1.1276 |
| Meticulous (Metal) 3 | 4 | 150 | 1.1276 |
| Meticulous (Mineral) 3 | 4 | 150 | 1.1276 |
| Careless | 2 | 100 | 0.7518 |
| Exacting | 2 | 100 | 0.7518 |
| Excavator (Gem) | 2 | 100 | 0.7518 |
| Excavator (Metal) | 2 | 100 | 0.7518 |
| Excavator (Mineral) | 2 | 100 | 0.7518 |
| Fixated (Emerald) | 2 | 100 | 0.7518 |
| Fixated (Iron) | 2 | 100 | 0.7518 |
| Fixated (Mercury) | 2 | 100 | 0.7518 |
| Fixated (Sapphire) | 2 | 100 | 0.7518 |
| Fixated (Steel) | 2 | 100 | 0.7518 |
| Fixated (Sulfur) | 2 | 100 | 0.7518 |
| Meticulous (Gem) | 2 | 100 | 0.7518 |
| Meticulous (Metal) | 2 | 100 | 0.7518 |
| Meticulous (Mineral) | 2 | 100 | 0.7518 |
| Claustrophobic | 2 | 100 | 0.7518 |
| Affectionate 2 | 3 | 175 | 0.6307 |
| Aggressive 2 | 3 | 175 | 0.6307 |
| Bashful 2 | 3 | 175 | 0.6307 |
| Boorish 2 | 3 | 175 | 0.6307 |
| Chivalrous 2 | 3 | 175 | 0.6307 |
| Corrupt 2 | 3 | 175 | 0.6307 |
| Devoted 2 | 3 | 175 | 0.6307 |
| Disingenuous 2 | 3 | 175 | 0.6307 |
| Engaging 2 | 3 | 175 | 0.6307 |
| Foul Mouthed 2 | 3 | 175 | 0.6307 |
| Intimidating 2 | 3 | 175 | 0.6307 |
| Lawful 2 | 3 | 175 | 0.6307 |
| Protective 2 | 3 | 175 | 0.6307 |
| Pugilistic 2 | 3 | 175 | 0.6307 |
| Shady 2 | 3 | 175 | 0.6307 |
| Sincere 2 | 3 | 175 | 0.6307 |
| Suave 2 | 3 | 175 | 0.6307 |
| Traitorous 2 | 3 | 175 | 0.6307 |
| Underhanded 2 | 3 | 175 | 0.6307 |
| Unfriendly 2 | 3 | 175 | 0.6307 |
| Bright 2 | 3 | 175 | 0.6307 |
| Devious 2 | 3 | 175 | 0.6307 |
| Alluring 2 | 3 | 175 | 0.6307 |
| Beguiling 2 | 3 | 175 | 0.6307 |
| Enticing 2 | 3 | 175 | 0.6307 |
| Fertile 2 | 3 | 175 | 0.6307 |
| Hardy 2 | 3 | 175 | 0.6307 |
| Vigorous 2 | 3 | 175 | 0.6307 |
| Well Endowed 2 | 3 | 175 | 0.6307 |
| Corrupt 4 | 5 | 75 | 0.5638 |
| Exacting 4 | 5 | 75 | 0.5638 |
| Excavator (Gem) 4 | 5 | 75 | 0.5638 |
| Excavator (Metal) 4 | 5 | 75 | 0.5638 |
| Excavator (Mineral) 4 | 5 | 75 | 0.5638 |
| Meticulous (Gem) 4 | 5 | 75 | 0.5638 |
| Meticulous (Metal) 4 | 5 | 75 | 0.5638 |
| Meticulous (Mineral) 4 | 5 | 75 | 0.5638 |
| Affectionate 3 | 4 | 150 | 0.5406 |
| Aggressive 3 | 4 | 150 | 0.5406 |
| Bashful 3 | 4 | 150 | 0.5406 |
| Boorish 3 | 4 | 150 | 0.5406 |
| Corrupt 3 | 4 | 150 | 0.5406 |
| Disingenuous 3 | 4 | 150 | 0.5406 |
| Foul Mouthed 3 | 4 | 150 | 0.5406 |
| Intimidating 3 | 4 | 150 | 0.5406 |
| Lawful 3 | 4 | 150 | 0.5406 |
| Protective 3 | 4 | 150 | 0.5406 |
| Pugilistic 3 | 4 | 150 | 0.5406 |
| Shady 3 | 4 | 150 | 0.5406 |
| Sincere 3 | 4 | 150 | 0.5406 |
| Suave 3 | 4 | 150 | 0.5406 |
| Traitorous 3 | 4 | 150 | 0.5406 |
| Underhanded 3 | 4 | 150 | 0.5406 |
| Unfriendly 3 | 4 | 150 | 0.5406 |
| Bright 3 | 4 | 150 | 0.5406 |
| Devious 3 | 4 | 150 | 0.5406 |
| Alluring 3 | 4 | 150 | 0.5406 |
| Beguiling 3 | 4 | 150 | 0.5406 |
| Fertile 3 | 4 | 150 | 0.5406 |
| Hardy 3 | 4 | 150 | 0.5406 |
| Vigorous 3 | 4 | 150 | 0.5406 |
| Affectionate | 2 | 100 | 0.3604 |
| Aggressive | 2 | 100 | 0.3604 |
| Bashful | 2 | 100 | 0.3604 |
| Boorish | 2 | 100 | 0.3604 |
| Charismatic | 2 | 100 | 0.3604 |
| Chivalrous | 2 | 100 | 0.3604 |
| Corrupt | 2 | 100 | 0.3604 |
| Devoted | 2 | 100 | 0.3604 |
| Disingenuous | 2 | 100 | 0.3604 |
| Engaging | 2 | 100 | 0.3604 |
| Foul Mouthed | 2 | 100 | 0.3604 |
| Greedy | 2 | 100 | 0.3604 |
| Intimidating | 2 | 100 | 0.3604 |
| Lawful | 2 | 100 | 0.3604 |
| Likeable | 2 | 100 | 0.3604 |
| Melancholic | 2 | 100 | 0.3604 |
| Persuasive | 2 | 100 | 0.3604 |
| Protective | 2 | 100 | 0.3604 |
| Pugilistic | 2 | 100 | 0.3604 |
| Shady | 2 | 100 | 0.3604 |
| Sincere | 2 | 100 | 0.3604 |
| Suave | 2 | 100 | 0.3604 |
| Traitorous | 2 | 100 | 0.3604 |
| Underhanded | 2 | 100 | 0.3604 |
| Unfriendly | 2 | 100 | 0.3604 |
| Unreliable | 2 | 100 | 0.3604 |
| Bright | 2 | 100 | 0.3604 |
| Devious | 2 | 100 | 0.3604 |
| Impressionable | 2 | 100 | 0.3604 |
| Naive | 2 | 100 | 0.3604 |
| Alluring | 2 | 100 | 0.3604 |
| Beguiling | 2 | 100 | 0.3604 |
| Enticing | 2 | 100 | 0.3604 |
| Fertile | 2 | 100 | 0.3604 |
| Hardy | 2 | 100 | 0.3604 |
| Hemophilic | 2 | 100 | 0.3604 |
| Repulsive | 2 | 100 | 0.3604 |
| Unsightly | 2 | 100 | 0.3604 |
| Vigorous | 2 | 100 | 0.3604 |
| Well Endowed | 2 | 100 | 0.3604 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Surveyor — Q3 Impressive — PAID (61 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 150 | 2.8561 |
| Exacting 3 | 4 | 150 | 2.8561 |
| Excavator (Gem) 3 | 4 | 150 | 2.8561 |
| Excavator (Metal) 3 | 4 | 150 | 2.8561 |
| Excavator (Mineral) 3 | 4 | 150 | 2.8561 |
| Fixated (Emerald) 3 | 4 | 150 | 2.8561 |
| Fixated (Iron) 3 | 4 | 150 | 2.8561 |
| Fixated (Mercury) 3 | 4 | 150 | 2.8561 |
| Fixated (Sapphire) 3 | 4 | 150 | 2.8561 |
| Fixated (Steel) 3 | 4 | 150 | 2.8561 |
| Fixated (Sulfur) 3 | 4 | 150 | 2.8561 |
| Meticulous (Gem) 3 | 4 | 150 | 2.8561 |
| Meticulous (Metal) 3 | 4 | 150 | 2.8561 |
| Meticulous (Mineral) 3 | 4 | 150 | 2.8561 |
| Affectionate 3 | 4 | 150 | 1.5631 |
| Aggressive 3 | 4 | 150 | 1.5631 |
| Bashful 3 | 4 | 150 | 1.5631 |
| Boorish 3 | 4 | 150 | 1.5631 |
| Corrupt 3 | 4 | 150 | 1.5631 |
| Disingenuous 3 | 4 | 150 | 1.5631 |
| Foul Mouthed 3 | 4 | 150 | 1.5631 |
| Intimidating 3 | 4 | 150 | 1.5631 |
| Lawful 3 | 4 | 150 | 1.5631 |
| Protective 3 | 4 | 150 | 1.5631 |
| Pugilistic 3 | 4 | 150 | 1.5631 |
| Shady 3 | 4 | 150 | 1.5631 |
| Sincere 3 | 4 | 150 | 1.5631 |
| Suave 3 | 4 | 150 | 1.5631 |
| Traitorous 3 | 4 | 150 | 1.5631 |
| Underhanded 3 | 4 | 150 | 1.5631 |
| Unfriendly 3 | 4 | 150 | 1.5631 |
| Bright 3 | 4 | 150 | 1.5631 |
| Devious 3 | 4 | 150 | 1.5631 |
| Alluring 3 | 4 | 150 | 1.5631 |
| Beguiling 3 | 4 | 150 | 1.5631 |
| Fertile 3 | 4 | 150 | 1.5631 |
| Hardy 3 | 4 | 150 | 1.5631 |
| Vigorous 3 | 4 | 150 | 1.5631 |
| Exacting 4 | 5 | 75 | 1.4280 |
| Excavator (Gem) 4 | 5 | 75 | 1.4280 |
| Excavator (Metal) 4 | 5 | 75 | 1.4280 |
| Excavator (Mineral) 4 | 5 | 75 | 1.4280 |
| Meticulous (Gem) 4 | 5 | 75 | 1.4280 |
| Meticulous (Metal) 4 | 5 | 75 | 1.4280 |
| Meticulous (Mineral) 4 | 5 | 75 | 1.4280 |
| Affectionate 4 | 5 | 75 | 0.7815 |
| Aggressive 4 | 5 | 75 | 0.7815 |
| Bashful 4 | 5 | 75 | 0.7815 |
| Boorish 4 | 5 | 75 | 0.7815 |
| Disingenuous 4 | 5 | 75 | 0.7815 |
| Foul Mouthed 4 | 5 | 75 | 0.7815 |
| Pugilistic 4 | 5 | 75 | 0.7815 |
| Sincere 4 | 5 | 75 | 0.7815 |
| Underhanded 4 | 5 | 75 | 0.7815 |
| Unfriendly 4 | 5 | 75 | 0.7815 |
| Bright 4 | 5 | 75 | 0.7815 |
| Devious 4 | 5 | 75 | 0.7815 |
| Alluring 4 | 5 | 75 | 0.7815 |
| Beguiling 4 | 5 | 75 | 0.7815 |
| Fertile 4 | 5 | 75 | 0.7815 |
| Hardy 4 | 5 | 75 | 0.7815 |

### Surveyor — Q4 Exceptional — FREE (175 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 175 | 1.2193 |
| Exacting 3 | 4 | 175 | 1.2193 |
| Excavator (Gem) 3 | 4 | 175 | 1.2193 |
| Excavator (Metal) 3 | 4 | 175 | 1.2193 |
| Excavator (Mineral) 3 | 4 | 175 | 1.2193 |
| Fixated (Emerald) 3 | 4 | 175 | 1.2193 |
| Fixated (Iron) 3 | 4 | 175 | 1.2193 |
| Fixated (Mercury) 3 | 4 | 175 | 1.2193 |
| Fixated (Sapphire) 3 | 4 | 175 | 1.2193 |
| Fixated (Steel) 3 | 4 | 175 | 1.2193 |
| Fixated (Sulfur) 3 | 4 | 175 | 1.2193 |
| Meticulous (Gem) 3 | 4 | 175 | 1.2193 |
| Meticulous (Metal) 3 | 4 | 175 | 1.2193 |
| Meticulous (Mineral) 3 | 4 | 175 | 1.2193 |
| Greedy 2 | 3 | 150 | 1.0452 |
| Exacting 2 | 3 | 150 | 1.0452 |
| Excavator (Gem) 2 | 3 | 150 | 1.0452 |
| Excavator (Metal) 2 | 3 | 150 | 1.0452 |
| Excavator (Mineral) 2 | 3 | 150 | 1.0452 |
| Fixated (Emerald) 2 | 3 | 150 | 1.0452 |
| Fixated (Iron) 2 | 3 | 150 | 1.0452 |
| Fixated (Mercury) 2 | 3 | 150 | 1.0452 |
| Fixated (Sapphire) 2 | 3 | 150 | 1.0452 |
| Fixated (Steel) 2 | 3 | 150 | 1.0452 |
| Fixated (Sulfur) 2 | 3 | 150 | 1.0452 |
| Meticulous (Gem) 2 | 3 | 150 | 1.0452 |
| Meticulous (Metal) 2 | 3 | 150 | 1.0452 |
| Meticulous (Mineral) 2 | 3 | 150 | 1.0452 |
| Corrupt 4 | 5 | 100 | 0.6968 |
| Greedy 4 | 5 | 100 | 0.6968 |
| Exacting 4 | 5 | 100 | 0.6968 |
| Excavator (Gem) 4 | 5 | 100 | 0.6968 |
| Excavator (Metal) 4 | 5 | 100 | 0.6968 |
| Excavator (Mineral) 4 | 5 | 100 | 0.6968 |
| Fixated (Emerald) 4 | 5 | 100 | 0.6968 |
| Fixated (Iron) 4 | 5 | 100 | 0.6968 |
| Fixated (Mercury) 4 | 5 | 100 | 0.6968 |
| Fixated (Sapphire) 4 | 5 | 100 | 0.6968 |
| Fixated (Steel) 4 | 5 | 100 | 0.6968 |
| Fixated (Sulfur) 4 | 5 | 100 | 0.6968 |
| Meticulous (Gem) 4 | 5 | 100 | 0.6968 |
| Meticulous (Metal) 4 | 5 | 100 | 0.6968 |
| Meticulous (Mineral) 4 | 5 | 100 | 0.6968 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5320 |
| Aggressive 2 | 3 | 150 | 0.5320 |
| Bashful 2 | 3 | 150 | 0.5320 |
| Boorish 2 | 3 | 150 | 0.5320 |
| Chivalrous 2 | 3 | 150 | 0.5320 |
| Corrupt 2 | 3 | 150 | 0.5320 |
| Devoted 2 | 3 | 150 | 0.5320 |
| Disingenuous 2 | 3 | 150 | 0.5320 |
| Engaging 2 | 3 | 150 | 0.5320 |
| Foul Mouthed 2 | 3 | 150 | 0.5320 |
| Intimidating 2 | 3 | 150 | 0.5320 |
| Lawful 2 | 3 | 150 | 0.5320 |
| Protective 2 | 3 | 150 | 0.5320 |
| Pugilistic 2 | 3 | 150 | 0.5320 |
| Shady 2 | 3 | 150 | 0.5320 |
| Sincere 2 | 3 | 150 | 0.5320 |
| Suave 2 | 3 | 150 | 0.5320 |
| Traitorous 2 | 3 | 150 | 0.5320 |
| Underhanded 2 | 3 | 150 | 0.5320 |
| Unfriendly 2 | 3 | 150 | 0.5320 |
| Bright 2 | 3 | 150 | 0.5320 |
| Devious 2 | 3 | 150 | 0.5320 |
| Alluring 2 | 3 | 150 | 0.5320 |
| Beguiling 2 | 3 | 150 | 0.5320 |
| Enticing 2 | 3 | 150 | 0.5320 |
| Fertile 2 | 3 | 150 | 0.5320 |
| Hardy 2 | 3 | 150 | 0.5320 |
| Vigorous 2 | 3 | 150 | 0.5320 |
| Well Endowed 2 | 3 | 150 | 0.5320 |
| Careless | 2 | 75 | 0.5226 |
| Exacting | 2 | 75 | 0.5226 |
| Excavator (Gem) | 2 | 75 | 0.5226 |
| Excavator (Metal) | 2 | 75 | 0.5226 |
| Excavator (Mineral) | 2 | 75 | 0.5226 |
| Fixated (Emerald) | 2 | 75 | 0.5226 |
| Fixated (Iron) | 2 | 75 | 0.5226 |
| Fixated (Mercury) | 2 | 75 | 0.5226 |
| Fixated (Sapphire) | 2 | 75 | 0.5226 |
| Fixated (Steel) | 2 | 75 | 0.5226 |
| Fixated (Sulfur) | 2 | 75 | 0.5226 |
| Meticulous (Gem) | 2 | 75 | 0.5226 |
| Meticulous (Metal) | 2 | 75 | 0.5226 |
| Meticulous (Mineral) | 2 | 75 | 0.5226 |
| Claustrophobic | 2 | 75 | 0.5226 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Surveyor — Q4 Exceptional — PAID (76 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 175 | 2.2721 |
| Exacting 3 | 4 | 175 | 2.2721 |
| Excavator (Gem) 3 | 4 | 175 | 2.2721 |
| Excavator (Metal) 3 | 4 | 175 | 2.2721 |
| Excavator (Mineral) 3 | 4 | 175 | 2.2721 |
| Fixated (Emerald) 3 | 4 | 175 | 2.2721 |
| Fixated (Iron) 3 | 4 | 175 | 2.2721 |
| Fixated (Mercury) 3 | 4 | 175 | 2.2721 |
| Fixated (Sapphire) 3 | 4 | 175 | 2.2721 |
| Fixated (Steel) 3 | 4 | 175 | 2.2721 |
| Fixated (Sulfur) 3 | 4 | 175 | 2.2721 |
| Meticulous (Gem) 3 | 4 | 175 | 2.2721 |
| Meticulous (Metal) 3 | 4 | 175 | 2.2721 |
| Meticulous (Mineral) 3 | 4 | 175 | 2.2721 |
| Greedy 4 | 5 | 100 | 1.2984 |
| Exacting 4 | 5 | 100 | 1.2984 |
| Excavator (Gem) 4 | 5 | 100 | 1.2984 |
| Excavator (Metal) 4 | 5 | 100 | 1.2984 |
| Excavator (Mineral) 4 | 5 | 100 | 1.2984 |
| Fixated (Emerald) 4 | 5 | 100 | 1.2984 |
| Fixated (Iron) 4 | 5 | 100 | 1.2984 |
| Fixated (Mercury) 4 | 5 | 100 | 1.2984 |
| Fixated (Sapphire) 4 | 5 | 100 | 1.2984 |
| Fixated (Steel) 4 | 5 | 100 | 1.2984 |
| Fixated (Sulfur) 4 | 5 | 100 | 1.2984 |
| Meticulous (Gem) 4 | 5 | 100 | 1.2984 |
| Meticulous (Metal) 4 | 5 | 100 | 1.2984 |
| Meticulous (Mineral) 4 | 5 | 100 | 1.2984 |
| Affectionate 3 | 4 | 175 | 1.2966 |
| Aggressive 3 | 4 | 175 | 1.2966 |
| Bashful 3 | 4 | 175 | 1.2966 |
| Boorish 3 | 4 | 175 | 1.2966 |
| Corrupt 3 | 4 | 175 | 1.2966 |
| Disingenuous 3 | 4 | 175 | 1.2966 |
| Foul Mouthed 3 | 4 | 175 | 1.2966 |
| Intimidating 3 | 4 | 175 | 1.2966 |
| Lawful 3 | 4 | 175 | 1.2966 |
| Protective 3 | 4 | 175 | 1.2966 |
| Pugilistic 3 | 4 | 175 | 1.2966 |
| Shady 3 | 4 | 175 | 1.2966 |
| Sincere 3 | 4 | 175 | 1.2966 |
| Suave 3 | 4 | 175 | 1.2966 |
| Traitorous 3 | 4 | 175 | 1.2966 |
| Underhanded 3 | 4 | 175 | 1.2966 |
| Unfriendly 3 | 4 | 175 | 1.2966 |
| Bright 3 | 4 | 175 | 1.2966 |
| Devious 3 | 4 | 175 | 1.2966 |
| Alluring 3 | 4 | 175 | 1.2966 |
| Beguiling 3 | 4 | 175 | 1.2966 |
| Enticing 3 | 4 | 175 | 1.2966 |
| Fertile 3 | 4 | 175 | 1.2966 |
| Hardy 3 | 4 | 175 | 1.2966 |
| Vigorous 3 | 4 | 175 | 1.2966 |
| Well Endowed 3 | 4 | 175 | 1.2966 |
| Affectionate 4 | 5 | 100 | 0.7409 |
| Aggressive 4 | 5 | 100 | 0.7409 |
| Bashful 4 | 5 | 100 | 0.7409 |
| Boorish 4 | 5 | 100 | 0.7409 |
| Disingenuous 4 | 5 | 100 | 0.7409 |
| Foul Mouthed 4 | 5 | 100 | 0.7409 |
| Intimidating 4 | 5 | 100 | 0.7409 |
| Lawful 4 | 5 | 100 | 0.7409 |
| Pugilistic 4 | 5 | 100 | 0.7409 |
| Shady 4 | 5 | 100 | 0.7409 |
| Sincere 4 | 5 | 100 | 0.7409 |
| Suave 4 | 5 | 100 | 0.7409 |
| Underhanded 4 | 5 | 100 | 0.7409 |
| Unfriendly 4 | 5 | 100 | 0.7409 |
| Bright 4 | 5 | 100 | 0.7409 |
| Devious 4 | 5 | 100 | 0.7409 |
| Alluring 4 | 5 | 100 | 0.7409 |
| Beguiling 4 | 5 | 100 | 0.7409 |
| Fertile 4 | 5 | 100 | 0.7409 |
| Hardy 4 | 5 | 100 | 0.7409 |
| Vigorous 4 | 5 | 100 | 0.7409 |
| Well Endowed 4 | 5 | 100 | 0.7409 |

### Surveyor — Q5 Legendary — FREE (125 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 175 | 1.2588 |
| Exacting 3 | 4 | 175 | 1.2588 |
| Excavator (Gem) 3 | 4 | 175 | 1.2588 |
| Excavator (Metal) 3 | 4 | 175 | 1.2588 |
| Excavator (Mineral) 3 | 4 | 175 | 1.2588 |
| Fixated (Emerald) 3 | 4 | 175 | 1.2588 |
| Fixated (Iron) 3 | 4 | 175 | 1.2588 |
| Fixated (Mercury) 3 | 4 | 175 | 1.2588 |
| Fixated (Sapphire) 3 | 4 | 175 | 1.2588 |
| Fixated (Steel) 3 | 4 | 175 | 1.2588 |
| Fixated (Sulfur) 3 | 4 | 175 | 1.2588 |
| Meticulous (Gem) 3 | 4 | 175 | 1.2588 |
| Meticulous (Metal) 3 | 4 | 175 | 1.2588 |
| Meticulous (Mineral) 3 | 4 | 175 | 1.2588 |
| Greedy 2 | 3 | 150 | 1.0790 |
| Exacting 2 | 3 | 150 | 1.0790 |
| Excavator (Gem) 2 | 3 | 150 | 1.0790 |
| Excavator (Metal) 2 | 3 | 150 | 1.0790 |
| Excavator (Mineral) 2 | 3 | 150 | 1.0790 |
| Fixated (Emerald) 2 | 3 | 150 | 1.0790 |
| Fixated (Iron) 2 | 3 | 150 | 1.0790 |
| Fixated (Mercury) 2 | 3 | 150 | 1.0790 |
| Fixated (Sapphire) 2 | 3 | 150 | 1.0790 |
| Fixated (Steel) 2 | 3 | 150 | 1.0790 |
| Fixated (Sulfur) 2 | 3 | 150 | 1.0790 |
| Meticulous (Gem) 2 | 3 | 150 | 1.0790 |
| Meticulous (Metal) 2 | 3 | 150 | 1.0790 |
| Meticulous (Mineral) 2 | 3 | 150 | 1.0790 |
| Affectionate 3 | 4 | 175 | 1.0771 |
| Intimidating 3 | 4 | 175 | 1.0771 |
| Sincere 3 | 4 | 175 | 1.0771 |
| Suave 3 | 4 | 175 | 1.0771 |
| Traitorous 3 | 4 | 175 | 1.0771 |
| Underhanded 3 | 4 | 175 | 1.0771 |
| Bright 3 | 4 | 175 | 1.0771 |
| Alluring 3 | 4 | 175 | 1.0771 |
| Beguiling 3 | 4 | 175 | 1.0771 |
| Enticing 3 | 4 | 175 | 1.0771 |
| Fertile 3 | 4 | 175 | 1.0771 |
| Hardy 3 | 4 | 175 | 1.0771 |
| Vigorous 3 | 4 | 175 | 1.0771 |
| Well Endowed 3 | 4 | 175 | 1.0771 |
| Affectionate 2 | 3 | 150 | 0.9232 |
| Aggressive 2 | 3 | 150 | 0.9232 |
| Chivalrous 2 | 3 | 150 | 0.9232 |
| Devoted 2 | 3 | 150 | 0.9232 |
| Engaging 2 | 3 | 150 | 0.9232 |
| Intimidating 2 | 3 | 150 | 0.9232 |
| Lawful 2 | 3 | 150 | 0.9232 |
| Sincere 2 | 3 | 150 | 0.9232 |
| Suave 2 | 3 | 150 | 0.9232 |
| Traitorous 2 | 3 | 150 | 0.9232 |
| Underhanded 2 | 3 | 150 | 0.9232 |
| Bright 2 | 3 | 150 | 0.9232 |
| Alluring 2 | 3 | 150 | 0.9232 |
| Beguiling 2 | 3 | 150 | 0.9232 |
| Enticing 2 | 3 | 150 | 0.9232 |
| Fertile 2 | 3 | 150 | 0.9232 |
| Hardy 2 | 3 | 150 | 0.9232 |
| Vigorous 2 | 3 | 150 | 0.9232 |
| Well Endowed 2 | 3 | 150 | 0.9232 |
| Greedy 4 | 5 | 125 | 0.8992 |
| Exacting 4 | 5 | 125 | 0.8992 |
| Excavator (Gem) 4 | 5 | 125 | 0.8992 |
| Excavator (Metal) 4 | 5 | 125 | 0.8992 |
| Excavator (Mineral) 4 | 5 | 125 | 0.8992 |
| Fixated (Emerald) 4 | 5 | 125 | 0.8992 |
| Fixated (Iron) 4 | 5 | 125 | 0.8992 |
| Fixated (Mercury) 4 | 5 | 125 | 0.8992 |
| Fixated (Sapphire) 4 | 5 | 125 | 0.8992 |
| Fixated (Steel) 4 | 5 | 125 | 0.8992 |
| Fixated (Sulfur) 4 | 5 | 125 | 0.8992 |
| Meticulous (Gem) 4 | 5 | 125 | 0.8992 |
| Meticulous (Metal) 4 | 5 | 125 | 0.8992 |
| Meticulous (Mineral) 4 | 5 | 125 | 0.8992 |
| Affectionate 4 | 5 | 125 | 0.7693 |
| Intimidating 4 | 5 | 125 | 0.7693 |
| Sincere 4 | 5 | 125 | 0.7693 |
| Suave 4 | 5 | 125 | 0.7693 |
| Underhanded 4 | 5 | 125 | 0.7693 |
| Bright 4 | 5 | 125 | 0.7693 |
| Devious 4 | 5 | 125 | 0.7693 |
| Alluring 4 | 5 | 125 | 0.7693 |
| Beguiling 4 | 5 | 125 | 0.7693 |
| Fertile 4 | 5 | 125 | 0.7693 |
| Hardy 4 | 5 | 125 | 0.7693 |
| Vigorous 4 | 5 | 125 | 0.7693 |
| Well Endowed 4 | 5 | 125 | 0.7693 |
| Exacting | 2 | 50 | 0.3597 |
| Excavator (Gem) | 2 | 50 | 0.3597 |
| Excavator (Metal) | 2 | 50 | 0.3597 |
| Excavator (Mineral) | 2 | 50 | 0.3597 |
| Fixated (Emerald) | 2 | 50 | 0.3597 |
| Fixated (Iron) | 2 | 50 | 0.3597 |
| Fixated (Mercury) | 2 | 50 | 0.3597 |
| Fixated (Sapphire) | 2 | 50 | 0.3597 |
| Fixated (Steel) | 2 | 50 | 0.3597 |
| Fixated (Sulfur) | 2 | 50 | 0.3597 |
| Meticulous (Gem) | 2 | 50 | 0.3597 |
| Meticulous (Metal) | 2 | 50 | 0.3597 |
| Meticulous (Mineral) | 2 | 50 | 0.3597 |
| Affectionate | 2 | 50 | 0.3077 |
| Aggressive | 2 | 50 | 0.3077 |
| Charismatic | 2 | 50 | 0.3077 |
| Chivalrous | 2 | 50 | 0.3077 |
| Devoted | 2 | 50 | 0.3077 |
| Engaging | 2 | 50 | 0.3077 |
| Greedy | 2 | 50 | 0.3077 |
| Intimidating | 2 | 50 | 0.3077 |
| Lawful | 2 | 50 | 0.3077 |
| Likeable | 2 | 50 | 0.3077 |
| Persuasive | 2 | 50 | 0.3077 |
| Protective | 2 | 50 | 0.3077 |
| Sincere | 2 | 50 | 0.3077 |
| Suave | 2 | 50 | 0.3077 |
| Traitorous | 2 | 50 | 0.3077 |
| Underhanded | 2 | 50 | 0.3077 |
| Bright | 2 | 50 | 0.3077 |
| Alluring | 2 | 50 | 0.3077 |
| Beguiling | 2 | 50 | 0.3077 |
| Enticing | 2 | 50 | 0.3077 |
| Fertile | 2 | 50 | 0.3077 |
| Hardy | 2 | 50 | 0.3077 |
| Vigorous | 2 | 50 | 0.3077 |
| Well Endowed | 2 | 50 | 0.3077 |

### Surveyor — Q5 Legendary — PAID (55 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Affectionate 3 | 4 | 175 | 2.1478 |
| Intimidating 3 | 4 | 175 | 2.1478 |
| Sincere 3 | 4 | 175 | 2.1478 |
| Suave 3 | 4 | 175 | 2.1478 |
| Traitorous 3 | 4 | 175 | 2.1478 |
| Underhanded 3 | 4 | 175 | 2.1478 |
| Bright 3 | 4 | 175 | 2.1478 |
| Alluring 3 | 4 | 175 | 2.1478 |
| Beguiling 3 | 4 | 175 | 2.1478 |
| Enticing 3 | 4 | 175 | 2.1478 |
| Fertile 3 | 4 | 175 | 2.1478 |
| Hardy 3 | 4 | 175 | 2.1478 |
| Vigorous 3 | 4 | 175 | 2.1478 |
| Well Endowed 3 | 4 | 175 | 2.1478 |
| Greedy 3 | 4 | 175 | 2.0828 |
| Exacting 3 | 4 | 175 | 2.0828 |
| Excavator (Gem) 3 | 4 | 175 | 2.0828 |
| Excavator (Metal) 3 | 4 | 175 | 2.0828 |
| Excavator (Mineral) 3 | 4 | 175 | 2.0828 |
| Fixated (Emerald) 3 | 4 | 175 | 2.0828 |
| Fixated (Iron) 3 | 4 | 175 | 2.0828 |
| Fixated (Mercury) 3 | 4 | 175 | 2.0828 |
| Fixated (Sapphire) 3 | 4 | 175 | 2.0828 |
| Fixated (Steel) 3 | 4 | 175 | 2.0828 |
| Fixated (Sulfur) 3 | 4 | 175 | 2.0828 |
| Meticulous (Gem) 3 | 4 | 175 | 2.0828 |
| Meticulous (Metal) 3 | 4 | 175 | 2.0828 |
| Meticulous (Mineral) 3 | 4 | 175 | 2.0828 |
| Affectionate 4 | 5 | 125 | 1.5341 |
| Intimidating 4 | 5 | 125 | 1.5341 |
| Sincere 4 | 5 | 125 | 1.5341 |
| Suave 4 | 5 | 125 | 1.5341 |
| Underhanded 4 | 5 | 125 | 1.5341 |
| Bright 4 | 5 | 125 | 1.5341 |
| Devious 4 | 5 | 125 | 1.5341 |
| Alluring 4 | 5 | 125 | 1.5341 |
| Beguiling 4 | 5 | 125 | 1.5341 |
| Fertile 4 | 5 | 125 | 1.5341 |
| Hardy 4 | 5 | 125 | 1.5341 |
| Vigorous 4 | 5 | 125 | 1.5341 |
| Well Endowed 4 | 5 | 125 | 1.5341 |
| Greedy 4 | 5 | 125 | 1.4877 |
| Exacting 4 | 5 | 125 | 1.4877 |
| Excavator (Gem) 4 | 5 | 125 | 1.4877 |
| Excavator (Metal) 4 | 5 | 125 | 1.4877 |
| Excavator (Mineral) 4 | 5 | 125 | 1.4877 |
| Fixated (Emerald) 4 | 5 | 125 | 1.4877 |
| Fixated (Iron) 4 | 5 | 125 | 1.4877 |
| Fixated (Mercury) 4 | 5 | 125 | 1.4877 |
| Fixated (Sapphire) 4 | 5 | 125 | 1.4877 |
| Fixated (Steel) 4 | 5 | 125 | 1.4877 |
| Fixated (Sulfur) 4 | 5 | 125 | 1.4877 |
| Meticulous (Gem) 4 | 5 | 125 | 1.4877 |
| Meticulous (Metal) 4 | 5 | 125 | 1.4877 |
| Meticulous (Mineral) 4 | 5 | 125 | 1.4877 |

### Surveyor — Q6 Mythical — FREE (127 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 200 | 1.4335 |
| Exacting 3 | 4 | 200 | 1.4335 |
| Excavator (Gem) 3 | 4 | 200 | 1.4335 |
| Excavator (Metal) 3 | 4 | 200 | 1.4335 |
| Excavator (Mineral) 3 | 4 | 200 | 1.4335 |
| Fixated (Emerald) 3 | 4 | 200 | 1.4335 |
| Fixated (Iron) 3 | 4 | 200 | 1.4335 |
| Fixated (Mercury) 3 | 4 | 200 | 1.4335 |
| Fixated (Sapphire) 3 | 4 | 200 | 1.4335 |
| Fixated (Steel) 3 | 4 | 200 | 1.4335 |
| Fixated (Sulfur) 3 | 4 | 200 | 1.4335 |
| Meticulous (Gem) 3 | 4 | 200 | 1.4335 |
| Meticulous (Metal) 3 | 4 | 200 | 1.4335 |
| Meticulous (Mineral) 3 | 4 | 200 | 1.4335 |
| Affectionate 3 | 4 | 200 | 1.2463 |
| Intimidating 3 | 4 | 200 | 1.2463 |
| Sincere 3 | 4 | 200 | 1.2463 |
| Suave 3 | 4 | 200 | 1.2463 |
| Traitorous 3 | 4 | 200 | 1.2463 |
| Underhanded 3 | 4 | 200 | 1.2463 |
| Bright 3 | 4 | 200 | 1.2463 |
| Alluring 3 | 4 | 200 | 1.2463 |
| Beguiling 3 | 4 | 200 | 1.2463 |
| Enticing 3 | 4 | 200 | 1.2463 |
| Fertile 3 | 4 | 200 | 1.2463 |
| Hardy 3 | 4 | 200 | 1.2463 |
| Vigorous 3 | 4 | 200 | 1.2463 |
| Well Endowed 3 | 4 | 200 | 1.2463 |
| Greedy 4 | 5 | 150 | 1.0751 |
| Exacting 4 | 5 | 150 | 1.0751 |
| Excavator (Gem) 4 | 5 | 150 | 1.0751 |
| Excavator (Metal) 4 | 5 | 150 | 1.0751 |
| Excavator (Mineral) 4 | 5 | 150 | 1.0751 |
| Fixated (Emerald) 4 | 5 | 150 | 1.0751 |
| Fixated (Iron) 4 | 5 | 150 | 1.0751 |
| Fixated (Mercury) 4 | 5 | 150 | 1.0751 |
| Fixated (Sapphire) 4 | 5 | 150 | 1.0751 |
| Fixated (Steel) 4 | 5 | 150 | 1.0751 |
| Fixated (Sulfur) 4 | 5 | 150 | 1.0751 |
| Meticulous (Gem) 4 | 5 | 150 | 1.0751 |
| Meticulous (Metal) 4 | 5 | 150 | 1.0751 |
| Meticulous (Mineral) 4 | 5 | 150 | 1.0751 |
| Affectionate 4 | 5 | 150 | 0.9347 |
| Intimidating 4 | 5 | 150 | 0.9347 |
| Sincere 4 | 5 | 150 | 0.9347 |
| Suave 4 | 5 | 150 | 0.9347 |
| Traitorous 4 | 5 | 150 | 0.9347 |
| Underhanded 4 | 5 | 150 | 0.9347 |
| Bright 4 | 5 | 150 | 0.9347 |
| Devious 4 | 5 | 150 | 0.9347 |
| Alluring 4 | 5 | 150 | 0.9347 |
| Beguiling 4 | 5 | 150 | 0.9347 |
| Enticing 4 | 5 | 150 | 0.9347 |
| Fertile 4 | 5 | 150 | 0.9347 |
| Hardy 4 | 5 | 150 | 0.9347 |
| Vigorous 4 | 5 | 150 | 0.9347 |
| Well Endowed 4 | 5 | 150 | 0.9347 |
| Greedy 2 | 3 | 125 | 0.8959 |
| Exacting 2 | 3 | 125 | 0.8959 |
| Excavator (Gem) 2 | 3 | 125 | 0.8959 |
| Excavator (Metal) 2 | 3 | 125 | 0.8959 |
| Excavator (Mineral) 2 | 3 | 125 | 0.8959 |
| Fixated (Emerald) 2 | 3 | 125 | 0.8959 |
| Fixated (Iron) 2 | 3 | 125 | 0.8959 |
| Fixated (Mercury) 2 | 3 | 125 | 0.8959 |
| Fixated (Sapphire) 2 | 3 | 125 | 0.8959 |
| Fixated (Steel) 2 | 3 | 125 | 0.8959 |
| Fixated (Sulfur) 2 | 3 | 125 | 0.8959 |
| Meticulous (Gem) 2 | 3 | 125 | 0.8959 |
| Meticulous (Metal) 2 | 3 | 125 | 0.8959 |
| Meticulous (Mineral) 2 | 3 | 125 | 0.8959 |
| Affectionate 2 | 3 | 125 | 0.7789 |
| Aggressive 2 | 3 | 125 | 0.7789 |
| Chivalrous 2 | 3 | 125 | 0.7789 |
| Devoted 2 | 3 | 125 | 0.7789 |
| Engaging 2 | 3 | 125 | 0.7789 |
| Intimidating 2 | 3 | 125 | 0.7789 |
| Lawful 2 | 3 | 125 | 0.7789 |
| Sincere 2 | 3 | 125 | 0.7789 |
| Suave 2 | 3 | 125 | 0.7789 |
| Traitorous 2 | 3 | 125 | 0.7789 |
| Underhanded 2 | 3 | 125 | 0.7789 |
| Bright 2 | 3 | 125 | 0.7789 |
| Alluring 2 | 3 | 125 | 0.7789 |
| Beguiling 2 | 3 | 125 | 0.7789 |
| Enticing 2 | 3 | 125 | 0.7789 |
| Fertile 2 | 3 | 125 | 0.7789 |
| Hardy 2 | 3 | 125 | 0.7789 |
| Vigorous 2 | 3 | 125 | 0.7789 |
| Well Endowed 2 | 3 | 125 | 0.7789 |
| Exacting | 2 | 25 | 0.1792 |
| Excavator (Gem) | 2 | 25 | 0.1792 |
| Excavator (Metal) | 2 | 25 | 0.1792 |
| Excavator (Mineral) | 2 | 25 | 0.1792 |
| Fixated (Emerald) | 2 | 25 | 0.1792 |
| Fixated (Iron) | 2 | 25 | 0.1792 |
| Fixated (Mercury) | 2 | 25 | 0.1792 |
| Fixated (Sapphire) | 2 | 25 | 0.1792 |
| Fixated (Steel) | 2 | 25 | 0.1792 |
| Fixated (Sulfur) | 2 | 25 | 0.1792 |
| Meticulous (Gem) | 2 | 25 | 0.1792 |
| Meticulous (Metal) | 2 | 25 | 0.1792 |
| Meticulous (Mineral) | 2 | 25 | 0.1792 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Surveyor — Q6 Mythical — PAID (57 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Greedy 3 | 4 | 200 | 2.0404 |
| Exacting 3 | 4 | 200 | 2.0404 |
| Excavator (Gem) 3 | 4 | 200 | 2.0404 |
| Excavator (Metal) 3 | 4 | 200 | 2.0404 |
| Excavator (Mineral) 3 | 4 | 200 | 2.0404 |
| Fixated (Emerald) 3 | 4 | 200 | 2.0404 |
| Fixated (Iron) 3 | 4 | 200 | 2.0404 |
| Fixated (Mercury) 3 | 4 | 200 | 2.0404 |
| Fixated (Sapphire) 3 | 4 | 200 | 2.0404 |
| Fixated (Steel) 3 | 4 | 200 | 2.0404 |
| Fixated (Sulfur) 3 | 4 | 200 | 2.0404 |
| Meticulous (Gem) 3 | 4 | 200 | 2.0404 |
| Meticulous (Metal) 3 | 4 | 200 | 2.0404 |
| Meticulous (Mineral) 3 | 4 | 200 | 2.0404 |
| Affectionate 3 | 4 | 200 | 1.9806 |
| Intimidating 3 | 4 | 200 | 1.9806 |
| Sincere 3 | 4 | 200 | 1.9806 |
| Suave 3 | 4 | 200 | 1.9806 |
| Traitorous 3 | 4 | 200 | 1.9806 |
| Underhanded 3 | 4 | 200 | 1.9806 |
| Bright 3 | 4 | 200 | 1.9806 |
| Alluring 3 | 4 | 200 | 1.9806 |
| Beguiling 3 | 4 | 200 | 1.9806 |
| Enticing 3 | 4 | 200 | 1.9806 |
| Fertile 3 | 4 | 200 | 1.9806 |
| Hardy 3 | 4 | 200 | 1.9806 |
| Vigorous 3 | 4 | 200 | 1.9806 |
| Well Endowed 3 | 4 | 200 | 1.9806 |
| Greedy 4 | 5 | 150 | 1.5303 |
| Exacting 4 | 5 | 150 | 1.5303 |
| Excavator (Gem) 4 | 5 | 150 | 1.5303 |
| Excavator (Metal) 4 | 5 | 150 | 1.5303 |
| Excavator (Mineral) 4 | 5 | 150 | 1.5303 |
| Fixated (Emerald) 4 | 5 | 150 | 1.5303 |
| Fixated (Iron) 4 | 5 | 150 | 1.5303 |
| Fixated (Mercury) 4 | 5 | 150 | 1.5303 |
| Fixated (Sapphire) 4 | 5 | 150 | 1.5303 |
| Fixated (Steel) 4 | 5 | 150 | 1.5303 |
| Fixated (Sulfur) 4 | 5 | 150 | 1.5303 |
| Meticulous (Gem) 4 | 5 | 150 | 1.5303 |
| Meticulous (Metal) 4 | 5 | 150 | 1.5303 |
| Meticulous (Mineral) 4 | 5 | 150 | 1.5303 |
| Affectionate 4 | 5 | 150 | 1.4855 |
| Intimidating 4 | 5 | 150 | 1.4855 |
| Sincere 4 | 5 | 150 | 1.4855 |
| Suave 4 | 5 | 150 | 1.4855 |
| Traitorous 4 | 5 | 150 | 1.4855 |
| Underhanded 4 | 5 | 150 | 1.4855 |
| Bright 4 | 5 | 150 | 1.4855 |
| Devious 4 | 5 | 150 | 1.4855 |
| Alluring 4 | 5 | 150 | 1.4855 |
| Beguiling 4 | 5 | 150 | 1.4855 |
| Enticing 4 | 5 | 150 | 1.4855 |
| Fertile 4 | 5 | 150 | 1.4855 |
| Hardy 4 | 5 | 150 | 1.4855 |
| Vigorous 4 | 5 | 150 | 1.4855 |
| Well Endowed 4 | 5 | 150 | 1.4855 |

## Vanquisher (`vanquisher`)

| Quality | Free pool | Top free traits | Paid pool | Top paid trait |
|---|---|---|---|---|
| 1 Runt | 134 | Fanatical 2 (2.09%), Inspiring 2 (2.09%), Staunch 2 (2.09%) | 39 | Devoted 3 (5.76%) |
| 2 Normal | 147 | Fanatical 2 (2.09%), Inspiring 2 (2.09%), Staunch 2 (2.09%) | 54 | Chivalrous 3 (4.54%) |
| 3 Impressive | 146 | Fanatical 2 (1.92%), Inspiring 2 (1.92%), Staunch 2 (1.92%) | 54 | Chivalrous 3 (4.35%) |
| 4 Exceptional | 157 | Chivalrous 3 (1.88%), Devoted 3 (1.88%), Fanatical 3 (1.88%) | 66 | Chivalrous 3 (3.53%) |
| 5 Legendary | 100 | Chivalrous 3 (2.24%), Devoted 3 (2.24%), Fanatical 3 (2.24%) | 45 | Chivalrous 3 (3.24%) |
| 6 Mythical | 102 | Chivalrous 3 (2.47%), Devoted 3 (2.47%), Fanatical 3 (2.47%) | 47 | Chivalrous 3 (3.17%) |

### Vanquisher — Q1 Runt — FREE (134 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 225 | 2.0926 |
| Inspiring 2 | 3 | 225 | 2.0926 |
| Staunch 2 | 3 | 225 | 2.0926 |
| Cunning 2 | 3 | 225 | 2.0926 |
| Wise 2 | 3 | 225 | 2.0926 |
| Martial 2 | 3 | 225 | 2.0926 |
| Tough 2 | 3 | 225 | 2.0926 |
| Fanatical | 2 | 175 | 1.6276 |
| Foolish | 2 | 175 | 1.6276 |
| Inspiring | 2 | 175 | 1.6276 |
| Nervous | 2 | 175 | 1.6276 |
| Pacifistic | 2 | 175 | 1.6276 |
| Staunch | 2 | 175 | 1.6276 |
| Cunning | 2 | 175 | 1.6276 |
| Irrational | 2 | 175 | 1.6276 |
| Scattered | 2 | 175 | 1.6276 |
| Squeamish | 2 | 175 | 1.6276 |
| Wise | 2 | 175 | 1.6276 |
| Algophobic | 2 | 175 | 1.6276 |
| Sociophobic | 2 | 175 | 1.6276 |
| Feeble | 2 | 175 | 1.6276 |
| Glass Jawed | 2 | 175 | 1.6276 |
| Martial | 2 | 175 | 1.6276 |
| Sickly | 2 | 175 | 1.6276 |
| Tough | 2 | 175 | 1.6276 |
| Affectionate 2 | 3 | 225 | 0.7342 |
| Aggressive 2 | 3 | 225 | 0.7342 |
| Bashful 2 | 3 | 225 | 0.7342 |
| Boorish 2 | 3 | 225 | 0.7342 |
| Chivalrous 2 | 3 | 225 | 0.7342 |
| Corrupt 2 | 3 | 225 | 0.7342 |
| Devoted 2 | 3 | 225 | 0.7342 |
| Disingenuous 2 | 3 | 225 | 0.7342 |
| Engaging 2 | 3 | 225 | 0.7342 |
| Foul Mouthed 2 | 3 | 225 | 0.7342 |
| Intimidating 2 | 3 | 225 | 0.7342 |
| Lawful 2 | 3 | 225 | 0.7342 |
| Protective 2 | 3 | 225 | 0.7342 |
| Pugilistic 2 | 3 | 225 | 0.7342 |
| Shady 2 | 3 | 225 | 0.7342 |
| Sincere 2 | 3 | 225 | 0.7342 |
| Suave 2 | 3 | 225 | 0.7342 |
| Traitorous 2 | 3 | 225 | 0.7342 |
| Underhanded 2 | 3 | 225 | 0.7342 |
| Unfriendly 2 | 3 | 225 | 0.7342 |
| Bright 2 | 3 | 225 | 0.7342 |
| Devious 2 | 3 | 225 | 0.7342 |
| Alluring 2 | 3 | 225 | 0.7342 |
| Beguiling 2 | 3 | 225 | 0.7342 |
| Enticing 2 | 3 | 225 | 0.7342 |
| Fertile 2 | 3 | 225 | 0.7342 |
| Hardy 2 | 3 | 225 | 0.7342 |
| Vigorous 2 | 3 | 225 | 0.7342 |
| Devoted 3 | 4 | 75 | 0.6975 |
| Fanatical 3 | 4 | 75 | 0.6975 |
| Inspiring 3 | 4 | 75 | 0.6975 |
| Staunch 3 | 4 | 75 | 0.6975 |
| Cunning 3 | 4 | 75 | 0.6975 |
| Wise 3 | 4 | 75 | 0.6975 |
| Martial 3 | 4 | 75 | 0.6975 |
| Tough 3 | 4 | 75 | 0.6975 |
| Affectionate | 2 | 175 | 0.5711 |
| Aggressive | 2 | 175 | 0.5711 |
| Bashful | 2 | 175 | 0.5711 |
| Boorish | 2 | 175 | 0.5711 |
| Charismatic | 2 | 175 | 0.5711 |
| Chivalrous | 2 | 175 | 0.5711 |
| Corrupt | 2 | 175 | 0.5711 |
| Devoted | 2 | 175 | 0.5711 |
| Disingenuous | 2 | 175 | 0.5711 |
| Engaging | 2 | 175 | 0.5711 |
| Foul Mouthed | 2 | 175 | 0.5711 |
| Greedy | 2 | 175 | 0.5711 |
| Intimidating | 2 | 175 | 0.5711 |
| Lawful | 2 | 175 | 0.5711 |
| Likeable | 2 | 175 | 0.5711 |
| Melancholic | 2 | 175 | 0.5711 |
| Persuasive | 2 | 175 | 0.5711 |
| Protective | 2 | 175 | 0.5711 |
| Pugilistic | 2 | 175 | 0.5711 |
| Shady | 2 | 175 | 0.5711 |
| Sincere | 2 | 175 | 0.5711 |
| Suave | 2 | 175 | 0.5711 |
| Traitorous | 2 | 175 | 0.5711 |
| Underhanded | 2 | 175 | 0.5711 |
| Unfriendly | 2 | 175 | 0.5711 |
| Unreliable | 2 | 175 | 0.5711 |
| Bright | 2 | 175 | 0.5711 |
| Devious | 2 | 175 | 0.5711 |
| Impressionable | 2 | 175 | 0.5711 |
| Naive | 2 | 175 | 0.5711 |
| Gamophobic | 2 | 175 | 0.5711 |
| Genophobic | 2 | 175 | 0.5711 |
| Alluring | 2 | 175 | 0.5711 |
| Beguiling | 2 | 175 | 0.5711 |
| Enticing | 2 | 175 | 0.5711 |
| Fertile | 2 | 175 | 0.5711 |
| Hardy | 2 | 175 | 0.5711 |
| Hemophilic | 2 | 175 | 0.5711 |
| Repulsive | 2 | 175 | 0.5711 |
| Unsightly | 2 | 175 | 0.5711 |
| Vigorous | 2 | 175 | 0.5711 |
| Well Endowed | 2 | 175 | 0.5711 |
| Affectionate 3 | 4 | 75 | 0.2447 |
| Aggressive 3 | 4 | 75 | 0.2447 |
| Bashful 3 | 4 | 75 | 0.2447 |
| Boorish 3 | 4 | 75 | 0.2447 |
| Corrupt 3 | 4 | 75 | 0.2447 |
| Disingenuous 3 | 4 | 75 | 0.2447 |
| Foul Mouthed 3 | 4 | 75 | 0.2447 |
| Lawful 3 | 4 | 75 | 0.2447 |
| Pugilistic 3 | 4 | 75 | 0.2447 |
| Shady 3 | 4 | 75 | 0.2447 |
| Sincere 3 | 4 | 75 | 0.2447 |
| Underhanded 3 | 4 | 75 | 0.2447 |
| Unfriendly 3 | 4 | 75 | 0.2447 |
| Bright 3 | 4 | 75 | 0.2447 |
| Devious 3 | 4 | 75 | 0.2447 |
| Alluring 3 | 4 | 75 | 0.2447 |
| Beguiling 3 | 4 | 75 | 0.2447 |
| Fertile 3 | 4 | 75 | 0.2447 |
| Hardy 3 | 4 | 75 | 0.2447 |
| Fanatical 4 | 5 | 25 | 0.2325 |
| Staunch 4 | 5 | 25 | 0.2325 |
| Affectionate 4 | 5 | 25 | 0.0816 |
| Aggressive 4 | 5 | 25 | 0.0816 |
| Bashful 4 | 5 | 25 | 0.0816 |
| Boorish 4 | 5 | 25 | 0.0816 |
| Disingenuous 4 | 5 | 25 | 0.0816 |
| Foul Mouthed 4 | 5 | 25 | 0.0816 |
| Pugilistic 4 | 5 | 25 | 0.0816 |
| Underhanded 4 | 5 | 25 | 0.0816 |
| Unfriendly 4 | 5 | 25 | 0.0816 |
| Alluring 4 | 5 | 25 | 0.0816 |

### Vanquisher — Q1 Runt — PAID (39 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Devoted 3 | 4 | 75 | 5.7604 |
| Fanatical 3 | 4 | 75 | 5.7604 |
| Inspiring 3 | 4 | 75 | 5.7604 |
| Staunch 3 | 4 | 75 | 5.7604 |
| Cunning 3 | 4 | 75 | 5.7604 |
| Wise 3 | 4 | 75 | 5.7604 |
| Martial 3 | 4 | 75 | 5.7604 |
| Tough 3 | 4 | 75 | 5.7604 |
| Affectionate 3 | 4 | 75 | 2.2422 |
| Aggressive 3 | 4 | 75 | 2.2422 |
| Bashful 3 | 4 | 75 | 2.2422 |
| Boorish 3 | 4 | 75 | 2.2422 |
| Corrupt 3 | 4 | 75 | 2.2422 |
| Disingenuous 3 | 4 | 75 | 2.2422 |
| Foul Mouthed 3 | 4 | 75 | 2.2422 |
| Lawful 3 | 4 | 75 | 2.2422 |
| Pugilistic 3 | 4 | 75 | 2.2422 |
| Shady 3 | 4 | 75 | 2.2422 |
| Sincere 3 | 4 | 75 | 2.2422 |
| Underhanded 3 | 4 | 75 | 2.2422 |
| Unfriendly 3 | 4 | 75 | 2.2422 |
| Bright 3 | 4 | 75 | 2.2422 |
| Devious 3 | 4 | 75 | 2.2422 |
| Alluring 3 | 4 | 75 | 2.2422 |
| Beguiling 3 | 4 | 75 | 2.2422 |
| Fertile 3 | 4 | 75 | 2.2422 |
| Hardy 3 | 4 | 75 | 2.2422 |
| Fanatical 4 | 5 | 25 | 1.9201 |
| Staunch 4 | 5 | 25 | 1.9201 |
| Affectionate 4 | 5 | 25 | 0.7474 |
| Aggressive 4 | 5 | 25 | 0.7474 |
| Bashful 4 | 5 | 25 | 0.7474 |
| Boorish 4 | 5 | 25 | 0.7474 |
| Disingenuous 4 | 5 | 25 | 0.7474 |
| Foul Mouthed 4 | 5 | 25 | 0.7474 |
| Pugilistic 4 | 5 | 25 | 0.7474 |
| Underhanded 4 | 5 | 25 | 0.7474 |
| Unfriendly 4 | 5 | 25 | 0.7474 |
| Alluring 4 | 5 | 25 | 0.7474 |

### Vanquisher — Q2 Normal — FREE (147 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 200 | 2.0938 |
| Inspiring 2 | 3 | 200 | 2.0938 |
| Staunch 2 | 3 | 200 | 2.0938 |
| Cunning 2 | 3 | 200 | 2.0938 |
| Wise 2 | 3 | 200 | 2.0938 |
| Martial 2 | 3 | 200 | 2.0938 |
| Tough 2 | 3 | 200 | 2.0938 |
| Chivalrous 3 | 4 | 125 | 1.3086 |
| Devoted 3 | 4 | 125 | 1.3086 |
| Fanatical | 2 | 125 | 1.3086 |
| Fanatical 3 | 4 | 125 | 1.3086 |
| Foolish | 2 | 125 | 1.3086 |
| Inspiring | 2 | 125 | 1.3086 |
| Inspiring 3 | 4 | 125 | 1.3086 |
| Nervous | 2 | 125 | 1.3086 |
| Pacifistic | 2 | 125 | 1.3086 |
| Staunch | 2 | 125 | 1.3086 |
| Staunch 3 | 4 | 125 | 1.3086 |
| Cunning | 2 | 125 | 1.3086 |
| Cunning 3 | 4 | 125 | 1.3086 |
| Irrational | 2 | 125 | 1.3086 |
| Scattered | 2 | 125 | 1.3086 |
| Squeamish | 2 | 125 | 1.3086 |
| Wise | 2 | 125 | 1.3086 |
| Wise 3 | 4 | 125 | 1.3086 |
| Feeble | 2 | 125 | 1.3086 |
| Glass Jawed | 2 | 125 | 1.3086 |
| Martial | 2 | 125 | 1.3086 |
| Martial 3 | 4 | 125 | 1.3086 |
| Sickly | 2 | 125 | 1.3086 |
| Tough | 2 | 125 | 1.3086 |
| Tough 3 | 4 | 125 | 1.3086 |
| Affectionate 2 | 3 | 200 | 0.6793 |
| Aggressive 2 | 3 | 200 | 0.6793 |
| Bashful 2 | 3 | 200 | 0.6793 |
| Boorish 2 | 3 | 200 | 0.6793 |
| Chivalrous 2 | 3 | 200 | 0.6793 |
| Corrupt 2 | 3 | 200 | 0.6793 |
| Devoted 2 | 3 | 200 | 0.6793 |
| Disingenuous 2 | 3 | 200 | 0.6793 |
| Engaging 2 | 3 | 200 | 0.6793 |
| Foul Mouthed 2 | 3 | 200 | 0.6793 |
| Intimidating 2 | 3 | 200 | 0.6793 |
| Lawful 2 | 3 | 200 | 0.6793 |
| Protective 2 | 3 | 200 | 0.6793 |
| Pugilistic 2 | 3 | 200 | 0.6793 |
| Shady 2 | 3 | 200 | 0.6793 |
| Sincere 2 | 3 | 200 | 0.6793 |
| Suave 2 | 3 | 200 | 0.6793 |
| Traitorous 2 | 3 | 200 | 0.6793 |
| Underhanded 2 | 3 | 200 | 0.6793 |
| Unfriendly 2 | 3 | 200 | 0.6793 |
| Bright 2 | 3 | 200 | 0.6793 |
| Devious 2 | 3 | 200 | 0.6793 |
| Alluring 2 | 3 | 200 | 0.6793 |
| Beguiling 2 | 3 | 200 | 0.6793 |
| Enticing 2 | 3 | 200 | 0.6793 |
| Fertile 2 | 3 | 200 | 0.6793 |
| Hardy 2 | 3 | 200 | 0.6793 |
| Vigorous 2 | 3 | 200 | 0.6793 |
| Well Endowed 2 | 3 | 200 | 0.6793 |
| Devoted 4 | 5 | 50 | 0.5235 |
| Fanatical 4 | 5 | 50 | 0.5235 |
| Staunch 4 | 5 | 50 | 0.5235 |
| Cunning 4 | 5 | 50 | 0.5235 |
| Tough 4 | 5 | 50 | 0.5235 |
| Affectionate | 2 | 125 | 0.4245 |
| Affectionate 3 | 4 | 125 | 0.4245 |
| Aggressive | 2 | 125 | 0.4245 |
| Aggressive 3 | 4 | 125 | 0.4245 |
| Bashful | 2 | 125 | 0.4245 |
| Bashful 3 | 4 | 125 | 0.4245 |
| Boorish | 2 | 125 | 0.4245 |
| Boorish 3 | 4 | 125 | 0.4245 |
| Charismatic | 2 | 125 | 0.4245 |
| Chivalrous | 2 | 125 | 0.4245 |
| Corrupt | 2 | 125 | 0.4245 |
| Corrupt 3 | 4 | 125 | 0.4245 |
| Devoted | 2 | 125 | 0.4245 |
| Disingenuous | 2 | 125 | 0.4245 |
| Disingenuous 3 | 4 | 125 | 0.4245 |
| Engaging | 2 | 125 | 0.4245 |
| Foul Mouthed | 2 | 125 | 0.4245 |
| Foul Mouthed 3 | 4 | 125 | 0.4245 |
| Greedy | 2 | 125 | 0.4245 |
| Intimidating | 2 | 125 | 0.4245 |
| Intimidating 3 | 4 | 125 | 0.4245 |
| Lawful | 2 | 125 | 0.4245 |
| Lawful 3 | 4 | 125 | 0.4245 |
| Likeable | 2 | 125 | 0.4245 |
| Melancholic | 2 | 125 | 0.4245 |
| Persuasive | 2 | 125 | 0.4245 |
| Protective | 2 | 125 | 0.4245 |
| Protective 3 | 4 | 125 | 0.4245 |
| Pugilistic | 2 | 125 | 0.4245 |
| Pugilistic 3 | 4 | 125 | 0.4245 |
| Shady | 2 | 125 | 0.4245 |
| Shady 3 | 4 | 125 | 0.4245 |
| Sincere | 2 | 125 | 0.4245 |
| Sincere 3 | 4 | 125 | 0.4245 |
| Suave | 2 | 125 | 0.4245 |
| Suave 3 | 4 | 125 | 0.4245 |
| Traitorous | 2 | 125 | 0.4245 |
| Traitorous 3 | 4 | 125 | 0.4245 |
| Underhanded | 2 | 125 | 0.4245 |
| Underhanded 3 | 4 | 125 | 0.4245 |
| Unfriendly | 2 | 125 | 0.4245 |
| Unfriendly 3 | 4 | 125 | 0.4245 |
| Unreliable | 2 | 125 | 0.4245 |
| Bright | 2 | 125 | 0.4245 |
| Bright 3 | 4 | 125 | 0.4245 |
| Devious | 2 | 125 | 0.4245 |
| Devious 3 | 4 | 125 | 0.4245 |
| Impressionable | 2 | 125 | 0.4245 |
| Naive | 2 | 125 | 0.4245 |
| Genophobic | 2 | 125 | 0.4245 |
| Alluring | 2 | 125 | 0.4245 |
| Alluring 3 | 4 | 125 | 0.4245 |
| Beguiling | 2 | 125 | 0.4245 |
| Beguiling 3 | 4 | 125 | 0.4245 |
| Enticing | 2 | 125 | 0.4245 |
| Fertile | 2 | 125 | 0.4245 |
| Fertile 3 | 4 | 125 | 0.4245 |
| Hardy | 2 | 125 | 0.4245 |
| Hardy 3 | 4 | 125 | 0.4245 |
| Hemophilic | 2 | 125 | 0.4245 |
| Repulsive | 2 | 125 | 0.4245 |
| Unsightly | 2 | 125 | 0.4245 |
| Vigorous | 2 | 125 | 0.4245 |
| Vigorous 3 | 4 | 125 | 0.4245 |
| Well Endowed | 2 | 125 | 0.4245 |
| Affectionate 4 | 5 | 50 | 0.1698 |
| Aggressive 4 | 5 | 50 | 0.1698 |
| Bashful 4 | 5 | 50 | 0.1698 |
| Boorish 4 | 5 | 50 | 0.1698 |
| Disingenuous 4 | 5 | 50 | 0.1698 |
| Foul Mouthed 4 | 5 | 50 | 0.1698 |
| Pugilistic 4 | 5 | 50 | 0.1698 |
| Sincere 4 | 5 | 50 | 0.1698 |
| Underhanded 4 | 5 | 50 | 0.1698 |
| Unfriendly 4 | 5 | 50 | 0.1698 |
| Bright 4 | 5 | 50 | 0.1698 |
| Devious 4 | 5 | 50 | 0.1698 |
| Alluring 4 | 5 | 50 | 0.1698 |
| Beguiling 4 | 5 | 50 | 0.1698 |
| Fertile 4 | 5 | 50 | 0.1698 |
| Hardy 4 | 5 | 50 | 0.1698 |

### Vanquisher — Q2 Normal — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 125 | 4.5422 |
| Devoted 3 | 4 | 125 | 4.5422 |
| Fanatical 3 | 4 | 125 | 4.5422 |
| Inspiring 3 | 4 | 125 | 4.5422 |
| Staunch 3 | 4 | 125 | 4.5422 |
| Cunning 3 | 4 | 125 | 4.5422 |
| Wise 3 | 4 | 125 | 4.5422 |
| Martial 3 | 4 | 125 | 4.5422 |
| Tough 3 | 4 | 125 | 4.5422 |
| Devoted 4 | 5 | 50 | 1.8169 |
| Fanatical 4 | 5 | 50 | 1.8169 |
| Staunch 4 | 5 | 50 | 1.8169 |
| Cunning 4 | 5 | 50 | 1.8169 |
| Tough 4 | 5 | 50 | 1.8169 |
| Affectionate 3 | 4 | 125 | 1.6459 |
| Aggressive 3 | 4 | 125 | 1.6459 |
| Bashful 3 | 4 | 125 | 1.6459 |
| Boorish 3 | 4 | 125 | 1.6459 |
| Corrupt 3 | 4 | 125 | 1.6459 |
| Disingenuous 3 | 4 | 125 | 1.6459 |
| Foul Mouthed 3 | 4 | 125 | 1.6459 |
| Intimidating 3 | 4 | 125 | 1.6459 |
| Lawful 3 | 4 | 125 | 1.6459 |
| Protective 3 | 4 | 125 | 1.6459 |
| Pugilistic 3 | 4 | 125 | 1.6459 |
| Shady 3 | 4 | 125 | 1.6459 |
| Sincere 3 | 4 | 125 | 1.6459 |
| Suave 3 | 4 | 125 | 1.6459 |
| Traitorous 3 | 4 | 125 | 1.6459 |
| Underhanded 3 | 4 | 125 | 1.6459 |
| Unfriendly 3 | 4 | 125 | 1.6459 |
| Bright 3 | 4 | 125 | 1.6459 |
| Devious 3 | 4 | 125 | 1.6459 |
| Alluring 3 | 4 | 125 | 1.6459 |
| Beguiling 3 | 4 | 125 | 1.6459 |
| Fertile 3 | 4 | 125 | 1.6459 |
| Hardy 3 | 4 | 125 | 1.6459 |
| Vigorous 3 | 4 | 125 | 1.6459 |
| Affectionate 4 | 5 | 50 | 0.6584 |
| Aggressive 4 | 5 | 50 | 0.6584 |
| Bashful 4 | 5 | 50 | 0.6584 |
| Boorish 4 | 5 | 50 | 0.6584 |
| Disingenuous 4 | 5 | 50 | 0.6584 |
| Foul Mouthed 4 | 5 | 50 | 0.6584 |
| Pugilistic 4 | 5 | 50 | 0.6584 |
| Sincere 4 | 5 | 50 | 0.6584 |
| Underhanded 4 | 5 | 50 | 0.6584 |
| Unfriendly 4 | 5 | 50 | 0.6584 |
| Bright 4 | 5 | 50 | 0.6584 |
| Devious 4 | 5 | 50 | 0.6584 |
| Alluring 4 | 5 | 50 | 0.6584 |
| Beguiling 4 | 5 | 50 | 0.6584 |
| Fertile 4 | 5 | 50 | 0.6584 |
| Hardy 4 | 5 | 50 | 0.6584 |

### Vanquisher — Q3 Impressive — FREE (146 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Fanatical 2 | 3 | 175 | 1.9227 |
| Inspiring 2 | 3 | 175 | 1.9227 |
| Staunch 2 | 3 | 175 | 1.9227 |
| Cunning 2 | 3 | 175 | 1.9227 |
| Wise 2 | 3 | 175 | 1.9227 |
| Martial 2 | 3 | 175 | 1.9227 |
| Tough 2 | 3 | 175 | 1.9227 |
| Chivalrous 3 | 4 | 150 | 1.6480 |
| Devoted 3 | 4 | 150 | 1.6480 |
| Fanatical 3 | 4 | 150 | 1.6480 |
| Inspiring 3 | 4 | 150 | 1.6480 |
| Staunch 3 | 4 | 150 | 1.6480 |
| Cunning 3 | 4 | 150 | 1.6480 |
| Wise 3 | 4 | 150 | 1.6480 |
| Martial 3 | 4 | 150 | 1.6480 |
| Tough 3 | 4 | 150 | 1.6480 |
| Fanatical | 2 | 100 | 1.0987 |
| Foolish | 2 | 100 | 1.0987 |
| Inspiring | 2 | 100 | 1.0987 |
| Nervous | 2 | 100 | 1.0987 |
| Pacifistic | 2 | 100 | 1.0987 |
| Staunch | 2 | 100 | 1.0987 |
| Cunning | 2 | 100 | 1.0987 |
| Irrational | 2 | 100 | 1.0987 |
| Scattered | 2 | 100 | 1.0987 |
| Squeamish | 2 | 100 | 1.0987 |
| Wise | 2 | 100 | 1.0987 |
| Feeble | 2 | 100 | 1.0987 |
| Glass Jawed | 2 | 100 | 1.0987 |
| Martial | 2 | 100 | 1.0987 |
| Sickly | 2 | 100 | 1.0987 |
| Tough | 2 | 100 | 1.0987 |
| Devoted 4 | 5 | 75 | 0.8240 |
| Fanatical 4 | 5 | 75 | 0.8240 |
| Staunch 4 | 5 | 75 | 0.8240 |
| Cunning 4 | 5 | 75 | 0.8240 |
| Tough 4 | 5 | 75 | 0.8240 |
| Affectionate 2 | 3 | 175 | 0.6308 |
| Aggressive 2 | 3 | 175 | 0.6308 |
| Bashful 2 | 3 | 175 | 0.6308 |
| Boorish 2 | 3 | 175 | 0.6308 |
| Chivalrous 2 | 3 | 175 | 0.6308 |
| Corrupt 2 | 3 | 175 | 0.6308 |
| Devoted 2 | 3 | 175 | 0.6308 |
| Disingenuous 2 | 3 | 175 | 0.6308 |
| Engaging 2 | 3 | 175 | 0.6308 |
| Foul Mouthed 2 | 3 | 175 | 0.6308 |
| Intimidating 2 | 3 | 175 | 0.6308 |
| Lawful 2 | 3 | 175 | 0.6308 |
| Protective 2 | 3 | 175 | 0.6308 |
| Pugilistic 2 | 3 | 175 | 0.6308 |
| Shady 2 | 3 | 175 | 0.6308 |
| Sincere 2 | 3 | 175 | 0.6308 |
| Suave 2 | 3 | 175 | 0.6308 |
| Traitorous 2 | 3 | 175 | 0.6308 |
| Underhanded 2 | 3 | 175 | 0.6308 |
| Unfriendly 2 | 3 | 175 | 0.6308 |
| Bright 2 | 3 | 175 | 0.6308 |
| Devious 2 | 3 | 175 | 0.6308 |
| Alluring 2 | 3 | 175 | 0.6308 |
| Beguiling 2 | 3 | 175 | 0.6308 |
| Enticing 2 | 3 | 175 | 0.6308 |
| Fertile 2 | 3 | 175 | 0.6308 |
| Hardy 2 | 3 | 175 | 0.6308 |
| Vigorous 2 | 3 | 175 | 0.6308 |
| Well Endowed 2 | 3 | 175 | 0.6308 |
| Affectionate 3 | 4 | 150 | 0.5407 |
| Aggressive 3 | 4 | 150 | 0.5407 |
| Bashful 3 | 4 | 150 | 0.5407 |
| Boorish 3 | 4 | 150 | 0.5407 |
| Corrupt 3 | 4 | 150 | 0.5407 |
| Disingenuous 3 | 4 | 150 | 0.5407 |
| Foul Mouthed 3 | 4 | 150 | 0.5407 |
| Intimidating 3 | 4 | 150 | 0.5407 |
| Lawful 3 | 4 | 150 | 0.5407 |
| Protective 3 | 4 | 150 | 0.5407 |
| Pugilistic 3 | 4 | 150 | 0.5407 |
| Shady 3 | 4 | 150 | 0.5407 |
| Sincere 3 | 4 | 150 | 0.5407 |
| Suave 3 | 4 | 150 | 0.5407 |
| Traitorous 3 | 4 | 150 | 0.5407 |
| Underhanded 3 | 4 | 150 | 0.5407 |
| Unfriendly 3 | 4 | 150 | 0.5407 |
| Bright 3 | 4 | 150 | 0.5407 |
| Devious 3 | 4 | 150 | 0.5407 |
| Alluring 3 | 4 | 150 | 0.5407 |
| Beguiling 3 | 4 | 150 | 0.5407 |
| Fertile 3 | 4 | 150 | 0.5407 |
| Hardy 3 | 4 | 150 | 0.5407 |
| Vigorous 3 | 4 | 150 | 0.5407 |
| Affectionate | 2 | 100 | 0.3604 |
| Aggressive | 2 | 100 | 0.3604 |
| Bashful | 2 | 100 | 0.3604 |
| Boorish | 2 | 100 | 0.3604 |
| Charismatic | 2 | 100 | 0.3604 |
| Chivalrous | 2 | 100 | 0.3604 |
| Corrupt | 2 | 100 | 0.3604 |
| Devoted | 2 | 100 | 0.3604 |
| Disingenuous | 2 | 100 | 0.3604 |
| Engaging | 2 | 100 | 0.3604 |
| Foul Mouthed | 2 | 100 | 0.3604 |
| Greedy | 2 | 100 | 0.3604 |
| Intimidating | 2 | 100 | 0.3604 |
| Lawful | 2 | 100 | 0.3604 |
| Likeable | 2 | 100 | 0.3604 |
| Melancholic | 2 | 100 | 0.3604 |
| Persuasive | 2 | 100 | 0.3604 |
| Protective | 2 | 100 | 0.3604 |
| Pugilistic | 2 | 100 | 0.3604 |
| Shady | 2 | 100 | 0.3604 |
| Sincere | 2 | 100 | 0.3604 |
| Suave | 2 | 100 | 0.3604 |
| Traitorous | 2 | 100 | 0.3604 |
| Underhanded | 2 | 100 | 0.3604 |
| Unfriendly | 2 | 100 | 0.3604 |
| Unreliable | 2 | 100 | 0.3604 |
| Bright | 2 | 100 | 0.3604 |
| Devious | 2 | 100 | 0.3604 |
| Impressionable | 2 | 100 | 0.3604 |
| Naive | 2 | 100 | 0.3604 |
| Alluring | 2 | 100 | 0.3604 |
| Beguiling | 2 | 100 | 0.3604 |
| Enticing | 2 | 100 | 0.3604 |
| Fertile | 2 | 100 | 0.3604 |
| Hardy | 2 | 100 | 0.3604 |
| Hemophilic | 2 | 100 | 0.3604 |
| Repulsive | 2 | 100 | 0.3604 |
| Unsightly | 2 | 100 | 0.3604 |
| Vigorous | 2 | 100 | 0.3604 |
| Well Endowed | 2 | 100 | 0.3604 |
| Affectionate 4 | 5 | 75 | 0.2703 |
| Aggressive 4 | 5 | 75 | 0.2703 |
| Bashful 4 | 5 | 75 | 0.2703 |
| Boorish 4 | 5 | 75 | 0.2703 |
| Disingenuous 4 | 5 | 75 | 0.2703 |
| Foul Mouthed 4 | 5 | 75 | 0.2703 |
| Pugilistic 4 | 5 | 75 | 0.2703 |
| Sincere 4 | 5 | 75 | 0.2703 |
| Underhanded 4 | 5 | 75 | 0.2703 |
| Unfriendly 4 | 5 | 75 | 0.2703 |
| Bright 4 | 5 | 75 | 0.2703 |
| Devious 4 | 5 | 75 | 0.2703 |
| Alluring 4 | 5 | 75 | 0.2703 |
| Beguiling 4 | 5 | 75 | 0.2703 |
| Fertile 4 | 5 | 75 | 0.2703 |
| Hardy 4 | 5 | 75 | 0.2703 |

### Vanquisher — Q3 Impressive — PAID (54 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 150 | 4.3453 |
| Devoted 3 | 4 | 150 | 4.3453 |
| Fanatical 3 | 4 | 150 | 4.3453 |
| Inspiring 3 | 4 | 150 | 4.3453 |
| Staunch 3 | 4 | 150 | 4.3453 |
| Cunning 3 | 4 | 150 | 4.3453 |
| Wise 3 | 4 | 150 | 4.3453 |
| Martial 3 | 4 | 150 | 4.3453 |
| Tough 3 | 4 | 150 | 4.3453 |
| Devoted 4 | 5 | 75 | 2.1727 |
| Fanatical 4 | 5 | 75 | 2.1727 |
| Staunch 4 | 5 | 75 | 2.1727 |
| Cunning 4 | 5 | 75 | 2.1727 |
| Tough 4 | 5 | 75 | 2.1727 |
| Affectionate 3 | 4 | 150 | 1.5634 |
| Aggressive 3 | 4 | 150 | 1.5634 |
| Bashful 3 | 4 | 150 | 1.5634 |
| Boorish 3 | 4 | 150 | 1.5634 |
| Corrupt 3 | 4 | 150 | 1.5634 |
| Disingenuous 3 | 4 | 150 | 1.5634 |
| Foul Mouthed 3 | 4 | 150 | 1.5634 |
| Intimidating 3 | 4 | 150 | 1.5634 |
| Lawful 3 | 4 | 150 | 1.5634 |
| Protective 3 | 4 | 150 | 1.5634 |
| Pugilistic 3 | 4 | 150 | 1.5634 |
| Shady 3 | 4 | 150 | 1.5634 |
| Sincere 3 | 4 | 150 | 1.5634 |
| Suave 3 | 4 | 150 | 1.5634 |
| Traitorous 3 | 4 | 150 | 1.5634 |
| Underhanded 3 | 4 | 150 | 1.5634 |
| Unfriendly 3 | 4 | 150 | 1.5634 |
| Bright 3 | 4 | 150 | 1.5634 |
| Devious 3 | 4 | 150 | 1.5634 |
| Alluring 3 | 4 | 150 | 1.5634 |
| Beguiling 3 | 4 | 150 | 1.5634 |
| Fertile 3 | 4 | 150 | 1.5634 |
| Hardy 3 | 4 | 150 | 1.5634 |
| Vigorous 3 | 4 | 150 | 1.5634 |
| Affectionate 4 | 5 | 75 | 0.7817 |
| Aggressive 4 | 5 | 75 | 0.7817 |
| Bashful 4 | 5 | 75 | 0.7817 |
| Boorish 4 | 5 | 75 | 0.7817 |
| Disingenuous 4 | 5 | 75 | 0.7817 |
| Foul Mouthed 4 | 5 | 75 | 0.7817 |
| Pugilistic 4 | 5 | 75 | 0.7817 |
| Sincere 4 | 5 | 75 | 0.7817 |
| Underhanded 4 | 5 | 75 | 0.7817 |
| Unfriendly 4 | 5 | 75 | 0.7817 |
| Bright 4 | 5 | 75 | 0.7817 |
| Devious 4 | 5 | 75 | 0.7817 |
| Alluring 4 | 5 | 75 | 0.7817 |
| Beguiling 4 | 5 | 75 | 0.7817 |
| Fertile 4 | 5 | 75 | 0.7817 |
| Hardy 4 | 5 | 75 | 0.7817 |

### Vanquisher — Q4 Exceptional — FREE (157 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 1.8813 |
| Devoted 3 | 4 | 175 | 1.8813 |
| Fanatical 3 | 4 | 175 | 1.8813 |
| Inspiring 3 | 4 | 175 | 1.8813 |
| Staunch 3 | 4 | 175 | 1.8813 |
| Cunning 3 | 4 | 175 | 1.8813 |
| Wise 3 | 4 | 175 | 1.8813 |
| Martial 3 | 4 | 175 | 1.8813 |
| Tough 3 | 4 | 175 | 1.8813 |
| Fanatical 2 | 3 | 150 | 1.6126 |
| Inspiring 2 | 3 | 150 | 1.6126 |
| Staunch 2 | 3 | 150 | 1.6126 |
| Cunning 2 | 3 | 150 | 1.6126 |
| Wise 2 | 3 | 150 | 1.6126 |
| Martial 2 | 3 | 150 | 1.6126 |
| Tough 2 | 3 | 150 | 1.6126 |
| Chivalrous 4 | 5 | 100 | 1.0750 |
| Devoted 4 | 5 | 100 | 1.0750 |
| Fanatical 4 | 5 | 100 | 1.0750 |
| Inspiring 4 | 5 | 100 | 1.0750 |
| Staunch 4 | 5 | 100 | 1.0750 |
| Cunning 4 | 5 | 100 | 1.0750 |
| Wise 4 | 5 | 100 | 1.0750 |
| Martial 4 | 5 | 100 | 1.0750 |
| Tough 4 | 5 | 100 | 1.0750 |
| Fanatical | 2 | 75 | 0.8063 |
| Foolish | 2 | 75 | 0.8063 |
| Inspiring | 2 | 75 | 0.8063 |
| Nervous | 2 | 75 | 0.8063 |
| Staunch | 2 | 75 | 0.8063 |
| Cunning | 2 | 75 | 0.8063 |
| Irrational | 2 | 75 | 0.8063 |
| Scattered | 2 | 75 | 0.8063 |
| Squeamish | 2 | 75 | 0.8063 |
| Wise | 2 | 75 | 0.8063 |
| Feeble | 2 | 75 | 0.8063 |
| Glass Jawed | 2 | 75 | 0.8063 |
| Martial | 2 | 75 | 0.8063 |
| Sickly | 2 | 75 | 0.8063 |
| Tough | 2 | 75 | 0.8063 |
| Affectionate 3 | 4 | 175 | 0.6207 |
| Aggressive 3 | 4 | 175 | 0.6207 |
| Bashful 3 | 4 | 175 | 0.6207 |
| Boorish 3 | 4 | 175 | 0.6207 |
| Corrupt 3 | 4 | 175 | 0.6207 |
| Disingenuous 3 | 4 | 175 | 0.6207 |
| Foul Mouthed 3 | 4 | 175 | 0.6207 |
| Intimidating 3 | 4 | 175 | 0.6207 |
| Lawful 3 | 4 | 175 | 0.6207 |
| Protective 3 | 4 | 175 | 0.6207 |
| Pugilistic 3 | 4 | 175 | 0.6207 |
| Shady 3 | 4 | 175 | 0.6207 |
| Sincere 3 | 4 | 175 | 0.6207 |
| Suave 3 | 4 | 175 | 0.6207 |
| Traitorous 3 | 4 | 175 | 0.6207 |
| Underhanded 3 | 4 | 175 | 0.6207 |
| Unfriendly 3 | 4 | 175 | 0.6207 |
| Bright 3 | 4 | 175 | 0.6207 |
| Devious 3 | 4 | 175 | 0.6207 |
| Alluring 3 | 4 | 175 | 0.6207 |
| Beguiling 3 | 4 | 175 | 0.6207 |
| Enticing 3 | 4 | 175 | 0.6207 |
| Fertile 3 | 4 | 175 | 0.6207 |
| Hardy 3 | 4 | 175 | 0.6207 |
| Vigorous 3 | 4 | 175 | 0.6207 |
| Well Endowed 3 | 4 | 175 | 0.6207 |
| Affectionate 2 | 3 | 150 | 0.5320 |
| Aggressive 2 | 3 | 150 | 0.5320 |
| Bashful 2 | 3 | 150 | 0.5320 |
| Boorish 2 | 3 | 150 | 0.5320 |
| Chivalrous 2 | 3 | 150 | 0.5320 |
| Corrupt 2 | 3 | 150 | 0.5320 |
| Devoted 2 | 3 | 150 | 0.5320 |
| Disingenuous 2 | 3 | 150 | 0.5320 |
| Engaging 2 | 3 | 150 | 0.5320 |
| Foul Mouthed 2 | 3 | 150 | 0.5320 |
| Intimidating 2 | 3 | 150 | 0.5320 |
| Lawful 2 | 3 | 150 | 0.5320 |
| Protective 2 | 3 | 150 | 0.5320 |
| Pugilistic 2 | 3 | 150 | 0.5320 |
| Shady 2 | 3 | 150 | 0.5320 |
| Sincere 2 | 3 | 150 | 0.5320 |
| Suave 2 | 3 | 150 | 0.5320 |
| Traitorous 2 | 3 | 150 | 0.5320 |
| Underhanded 2 | 3 | 150 | 0.5320 |
| Unfriendly 2 | 3 | 150 | 0.5320 |
| Bright 2 | 3 | 150 | 0.5320 |
| Devious 2 | 3 | 150 | 0.5320 |
| Alluring 2 | 3 | 150 | 0.5320 |
| Beguiling 2 | 3 | 150 | 0.5320 |
| Enticing 2 | 3 | 150 | 0.5320 |
| Fertile 2 | 3 | 150 | 0.5320 |
| Hardy 2 | 3 | 150 | 0.5320 |
| Vigorous 2 | 3 | 150 | 0.5320 |
| Well Endowed 2 | 3 | 150 | 0.5320 |
| Affectionate 4 | 5 | 100 | 0.3547 |
| Aggressive 4 | 5 | 100 | 0.3547 |
| Bashful 4 | 5 | 100 | 0.3547 |
| Boorish 4 | 5 | 100 | 0.3547 |
| Disingenuous 4 | 5 | 100 | 0.3547 |
| Foul Mouthed 4 | 5 | 100 | 0.3547 |
| Intimidating 4 | 5 | 100 | 0.3547 |
| Lawful 4 | 5 | 100 | 0.3547 |
| Pugilistic 4 | 5 | 100 | 0.3547 |
| Shady 4 | 5 | 100 | 0.3547 |
| Sincere 4 | 5 | 100 | 0.3547 |
| Suave 4 | 5 | 100 | 0.3547 |
| Underhanded 4 | 5 | 100 | 0.3547 |
| Unfriendly 4 | 5 | 100 | 0.3547 |
| Bright 4 | 5 | 100 | 0.3547 |
| Devious 4 | 5 | 100 | 0.3547 |
| Alluring 4 | 5 | 100 | 0.3547 |
| Beguiling 4 | 5 | 100 | 0.3547 |
| Fertile 4 | 5 | 100 | 0.3547 |
| Hardy 4 | 5 | 100 | 0.3547 |
| Vigorous 4 | 5 | 100 | 0.3547 |
| Well Endowed 4 | 5 | 100 | 0.3547 |
| Affectionate | 2 | 75 | 0.2660 |
| Aggressive | 2 | 75 | 0.2660 |
| Bashful | 2 | 75 | 0.2660 |
| Boorish | 2 | 75 | 0.2660 |
| Charismatic | 2 | 75 | 0.2660 |
| Chivalrous | 2 | 75 | 0.2660 |
| Corrupt | 2 | 75 | 0.2660 |
| Devoted | 2 | 75 | 0.2660 |
| Disingenuous | 2 | 75 | 0.2660 |
| Engaging | 2 | 75 | 0.2660 |
| Foul Mouthed | 2 | 75 | 0.2660 |
| Greedy | 2 | 75 | 0.2660 |
| Intimidating | 2 | 75 | 0.2660 |
| Lawful | 2 | 75 | 0.2660 |
| Likeable | 2 | 75 | 0.2660 |
| Melancholic | 2 | 75 | 0.2660 |
| Persuasive | 2 | 75 | 0.2660 |
| Protective | 2 | 75 | 0.2660 |
| Pugilistic | 2 | 75 | 0.2660 |
| Shady | 2 | 75 | 0.2660 |
| Sincere | 2 | 75 | 0.2660 |
| Suave | 2 | 75 | 0.2660 |
| Traitorous | 2 | 75 | 0.2660 |
| Underhanded | 2 | 75 | 0.2660 |
| Unfriendly | 2 | 75 | 0.2660 |
| Unreliable | 2 | 75 | 0.2660 |
| Bright | 2 | 75 | 0.2660 |
| Devious | 2 | 75 | 0.2660 |
| Impressionable | 2 | 75 | 0.2660 |
| Naive | 2 | 75 | 0.2660 |
| Alluring | 2 | 75 | 0.2660 |
| Beguiling | 2 | 75 | 0.2660 |
| Enticing | 2 | 75 | 0.2660 |
| Fertile | 2 | 75 | 0.2660 |
| Hardy | 2 | 75 | 0.2660 |
| Hemophilic | 2 | 75 | 0.2660 |
| Repulsive | 2 | 75 | 0.2660 |
| Unsightly | 2 | 75 | 0.2660 |
| Vigorous | 2 | 75 | 0.2660 |
| Well Endowed | 2 | 75 | 0.2660 |

### Vanquisher — Q4 Exceptional — PAID (66 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.5339 |
| Devoted 3 | 4 | 175 | 3.5339 |
| Fanatical 3 | 4 | 175 | 3.5339 |
| Inspiring 3 | 4 | 175 | 3.5339 |
| Staunch 3 | 4 | 175 | 3.5339 |
| Cunning 3 | 4 | 175 | 3.5339 |
| Wise 3 | 4 | 175 | 3.5339 |
| Martial 3 | 4 | 175 | 3.5339 |
| Tough 3 | 4 | 175 | 3.5339 |
| Chivalrous 4 | 5 | 100 | 2.0194 |
| Devoted 4 | 5 | 100 | 2.0194 |
| Fanatical 4 | 5 | 100 | 2.0194 |
| Inspiring 4 | 5 | 100 | 2.0194 |
| Staunch 4 | 5 | 100 | 2.0194 |
| Cunning 4 | 5 | 100 | 2.0194 |
| Wise 4 | 5 | 100 | 2.0194 |
| Martial 4 | 5 | 100 | 2.0194 |
| Tough 4 | 5 | 100 | 2.0194 |
| Affectionate 3 | 4 | 175 | 1.2968 |
| Aggressive 3 | 4 | 175 | 1.2968 |
| Bashful 3 | 4 | 175 | 1.2968 |
| Boorish 3 | 4 | 175 | 1.2968 |
| Corrupt 3 | 4 | 175 | 1.2968 |
| Disingenuous 3 | 4 | 175 | 1.2968 |
| Foul Mouthed 3 | 4 | 175 | 1.2968 |
| Intimidating 3 | 4 | 175 | 1.2968 |
| Lawful 3 | 4 | 175 | 1.2968 |
| Protective 3 | 4 | 175 | 1.2968 |
| Pugilistic 3 | 4 | 175 | 1.2968 |
| Shady 3 | 4 | 175 | 1.2968 |
| Sincere 3 | 4 | 175 | 1.2968 |
| Suave 3 | 4 | 175 | 1.2968 |
| Traitorous 3 | 4 | 175 | 1.2968 |
| Underhanded 3 | 4 | 175 | 1.2968 |
| Unfriendly 3 | 4 | 175 | 1.2968 |
| Bright 3 | 4 | 175 | 1.2968 |
| Devious 3 | 4 | 175 | 1.2968 |
| Alluring 3 | 4 | 175 | 1.2968 |
| Beguiling 3 | 4 | 175 | 1.2968 |
| Enticing 3 | 4 | 175 | 1.2968 |
| Fertile 3 | 4 | 175 | 1.2968 |
| Hardy 3 | 4 | 175 | 1.2968 |
| Vigorous 3 | 4 | 175 | 1.2968 |
| Well Endowed 3 | 4 | 175 | 1.2968 |
| Affectionate 4 | 5 | 100 | 0.7410 |
| Aggressive 4 | 5 | 100 | 0.7410 |
| Bashful 4 | 5 | 100 | 0.7410 |
| Boorish 4 | 5 | 100 | 0.7410 |
| Disingenuous 4 | 5 | 100 | 0.7410 |
| Foul Mouthed 4 | 5 | 100 | 0.7410 |
| Intimidating 4 | 5 | 100 | 0.7410 |
| Lawful 4 | 5 | 100 | 0.7410 |
| Pugilistic 4 | 5 | 100 | 0.7410 |
| Shady 4 | 5 | 100 | 0.7410 |
| Sincere 4 | 5 | 100 | 0.7410 |
| Suave 4 | 5 | 100 | 0.7410 |
| Underhanded 4 | 5 | 100 | 0.7410 |
| Unfriendly 4 | 5 | 100 | 0.7410 |
| Bright 4 | 5 | 100 | 0.7410 |
| Devious 4 | 5 | 100 | 0.7410 |
| Alluring 4 | 5 | 100 | 0.7410 |
| Beguiling 4 | 5 | 100 | 0.7410 |
| Fertile 4 | 5 | 100 | 0.7410 |
| Hardy 4 | 5 | 100 | 0.7410 |
| Vigorous 4 | 5 | 100 | 0.7410 |
| Well Endowed 4 | 5 | 100 | 0.7410 |

### Vanquisher — Q5 Legendary — FREE (100 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 2.2430 |
| Devoted 3 | 4 | 175 | 2.2430 |
| Fanatical 3 | 4 | 175 | 2.2430 |
| Inspiring 3 | 4 | 175 | 2.2430 |
| Staunch 3 | 4 | 175 | 2.2430 |
| Cunning 3 | 4 | 175 | 2.2430 |
| Wise 3 | 4 | 175 | 2.2430 |
| Martial 3 | 4 | 175 | 2.2430 |
| Tough 3 | 4 | 175 | 2.2430 |
| Inspiring 2 | 3 | 150 | 1.9226 |
| Staunch 2 | 3 | 150 | 1.9226 |
| Cunning 2 | 3 | 150 | 1.9226 |
| Wise 2 | 3 | 150 | 1.9226 |
| Martial 2 | 3 | 150 | 1.9226 |
| Tough 2 | 3 | 150 | 1.9226 |
| Chivalrous 4 | 5 | 125 | 1.6022 |
| Devoted 4 | 5 | 125 | 1.6022 |
| Fanatical 4 | 5 | 125 | 1.6022 |
| Inspiring 4 | 5 | 125 | 1.6022 |
| Staunch 4 | 5 | 125 | 1.6022 |
| Cunning 4 | 5 | 125 | 1.6022 |
| Wise 4 | 5 | 125 | 1.6022 |
| Martial 4 | 5 | 125 | 1.6022 |
| Tough 4 | 5 | 125 | 1.6022 |
| Affectionate 3 | 4 | 175 | 1.0772 |
| Intimidating 3 | 4 | 175 | 1.0772 |
| Sincere 3 | 4 | 175 | 1.0772 |
| Suave 3 | 4 | 175 | 1.0772 |
| Traitorous 3 | 4 | 175 | 1.0772 |
| Underhanded 3 | 4 | 175 | 1.0772 |
| Bright 3 | 4 | 175 | 1.0772 |
| Alluring 3 | 4 | 175 | 1.0772 |
| Beguiling 3 | 4 | 175 | 1.0772 |
| Enticing 3 | 4 | 175 | 1.0772 |
| Fertile 3 | 4 | 175 | 1.0772 |
| Hardy 3 | 4 | 175 | 1.0772 |
| Vigorous 3 | 4 | 175 | 1.0772 |
| Well Endowed 3 | 4 | 175 | 1.0772 |
| Affectionate 2 | 3 | 150 | 0.9233 |
| Aggressive 2 | 3 | 150 | 0.9233 |
| Chivalrous 2 | 3 | 150 | 0.9233 |
| Devoted 2 | 3 | 150 | 0.9233 |
| Engaging 2 | 3 | 150 | 0.9233 |
| Intimidating 2 | 3 | 150 | 0.9233 |
| Lawful 2 | 3 | 150 | 0.9233 |
| Sincere 2 | 3 | 150 | 0.9233 |
| Suave 2 | 3 | 150 | 0.9233 |
| Traitorous 2 | 3 | 150 | 0.9233 |
| Underhanded 2 | 3 | 150 | 0.9233 |
| Bright 2 | 3 | 150 | 0.9233 |
| Alluring 2 | 3 | 150 | 0.9233 |
| Beguiling 2 | 3 | 150 | 0.9233 |
| Enticing 2 | 3 | 150 | 0.9233 |
| Fertile 2 | 3 | 150 | 0.9233 |
| Hardy 2 | 3 | 150 | 0.9233 |
| Vigorous 2 | 3 | 150 | 0.9233 |
| Well Endowed 2 | 3 | 150 | 0.9233 |
| Affectionate 4 | 5 | 125 | 0.7694 |
| Intimidating 4 | 5 | 125 | 0.7694 |
| Sincere 4 | 5 | 125 | 0.7694 |
| Suave 4 | 5 | 125 | 0.7694 |
| Underhanded 4 | 5 | 125 | 0.7694 |
| Bright 4 | 5 | 125 | 0.7694 |
| Devious 4 | 5 | 125 | 0.7694 |
| Alluring 4 | 5 | 125 | 0.7694 |
| Beguiling 4 | 5 | 125 | 0.7694 |
| Fertile 4 | 5 | 125 | 0.7694 |
| Hardy 4 | 5 | 125 | 0.7694 |
| Vigorous 4 | 5 | 125 | 0.7694 |
| Well Endowed 4 | 5 | 125 | 0.7694 |
| Inspiring | 2 | 50 | 0.6409 |
| Staunch | 2 | 50 | 0.6409 |
| Cunning | 2 | 50 | 0.6409 |
| Wise | 2 | 50 | 0.6409 |
| Martial | 2 | 50 | 0.6409 |
| Tough | 2 | 50 | 0.6409 |
| Affectionate | 2 | 50 | 0.3078 |
| Aggressive | 2 | 50 | 0.3078 |
| Charismatic | 2 | 50 | 0.3078 |
| Chivalrous | 2 | 50 | 0.3078 |
| Devoted | 2 | 50 | 0.3078 |
| Engaging | 2 | 50 | 0.3078 |
| Greedy | 2 | 50 | 0.3078 |
| Intimidating | 2 | 50 | 0.3078 |
| Lawful | 2 | 50 | 0.3078 |
| Likeable | 2 | 50 | 0.3078 |
| Persuasive | 2 | 50 | 0.3078 |
| Protective | 2 | 50 | 0.3078 |
| Sincere | 2 | 50 | 0.3078 |
| Suave | 2 | 50 | 0.3078 |
| Traitorous | 2 | 50 | 0.3078 |
| Underhanded | 2 | 50 | 0.3078 |
| Bright | 2 | 50 | 0.3078 |
| Alluring | 2 | 50 | 0.3078 |
| Beguiling | 2 | 50 | 0.3078 |
| Enticing | 2 | 50 | 0.3078 |
| Fertile | 2 | 50 | 0.3078 |
| Hardy | 2 | 50 | 0.3078 |
| Vigorous | 2 | 50 | 0.3078 |
| Well Endowed | 2 | 50 | 0.3078 |

### Vanquisher — Q5 Legendary — PAID (45 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 175 | 3.2395 |
| Devoted 3 | 4 | 175 | 3.2395 |
| Fanatical 3 | 4 | 175 | 3.2395 |
| Inspiring 3 | 4 | 175 | 3.2395 |
| Staunch 3 | 4 | 175 | 3.2395 |
| Cunning 3 | 4 | 175 | 3.2395 |
| Wise 3 | 4 | 175 | 3.2395 |
| Martial 3 | 4 | 175 | 3.2395 |
| Tough 3 | 4 | 175 | 3.2395 |
| Chivalrous 4 | 5 | 125 | 2.3140 |
| Devoted 4 | 5 | 125 | 2.3140 |
| Fanatical 4 | 5 | 125 | 2.3140 |
| Inspiring 4 | 5 | 125 | 2.3140 |
| Staunch 4 | 5 | 125 | 2.3140 |
| Cunning 4 | 5 | 125 | 2.3140 |
| Wise 4 | 5 | 125 | 2.3140 |
| Martial 4 | 5 | 125 | 2.3140 |
| Tough 4 | 5 | 125 | 2.3140 |
| Affectionate 3 | 4 | 175 | 2.1480 |
| Intimidating 3 | 4 | 175 | 2.1480 |
| Sincere 3 | 4 | 175 | 2.1480 |
| Suave 3 | 4 | 175 | 2.1480 |
| Traitorous 3 | 4 | 175 | 2.1480 |
| Underhanded 3 | 4 | 175 | 2.1480 |
| Bright 3 | 4 | 175 | 2.1480 |
| Alluring 3 | 4 | 175 | 2.1480 |
| Beguiling 3 | 4 | 175 | 2.1480 |
| Enticing 3 | 4 | 175 | 2.1480 |
| Fertile 3 | 4 | 175 | 2.1480 |
| Hardy 3 | 4 | 175 | 2.1480 |
| Vigorous 3 | 4 | 175 | 2.1480 |
| Well Endowed 3 | 4 | 175 | 2.1480 |
| Affectionate 4 | 5 | 125 | 1.5343 |
| Intimidating 4 | 5 | 125 | 1.5343 |
| Sincere 4 | 5 | 125 | 1.5343 |
| Suave 4 | 5 | 125 | 1.5343 |
| Underhanded 4 | 5 | 125 | 1.5343 |
| Bright 4 | 5 | 125 | 1.5343 |
| Devious 4 | 5 | 125 | 1.5343 |
| Alluring 4 | 5 | 125 | 1.5343 |
| Beguiling 4 | 5 | 125 | 1.5343 |
| Fertile 4 | 5 | 125 | 1.5343 |
| Hardy 4 | 5 | 125 | 1.5343 |
| Vigorous 4 | 5 | 125 | 1.5343 |
| Well Endowed 4 | 5 | 125 | 1.5343 |

### Vanquisher — Q6 Mythical — FREE (102 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 2.4685 |
| Devoted 3 | 4 | 200 | 2.4685 |
| Fanatical 3 | 4 | 200 | 2.4685 |
| Inspiring 3 | 4 | 200 | 2.4685 |
| Staunch 3 | 4 | 200 | 2.4685 |
| Cunning 3 | 4 | 200 | 2.4685 |
| Wise 3 | 4 | 200 | 2.4685 |
| Martial 3 | 4 | 200 | 2.4685 |
| Tough 3 | 4 | 200 | 2.4685 |
| Chivalrous 4 | 5 | 150 | 1.8514 |
| Devoted 4 | 5 | 150 | 1.8514 |
| Fanatical 4 | 5 | 150 | 1.8514 |
| Inspiring 4 | 5 | 150 | 1.8514 |
| Staunch 4 | 5 | 150 | 1.8514 |
| Cunning 4 | 5 | 150 | 1.8514 |
| Wise 4 | 5 | 150 | 1.8514 |
| Martial 4 | 5 | 150 | 1.8514 |
| Tough 4 | 5 | 150 | 1.8514 |
| Inspiring 2 | 3 | 125 | 1.5428 |
| Staunch 2 | 3 | 125 | 1.5428 |
| Cunning 2 | 3 | 125 | 1.5428 |
| Wise 2 | 3 | 125 | 1.5428 |
| Martial 2 | 3 | 125 | 1.5428 |
| Tough 2 | 3 | 125 | 1.5428 |
| Affectionate 3 | 4 | 200 | 1.2464 |
| Intimidating 3 | 4 | 200 | 1.2464 |
| Sincere 3 | 4 | 200 | 1.2464 |
| Suave 3 | 4 | 200 | 1.2464 |
| Traitorous 3 | 4 | 200 | 1.2464 |
| Underhanded 3 | 4 | 200 | 1.2464 |
| Bright 3 | 4 | 200 | 1.2464 |
| Alluring 3 | 4 | 200 | 1.2464 |
| Beguiling 3 | 4 | 200 | 1.2464 |
| Enticing 3 | 4 | 200 | 1.2464 |
| Fertile 3 | 4 | 200 | 1.2464 |
| Hardy 3 | 4 | 200 | 1.2464 |
| Vigorous 3 | 4 | 200 | 1.2464 |
| Well Endowed 3 | 4 | 200 | 1.2464 |
| Affectionate 4 | 5 | 150 | 0.9348 |
| Intimidating 4 | 5 | 150 | 0.9348 |
| Sincere 4 | 5 | 150 | 0.9348 |
| Suave 4 | 5 | 150 | 0.9348 |
| Traitorous 4 | 5 | 150 | 0.9348 |
| Underhanded 4 | 5 | 150 | 0.9348 |
| Bright 4 | 5 | 150 | 0.9348 |
| Devious 4 | 5 | 150 | 0.9348 |
| Alluring 4 | 5 | 150 | 0.9348 |
| Beguiling 4 | 5 | 150 | 0.9348 |
| Enticing 4 | 5 | 150 | 0.9348 |
| Fertile 4 | 5 | 150 | 0.9348 |
| Hardy 4 | 5 | 150 | 0.9348 |
| Vigorous 4 | 5 | 150 | 0.9348 |
| Well Endowed 4 | 5 | 150 | 0.9348 |
| Affectionate 2 | 3 | 125 | 0.7790 |
| Aggressive 2 | 3 | 125 | 0.7790 |
| Chivalrous 2 | 3 | 125 | 0.7790 |
| Devoted 2 | 3 | 125 | 0.7790 |
| Engaging 2 | 3 | 125 | 0.7790 |
| Intimidating 2 | 3 | 125 | 0.7790 |
| Lawful 2 | 3 | 125 | 0.7790 |
| Sincere 2 | 3 | 125 | 0.7790 |
| Suave 2 | 3 | 125 | 0.7790 |
| Traitorous 2 | 3 | 125 | 0.7790 |
| Underhanded 2 | 3 | 125 | 0.7790 |
| Bright 2 | 3 | 125 | 0.7790 |
| Alluring 2 | 3 | 125 | 0.7790 |
| Beguiling 2 | 3 | 125 | 0.7790 |
| Enticing 2 | 3 | 125 | 0.7790 |
| Fertile 2 | 3 | 125 | 0.7790 |
| Hardy 2 | 3 | 125 | 0.7790 |
| Vigorous 2 | 3 | 125 | 0.7790 |
| Well Endowed 2 | 3 | 125 | 0.7790 |
| Inspiring | 2 | 25 | 0.3086 |
| Staunch | 2 | 25 | 0.3086 |
| Cunning | 2 | 25 | 0.3086 |
| Wise | 2 | 25 | 0.3086 |
| Martial | 2 | 25 | 0.3086 |
| Tough | 2 | 25 | 0.3086 |
| Affectionate | 2 | 25 | 0.1558 |
| Aggressive | 2 | 25 | 0.1558 |
| Charismatic | 2 | 25 | 0.1558 |
| Chivalrous | 2 | 25 | 0.1558 |
| Devoted | 2 | 25 | 0.1558 |
| Engaging | 2 | 25 | 0.1558 |
| Greedy | 2 | 25 | 0.1558 |
| Intimidating | 2 | 25 | 0.1558 |
| Lawful | 2 | 25 | 0.1558 |
| Likeable | 2 | 25 | 0.1558 |
| Persuasive | 2 | 25 | 0.1558 |
| Protective | 2 | 25 | 0.1558 |
| Sincere | 2 | 25 | 0.1558 |
| Suave | 2 | 25 | 0.1558 |
| Traitorous | 2 | 25 | 0.1558 |
| Underhanded | 2 | 25 | 0.1558 |
| Bright | 2 | 25 | 0.1558 |
| Alluring | 2 | 25 | 0.1558 |
| Beguiling | 2 | 25 | 0.1558 |
| Enticing | 2 | 25 | 0.1558 |
| Fertile | 2 | 25 | 0.1558 |
| Hardy | 2 | 25 | 0.1558 |
| Vigorous | 2 | 25 | 0.1558 |
| Well Endowed | 2 | 25 | 0.1558 |

### Vanquisher — Q6 Mythical — PAID (47 traits)

| Trait | Tier | Tickets | Effective % |
|---|---|---|---|
| Chivalrous 3 | 4 | 200 | 3.1736 |
| Devoted 3 | 4 | 200 | 3.1736 |
| Fanatical 3 | 4 | 200 | 3.1736 |
| Inspiring 3 | 4 | 200 | 3.1736 |
| Staunch 3 | 4 | 200 | 3.1736 |
| Cunning 3 | 4 | 200 | 3.1736 |
| Wise 3 | 4 | 200 | 3.1736 |
| Martial 3 | 4 | 200 | 3.1736 |
| Tough 3 | 4 | 200 | 3.1736 |
| Chivalrous 4 | 5 | 150 | 2.3802 |
| Devoted 4 | 5 | 150 | 2.3802 |
| Fanatical 4 | 5 | 150 | 2.3802 |
| Inspiring 4 | 5 | 150 | 2.3802 |
| Staunch 4 | 5 | 150 | 2.3802 |
| Cunning 4 | 5 | 150 | 2.3802 |
| Wise 4 | 5 | 150 | 2.3802 |
| Martial 4 | 5 | 150 | 2.3802 |
| Tough 4 | 5 | 150 | 2.3802 |
| Affectionate 3 | 4 | 200 | 1.9808 |
| Intimidating 3 | 4 | 200 | 1.9808 |
| Sincere 3 | 4 | 200 | 1.9808 |
| Suave 3 | 4 | 200 | 1.9808 |
| Traitorous 3 | 4 | 200 | 1.9808 |
| Underhanded 3 | 4 | 200 | 1.9808 |
| Bright 3 | 4 | 200 | 1.9808 |
| Alluring 3 | 4 | 200 | 1.9808 |
| Beguiling 3 | 4 | 200 | 1.9808 |
| Enticing 3 | 4 | 200 | 1.9808 |
| Fertile 3 | 4 | 200 | 1.9808 |
| Hardy 3 | 4 | 200 | 1.9808 |
| Vigorous 3 | 4 | 200 | 1.9808 |
| Well Endowed 3 | 4 | 200 | 1.9808 |
| Affectionate 4 | 5 | 150 | 1.4856 |
| Intimidating 4 | 5 | 150 | 1.4856 |
| Sincere 4 | 5 | 150 | 1.4856 |
| Suave 4 | 5 | 150 | 1.4856 |
| Traitorous 4 | 5 | 150 | 1.4856 |
| Underhanded 4 | 5 | 150 | 1.4856 |
| Bright 4 | 5 | 150 | 1.4856 |
| Devious 4 | 5 | 150 | 1.4856 |
| Alluring 4 | 5 | 150 | 1.4856 |
| Beguiling 4 | 5 | 150 | 1.4856 |
| Enticing 4 | 5 | 150 | 1.4856 |
| Fertile 4 | 5 | 150 | 1.4856 |
| Hardy 4 | 5 | 150 | 1.4856 |
| Vigorous 4 | 5 | 150 | 1.4856 |
| Well Endowed 4 | 5 | 150 | 1.4856 |

---
## Findings & surprises

1. **A full misspelled table set is dead data.** 18 of the 415 trait tables are unreachable from any role, including a complete `lt.traits.sentinal.*` set (12 tables, misspelled "sentinal") — Sentinel's live tables use the correct spelling. Also orphaned: `lt.traits.*.nux.*` new-player tables, `lt.traits.onlygood.1` and `lt.traits.inbred.1` (uniform 1-ticket drops).
2. **Sentinel's signature traits break the weight matrix** — ~30 traits pinned at flat 100 tickets in Sentinel sub-tables at all six qualities (see matrix note above). No other role does this.
3. **Paid pools are smaller, not richer** — curated subsets of the free pools with re-weighted odds; the only paid-exclusive content in the game is Fanatical levels 3–4 in two role pools.
4. **No missing references anywhere** — every table and trait id referenced by the pools exists; every resolved distribution sums to exactly 100%.
5. **The app catalog has one spelling drift:** the game's "Disingenuous" appears in the KM app's data.js as "Disingenious". Otherwise every one of the 99 pooled trait lines exists in the app's catalog. App-catalog lines that never drop from breeding (Bastard, Bellicose, Formidable, Inbred, Married, the Dungeon Cooldown line, etc.) come from other systems, not these pools.
6. **Probabilities barely differ by role.** Weights are set by (quality × tier) globally; roles differ through pool membership — each role's sub-table swaps a modest role-flavoured set into the shared generic pool, and the root roll is always 50/50 between them.

Files: `km-breeding-data.csv` (all 18,836 resolved entries), `km-breeding-wiki-data.json` (wiki-ready), resolver script `~/workspace/km-gamedata/resolve-breeding.py`.
