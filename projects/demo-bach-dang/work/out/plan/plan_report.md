# Plan check: Bạch Đằng 938

Camera idea: **none named**. 

40 gates: 21 pass, 11 warn, 8 fail. 609 frames, 20.3 s, 5 takes.

| | Gate | Value | Target | Fix |
|-|-|-|-|-|
| PASS | camera: at rest (< 2 px/f), % of frames | 60.8 | >= 30 (Rick median 32, range 6-58) |  |
| PASS | camera: rests per 10 s | 4.93 | 2.2-4.5, aim 3 (Rick 3.1, range 0.9-4.7; the plan reads about 1 higher than the picture). CB 2026-11-10: the scene decides, but the camera must flow like his |  |
| PASS | camera: rest length median, s | 1.0 | >= 0.6 (Rick 0.62); one in ten >= 1.8 |  |
| PASS | camera: longest travel, s | 1.13 | 3-7 in a film of 30 s or more: at least one long flowing move (Rick's long travels: median 3.0, upper quarter 4.8-9.5; Railroads and Roller Coasters 4.7) |  |
| WARN | camera: speed median px/f | 1.92 | about 4 (Rick 4.1, middle half 2.5-6.1) | too calm: raise the creep on the rests, add a drift, or lengthen the travels |
| WARN | camera: speed p90 px/f | 11.1 | about 23 (Rick 23, range 9.8-33.8) | the travels crawl: cover more distance or take fewer frames (set travel on the station) |
| PASS | camera: dead still (reads under 0.3 px/f when measured), % of frames | 15.0 | <= 21, aim 9 (Rick 9.3, range 1-29) |  |
| FAIL | camera: speed peak px/f | 132.9 | <= 60 outside planned whips | only passes and whips may exceed 40, for <= 10 f with motion blur |
| FAIL | camera: cuts per 10 s | 1.97 | <= 0.9, aim 0.4 (Rick 0.4; CB: fewer cuts) | merge takes: travel between framings inside one take, cut only on a place or time jump |
| PASS | camera: tilt while resting, deg | 0.0 | level (<= 0.5); tilt only inside a move (Rick: 0 % of holds) |  |
| PASS | camera: roll rate peak deg/f | 0.0 | <= 1.1 (Rick p99 1.08) |  |
| PASS | camera: lens outside 16-55 mm on non-insert frames, % | 0.0 | wide and close: about 24 mm = 73 deg tall (Rick, measured); long lenses only for object inserts |  |
| PASS | camera: travels that swing the view over 120 deg | 0 | 0: lay the places along the travel direction so the camera never turns back |  |
| PASS | camera: word stations not at rest on their word | 0 | 0: key nouns land with the camera at rest, 0-6 f before the word (CB's rule) |  |
| WARN | framing: first face, s | 3.97 | <= 1.5 (Rick median 0.0) | open on the hero doing the strange act, not on a prop or a place |
| FAIL | framing: face on screen, first 5 s, % | 21.0 | >= 50 (Rick 55-63) | keep the hero in frame while the set is introduced |
| WARN | framing: face on screen, first 15 s, % | 43.0 | >= 50 (Rick 55-63) | keep the hero in frame while the set is introduced |
| PASS | framing: longest stretch without a face, s | 4.0 | <= 6 |  |
| WARN | framing: frames with a face, % | 44.0 | 45-68 (Rick 55, range 23-66): about a third of the film belongs to the world and the story object | fewer object and place frames |
| FAIL | framing: head width / frame width, median | 0.14 | about 0.25 (Rick 0.25, range 0.16-0.52) | figures are too small: move the camera closer (a whole-body rest sits about 2.4 m from a standing adult at 24 mm) |
| PASS | framing: head width / frame width, p90 | 0.28 | <= 0.55 |  |
| WARN | framing: whole-body rests: figure height / frame height, median | 0.32 | about 0.45 (his head width of 0.25 at puppet proportions) | the figure is small and the floor is empty: move the camera closer, do not zoom |
| WARN | framing: whole-body rests: feet height (0 = top), median | 0.72 | 0.80-0.95: feet near the bottom, at most a fifth of the frame is empty floor | raise the aim point or come closer so the floor does not fill the lower third |
| PASS | framing: head centre height, median (0 = top) | 0.48 | 0.45 (Rick 0.39-0.51), above the caption band |  |
| FAIL | framing: head centres inside the caption band, % of all heads on screen | 12.8 | <= 3 (Rick 2.7) | a face sits under the caption (often the short character): re-aim, raise them on a step, or move them out of the 58-76 % band |
| WARN | framing: face frames with the head cut by the edge, % | 27.0 | <= 13 (Rick 13) | widen or re-aim the cut-off stations |
| PASS | framing: face frames where the whole body fits, % | 71.0 | >= 65 (Rick 68) |  |
| PASS | camera: at rest while a face is on screen, % | 71.0 | >= 40 (Rick 41): rest on faces, move on places and objects |  |
| WARN | framing: shot mix W/M/C/P/O, % of time | 23/9/0/69/0 | whole body 45, medium 20, close <= 7, place 15, object insert <= 15 (Rick) | object inserts and close-ups are the two that run over |
| PASS | framing: world-led frames (place + object framing), % of time | 69 | 25-40 (Rick: place 15 + object up to 15; his 3D films are about half world-led by eye) |  |
| PASS | framing: medium shots, % of time | 9 | about 20 (Rick): the middle size is the dull one |  |
| PASS | world: places in the film | 3 | >= 4, aim 5-8 at 55 s or more (Rick's 3D films: 5-8 places) |  |
| PASS | world: share of the film in its most used light, % | 78 | <= 75: 2-3 kinds of light per film (day, golden, morning, night, interior); the light changes at the turn of the story |  |
| FAIL | framing: same framing on the same subject in a row (stations) | 5 | <= 3 | change the shot size, or put someone else in the picture |
| WARN | story: sentences table | missing | film.json needs 'sentences' so the story gates can run | add one row per sentence: words [first, last], subject, nouns |
| WARN | acting: pose or face changes per 10 s on screen | 3.4 | >= 4 (Rick 4.5 on one figure, range 3-7; this counts every figure on screen) | add an act (face, pose, turn, step, prop beat) on the content words |
| PASS | acting: longest fully frozen figure with a resting camera, s | 2.3 | <= 3 unless something else moves |  |
| PASS | acting: held props without a hand | 0 | 0: every held prop is attached to a hand on every frame |  |
| FAIL | acting: effects per 10 s | 0.0 | 1-2, on the action noun or verb (Rick) | add a glint, glow, stamp, coin or dust hit on the key nouns |
| FAIL | acting: mood (light / colour) changes per minute | 0.0 | >= 12, in-shot on the word (Rick 13.7, range 3.9-15.5) | add light or colour shifts on the turn, the proof and the payoff |
