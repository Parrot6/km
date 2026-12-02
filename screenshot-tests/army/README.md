# Army template / list-import tests

Run from the repo root:

```
node screenshot-tests/army/run.mjs
```

Serves the repo locally, loads the real app in headless Chromium, and runs
three phases against the supplied armies-list screenshot
(`fixtures/armies-list-icefire.jpg`, 945×2048):

- **Phase A — parse accuracy.** `ArmyImport.parseImage` on the fixture is
  compared field-by-field with `expected.json` (3 complete armies —
  Birdie's, Lorie's, DaveDidNineElvn's — plus the incomplete 4th panel,
  which must be skipped). 126 fields: names, power labels, helmet totals,
  and per troop: class glyph, tier, count, count-approximation flag,
  weapon element, armour element.
- **Phase B — draft flow.** The fixture is fed through the real
  `#armyImportFile` input; the review screen must show 3 army cards,
  portrait icons for wired classes, and "Save as Template" must persist
  the draft as a template while `SavedArmyConfigs` stays absent.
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

## D10 numeral benchmark (recorded result)

Roman numerals are read by BOTH template matching and OCR on the fixture
so the better method ships as primary:

- **Template matching: 21/21**
- **OCR: 12/21**

Template matching is therefore primary (`ARMY_NUMERAL_PRIMARY =
'template'` in `scripties/armyImport.js`), OCR is the fallback. The
template method uses binary bright-pixel shape matching over a small
vertical-offset search; only IV and VI template art exists so far (from
the fixture itself), so I/II/III/V/VII rely on the OCR fallback until
list screenshots containing them are supplied.

## Notes

- OCR runs on the real Tesseract.js worker. Chromium cannot reach CDNs
  from the test environment, and the worker's `importScripts` cannot be
  intercepted by Playwright routing, so the test wraps
  `Tesseract.createWorker` in-page to load the runtime from the
  same-origin cache at `screenshot-tests/army/.cache/` (git-ignored;
  populate from the jsdelivr `tesseract.js` / `@tesseract.js-data/eng`
  packages if missing).
- The app must be served over HTTP (the service worker / module paths
  assume it); the runner starts its own static server on port 8937.
