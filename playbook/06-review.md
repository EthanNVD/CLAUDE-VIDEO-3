# 06 - Review: look at every beat

```
python tools/make.py projects/<slug> review                 # all beats (about 0.3 s per frame on a GPU)
python tools/make.py projects/<slug> review --beats 4,9-11  # only the beats you changed
```
It renders 3 frames per beat (start, middle, end) and writes `review/sheet_<first>-<last>.jpg` (4 beats per sheet, vertical;
5 horizontal). Under each picture: beat number, place, the narration words (start), your `idea` (middle).

**Open every sheet.** For every beat answer the checklist. Write the numbers of the wrong beats down, fix only those
cards, compile, then `review --beats <numbers>`.

## Checklist per beat
1. **Words = picture.** Does the picture show what the narration says on these words (doer, action, thing)? Would a viewer
   with the sound off guess the clause?
2. **The subject is clear.** Is the person/thing the clause is about big enough, in focus, not cut by the frame edge, not
   hidden behind something? Is the face visible when the beat is about a feeling?
3. **Caption band.** The caption sits at ~72 % of the height (vertical) / ~88 % (horizontal). Is a face or the key thing
   under the caption? Then frame tighter/wider or change `side`/`height`.
4. **Right people, right place.** Correct costume and side; the place is recognisable; the light matches the time of day.
5. **Acting.** Faces change on emotional words; poses match the verbs; two people talking face each other.
6. **Variety.** The beat differs from the one before (place, frame, side or move). Over a sheet: a mix of wide, medium,
   close, object.
7. **Continuity.** Same people keep the same looks; a thing that was given/broken/opened stays so.
8. **Nothing cuts a person.** No desk, counter, stall, chair back, tree or other person crosses a body or a face; nobody
   stands half inside a thing; two cards never merge into one shape (pictures: `playbook/10-mistakes.md`).
9. **Full and big enough.** The place is dressed (trees, reeds, far mountains, haze - never an empty ground with 3
   things); a big moment (an army, a fleet, a market) looks big (`extras`, `troops`, `scatter`, a `B` or `P` shot).
10. **Moving things move on their words.** A boat arrives, crashes, burns, sinks on the words that say so.

## Common fixes
| you see | fix in the card |
|---|---|
| the person is tiny in a wide shot | `W` -> `M`, or `of` one person instead of two, or bring spots closer |
| the head is under the caption | `C`/`M` instead of `W`, or `"height": 0.3`, or a different `side` |
| a thing hides the person | move the item in `_film.json` (keep Y < -1 empty), or change `side` |
| the object insert shows nothing readable | give the thing more size (`scale`), use `P`/`M` instead of `O`, or a different thing |
| the picture is dark | a brighter `light` for the beat (`night` -> `moonlight`), or add `lantern`/`lamp_post`/`campfire` items |
| nothing moves | add a `move`, a face change, a pose change or a walk (`to`) |
| the same picture three times | split the people across beats, change place/side/frame, add an `O` insert |
| a desk / counter / stall slices a body or a face | the person stands inside it: `"<id>_behind"` (behind) or `"<id>"` (in front); frame `M` |
| a chair back covers a seated person | chair `"rot": 0`, the person on `"<chair>_sit"` with `"pose": "sit_chair"` |
| two people (or a person and an animal) melt into one shape | different spots: people 0.6 m apart, a person and a buffalo/horse 1.6 m |
| the place looks empty / small | `scatter` trees, reeds, rocks; `far` layers; `haze`; `extras` behind the heroes; `troops` far away |
| a boat or a vehicle in a battle is hidden behind other things | `B` (battle view) of the thing at the centre of the action |
| a tree or a flag fills the frame | set dressing hides by itself; if it is a story item, move it away from the camera side (Y < -1) |
| a map route crosses land | add `~` way-points in the sea (`playbook/03-preproduction.md` §4) |

When every sheet passes: sound and video (`07-sound-video.md`).
