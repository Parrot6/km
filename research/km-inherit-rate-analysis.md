# Inherit-rate analysis — is there a base rate × the game's weight matrix behind Matthew's measured 9.5% / 7.5%?

*Question: Matthew's manually collected breeding data says a parent trait is inherited at ≈9.5% if it is Impressive and ≈7.5% if it is Legendary (ratio 1.267). His app currently uses a flat 7.5% for every trait. Does a model of the form **P(inherit) = BASE × scale(trait tier, quality)**, with the scale taken from the game's own trait-pool weight matrix, reproduce both numbers — and if so, what is the base rate?*

**Verdict up front: yes — under the correct rarity↔tier mapping, a base of ≈6.0% × (matrix tickets ÷ 100) fits both anchors, as long as the effective quality mix of the measured breedings sits at high quality (Legendary-quality rolls, or a Q4/Q5-centred mix). The alternative mapping fits nothing plausible, and the pool-share model fits nothing at all.**

---

## 1. Rarity ↔ game tier mapping

Pool trait ids are `etr.inn.<line>.<level>` with level 1–4. Verified against `etr.jsonl`: **level .N has game tier N+1** (.1→T2, .2→T3, .3→T4, .4→T5; 4,754 / 3,469 / 6,014 / 4,599 CSV rows respectively). The resolved pool CSV contains tiers 2–5 only — no T1 and no T6 trait ever appears in a breeding pool.

The game uses **one 1–6 quality scale** whose names are in the loc table (`icon.noble.quality.banner.N`): 1 Runt · 2 Normal · 3 Impressive · 4 Exceptional · 5 Legendary · 6 Mythical. Innate trait lines span tiers 2–6, i.e. exactly the KM app's five trait rarities, and tier 1 holds non-innate oddballs (e.g. `etr.bastard.01`, tier 1). So the primary mapping used here is:

| App rarity | Normal | Impressive | Exceptional | Legendary | Mythical |
|---|---|---|---|---|---|
| Game tier | 2 | 3 | 4 | 5 | 6 (never in pools) |

**Anchors under this mapping (A): Impressive = T3, Legendary = T5.**

The plausible alternative (B) — tier 1 = Normal, so Impressive = T2, Legendary = T4, Mythical = T5 — was also tested in full (§3). It is structurally weaker (it leaves the 279 tier-6 records as a rarity above Mythical that the app has never seen, and it would mean no Normal trait exists in any breeding pool) and, as shown below, it fits no realistic quality mix.

## 2. Model 1 — BASE × matrix weight

The free sub-table weight matrix (tickets by noble quality × trait tier; every row sums to exactly 500):

| Quality | T2 Normal | T3 Impressive | T4 Exceptional | T5 Legendary |
|---|---|---|---|---|
| Q1 Runt | 175 | 225 | 75 | 25 |
| Q2 Normal | 125 | 200 | 125 | 50 |
| Q3 Impressive | 100 | 175 | 150 | 75 |
| Q4 Exceptional | 75 | 150 | 175 | 100 |
| Q5 Legendary | 50 | 150 | 175 | 125 |
| Q6 Mythical | 25 | 125 | 200 | 150 |

Model: **P(trait) = BASE × w(tier, quality)**, where the quality of Matthew's measured breedings is unknown, so it is treated as an *effective mix* π over Q1–Q6 and E[w] is the mix-averaged weight. Three scalings were tried — raw tickets, tickets/100, tickets/500 (row total). **All three give identical predictions** (they differ only in the quoted BASE: BASE_raw = BASE_100 / 100 = BASE_500 / 500), because within a quality row only the weight *ratio* matters. Results below quote BASE on the tickets/100 scaling, the most readable: P = BASE × (tickets/100).

Procedure per mix: solve BASE from the Legendary anchor (P = 7.5%), predict Impressive, and vice versa. A mix "fits" if the *other* anchor lands within ±0.5 pt either way — equivalently if E[w_T3]/E[w_T5] ∈ [1.20, 1.33] (measured ratio 1.267).

### Mapping A results (Impressive = T3, Legendary = T5)

