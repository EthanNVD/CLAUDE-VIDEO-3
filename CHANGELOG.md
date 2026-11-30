# CHANGELOG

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
