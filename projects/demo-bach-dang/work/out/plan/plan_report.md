# Plan check: Bạch Đằng 938

Camera idea: **none named**. 

40 gates: 26 pass, 8 warn, 6 fail. 609 frames, 20.3 s, 5 takes.

| | Gate | Value | Target | Fix |
|-|-|-|-|-|
| PASS | camera: at rest (< 2 px/f), % of frames | 70.1 | >= 30 (Rick median 32, range 6-58) |  |
| PASS | camera: rests per 10 s | 3.94 | 2.2-4.5, aim 3 (Rick 3.1, range 0.9-4.7; the plan reads about 1 higher than the picture). CB 2026-11-10: the scene decides, but the camera must flow like his |  |
| PASS | camera: rest length median, s | 1.62 | >= 0.6 (Rick 0.62); one in ten >= 1.8 |  |
| PASS | camera: longest travel, s | 1.83 | 3-7 in a film of 30 s or more: at least one long flowing move (Rick's long travels: median 3.0, upper quarter 4.8-9.5; Railroads and Roller Coasters 4.7) |  |
| WARN | camera: speed median px/f | 1.81 | about 4 (Rick 4.1, middle half 2.5-6.1) | too calm: raise the creep on the rests, add a drift, or lengthen the travels |
| FAIL | camera: speed p90 px/f | 9.0 | about 23 (Rick 23, range 9.8-33.8) | the travels crawl: cover more distance or take fewer frames (set travel on the station) |
| WARN | camera: dead still (reads under 0.3 px/f when measured), % of frames | 25.0 | <= 21, aim 9 (Rick 9.3, range 1-29) | the rests are parked: raise creep on those stations or add a drift |
| PASS | camera: speed peak px/f | 20.0 | <= 60 outside planned whips |  |
| FAIL | camera: cuts per 10 s | 1.97 | <= 0.9, aim 0.4 (Rick 0.4; CB: fewer cuts) | merge takes: travel between framings inside one take, cut only on a place or time jump |
| PASS | camera: tilt while resting, deg | 0.0 | level (<= 0.5); tilt only inside a move (Rick: 0 % of holds) |  |
| PASS | camera: roll rate peak deg/f | 0.0 | <= 1.1 (Rick p99 1.08) |  |
| PASS | camera: lens outside 16-55 mm on non-insert frames, % | 0.0 | wide and close: about 24 mm = 73 deg tall (Rick, measured); long lenses only for object inserts |  |
| PASS | camera: travels that swing the view over 120 deg | 0 | 0: lay the places along the travel direction so the camera never turns back |  |
| PASS | camera: word stations not at rest on their word | 0 | 0: key nouns land with the camera at rest, 0-6 f before the word (CB's rule) |  |
| WARN | framing: first face, s | 3.97 | <= 1.5 (Rick median 0.0) | open on the hero doing the strange act, not on a prop or a place |
| FAIL | framing: face on screen, first 5 s, % | 21.0 | >= 50 (Rick 55-63) | keep the hero in frame while the set is introduced |
| WARN | framing: face on screen, first 15 s, % | 37.0 | >= 50 (Rick 55-63) | keep the hero in frame while the set is introduced |
| PASS | framing: longest stretch without a face, s | 4.0 | <= 6 |  |
| PASS | framing: frames with a face, % | 53.0 | 45-68 (Rick 55, range 23-66): about a third of the film belongs to the world and the story object |  |
| WARN | framing: head width / frame width, median | 0.2 | about 0.25 (Rick 0.25, range 0.16-0.52) | figures are too small: move the camera closer (a whole-body rest sits about 2.4 m from a standing adult at 24 mm) |
| PASS | framing: head width / frame width, p90 | 0.24 | <= 0.55 |  |
| PASS | framing: whole-body rests: figure height / frame height, median | 0.36 | about 0.45 (his head width of 0.25 at puppet proportions) |  |
| PASS | framing: whole-body rests: feet height (0 = top), median | 0.79 | 0.80-0.95: feet near the bottom, at most a fifth of the frame is empty floor |  |
| PASS | framing: head centre height, median (0 = top) | 0.46 | 0.45 (Rick 0.39-0.51), above the caption band |  |
| PASS | framing: head centres inside the caption band, % of all heads on screen | 0.0 | <= 3 (Rick 2.7) |  |
| PASS | framing: face frames with the head cut by the edge, % | 10.0 | <= 13 (Rick 13) |  |
| PASS | framing: face frames where the whole body fits, % | 90.0 | >= 65 (Rick 68) |  |
| PASS | camera: at rest while a face is on screen, % | 74.0 | >= 40 (Rick 41): rest on faces, move on places and objects |  |
| PASS | framing: shot mix W/M/C/P/O, % of time | 41/9/0/50/0 | whole body 45, medium 20, close <= 7, place 15, object insert <= 15 (Rick) |  |
| PASS | framing: world-led frames (place + object framing), % of time | 50 | 25-40 (Rick: place 15 + object up to 15; his 3D films are about half world-led by eye) |  |
| PASS | framing: medium shots, % of time | 9 | about 20 (Rick): the middle size is the dull one |  |
| PASS | world: places in the film | 4 | >= 4, aim 5-8 at 55 s or more (Rick's 3D films: 5-8 places) |  |
| PASS | world: share of the film in its most used light, % | 58 | <= 75: 2-3 kinds of light per film (day, golden, morning, night, interior); the light changes at the turn of the story |  |
| WARN | framing: same framing on the same subject in a row (stations) | 4 | <= 3 | change the shot size, or put someone else in the picture |
| WARN | story: sentences table | missing | film.json needs 'sentences' so the story gates can run | add one row per sentence: words [first, last], subject, nouns |
| FAIL | acting: pose or face changes per 10 s on screen | 2.8 | >= 4 (Rick 4.5 on one figure, range 3-7; this counts every figure on screen) | add an act (face, pose, turn, step, prop beat) on the content words |
| WARN | acting: longest fully frozen figure with a resting camera, s | 3.7 | <= 3 unless something else moves | ngoquyen: add a face change, or let the camera creep / another character act |
| PASS | acting: held props without a hand | 0 | 0: every held prop is attached to a hand on every frame |  |
| FAIL | acting: effects per 10 s | 0.0 | 1-2, on the action noun or verb (Rick) | add a glint, glow, stamp, coin or dust hit on the key nouns |
| FAIL | acting: mood (light / colour) changes per minute | 0.0 | >= 12, in-shot on the word (Rick 13.7, range 3.9-15.5) | add light or colour shifts on the turn, the proof and the payoff |
