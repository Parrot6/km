# Army detail screenshot reader

`scripties/armyDetailImport.js` reads one army's own screen in the game
("<Name>'s Army": commander, troops with their gear, champions,
banners). The armies importer (Armies sheet, Import) sends a screenshot
here when its title reads "…'s Army"; armies-list screenshots go to
`armyImport.js` as before. A read fills the army of the same name in the
active template (or adds it), only for the slots in view, so two
screenshots (scrolled) fill a whole army.

**Symmetry with Screen Parrot.** Screen Parrot (Android) runs a
line-for-line Kotlin port (`ocr/armydetail/ArmyDetailReader.kt`) that
reads the same `assets/Data/armyDetailRefs.{json,bin}` and is tested on
these fixtures against `pwa-reference.json` (this suite's `--dump`
output, with the OCR texts the PWA read). Change one, change the other.

## What it reads

| Part | How |
| --- | --- |
| Army name, power, commander level | Tesseract on fixed boxes (top of screen) |
| Troop slots | teal count badges; row of 3 = Level0Slot1-3, rows of 2 = Level25/40 (with banners beside) and Level60/80 |
| Unit and tier | portrait vs `assets/UnitPortraits` |
| Count | tight box around the badge digits, four Tesseract reads vote |
| Gear (3 per troop) | icon vs the `assets/ItemIcons` art of gear that unit can wear in that slot; square colour (tier) and element icon pick between items sharing a picture; level number read like the count |
| Weapon / armor element | element icon colour under the first two gear squares |
| Champions | hex portrait vs `assets/ChampionPortraits`, level number, gold stars |
| Banners | art vs the banner icons, level number |

Pictures are compared as 20–24 px RGB vectors (exact area averaging,
`adBoxVec`) with masked Pearson correlation, trying a few pixels of
offset. Geometry is measured at 1080 px width and scales with the
screenshot.

## Files

- `fixtures/` the player's screenshots (1080x2340)
- `expected.json` every value, checked by eye against the screenshots
- `run.mjs` the suite: each fixture as-is, at 0.667x (720 px phone) and
  1.333x with JPEG recompression; screen detection; the import flow
- `build-refs.mjs` makes `assets/Data/armyDetailRefs.*` from the art;
  re-run when units, champions, banners or gear are added
- `harness.html` the minimal page build-refs.mjs uses

    RB_DEPS=/tmp/kmdeps/node_modules node screenshot-tests/army-detail/run.mjs [--dump]
