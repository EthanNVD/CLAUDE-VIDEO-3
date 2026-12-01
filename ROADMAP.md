# ROADMAP - known limits and next work

## Known limits (work around them, do not fight them)
- **Engine plan gates** (`engine_gates` in the compile output) are tuned on Rick's long-flight, few-cut shorts. Our style cuts
  every 3-5 s, so `cuts per 10 s`, `camera speed` and `mood changes per minute` FAIL by design. Use the review sheets.
- **Animals** are 7 (horse, buffalo, elephant, dog, chicken, pigeon, pig), drawn in side view; more = a drawer in `kit/animals.mjs`.
- **No true cross-dissolve** between beats: drawn transitions (`dip`, `iris`, `wipe`, `flash`, `steam`, `wheel`) cover the cut instead.
- **People are flat cards** that turn to the camera (by design of the style); `view` picks front / 3/4 / side / back drawings.
- **Lip-sync** only on `acts[].say` words; otherwise mouths stay still while the narrator talks (as in the reference style).
- **Maps**: era maps exist for 25 years (323 BC - 2010); pick the nearest (`"era"`), borders between those years are approximate.
- **Set dressing** (`scatter`) hides per frame when it would cover the lens: during a long camera glide a tree may vanish as the
  camera passes it (intended; story items never hide).
- **Item boxes are axis-aligned**: the mistake guards and camera checks see a rotated long thing as a bigger box.
- **`troops`** are still cut-outs (no motion); near the camera use `extras`.
- **Held props** are the 17 drawn objects (`box`, `lantern`, `scroll`, `sword` ...); a held board game is shown as `box`.
- **Catalog item pictures**: far items in `items_*.jpg` stand past the ground disc (pale floor); cosmetic only.

## Next
- [x] **Sound like RicksClips** - done 2026-12-01 (`tools/sound.py`, `catalog/SOUNDS.md`). Facts it is built on:
  - Rick's 7 analysed shorts (`reference/ricksclips/library/style/ricksclips-dna/rea-video/*/breakdown.json`): 8-24 SFX/min
    (avg ~15), types whoosh 62 % / ding 29 % / pop 9 %; cuts land on sound onsets ~78 %; voice 57-79 % of the time.
  - RicksClips rules (`reference/ricksclips/docs/agents/sound-designer.md`, `engine/templates/audio/cues.md`): an SFX on EVERY
    action and effect within 2 frames; footsteps on walks; contact/hit sounds; ambience per weather; ONE original melody per
    film composed in code (stated at the start, changed at the low point, back in full on the payoff), ~10 LU under the voice
    with a -3 dB speech duck; master about -15 LUFS, true peak -1.2 dBTP; voice gain only (no EQ/compression).
  - Their kit is already in `engine/templates/audio/` (sfx_gen.py, instruments.py, sfx.py, music.py, mix.py, timeline.py).
  - To do: `tools/mix.py` -> generate sound events from the film (whoosh on every camera travel/fly cut, ding on object
    inserts and reveals, pop on face changes, footsteps, impacts on kicks, card sfx), cap density ~12-25/min; add a code-composed
    melody (reuse music.py/instruments.py) with `"music": false` to turn it off; mix to their levels; measure against Rick.
- [ ] Blind test: rebuild "Một bàn cờ đánh lừa cả trại tù" from the user's voice/SRT with a fresh agent, compare with the reference reel.
- [x] Animals and a crowd helper - done 2026-12-01 (`extras`, `troops`).
- [x] Dense places, moving things, era maps, mistake guards - done 2026-12-01 (`docs/BRIEF.md`).
- [ ] Night battles lit by fire (fire_fx light is there; tune `night`/`moonlight` + flames for a readable night battle).
- [ ] More boats and ships by era: Mongol-Yuan war junk variant, European galley/carrack, WW1/WW2 landing craft.
- [ ] Optional dissolve between beats of the same place (`"cut": false`).
- [ ] More place recipes as stories need them (Vietnamese palace, Đông Dương street, sea battle on open water).