| Quality mix π | E[w T3] | E[w T5] | Ratio | Pred. Impressive (fit on Leg.) | Err | Pred. Legendary (fit on Imp.) | Err | Fits ±0.5? |
|---|---|---|---|---|---|---|---|---|
| Q1 Runt only | 225.0 | 25.0 | 9.000 | 67.50% | +58.00 | 1.06% | −6.44 | no |
| Q2 Normal only | 200.0 | 50.0 | 4.000 | 30.00% | +20.50 | 2.38% | −5.12 | no |
| Q3 Impressive only | 175.0 | 75.0 | 2.333 | 17.50% | +8.00 | 4.07% | −3.43 | no |
| Q4 Exceptional only | 150.0 | 100.0 | 1.500 | 11.25% | +1.75 | 6.33% | −1.17 | no |
| **Q5 Legendary only** | 150.0 | 125.0 | **1.200** | **9.00%** | **−0.50** | **7.92%** | **+0.42** | **YES** |
| Q6 Mythical only | 125.0 | 150.0 | 0.833 | 6.25% | −3.25 | 11.40% | +3.90 | no (wrong direction) |
| Uniform over Q1–Q6 | 170.8 | 87.5 | 1.952 | 14.64% | +5.14 | 4.87% | −2.63 | no |
| Low-weighted (π ∝ 7−q) | 186.9 | 66.7 | 2.804 | 21.03% | +11.53 | 3.39% | −4.11 | no |
| High-weighted (π ∝ q) | 154.8 | 108.3 | 1.429 | 10.71% | +1.21 | 6.65% | −0.85 | no |
| **Developed roster (0, 0, .1, .3, .4, .2)** | 147.5 | 117.5 | **1.255** | **9.41%** | **−0.09** | **7.57%** | **+0.07** | **YES** |
| Elite roster (0, 0, 0, .2, .4, .4) | 140.0 | 130.0 | 1.077 | 8.08% | −1.42 | 8.82% | +1.32 | no |
| Q4/Q5 50–50 | 150.0 | 112.5 | 1.333 | 10.00% | +0.50 | 7.12% | −0.38 | YES (edge) |

The exact-fit family is any mix with E[w_T3]/E[w_T5] = 19/15 — e.g. **26.3% Q4 + 73.7% Q5** hits both anchors exactly. The fitting region is a band centred on Legendary quality: pure Q5 at one edge, Q4/Q5 blends and Q3–Q6 "developed roster" mixes inside it, and it falls off both ways (Q6-heavy mixes flip the ratio below 1; anything Runt/Normal-heavy explodes it).

**Implied base rates (tickets/100 scaling):**
- Pure Q5 fit: BASE = 7.5 / 1.25 = **6.00%** exactly.
- Developed-roster fit: BASE = 7.5 / 1.175 = **6.38%**.
- Exact Q4/Q5 fit: BASE ≈ **6.16%**.

So BASE ≈ **6.0–6.4%**, with 6.0% the cleanest single value.

### Mapping B results (Impressive = T2, Legendary = T4)

No tested mix fits. Single qualities give ratios 2.333 (Q1), 1.000 (Q2), then below 0.67 for Q3+ — every mid/high-quality mix predicts Impressive *far below* Legendary (developed-roster mix: predicted Impressive 2.43% vs measured 9.5%, error −7.07). The only mathematical fit is a mix of ≈29% Q1 + 71% Q2 and *nothing higher* — i.e. Matthew's entire measured sample would have to be Runt/Normal-quality rolls. Combined with the structural problems in §1, **mapping B is rejected**.

## 3. Model 2 — pool-share (trait's effective pool % × a factor K)

Using the resolved CSV (free tables): mean effective pool % by quality × tier — e.g. at Q5, T3 averages 1.143% and T5 1.084% (ratio only 1.054, because Q5/Q6 pools are smaller — 98–127 entries vs 130–175 — which inflates every share and compresses the tier ratio). Setting P = K × share and solving K from the Legendary anchor:

| Mix | K | Pred. Impressive | Error |
|---|---|---|---|
| Q5 only | 6.92 | 7.91% | −1.59 |
| Uniform | 12.20 | 11.75% | +2.25 |
| Developed roster | 8.43 | 8.09% | −1.41 |
| Q4/Q5 50–50 | 9.20 | 8.68% | −0.82 (closest) |

**No mix fits both anchors** (closest miss −0.82 pt). The pool-share model also predicts a *role* dependence Matthew's data does not suggest — at Q5 a Legendary trait's mean share is 1.049% in Agent's pool but 0.837% in Surveyor's, a 25% swing by role alone.

