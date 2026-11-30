# 00 - Start of a session, and hand-over

## Start
1. Read `AGENTS.md` (the whole workflow), `ROADMAP.md` (known issues), and for an existing video
   `projects/<slug>/STATUS.md` + `python tools/make.py projects/<slug> status`.
2. One-time machine setup (only if `node_modules/` is missing): `npm install` in the repo root. Needs Node 20+,
   Python 3.11+ with `numpy scipy pillow faster-whisper`, and ffmpeg on the PATH. Playwright's Chromium is reused from the
   user cache (`%LOCALAPPDATA%\ms-playwright`); if a render says the browser is missing: `npx playwright install chromium`.
3. The renderer is chosen automatically (`--renderer auto`): the graphics card through Chrome (Direct3D 11 / ANGLE: NVIDIA,
   AMD or Intel), else the CPU. `work/renderer.json` remembers the choice; delete it to probe again.

## Project folder
```
projects/<slug>/
  input/            the user's voice (.mp3/.wav/...) and/or .srt   (optional input/music.mp3)
  understanding.md  your reading of the story (step 3)
  cards/_film.json  cast + places (step 4)
  cards/01.json ... beats (step 5)
  work/             generated: words.json, language.json, transcript.md, film.json, sets/, beats.json, mix.wav, frames/
  review/           preview_*.jpg and sheet_*.jpg - the pictures you look at
  out/              <slug>.mp4, still_bN.png, youtube.md
  STATUS.md         what is done, decisions, open points
```

## Hand over (end of the job or of a session)
- Update `STATUS.md`: steps done, language, length, beats, anything left.
- Report to the user in Vietnamese: the video path, its length, what you could not do or verify.
- Never upload or publish anything.
