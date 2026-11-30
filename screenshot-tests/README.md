# Screenshot detection tests

Offline test suite for **Create Noble from Screenshot**
(`scripties/uploadScreenshot.js`). It is **not part of the app build** —
nothing in the app references this folder, and the kmtest deploy /
live promote workflows exclude it. A comment at the top of
`uploadScreenshot.js` points here.

## Run it

```sh
npm i playwright-core        # once, in this folder
node screenshot-tests/run.mjs            # all fixtures
node screenshot-tests/run.mjs siri       # just fixtures matching "siri"
```

Needs a Chromium: set `CHROME_PATH`, or have a Playwright Chromium
under `~/.cache/ms-playwright`. The jQuery/underscore/backbone CDN
files are downloaded once into `.cache/` (git-ignored). Each fixture
takes ~15–30 s of CPU (OpenCV template matching).

The runner serves the repo root locally, stubs Tesseract with the
fixture's recorded OCR text (that text is what drives the role /
category / threshold decisions in `findText`, exactly as real OCR
would), loads the fixture through the real upload flow, and compares
the detected `Inhereted` / `Innate` lists against `expected.json`
(as sets — order follows match scores and can shuffle).

## Adding a fixture

1. Drop the screenshot into `fixtures/`.
2. Add an entry to `expected.json`: the OCR text the app would read
   from the header (name line, then the class line — the class word
   decides which trait pool gets searched), and the expected traits.
   Trait names are recorded the way the app reports them:
   `<Trait><Rarity>`, e.g. `StaunchLegendary`.
3. Run the suite and eyeball the result before blessing the expected
   lists — the annotated canvas (`#canvasOutputResult`) in a manual
   run shows exactly which icon each detection landed on.

## How detection works (and what these tests protect)

Template matching only finds icons at very near the template's pixel
size, and phones render the game's icons at different sizes even when
their screenshots have identical dimensions — the scale cannot be
derived from the screenshot width. `parseImage` therefore estimates
the icon scale from the screenshot itself (`estimateIconScale`: a few
templates are matched against a downscaled copy of the search area at
scales 0.72–1.30, no mask — masked matching is drastically slower in
OpenCV.js), rebuilds the templates at `136 × scale`, and only then
runs the main pass. All fixtures render their icons at ~0.90×
the old fixed template size; before this, at the fixed size, only 1
trait per screenshot cleared the 0.88 threshold.

The estimate is two-stage since v1.109: a quarter-size probe over the
full grid, then a half-size re-probe of the winner ± one grid step.
The quarter probe alone is biased on soft/downscaled screenshots —
on joachim-normal it picked 0.78 while the true scale is ~0.84, and
only 10 of 23 traits cleared threshold; the half-size probe separates
the neighbouring scales decisively (top-3 means 0.996 vs 0.914). The
phone parses a larger, sharper original of the same screenshot, which
is why the phone found ~22 there while the v1.108 harness found 10.

Two more v1.109 rules the suite pins:

- The estimate is relative to the templates' CURRENT rendered width,
  so `parseImage` first resets the templates to the 136px reference
  whenever a previous parse left them rebuilt at another size, and it
  awaits `findText`'s own promise for the role/threshold of THIS
  screenshot instead of the old `updates-complete` class handshake.
  Without both, a second parse in a session (Collier → Ranger, or
  Joachim normal → squished) ran against a stale pool at a wrong size
  and found 0 traits. The runner's two-parse sequences cover this.
- Templates with zero candidates get ONE bounded second pass with
  their templates shrunk by a 0.04 scale step (same threshold, same
  global dedup/overlap pool). The estimator grid floors at 0.72 but
  joachim-squished renders icons at ~0.68, where Bellicose scores
  0.94 (vs 0.84 at 0.72) — the second pass recovers it and its pair.
  The runner also asserts the noble tier dropdown ends on the
  fixture's tier word (etta "Legendary", the rest "Mythical") —
  v1.108 always overwrote Mythical with Legendary.

`probe.mjs <fixture>` runs one fixture and prints the parser's
per-template console lines (candidate counts, rejections) plus the
accepted lists — the first debugging step when a fixture surprises.

The Deena pair (normal + squished/popup-open) covers the game's
compressed layout: the icons reflow into staggered double columns at
near-normal size, and position-agnostic matching handles it without a
special mode.

Rarity is read from the frame ring's hue (v1.108): the parser samples
pixels around each match's frame border and classifies the median hue
— gold (Mythical) 33–41°, purple (Legendary) 249–286°, teal
(Exceptional) 178–193°, green (Impressive) 110–145° measured across
these fixtures. The old frame-arc template matching confused the
green and teal frames (Deena's green Staunch read as Exceptional);
it survives only as a fallback for inconclusive samples — medians in
the 195–235° art-glow gap, or too few saturated pixels (the
grey/silver Impressive frame, e.g. Inbred, is mostly desaturated).
Duplicates are rejected globally: the same trait at the same rarity
never appears twice anywhere on a noble, so a second candidate with
the same name is always a cross-match or a rarity misread. The
Joachim pair (~24 icons, staggered columns even in the normal view)
pins the current detection-recall limits of that dense layout; the
per-fixture notes in `expected.json` list exactly which icons are
missed. `catalog-baseline-v1107.{json,md}` preserves the v1.107
parser's output on every fixture for before/after diffs, and
`catalog-baseline-v1108.json` the v1.108 expectations (see the
v1.109 section of the .md for what changed and why).

Two gotchas the suite depends on:

- **The screenshot sheet must be visible when parsing.**
  `cv.imread` reads the template `<img>`s at their laid-out size
  (136 px); with the sheet hidden they read at natural size (~294 px)
  and every match fails. The runner shows the sheet first.
- **Category gating is by OCR'd class.** A Captain/Knight screenshot
  searches only the Combat pool (+ Inbred/Bastard). Etta's doves icon
  is an Interaction trait and is intentionally absent from her
  expected lists.

## Asset note: Formidable

`assets/Icons/icon_lg_traits_formidable_mRes.png` was replaced in
Nov 2026. The old file (1024×1024, still in git history) showed a
closed-helm knight bust that the game no longer renders — the current
in-game Formidable is a gold/blue knight bust with the face visible,
and the old template never scored above ~0.83 against it. The
replacement was extracted from the Etta fixture (a 122 px square
around the icon's art, upscaled to 294 px): a screenshot-derived
template at the span the matcher expects. It detects Formidable in
both the PNG and the JPEG fixtures. Bellicose (grey helm + sword +
red flames) was verified correct as-is.
