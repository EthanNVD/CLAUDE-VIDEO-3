# AGENTS.md - how to make a video in this repo (read this first, every session)

This repo turns a narration (a voice file and/or an `.srt`) into a **3D-cartoon story video**: flat 2D cartoon people acting
inside detailed 3D places, a camera that changes angle on every clause, word-by-word captions, ambience and sound effects.
The look and the storytelling are the "Nguyễn Văn Kê / Ricks Clips" style: **every clause of the narration is one acted
picture** - who does what, where, with which thing - and the camera picks the best angle for it.

It works for any story and any language (Vietnam, Europe, ancient, WW2 ...): the language is read from the voice/SRT,
people are dressed from a 533-outfit library (Vietnam, the world wars, every era) and act with 195 animated motions,
animals (buffalo, horse, war elephant ...) share the stage, places are built from a 130-item 3D kit (Vietnamese villages,
Hue, Hanoi streets, tanks, planes, war junks ...) dressed densely with rows of trees, reeds and far mountains (`scatter`, `far`,
`haze`), crowds come from one look (`extras`), things move on the words (a fleet sails in and crashes: `things`), journeys are
drawn on parchment maps with the real coasts and borders of the era, and the sound is made the RicksClips way.

**You are the director. You write small JSON cards; the tools do all the 3D maths, timing, rendering and sound.**
You never write JavaScript, coordinates of cameras, or frame numbers.

## The steps (in order; each has its page in `playbook/`)

| # | step | command / what you write | page |
|---|---|---|---|
| 0 | Start | read this file, `ROADMAP.md`, the project's `STATUS.md` | [00-start](playbook/00-start.md) |
| 1 | New project + input | `python tools/make.py new <slug> --format vertical` (or `horizontal`); the user's voice and/or `.srt` go in `projects/<slug>/input/` | [01-input](playbook/01-input.md) |
| 2 | Prepare | `python tools/make.py projects/<slug> prepare` -> language, word times, `work/transcript.md` | [01-input](playbook/01-input.md) |
| 3 | Understand | read ALL of `work/transcript.md`; fill `understanding.md`: the story, the places, the people, **one row per clause** | [02-understand](playbook/02-understand.md) |
| 4 | Pre-production | `cards/_film.json`: `cast` (every person: era costume) and `places` (every place: things, ground, light). Then `python tools/make.py projects/<slug> preview` and LOOK at `review/preview_*.jpg` | [03-preproduction](playbook/03-preproduction.md) |
| 5 | Beat cards | `cards/01.json`, `cards/02.json` ...: one beat per clause (where, who acts what on which words, the shot). Read the mistakes page first. | [04-beats](playbook/04-beats.md), [10-mistakes](playbook/10-mistakes.md) |
| 6 | Compile | `python tools/make.py projects/<slug> cards` - repeat until `"ok": true` and no warnings | [05-compile](playbook/05-compile.md) |
| 7 | Review | `python tools/make.py projects/<slug> review` - open EVERY `review/sheet_*.jpg`, fix only the wrong beats, re-check them with `--beats 4,9` | [06-review](playbook/06-review.md) |
| 8 | Sound + video | `python tools/make.py projects/<slug> audio` then `... video` -> `out/<slug>.mp4` | [07-sound-video](playbook/07-sound-video.md) |
| 9 | YouTube package | titles, description, tags, thumbnail prompts -> `out/youtube.md` | [08-youtube](playbook/08-youtube.md) |
| 10 | Hand over | update `STATUS.md`, report to the user (in their language) | [00-start](playbook/00-start.md) |

`python tools/make.py projects/<slug> status` tells you which step is next.

## Rules that are never broken

1. **Understand before you build.** Read the whole transcript. Fill `understanding.md` before any card.
2. **One clause = one beat = one picture.** A beat starts on the first words of its clause (`"at"`, copied exactly from
   `work/transcript.md`). Typical beat: 2-5 seconds. A beat over 8 s is split; one under 1 s is merged.
