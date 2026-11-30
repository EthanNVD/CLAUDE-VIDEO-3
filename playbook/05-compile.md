# 05 - Compile the cards

```
python tools/make.py projects/<slug> cards
```
It reads `cards/_film.json` + `cards/NN.json` + `work/words.json`, builds every place in a browser (to know where each
thing stands), writes the film, bakes the camera and acting, and prints:
```json
{"ok": true, "errors": [], "warnings": [], "beats": 31, "seconds": 109.2, "engine_gates": {"fail": 5, "warn": 3}, "report": ".../work/compile_report.md"}
```
Repeat (fix -> compile) until `"ok": true` and `"warnings": []`.

## Errors (must fix) - what they mean
| message contains | fix |
|---|---|
| `"at": "..." is not in the narration after word N. The narration there reads: "..."` | copy the clause's first words exactly from `work/transcript.md`; check the beat order |
| `is found only BEFORE the previous beat` | two beats are in the wrong order, or the words repeat: use more words to make it unique |
| `place 'x' is not in _film.json places` | add the place or fix the id |
| `'who'/'of': 'x' is not on stage in this beat` | add the person to the beat's `cast`, or frame something else |
| `spot 'x' unknown in place` | use a stage spot, an item id of that place, or `[x, y]` (the message lists them) |
| `pose/face/outfit/hat/hair 'x' unknown. Close names: ...` | pick one of the close names or look in `catalog/` |
| `'of': 'x' is neither a cast id on stage nor a thing in place` | give the thing an `"id"` in the place's items, or use the listed names |
| `"on": "..." is not inside this beat's words` | `on` words must be inside this beat (between its `at` and the next beat's `at`) |
| `unknown item kinds` | the item kind does not exist: `catalog/PLACES.md` |
| `is not valid JSON (line L, column C)` | a missing comma / quote / bracket at that place |

## Warnings (fix unless there is a reason)
| warning | fix |
|---|---|
| `lasts 13.2 s: more than 12 s on one picture` | split the beat at a comma / new action |
| `lasts only 0.4 s` | merge it with the next beat or start it earlier |
| `same place, framing, subject and move as the beat before` | change frame / side / move, or `"revisit": true` for an intended callback |
| `the camera looks through X and no clear angle was found` | move X in the place, frame tighter, or choose another side |
| `the 'orbit_left' move would start behind a thing; it was dropped` | choose another move or side |
| `more than 5 people on stage` | keep only the people the clause is about |

## Engine gates (advisory)
`engine_gates` come from the engine's built-in checks, which were tuned on another channel (long camera flights, very few
cuts). Our reference style cuts every 3-5 s, so `cuts per 10 s` and `camera speed` gates FAIL by design. Read
`work/compile_report.md` for framing gates (`feet height`, `figure height`) only as hints. Your real check is the review.
