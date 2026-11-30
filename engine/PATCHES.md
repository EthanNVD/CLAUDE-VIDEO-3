# Changes made to the RicksClips engine (keep this list when updating the engine)

The engine is a copy of RicksClips V1.1 (`templates/threejs_film`, `templates/vector2d_characters`, `templates/motion_styles`,
`templates/pieces`, `templates/audio`, `tools/film_plan.py` + measuring tools). Changes, all marked `STORY3D PATCH` in the code:

1. `templates/threejs_film/film.js` - captions: `film.json "caption": { y, size, max_words, max_chars, gap, sep, font, rtl, color, stroke }`.
   `max_words > 0` = chunk mode (Vietnamese 3 words, English 2, Chinese/Japanese/Thai characters with `sep: ""`); a font
   stack with CJK / Thai / Devanagari / Arabic fallbacks; `rtl` for Arabic/Hebrew. No `caption` key = the original rule.
2. `templates/threejs_film/render_gpu.mjs` - `CHROME_PATH` launches a given Chromium instead of Playwright's channel build
   (both for the GPU path and `--software`).

3. `templates/threejs_film/film.js` - `drawTransition`: four more drawn transitions centred on a cut: `dip` (to black), `flash` (to white),
   `iris` (a circle closes and opens), `wipe` (a dark band sweeps across). Used by beat cards' `"transition"`.

Everything else is unchanged. Our own code lives outside `engine/`: `kit/story_kit.js` (places), `tools/` (compiler, words,
mix, make, catalog).
