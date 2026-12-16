# Event art

In-game event banners, one `<sprite>.webp` per sprite name an event record
(`ev.*`) uses, 360px wide (about 2.2:1), webp quality 70. Pulled 2026-12-16
from the web client build `20.86.110616+rel49.2.135.172388` by
`tools/event-art.py`; `screenshot-tests/gen-wiki-events.mjs` writes each
event's sprite into `scripties/wikiData/events.json.gz` as `img`.

750 of the 1,126 events have art. 289 name a sprite the current client
no longer ships (older seasonal art), and 87 name none.
