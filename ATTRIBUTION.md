# Attribution and licences

This repository builds on two public projects. Their licences and the parts used:

## RicksClips V1.1 - Nur Mohammad Duari (Viral Shorts by CB)
- Source: https://github.com/NurMohammadDuari/ricksclips-animation-skill - licence **CC BY 4.0**
  (https://creativecommons.org/licenses/by/4.0/). Copy of the licence: `engine/LICENSE-RicksClips-CC-BY-4.0.txt`.
- Used, with changes listed in `engine/PATCHES.md`:
  - `engine/templates/threejs_film/` - the three.js film player and renderers (film.js, render*.mjs, puppets.mjs, poses.mjs, look3d.mjs ...);
  - `engine/templates/vector2d_characters/` - the 2D character rig, faces, 509 outfits, hats, helmets, hair, 150 cast sheets;
  - `engine/templates/motion_styles/`, `pieces/`; `engine/tools/film_plan.py` and the measuring tools;
  - `engine/templates/audio/` - the sound kit (dsp.py, instruments.py, sfx_gen.py) that `tools/sound.py` uses for every sound and the
    melody; the limiter, ducking and level method of its mix.py are ported into `tools/sound.py`;
  - reference material in `reference/ricksclips/` (rule books, library of pitfalls/solutions, sample animatics, cast sheet pictures).
- Credit line for published work, if wanted: "3D cartoon engine based on RicksClips by Nur Mohammad Duari (CC BY 4.0)".

## lemo-opuscar - LemoLab (SecondFirst Pty Ltd)
- Source: https://github.com/lemomo-ai/lemo-opuscar - code **MIT**, docs and prompts CC BY-NC 4.0.
- Used as design reference only (render-by-frame pipeline, loudness mastering, language-aware captions, review sheets). No
  doc text of lemo-opuscar is copied into this repository; its clone lives in `_upstream/` (git-ignored, local only).

## Era maps (`kit/maps/`)
- `world_<year>.json`: historical country borders from **aourednik/historical-basemaps**
  (https://github.com/aourednik/historical-basemaps), licence **GPL-3.0**, as prepared in the owner's repo youtubeclaude-video-2.
  The files are used as data (unchanged); the GPL-3.0 terms apply to them.
- `physical.json`: rivers and lakes from **Natural Earth** (ne_10m_rivers_lake_centerlines, ne_50m_lakes), public domain.

## three.js
- `engine/templates/threejs_film/vendor/three.module.js` - MIT, see `engine/templates/threejs_film/vendor/LICENSE_three.txt`.

## The old repo (youtubeclaude-video, same owner)
- the YouTube/storytelling guides in `reference/old-repo/`.
