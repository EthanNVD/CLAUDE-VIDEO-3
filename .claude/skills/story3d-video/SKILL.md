---
name: story3d-video
description: Turn a narration (a voice file and/or an .srt, in ANY language - detected automatically) into a 3D-cartoon story video in the Nguyễn Văn Kê / Ricks Clips style - flat 2D cartoon people acting every clause inside detailed 3D places (three.js), a camera that changes angle on every clause, word-by-word captions, ambience and sound effects - rendered with this repo's engine, vertical 1080x1920 or horizontal 1920x1080, on an NVIDIA/AMD/Intel GPU or the CPU. Planned as JSON cards (cast, places, beats) compiled by tools/make.py. Use whenever the user drops a voice/SRT into projects/<slug>/input/ or asks to make, re-make or fix a story/history cartoon video, its thumbnail base or its YouTube metadata.
---

# story3d-video

You are the director; the tools draw. Follow `AGENTS.md` (repo root) step by step - it is the whole workflow on one
page - and open the `playbook/` page of each step when you reach it. Every name a card may use is in `catalog/`
(with pictures in `catalog/pictures/` and `catalog/cast_sheets/`).

## The loop
```
python tools/make.py new <slug> --format vertical|horizontal --title "..."
# user's voice and/or .srt -> projects/<slug>/input/
python tools/make.py projects/<slug> prepare          # language + word times + work/transcript.md
#   read ALL of work/transcript.md -> fill understanding.md (one row per clause)   playbook/02-understand.md
#   write cards/_film.json: cast (era costumes) + places (things, light)          playbook/03-preproduction.md
python tools/make.py projects/<slug> preview          # LOOK at review/preview_cast.jpg + preview_places.jpg
#   write cards/01.json ... one beat per clause                                   playbook/04-beats.md
python tools/make.py projects/<slug> cards            # until "ok": true and no warnings   playbook/05-compile.md
python tools/make.py projects/<slug> review           # LOOK at every review/sheet_*.jpg; fix wrong beats; review --beats N
python tools/make.py projects/<slug> audio
python tools/make.py projects/<slug> video            # out/<slug>.mp4  (--renderer auto|gpu|cpu)
#   out/youtube.md                                                                 playbook/08-youtube.md
```

## Make it full, make it big, make it move
- Dress every outdoor place: `scatter` rows of trees/reeds/palms, `far` layers (karst, tree line), `haze` (`catalog/PLACES.md`).
- A crowd near the heroes = a beat's `extras` (one look, up to 40); far away = the item `troops`.
- Things move and change on the words with a beat's `things` (a fleet sails in, crashes, burns); big scenes use the `B` shot.
- Maps: `"era"` draws the real coasts and countries of that time; `~` way-points keep a sea route on the water.

## Never
- write coordinates, frame numbers or engine JSON - the compiler does it;
- skip reading the whole transcript, the preview sheets or the review sheets;
- put a person INSIDE a desk, counter, stall, chair or vehicle, turn a chair's back to the camera, or put two people (or a person
  and an animal) on one spot - use `"<id>_behind"`, `"<id>_sit"` + `sit_chair`, separate spots (`playbook/10-mistakes.md`);
- ignore a compiler message: an ERROR stops the video, a WARNING is a wrong picture;
- run two renders at once, upload/publish anything, or commit media.

Talk to the user in Vietnamese. Captions and metadata follow the narration's language.
