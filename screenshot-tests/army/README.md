# Army template / list-import tests

Run from the repo root:

```
node screenshot-tests/army/run.mjs
```

Results are three-state — PASS / FAIL / NOT RUN — under the same
convention as the noble screenshot suite (see
`screenshot-tests/README.md`, "Result states"): a phase that cannot
execute in this environment (browser/OpenCV/Tesseract init died, the
pipeline probe failed, a phase's page work threw or timed out) is
NOT RUN with a reason, never a FAIL. The OCR-dependent phases
(A–B2) are gated on a live pipeline probe (an OpenCV Mat op plus a
real `armyOcr` read of a synthetic digit canvas); if the pipeline is
dead they are NOT RUN as a block while the pure-logic phases
(C/D/E) still run. Exit codes: 1 = a genuine FAIL exists; 0 = no
FAIL; 2 = INCOMPLETE (nothing executed).

Serves the repo locally, loads the real app in headless Chromium, and runs
these phases:

- **Phase A — parse accuracy (fixture 1).** `ArmyImport.parseImage` on
  `fixtures/armies-list-icefire.jpg` (945×2048) is compared field-by-field
  with `expected.json` (3 complete armies — Birdie's, Lorie's,
  DaveDidNineElvn's — plus the incomplete 4th panel, which must be
  skipped). 126 fields: names, power labels, helmet totals, and per
  troop: class glyph, tier, count, count-approximation flag, weapon
  element, armour element.
- **Phase A2 — transformed variants.** The fixture rescaled (0.75×,
  1.33×) and JPEG-recompressed (quality 55; 1.33× at quality 70) must
  still classify AND tier all 21 troops correctly. These variants exist
  because v1.167's matcher passed the pristine fixture 126/126 yet
  failed every class on Matthew's real phone import.
- **Phase A3 — second phone fixture.** `fixtures/armies-list-icefire-2.jpg`
  is Matthew's second real list screenshot, compared field-by-field
  with `expected2.json`: Deena's Army (7 troops), Lorie's Army (**six**
  troops — the game spreads 6 tiles at a wider pitch), Disappointment's
  Army (7 troops with Swordsmen heater-shields), and Paz's Army cut off
  at the bottom (must be skipped). Class accuracy must be 100%, overall
  field accuracy ≥ 95%.
- **Phase A6 — list-scale tiers (fixture 5).** `fixtures/armies-list-icefire-5.jpg`
  is Matthew's third real list screenshot, compared field-by-field with
  `expected5.json` at 100%: an unnamed top panel whose banner is
  scrolled off-screen (parsed via its tag row), Adrianna's Army (all
  tier VI with strips), and Etta's Army carrying tiers I, II, III, IV,
  V, VI, VI at list scale — the regression for the close-up numeral
  templates eroding on thin strokes at list scale (fixed by the
  `numeralList-*` exemplars extracted from this panel). Loraine's Army
  is cut off and must be skipped.
