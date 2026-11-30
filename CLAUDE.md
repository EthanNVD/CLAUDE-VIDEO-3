# Project: narration -> 3D-cartoon story video (any language, vertical or horizontal)

- **Read `AGENTS.md` first, every session.** It is the whole workflow on one page; `playbook/` has every step in detail.
- The user supplies the narration: a voice file (.mp3/.wav/...) and/or an `.srt` in `projects/<slug>/input/`. The language is detected from it.
- Videos are planned as JSON cards: `cards/_film.json` (cast + places) and `cards/NN.json` (one beat per clause), compiled by `python tools/make.py projects/<slug> cards`. Never hand-write engine JSON (`work/film.json`).
- Every name a card may use is in `catalog/` (with pictures). Unknown names are compile errors with suggestions.
- Talk to the user in Vietnamese; on-screen text and YouTube metadata follow the narration's language.
- Fixed choices: the user's narration; visuals drawn by code (three.js sets + 2D puppets, `engine/`); 30 fps; vertical 1080x1920 or horizontal 1920x1080; sound made the RicksClips way: synthesized SFX on every action, ambience beds, one original melody per film (`tools/sound.py`, `catalog/SOUNDS.md`).
- Start every session with `ROADMAP.md` and, for a video, its `projects/<slug>/STATUS.md`. Log changes in `CHANGELOG.md`.
- After changing `kit/story_kit.js` or the engine: `python tools/make.py catalog` (rebuilds `catalog/`).
- Never run two renders (preview/review/video/catalog) at the same time. Never upload/publish. Don't commit media.
