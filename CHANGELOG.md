# CHANGELOG

## 2026-12-01 - full places, scale, moving things, era maps, mistake guards (lessons from claude video 2)
Brief and the before/after test: `docs/BRIEF.md`.

**Places**
- `kit/story_kit.js`:
  - `scatter` meta-item: rows along lines or copies in an area, the acting area kept clear;
  - `scenery` set dressing (no anchors, boxes or shadows; it hides per frame when it would cover the lens or the subject);
  - place fields `far` (`karst`, `treeline`, `palms`, `village`) and `haze`.
- New items: `reeds`, `mangrove`, `karst`, `junk` (war junk), `war_boat` (Đại Việt oared boat), `troops` (cut-out crowds),
  `fire_fx`, `smoke_fx`, `splash_fx`.
- `boat` now has a real hull (roof, oars, crew). `river` is water in the sky's colours with flowing ripples (no longer grey at
  dusk). `coc_bach_dang` is now rows of iron-tipped stakes (`rows`, `depth`, `lean`).

**Moving things**
- Moving things (`anim`, `bob`) and events (`fire_t`, `smoke_t`, `splash_t`, `hide_t`, `show_t`) on any item.
- Beats write them as `things` on words (`to`, `turn`, `roll`, `pitch`, `sink`, `rise`, `fire`, `smoke`, `splash`, `hide`,
  `show`); a splash adds its sound. Boats row while they move.

**Crowds**
- A beat's `extras` make a crowd from one look (up to 40, varied forms/colours, desynchronised motions).
- Extras do not count as the clause's people.

**Camera**
- `B` battle view: a high three-quarter view; it looks over things from higher up when blocked.
- Shots must land in order (warning + fix).
- Every person's face is checked: furniture in front of a face lifts the camera a little, else warns.
- A low desk/counter that only hides the legs no longer swings the camera away. Animals' length is kept in frame.

**Maps**
- `kit/maps`: era world maps `world_<year>.json` (323 BC - 2010) and `physical.json` (rivers, lakes) from claude video 2.
- `journey_map` takes `era` / `year`, `view`, `regions` (tint + label), `labels`, `rivers`, `borders`.
- Hidden `~` way-points; flat picture icons riding the route (`ship`, `steamship`, `plane`, `truck`, `tank`, `train`, `army`,
  `walk`), `count` for fleets; labels step aside from the icons.
- Fixed: route points written as `{"name", "lon", "lat"}` crashed the compiler.

**Guards against the classic weak-model mistakes**
- New spots `<id>_behind` (table, desk, counter, market_stall) and `<id>_sit` (chair, bench, throne).
- The compiler stops a person standing INSIDE a desk/table/counter/stall/chair... (error with the exact fix).
- It warns for a person inside a vehicle/building, a chair back toward the camera, a thing in front of a face, and two people
  (or a person and an animal) on one spot or walking onto each other.
- New page `playbook/10-mistakes.md` with wrong/right pictures (`playbook/img/`).

**Docs**
- AGENTS rule 11, `playbook/03`/`04`/`06`/`09`, `catalog/PLACES.md`, `catalog/CAMERA.md`, the skill, the catalog pictures.

**Demo**
- `projects/demo-bach-dang` rebuilt with all of it (`catalog/examples/bach-dang`).
- `projects/demo-christmas-truce` compiles to the identical film.

## 2026-12-01 - characters, places and story tools (proposals 1-7)
- Animated motions: 195 RicksClips motion moves usable as `"pose": "m:<action>"` (style picked from the face, view switched, own props),
  animated walks (`"walk": "A"`), catalog sheets `motions_*.jpg`, sounds per motion.
- Costumes: `kit/outfits_more.mjs` (24 outfits: Vietnam everyday/court/Ly-Tran, Vietnam war, WW2 armies and officers, POW);
  `kit/gear_more.mjs` (7 army helmets incl. Ly-Tran, 10 Vietnamese/military hats).
- Animals: `kit/animals.mjs` (horse, buffalo, elephant + howdah, dog, chicken, pigeon, pig) with stand/walk/run/eat/lie/sit/fly.
- Kit: tanks (Tiger, T-34, Sherman), biplane, fighter, bomber, helicopter, warship, submarine, cyclo, cargo bike; Vietnamese
  places (dinh lang, cong lang, cau tre, thuyen thung, Ngo Mon, nha san, dia dao, coc Bach Dang, pho Hanoi, banyan, cho que).
- Maps: `journey_map` item (parchment, pins from `kit/gazetteer.json`, a route drawn during its beat, a moving marker, top-down framing).
- Transitions: `dip`, `flash`, `iris`, `wipe` (engine patch #3) via the beat field `"transition"`.
- Second example: `projects/demo-bach-dang` (map, Ly-Tran costumes, stakes, motions, buffalo, transitions).

## 2026-12-01 - sound the RicksClips way
- `tools/sound.py` replaces the old synth/mixer: RicksClips sound kit (engine/templates/audio) for every sound; automatic SFX from the
  baked film (camera flights, inserts, face and pose changes, walks, fx, kicks) + card sfx; ambience beds per place; one original
  melody per film (moods, sections hook/story/low/build/silence/hit/payoff); voice gain only, -15 LUFS, -1.2 dBTP limiter.
- Removed `tools/mix.py`, `tools/sfx_synth.py`, `assets/sfx/`. New `make.py mux`; `catalog/SOUNDS.md`; compile checks sound names.

## 2026-11-30 - first version
- New repo for 3D-cartoon story videos in the Nguyễn Văn Kê / Ricks Clips style (code-drawn, no AI image/video).
- Engine: RicksClips V1.1 three.js player + 2D character kit (CC BY 4.0), two small patches (`engine/PATCHES.md`):
  language-aware captions, `CHROME_PATH` for the GPU renderer.
- `kit/story_kit.js`: data-driven places (outdoor/indoor, grounds, backdrops, weather) with ~95 item kinds.
- `tools/compile.py`: beat cards -> film (word-anchored timing, stage spots, framings W/M/C/L/H/O/P/A, 12 camera moves,
  auto-unblocking cameras, light variants with `when` items, acts on words, fx, sfx, kicks, chapters).
- `tools/words.py`: voice and/or SRT -> words, automatic language detection (whisper + script analysis), transcript.
- `tools/mix.py`: voice + ambience per place + sfx (+ optional music), -14 LUFS. Sounds from the old repo's `sfx_synth.py`.
- `tools/make.py`: new / prepare / preview / cards / review / audio / video / still / status / catalog; renderer auto|gpu|cpu
  (Direct3D 11 through Chrome: NVIDIA, AMD, Intel), parallel resumable rendering.
- `catalog/`: vocabulary read from the engine + picture sheets (faces, poses, outfits, headwear, items), CAST/ACTING/PLACES/CAMERA docs.
- `playbook/` 00-09, `AGENTS.md`, `STYLE.md`, skill `story3d-video`; demo project `demo-christmas-truce` (21 s, rendered).
