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