On "more parent traits → more inherited": a single pool roll always yields exactly one trait, so the bare pool-share model **cannot** explain it. It can only be rescued by adding machinery — K independent pool rolls, keeping only rolls that land on parent-owned traits — at which point the expected inherited count does grow with the parents' trait count, but the per-trait rates inherit the role-dependence and compressed ratios that already failed the anchors. The BASE × weight model explains the observation natively: each parent trait entry is an independent roll, so the expected inherited count is just the sum of the per-trait probabilities.

## 4. Example inherit rates under the best-fitting model

**Model: P(trait) = 6.0% × (matrix tickets ÷ 100)**, quality = the quality of the roll. (The developed-roster variant uses BASE 6.38% and lands within 0.4 pt of every figure below.)

Per-quality rates by trait rarity:

| Roll quality | Normal (T2) | Impressive (T3) | Exceptional (T4) | Legendary (T5) | Mythical (T6) |
|---|---|---|---|---|---|
| Q1 Runt | 10.5% | 13.5% | 4.5% | 1.5% | — |
| Q2 Normal | 7.5% | 12.0% | 7.5% | 3.0% | — |
| Q3 Impressive | 6.0% | 10.5% | 9.0% | 4.5% | — |
| Q4 Exceptional | 4.5% | 9.0% | 10.5% | 6.0% | — |
| **Q5 Legendary** | **3.0%** | **9.0%** | **10.5%** | **7.5%** ✓ | — |
| Q6 Mythical | 1.5% | 7.5% | 12.0% | 9.0% | — |

Mix-averaged headline rates (developed-roster mix, BASE 6.38%): **Normal 3.7% · Impressive 9.4% · Exceptional 11.3% · Legendary 7.5% · Mythical —**.

Two things to notice:

- **Exceptional is predicted to inherit *more* often than Impressive** (10.5–11.3% vs 9.0–9.4%) at the qualities that fit. The matrix peaks at T4 for Q4–Q6, so this is the model's sharpest falsifiable prediction — Matthew's two anchors can't see it, one more measurement can.
- **Mythical traits have no rate in this model at all** — tier-6 traits never appear in any breeding pool. If Mythical parent traits demonstrably *do* get inherited, the birth roll is not (only) these loot tables, or Mythical inheritance uses a different table set.

## 5. Assumptions (all labelled, per the brief)

1. Matthew's 9.5% / 7.5% are per-trait-*entry* probabilities (a trait carried by both parents counts as two entries — his app's existing convention). If they are per distinct trait instead, both anchors shift and the fit must be redone.
2. "Quality" in the matrix is the quality of the roll being made (parent's quality for that parent's traits, or the baby's — the client data doesn't say). It is modelled as one effective mix π; the fit constrains π, it does not identify whose quality it is.
3. Free tables only; paid pools are a separate, smaller system and presumably not what manual breeding data measures.
4. Sentinel's ~30 signature traits are pinned at a flat 100 tickets in its own sub-tables at every quality, off-matrix — the model does not apply to them (at BASE 6.0% they would sit at 6.0% at every quality).
5. The anchors themselves carry sampling error from manual collection; the ±0.5 pt tolerance is the brief's, and the pure-Q5 fit sits exactly on its edge for Impressive (−0.50).

## 6. What extra data would discriminate the surviving models

1. **An Exceptional anchor.** Model 1 predicts Exceptional ≈ 10.5–11.3% — *above* Impressive. Measuring Exceptional at ~9–10% kills the matrix model; at ~11% it strongly confirms it. (Pool-share predicts Exceptional ≈ Impressive at high quality instead.)
2. **Counts split by quality** (parent quality and/or baby quality per breeding). This pins π directly and tests whether the rate even depends on quality — per-quality rates at Q1 vs Q6 differ by up to 7× for the same tier under Model 1.
3. **A Normal-rarity anchor.** Model 1 predicts 3.0–3.7% at high-quality mixes but 10.5% at Runt — the widest spread of any rarity, so it discriminates quality mixes best.
4. **Rates split by parent role.** Pool-share predicts ±25% role swings; BASE × weight predicts none (Sentinel's pinned traits aside).
5. **Raw denominators** (attempts per cell, not just percentages) — to put error bars on 9.5 / 7.5 and judge whether the Q5 fit's −0.50 edge error is inside noise.
6. **Any confirmed Mythical inheritance** — a single verified case breaks the "pools are the whole story" reading of Model 1.
