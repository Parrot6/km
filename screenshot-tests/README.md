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

## Result states (three-state)

Both screenshot runners (this suite and `army/run.mjs`) report every
case as **PASS**, **FAIL**, or **NOT RUN**:

- **PASS** — the case executed and matched.
- **FAIL** — the case executed and genuinely mismatched. Only a FAIL
  is a test failure.
- **NOT RUN** — the case could not execute in this environment at
  all: Chromium launch died, OpenCV never initialised, the fixture
  file is unreadable, the CDN lib cache could not be fetched, or the
  parse never started / never finished. Each NOT RUN is listed with
  its reason. An environment death is never reported as a FAIL — a
  strangled VM produces NOT RUNs, not a wall of fake failures.

Exit codes: **1** = at least one genuine FAIL; **0** = no FAIL
(verdict PASS, or PASS WITH NOT RUN when some cases didn't execute);
**2** = INCOMPLETE (nothing executed at all).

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
these fixtures. Since v1.153 the verdict comes from a single ring, not
a pool of rings: rings inside the frame band (~0.44 of the icon size)
sample the icon's art, and blue art backgrounds pooled into the old
three-ring median could outvote a purple frame — on the phone's
sharper squished-Joachim capture Tough and Wise read Exceptional, and
the false claims ate the dedup slots of the real Exceptional icons
(rejected at 95.5%/95.6%). The parser now scans rings at 0.44–0.49 of
the icon size outside-in and classifies from the first ring at least
75% of whose saturated samples agree with its median (with a
corroboration pass: two adjacent rings reporting the same median
count as the frame when a smeared centre estimate — the realigned
Formidable template — keeps every ring under 75%). A verdict requires
evidence at the frame radii (≥0.455): Inbred's grey frame yields
almost no saturated samples there, so it stays inconclusive and the
frame-template fallback decides, as before. The old frame-arc template matching confused the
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

v1.112 pins the "parse never finishes on the phone" fix. The waits in
the parse path are correct by construction — no timeout fallbacks:
`findText` never rejects (every failure path settles the promise and
still refreshes the pool in its `finally`), so `parseImage` awaits it
directly; `waitForTemplateImages` resolves from each image's current
state (`complete` covers loaded AND errored — an already-errored icon
never fires its event again) and only listens for load/error on
images still in flight. A template whose image failed to load is
skipped by the matcher instead of throwing and aborting the parse,
and the spinner is removed first in the parse's `finally`, before
any result rendering; it is also a slim non-blocking top bar now, so
the output log stays visible as progress during long parses. The
`traitless-appshot.png` fixture (a non-game image whose garbage OCR
text checks all four pools via findText's else branch) must complete
with zero traits and a cleared spinner, and the sequences assert
their FIRST parse too (fresh page, real file input, role equal to
the pre-built pool) plus a same-role repeat (etta → mithra).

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

`assets/Icons/icon_lg_traits_formidable_mRes.png` is Matthew's
hand-made 1024×1024 asset (a gold/blue knight bust, face visible).
A screenshot-extracted template briefly replaced it in v1.96;
Matthew ordered the original restored in v1.109 — but as shipped it
scored only 0.82–0.84 in the main pass (below the 0.88 threshold)
because the artwork sits too large in its canvas and offset: a
211-combination alignment sweep with the real matcher (translations
dx,dy ∈ −7…+3 px at rendered template scale, diagonals included,
plus artwork scale 0.86–1.02) found a broad plateau peaking at
artwork scale ≈0.92–0.93 with a small left/down shift. v1.110 bakes
the plateau-centre transform into the asset itself (artwork scaled
0.925 about the canvas centre, translated −42/+17 px in asset
space, edge-replicated fill): main-pass scores are now Etta 0.962,
Siri 0.970, Joachim-normal 0.962, Joachim-squished 0.914, and
Formidable is found in the main pass on all four fixtures. The full
sweep table lives outside the repo in
`~/workspace/your_files/km-formidable-sweep.md`. Bellicose (grey
helm + sword + red flames) was verified correct as-is.

Since v1.113 the display icon and the parser template are separate
files: `assets/Icons/icon_lg_traits_formidable_mRes.png` is the
original full-bleed display art again (the realigned version looked
bad at display sizes), and the parser alone loads the realigned
artwork from `assets/Templates/icon_lg_traits_formidable_template.png`.
Since v1.439 the upload sheet's icon row shows the real display
icon too: `createAllIconPictures` puts the display art in the row
(`.TraitTemplateDisplay`, toggled with its class) and rides the
realigned template along as an invisible, absolutely-positioned
companion img (`#FormidableTemplateIcon`, `.TraitTemplate`) laid
out at template size for `cv.imread`; `updateAllIconPictures`
toggles the companion with the display icon so it joins the
matching pool exactly when Formidable's class is searched. The
hacky cutout is matching-only and never displayed.
