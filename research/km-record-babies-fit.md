# Recorded Babies — logical sweep + inheritance fit

Source: `record_babies` export (2,373 rows, 2023-12-09 → 2026-11-22), supplied by Matthew 2026-12-03.
Clean set: **1,867 babies** → `~/workspace/km-gamedata/record-babies-clean.csv`

## The sweep (506 rows dropped)

| Rule | Dropped | Notes |
|---|---|---|
| Parent trait field truncated / unparseable | 201 | **Every bad field is exactly 255 chars** — the old app stored trait lists in a VARCHAR(255) column; long lists were cut mid-JSON. Parent lists incomplete → denominators unknowable → unusable for rates. |
| Parent with no traits (empty list / empty field) | 10 | Includes 9 rows with `[]` parents and 1 fully empty row (id 70, zero date). |
| Baby tier count exceeds parents' unique traits of that tier | 40 | Logically impossible under parent-union inheritance. Includes the keyboard-mash rows (1123 of every tier, 100 of each, etc.). |
| Exact duplicate within 120 s | 255 | Same parent sets + same baby counts + same baby quality, seconds apart — the old form double-submitted heavily. Rows with *different* outcomes seconds apart were kept as separate babies. |
| Duplicate trait ID within one parent | 0 | Checked; none in the surviving set. |

## Per-entry inheritance rates (clean set)

An "entry" is one trait on one parent; a trait on both parents counts as 2 entries.
Rate = babies inheriting that tier ÷ parent entries of that tier.

**Pooled (1,867 babies):**

| Tier | Inherited / Entries | Rate |
|---|---|---|
| Normal | 0 / 300 | 0.0% |
| Impressive | 226 / 2,654 | **8.52%** |
| Exceptional | 889 / 11,818 | **7.52%** |
| Legendary | 1,186 / 16,941 | **7.00%** |
| Mythical | 0 / 769 | unmeasurable — see caveat |

**By parent-quality pair (both parents same quality unless noted):**

| Pair | n | Avg inherited / baby | 0-trait babies | Impressive | Exceptional | Legendary |
|---|---|---|---|---|---|---|
| Legendary × Legendary | 734 | 1.20 | 36% | 7.92% | 7.89% | 6.95% |
| Mythic × Mythic | 401 | 1.70 | 18% | 8.93% | 8.17% | 7.13% |
| Exceptional × Exceptional | 224 | 0.89 | 50% | 7.23% | 7.14% | 6.93% |
| Exceptional × Legendary | 263 | 1.02 | 45% | 9.36% | 6.44% | 6.86% |
| Legendary × Mythic | 134 | 1.27 | 35% | 5.77%* | 6.37% | 7.38% |

*small denominator (52 entries).

## What the data says

1. **Near-flat, mild tier slope.** Every quality group lands in the same band: Impressive ≈ 8–9%, Exceptional ≈ 7–8%, Legendary ≈ 7%. No meaningful parent-quality effect — Mythic pairs behave like Legendary pairs behave like Exceptional pairs.
2. **Impressive > Legendary everywhere** (pooled ratio 1.22; Mythic pairs 1.25) — direction matches Matthew's hand-collected 9.5% / 7.5% (ratio 1.27), at slightly lower absolute levels.
3. **The ticket-weighted model does NOT fit this data.** At Legendary parents it predicts Exceptional as the highest rate (10.5% at base 6%) — measured is 7.9%, level with Impressive. At Mythical parents it predicts Legendary (9.0%) above Impressive (7.5%) — measured is the reverse (7.1% vs 8.9%). The Classic flat 7.5% is much closer; a per-tier flat set (Impressive ~8.5, Exceptional ~7.5, Legendary ~7.0) is closer still.
4. **Normal traits: 0 inherited in 300 entries.** Under a flat 7.5% that is essentially impossible by chance (~10⁻¹⁰). Either Normal traits inherit at a far lower rate (≈0), or recorders systematically didn't record Normal inheritances. Unresolvable from this table alone.
5. **Zero-trait babies are common**: 36–50% in most groups (18% for Mythic pairs, whose parents carry ~22 entries). Slightly more zeros than independent flat rolls predict — noted, not explained.

## Decision (Matthew, 2026-12-03 01:16–01:17 EST, as corrected)

Matthew first said "use those rates, the exceptional heavy weighting" (01:16), then immediately corrected himself (01:17): **"Not the exceptional heavy rates — use recorded baby as the curve for now."** Final ruling: the sim model uses THESE recorded rates — Impressive 8.5% · Exceptional 7.5% · Legendary 7.0% per entry, flat across parent quality — replacing the ticket-weighted model. Building as KM v1.197, model renamed "Recorded". Placeholders where the table is silent: Normal 1.0% (the 0/300 upper bound), Mythical 7.0% (unmeasurable — no column in the form; set to the Legendary rate).

## Caveats

- **Mythical inheritance is unmeasurable here**: the recording form has no Mythical column (the table predates Mythical traits), so a baby inheriting one couldn't be recorded. The 0/769 is a form limitation, not evidence Mythicals don't inherit.
- Recording is voluntary and manual; under-recording of low-tier traits is possible (see Normal).
- Rates are per-entry pooled across both parents; the table records tier counts per baby, not which parent each inherited trait came from, so per-parent attribution within mixed pairs is pooled.
