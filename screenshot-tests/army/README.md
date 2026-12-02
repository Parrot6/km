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
  (refuse-on-cancel / move-on-confirm), the D5 migration of legacy
  per-noble `ArmyComposition`s into "Existing Armies N" templates
  (idempotent), per-class tier sets and game tier names for all eight
  wired troop lines, and portrait URLs.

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
