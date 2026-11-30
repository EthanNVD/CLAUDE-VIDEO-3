# 07 - Sound and video

## Sound: the RicksClips way
```
python tools/make.py projects/<slug> audio
```
`tools/sound.py` makes the whole soundtrack in code with the RicksClips sound kit (`engine/templates/audio`):
1. **An SFX on every action and effect**, timed to the frame from the baked film: camera flights -> whooshes, object
   inserts -> dings, face changes -> pops, pose changes -> contact sounds, walks -> footsteps, `fx` and `kick` -> their
   sounds, plus the cards' own `sfx`. Far shots sound softer; indoor sounds get a room reverb, outdoor a valley reverb.
2. **An ambience bed per place**: cold wind on snow, birds by day, insects at night, rain, sea, river, jungle, distant battle,
   crowd at a market, room tone or fire crackle indoors. Override with the place's `"ambience"`.
3. **One original melody per film** (`"music": {"mood": ...}` in `_film.json`, default `comic`): the theme in the hook,
   light accompaniment under the story, a minor music-box variation at the low point (`"music": "low"` on that beat), back
   in full on the payoff. About 10 LU under the voice and 3 dB lower while the voice speaks.
4. **Mix**: the voice untouched (gain only); master -15 LUFS integrated, true peak <= -1.2 dBTP.
Every name, mood and section: `catalog/SOUNDS.md`. The result is described in `work/sound_report.md`: loudness of each stem,
SFX per minute (aim 10-25, like Rick's ~15), the list of every sound and where it came from.

What to do as director:
- give the clauses their sounds in the cards where the picture alone has none: `"sfx": [{"on": "nổ", "name": "explosion"}]`;
- choose the film's `mood`; mark the low point (`"music": "low"`), a shock (`"hit"` or `"silence"`), a rise (`"build"`);
- after `audio`, read `work/sound_report.md`: SFX per minute in range? nothing at `error`?

To hear a new mix on the finished video without rendering the picture again: `python tools/make.py projects/<slug> mux`.

## Video
```
python tools/make.py projects/<slug> video                   [--renderer auto|gpu|cpu] [--workers N] [--scale 1]
```
- Renders every frame (30 fps) into `work/frames/`, then encodes `out/<slug>.mp4` (H.264 + AAC, faststart). It runs
  `audio` first if there is no `work/mix.wav`.
- **Resumable**: if it stops, run the same command again - finished frames are kept (they are cleared when the film changes).
- **Renderer**: `auto` uses the graphics card through Chrome's Direct3D 11 (ANGLE) - **NVIDIA, AMD and Intel** - and falls
  back to the CPU (SwiftShader) when no GPU answers. Force with `--renderer gpu` / `cpu`.
  Measured: AMD RX 580 = ~0.2 s/frame at 1080x1920 with 2 workers; CPU = ~2 s/frame.
  A 2-minute video = 3600 frames: ~12 min on a GPU, ~1-2 h on a CPU (use `--workers 4` on a CPU with 8+ cores).
- `--scale 0.5` renders a half-size draft (4x faster) to check timing with sound before the full render.
- Never run two renders at once (preview/review/video/catalog): they fight for the GPU and time out.

After the render: watch the whole video once with sound. Wrong beat? Fix its card -> `cards` -> `review --beats N` -> `video`.

## Thumbnail base
```
python tools/make.py projects/<slug> still --beat 27 [--at 0.6]
```
writes `out/still_b027.png`, a full-size frame of that beat: pick the payoff moment (the twist, the biggest face).