- **Phase B — immediate import + detection report.** The fixture is fed
  through the real `#armyImportFile` input. There is NO review/accept
  state (removed in v1.168 at Matthew's order): the import must show
  the fullscreen spinner ("Importing armies…"), land the armies
  straight into a template, render the template cards, and present the
  detection report — one row per imported slot (21), an annotated
  screenshot canvas with a labelled box per detected troop tile (plus
  panel/glyph/numeral/count/strip boxes), the matcher template gallery
  (8 glyph + 2 numeral + 4 element images), and a copyable plain-text
  summary.
- **Phase B2 — corrupted glyph.** `fixtures/armies-list-corrupt-glyph.jpg`
  is fixture 1 with Birdie tile 5's banner glyph painted out. The slot
  must import as Unknown, and the report must flag it low-confidence
  and show its tile crop and zoomed glyph crop.
- **Phase C — store behaviour.** Template CRUD and limits (10 templates,
  15 armies, duplicate names refused), champion uniqueness
  (refuse-on-cancel / move-on-confirm), per-class tier sets and game tier
  names for all eight wired troop lines, and portrait URLs. Also asserts
  the forward-looking removals: no legacy migration function and no
  legacy "Noble Army Cards" section.
- **Phase D — count parser regression.** `armyParseCountText` on the
  suffixed forms (2.2k → 2200, 1.5k → 1500, 12k → 12000, 2.2m → 2200000,
  comma-decimal and whitespace variants) and plain integers, plus
  `armyPickCountParse` arbitration between the raw and prep OCR reads —
  the suffixed read must beat the plain one-tenth garble ("2.2k" misread
  as 220, Matthew's on-device report 2026-12-01), while the raw read
  still wins plain disagreements.
- **Phase E — card layout.** Template armies render in the existing
  army-card layout: 7 troop slots (portrait + tier badge + count +
  class combo), 4 champion selects, banner select, and 3 equipment
  slots under every combo (weapon element art, armor element art with
  the shield badge, third empty). Tapping an element slot cycles it.

## How detection works (v1.168)

The v1.167 matcher read each troop from FIXED geometry (7 slots at a
fixed pitch, one fixed crop scored by whole-image correlation). On a
real phone screenshot that failed globally for classes while tiers
survived. Two root causes, both reproduced on fixture 2 with the old
matcher before the rework:

1. **Armies with fewer than 7 troops lay their tiles out at a wider
   pitch.** Lorie's 6 tags in fixture 2 sit ~105px apart, not at the
   fixed 77px pitch, so the fixed crops read the navy between her tags
   (old-matcher scores 0.07–0.42, all null).
2. **Per-panel vertical jitter.** The panel anchor moves a few px per
   panel; a single fixed crop with no offset search clips glyphs
   (Disappointment's panel read 0.25–0.51, all null). The numeral
   reader survived because it searches vertical offsets.

The v1.168 matcher therefore finds the green tags themselves
(HSV threshold + contours inside the panel) and anchors everything to
the measured tag box: the glyph zone sits on the tag, the numeral crop
hangs off the tag's height, the element strip and count box are
relative to the tag. The relative offsets were measured from the
fixtures, not assumed: strip icons occupy tag.y−26..tag.y−5 and the
count digits tag.y+88..tag.y+102, identically on every panel of both
fixtures. Two calibration traps cost real debugging time: the strip
box must END above the tag (tag green itself passes the strip
classifier's icon-pixel test and floods it), and the old banner-top
offsets do not transfer to tag-relative ones (tag.y − bannerTop is
231, not the 225 the old slot geometry implied, and it jitters per
panel). The strip classifier separates shield (armor) forms from bare
glyphs by fill AND width together: ice shields are the fragile case
(pale body near the saturation threshold; fill 0.49–0.54 depending on
the JPEG decoder), flames are the near-miss on fill (≤0.50) but are
narrower (30–31 vs 36–39 at the 2× strip scale). The helmet total is
read from two crops (full pill + label alone) and the troop count sum
arbitrates, which also corrects a dropped decimal point ("13.1k"
read as "131k" is exactly 10× the sum). One known OCR limitation:
fixture 2's first banner title ("Deena's Army") returns blank from
Tesseract at every scale/PSM/prep tried while the other titles read
fine — the import falls back to "Unnamed Army". Armies with 0
detected tags fall back to the old fixed geometry. Glyph classification compares BINARY bright-pixel
shapes by Dice overlap (2|A∩B|/(|A|+|B|), computed exactly with a
TM_CCORR correlation numerator and an integral-image patch sum) over 5
scales — whole-crop grayscale correlation saturated on similar shapes
(coin vs triple-arrows tied), Dice does not. The four templates that
were cropped from noisy list art in v1.166 (triplearrows,
heatershield, trebuchet, ram) were re-extracted in v1.168 from the
clean green tags on the Info-popup screenshots Matthew supplied
(component-filtered bright-shape crops), and their holder images carry
`?v=2`. Note the two shield glyphs are DIFFERENT classes: the tall
slab-fill shield with a ring centre is Cavalry (`glyph-shield`); the
rounded crescent-fill shield with a solid dot is Swordsmen
(`glyph-heatershield`) — fixture 2 contains both.

## D10 numeral benchmark (recorded result)

Roman numerals are read by BOTH template matching and OCR on the fixture
so the better method ships as primary:

- **Template matching: 21/21**
- **OCR: 12/21**

Template matching is therefore primary (`ARMY_NUMERAL_PRIMARY =
'template'` in `scripties/armyImport.js`), OCR is the fallback. The
template method uses binary bright-pixel shape matching over a small
vertical-offset search. Since v1.170 the template set covers I–VII
(see the v1.170 section below), so every tier can read by template;
the benchmark above is the original v1.166 measurement that chose
the primary method.

## Notes

- OCR runs on the real Tesseract.js worker. Chromium cannot reach CDNs
  from the test environment, and the worker's `importScripts` cannot be
  intercepted by Playwright routing, so the test wraps
  `Tesseract.createWorker` in-page to load the runtime from the
  same-origin cache at `screenshot-tests/army/.cache/` (git-ignored;
  populate from the jsdelivr `tesseract.js` / `@tesseract.js-data/eng`
  packages if missing).
- The app must be served over HTTP (the service worker / module paths
  assume it); the runner starts its own static server on port 8938.

## v1.169 — close-up samples (Matthew, 2026-12-01)

Matthew supplied a close-up row of 7 tiles plus a Trebuchet tile
close-up and judged the shipped glyph template crops "janky"
(off-centre, clipped, frame included). New templates were extracted
tight and centred from those close-ups (glyph only), and each
candidate was scored against the old template on every glyph zone of
its class in fixtures 1+2 before replacing:

- Replaced: `glyph-triplearrows` (Dice .81–.84 → .86–.87 on all
  Archers zones), `glyph-heatershield` (.79 → .80, min .75 → .77),
  `glyph-coin` (.59 → .60, min .55 → .57), `glyph-trebuchet` and
  `glyph-ram` (Matthew's samples; no cross zones exist in the
  fixtures).
- Kept: `glyph-arrows` (new extraction scored .93 vs the current
  .96) and `glyph-boulder` (.955 vs .968). `glyph-shield` was also
  trialled (offline min .74 → .78) but in the app's 2x pipeline it
  lost Cavalry zones to `glyph-boulder` on fixture 2 and the scaled
  variants — reverted; the offline Dice at 1x did not predict it.

The same close-up yielded shield-form element samples
(`elemshield-fire/ice/lightning.png`): the strip classifier now
shape-checks an ambiguous cluster against the sample for its hue
(Dice ≥ 0.75, fill ≥ 0.34, width ≥ 15% of the strip, aspect ≥ 0.6 — real shields score 0.91–0.97 against their sample, bare bolts/flames 0.51–0.55) before calling
it a bare weapon icon — the pale ice shield was the known wobble.

Fixture 3 (`armies-tiles-closeup-3.jpg` + `expected3.json`, Phase
A4) parses the close-up row tile-by-tile through the same readers.
It also records a ground-truth correction: tile 7 is Crossbowmen,
not Archers (glyph-arrows Dice 0.956 vs triplearrows 0.565 on its
zone), and tile 5 (Matthew-confirmed) is a Cavalry whose only strip
icon is the Fire shield — shield form is decided by icon form, not
position.

The close-up also yielded the first `numeral-II` template art
(extracted from tile 4's tag in the same geometry the matcher
crops): tier II numerals now read by template (0.72 on the fixture)
instead of OCR, which merges the two strokes into a single I at
this size. Discrimination probed on all 7 close-up tiles — no VI
crop scores II above VI.

## v1.170 — full numeral set I–VII, the II→I bug, armor shield fix (Matthew, 2026-12-02)

**The II→I bug, root cause.** Matthew: "it was failing to read
rockbreaker II, was reading as 1". The v1.169 template set was
{II, IV, VI} — there was NO tier-I template, so the template method
could never return 1, and every II→I result came through the OCR
fallback after the II template scored under the 0.55 threshold on
that crop. OCR merges II's two strokes into a single "I" at tag
size (measured: fixture 3's Rockbreakers II crop reads OCR 1 in
BOTH raw and pre-processed passes, while its II template scores
0.69–0.86 depending on framing) — and `armyReadNumeral`'s
lone-"I" second-opinion path cannot rescue a crop where both OCR
reads agree on the wrong answer. Fix: a complete I–VII template
set read by argmax, so II and I compete directly. Margins on the
real crops (production framing): fixture 4 tile 2 (II) — II 0.921
vs I 0.240 (+0.68); fixture 3 tile 4 (Rockbreakers II) — II 0.857
vs I 0.303 (+0.55); fixture 4 tile 1 (I) — I 0.920 vs II 0.297
(+0.62). `armyReadNumeral` now also records the runner-up score
and the full per-tier score table for the report. Phase A5 pins
the regression: tile 2 must read tier 2 BY TEMPLATE with II > I
on its own crop, tile 1 the mirror.

**Template sources.** I, II, III, IV, V from Matthew's 7-tile row
photo (tiers I, II, III, IV, V, VI, VI at one consistent scale —
fixture 4, `armies-numerals-4.jpg`, Phase A5, 42/42 fields),
extracted in the production framing (36u×25u box at tag centre,
top at tag.y + 0.60·tag.h). VII from his tier-VII tag close-up
(Swordsmen tag), same framing relative to its measured tag box.
**VI is the exception**: the new photo's VI extraction scored only
0.33–0.54 on fixture 1's production crops (one troop fell to a
null tier) and lost a troop in the 0.75× variant, while the
existing VI template (extracted from fixture 1 in v1.166) reads
fixture 1 at 0.55–0.91, fixture 2 at 19/20 by template, and all
four transformed variants 21/21 — so VI keeps the v1.166 art.
The new IV template replaced the old one on evidence the other
way: old IV scored 0.544 on fixture 4's IV crop (under threshold,
OCR then misread it as 5), new IV scores 0.945 there and
0.58–0.60 on fixture 1's IV troops (argmax, runner-up II 0.48).

**VII verification (honest limits).** No list screenshot
containing a VII tag exists, so VII is verified synthetically
from its own close-up only: at production framing the VII
template scores 0.92 on the source crop (runner-up III 0.26),
0.80 at 0.75×, 0.89 at 1.33×, 0.91 after JPEG q55 recompression —
argmax VII by template in all four (OCR reads the same crops as
VI). Pasted at list scale (tag w 57 on a 945-wide canvas) the VII
template still argmaxes (0.41) but under the 0.55 threshold, so
that probe fell back to OCR and read VI: VII at true list scale
is NOT proven, only not-degrading — across every fixture crop in
the suite the VII template never steals an argmax (≤0.41 on all
I–VI crops). A real VII list screenshot remains the missing
fixture.

**Harness framing fix.** The tile-level phases (A4/A5) previously
cropped numerals at 32s×20s / tag.y+44s — NOT the production
geometry — which scored every template ~0.1–0.3 lower than the
shipped path. They now mirror `parseArmyListImage` exactly
(36s×25s at tag.y + 0.60·tag.h, dy ±8 step 2), so the tile
fixtures test what ships.

**Armor shield fix.** The armor equipment slot rendered the bare
element icon plus an `elem-shield.png` corner badge — but that
asset is a FIRE shield (red shield, flame glyph), so the slot
displayed a fire shield whatever the armor element was, and the
badge never changed when the value cycled. The armor slot now
shows the shield-form art of the CURRENT element
(`elemshield-fire/ice/lightning.png`, extracted in v1.169) as its
single icon, exactly as the weapon slot shows the bare art of its
element; Physical keeps the shield glyph. Phase E cycles a card's
armor slot through all four elements asserting the icon changes
at every step, and Phase B asserts an imported fixture army's
rendered armor icons match its parsed elements.

**Card polish (same build).** Army title on template cards forced
white (`.armyCardTitle.armyTemplateArmyName { color: white
!important }` — the plain rule lost the cascade to the later theme
sheets), and the troop tier badge moved from bottom-right to
bottom-left of the portrait (`.armyTierBadge { left: 0 }`). Phase
E asserts the computed title colour and the badge side.

## v1.171 — Matthew's element icons as slot display art; generic shield template retired (2026-12-02)

The equipment slots now display Matthew's own element icons
(supplied as 1024×1024 PNGs): bare forms `elemicon-fire/ice/
lightning.png` for the weapon slot, shield forms
`elemiconshield-fire/ice/lightning.png` for the armor slot, each
trimmed to its icon bbox and normalised to 256×256. Display only —
the matcher's extracted `elem-*.png` / `elemshield-*.png` samples
are untouched. Phase B and Phase E icon assertions were re-pointed
at the new assets.

The generic `elem-shield.png` template ("Armor shield form") is
retired: it was removed from `ARMY_IMPORT_ART`, the template
holder and the report gallery (gallery count 22 → 21), and the
asset file deleted. It played no part in classification — shield
form is decided by the fill/width gates plus the shape check
against the per-element `elemshield-*` samples, which now carry
that job alone (Matthew: "Per element samples should cover it").
