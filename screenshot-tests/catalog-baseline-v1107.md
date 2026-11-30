# Rarity-identification catalog — BEFORE (v1.107, commit 2387ebd)

The v1.107 parser's verified output on the original 7 fixtures (suite green at that commit;
entries are a verbatim `git show HEAD:screenshot-tests/expected.json`). The two Joachim fixtures
were added later and run against the same v1.107 code in a clean HEAD worktree; their baseline
outputs are appended below and in the companion catalog-baseline-v1107.json.

## etta-captain.jpg
- Inherited: FormidableMythical, InspiringMythical, FanaticalExceptional, InspiringExceptional, FanaticalLegendary, ToughMythical, CunningMythical, ToughLegendary, MartialMythical, CunningLegendary, WiseLegendary
- Innate: WiseExceptional, StaunchLegendary, MartialExceptional

## mithra-sentinel.jpg
- Inherited: InspiringMythical, FanaticalMythical, ToughMythical, StaunchMythical, WiseMythical, InspiringLegendary, StaunchImpressive, CunningMythical, MartialMythical, CunningLegendary
- Innate: FanaticalLegendary, WiseLegendary, InbredImpressive, StaunchLegendary, ToughLegendary, MartialLegendary, BellicoseMythical

## siri-sentinel.png
- Inherited: InspiringLegendary, FanaticalMythical, ToughLegendary, CunningMythical, MartialMythical, CunningLegendary
- Innate: InspiringExceptional, WiseLegendary, MartialLegendary, StaunchExceptional, FormidableMythical, CunningExceptional, BellicoseMythical

## deena-normal.jpg
- Inherited: InspiringMythical, StaunchMythical, FanaticalLegendary, StaunchLegendary, InspiringExceptional, CunningExceptional, WiseExceptional, StaunchExceptional
- Innate: CunningLegendary, WiseLegendary, ToughLegendary, StaunchExceptional, MartialExceptional, ToughExceptional, InbredImpressive

## deena-squished.jpg
- Inherited: InspiringMythical, StaunchMythical, FanaticalLegendary, StaunchLegendary, InspiringExceptional, CunningExceptional, WiseExceptional, StaunchImpressive
- Innate: CunningLegendary, WiseLegendary, ToughLegendary, StaunchExceptional, MartialExceptional, ToughExceptional, InbredImpressive

## sheridan-ranger.jpg
- Inherited: VigorousExceptional, BrightExceptional, ThrillseekingLegendary, Discerning (Sand)Exceptional, AstuteExceptional, Discerning (Sand)Impressive
- Innate: PerceptiveLegendary, VigorousLegendary, ObservantLegendary, IntrepidLegendary, IntrepidExceptional

## loraine-surveyor.jpg
- Inherited: Fixated (Mercury)Exceptional, Fixated (Ruby)Legendary, Fixated (Sapphire)Legendary, ExactingMythical, ExactingLegendary, Meticulous (Gem)Mythical, Meticulous (Metal)Legendary
- Innate: Meticulous (Mineral)Mythical, Excavator (Metal)Mythical, Excavator (Gem)Mythical, Meticulous (Metal)Mythical, Excavator (Mineral)Mythical, GreedyLegendary

## joachim-normal.jpg (baseline, HEAD worktree)
- Inherited: InspiringExceptional, FanaticalExceptional, StaunchMythical, StaunchExceptional, ToughExceptional
- Innate: InspiringMythical, InspiringExceptional, FanaticalMythical, StaunchExceptional, MartialExceptional, ToughMythical
- Note: only 11 of ~21 visible icons detected at baseline.

## joachim-squished.jpg (baseline, HEAD worktree)
- Inherited: FanaticalNormal, InspiringNormal, ToughExceptional, StaunchNormal, MartialNormal, WiseExceptional, WiseNormal
- Innate: FanaticalMythical, InspiringMythical, InspiringImpressive, ToughExceptional, StaunchExceptional, MartialExceptional, WiseMythical, CunningMythical, CunningExceptional
- Note: 16 detected; several frame reads fell back to Normal (incl. the popup-confirmed StaunchMythical, read as StaunchNormal).

## v1.109 (2026-11-30) — harness/phone reconciliation, second-parse fixes, second pass

Baseline snapshot of the v1.108 expectations: `catalog-baseline-v1108.json`.
Matthew's phone test of v1.108 inverted the suite on Joachim (phone:
normal misses ~1, squished misses ~6; harness: normal 10/23, squished
20/23). Root causes found and fixed in v1.109:

1. Estimator bias (harness AND parser): the quarter-size scale probe
   picks 0.78 on the soft/downscaled joachim-normal fixture copy; the
   true scale is ~0.84 (the phone parses a larger, sharper original,
   which masked this). Two-stage probe (quarter grid + half-size
   refine) now picks 0.84. joachim-normal: 10 -> 23 of 23 searchable
   traits, matching the phone. No other fixture's output changed from
   this fix alone.
2. Second-parse state (the phone's squished misses ~6 and the
   Collier -> Ranger failure): the scale estimate is relative to the
   templates' current width, but a previous parse leaves them rebuilt
   at its own scale, and the findText pool handshake was a racy
   MutationObserver. parseImage now resets templates to the 136px
   reference before estimating and awaits findText's promise.
   Reproduction on v1.108 code: sheridan-after-loraine 0 traits
   (fresh 12); squished-after-normal 0 (fresh 20). After the fix both
   sequences equal the fresh parses; they are permanent runner cases.
3. Tier bug: findText's Legendary check `indexOf("egendary")` was
   always truthy, overwriting Mythical with Legendary (and the
   Mythical branch set the invalid option value "Mythic" instead of
   "Mythical"). Fixed; the runner asserts the tier per fixture.
4. Formidable template: the original 1024x1024 game asset was
   restored over the v1.96 294x294 screenshot extraction (Matthew's
   call). Parse-level effect is NEGATIVE - see the v1.109 report:
   with the extraction, Etta and Siri found Formidable in the main
   pass; with the original they score 83.4% / 82.2% (below the 0.88
   threshold) and are only recovered by the new second pass.
5. Bounded second pass (templates with zero candidates retried at
   scale -0.04, same threshold/dedup): joachim-squished 20 -> 23 of
   23 (BellicoseMythical, BellicoseLegendary, Formidable recovered);
   joachim-normal keeps 23/23 (Formidable recovered there too);
   Etta/Siri Formidable recovered. Known slip, verified against the
   screenshots: Joachim's Formidable has a PURPLE (Legendary) frame
   in both views but reads Mythical at the second-pass size - the
   hue sampling lands on the bust's gold armour. All other fixtures'
   verified outputs are unchanged.