3. **Show what the words say, acted by people in a real place.** For each clause answer: WHO, DOES WHAT (a visible
   action), WITH WHAT THING, WHERE, WHEN. A noun the narration names is on screen on its word (as a thing in the place,
   a held prop, or an object insert). A verb is acted (pose change, walk, face change) on its word.
4. **Change the picture on every beat**: a new place, a new framing, a new side, or a new move. Never the same place +
   framing + subject + move twice in a row (the compiler warns). Mix wide (P/A/W), medium (M), close (C), object (O).
5. **People belong to their time and place.** Every person is dressed for the era and country of the story
   (`catalog/CAST.md`). Every place has at least 6 things that make it THAT place (`catalog/PLACES.md`).
6. **Build what is missing from the kit, never fake it with a label.** If a thing does not exist in the kit, compose it
   from kit items or ask for a new kit item (`playbook/09-extending.md`).
7. **Fix every error the tools print.** Each message says what to change. Do not go on while `"ok"` is `false`.
8. **Look at the pictures.** Open every preview and review sheet and answer the checklist (`playbook/06-review.md`).
9. **Fix only what is wrong.** After review, change only the wrong beats and re-check them with `review --beats`.
10. **Never run two renders at the same time** (`preview`, `review`, `video`, `catalog`).
11. **A person is a flat card: never put one INSIDE a thing or on another's spot.** Behind a desk/table/counter/stall:
    `"<id>_behind"`; on a chair/bench/throne: `"<id>_sit"` + `sit_chair`; in front of a thing: its id. People 0.6 m apart, a
    person and a buffalo/horse 1.6 m. More than 5 named people = `extras`. Pictures of each mistake: `playbook/10-mistakes.md`.
12. **Never upload or publish anything.** Do not commit media (`projects/*/input|work|out|review`, `reference/` media).
13. **Language.** Talk to the user in their language (Vietnamese for this user). Captions and YouTube text follow the
    narration's language (detected in `work/language.json`).

## Where things are

| path | what |
|---|---|
| `playbook/` | the steps in detail, with examples and checklists |
| `catalog/` | every name you may write in a card, with pictures: `CAST.md` (bodies, 509 outfits, hats, hair, 150 ready characters), `PLACES.md` (80 place items, grounds, backdrops, weather, lights), `ACTING.md` (58 poses, 144 faces), `CAMERA.md` (framings, moves, sides), `SOUNDS.md` (sounds, beds, music moods) |
| `templates/` | `_film.json`, `understanding.md`, `STATUS.md` |
| `projects/demo-christmas-truce/` | a complete small example (cards + review sheets) |
| `projects/demo-bach-dang/` | a river battle: dense places (`scatter`, `far`, `haze`), a fleet that moves on the words (`things`), a crowd (`extras`), `B` battle views, an era map with real coasts |
| `playbook/10-mistakes.md` | the mistakes that ruin a picture (a desk through a body, a chair back over a chest, two people on one spot), with pictures and the rules |
| `tools/make.py` | the one command; `tools/compile.py` turns cards into the film; `tools/words.py` voice/SRT -> words; `tools/sound.py` the soundtrack (RicksClips sound kit) |
| `kit/story_kit.js` | the 3D place kit (items). Change it only by `playbook/09-extending.md` |
| `kit/maps/` | era maps `world_<year>.json` (countries and coasts, 323 BC - 2010) and `physical.json` (rivers, lakes) for `journey_map` |
| `engine/` | the renderer (three.js + 2D puppets, from RicksClips, CC BY 4.0 - see `ATTRIBUTION.md`). Do not edit; see `engine/PATCHES.md` |
| `reference/` | sample videos and rule books of RicksClips, the old repo's YouTube/storytelling guides (read-only knowledge) |
| `STYLE.md` | what the target videos look and feel like (pacing, shot mix, captions) |
