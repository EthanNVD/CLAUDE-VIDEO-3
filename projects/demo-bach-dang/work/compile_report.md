# Compile report - demo-bach-dang

- beats: 5
- length: 20.3 s

## Warnings (fix them unless the playbook says the case is fine)

- cards/01.json beat 3 shots[1]: the camera looks through coc and no clear angle was found. Move that thing in _film.json, frame tighter, or pick another side.
- cards/01.json beat 3 shots[1]: the 'track_right' move would start behind a thing of the place; it was dropped. Choose another move or side.

## Engine plan gates (advisory; tuned on vertical 30 fps shorts)

- WARN camera   speed median px/f                                          1.81           target about 4 (Rick 4.1, middle half 2.5-6.1)
- FAIL camera   speed p90 px/f                                             9.0            target about 23 (Rick 23, range 9.8-33.8)
- WARN camera   dead still (reads under 0.3 px/f when measured), % of frames 25.0           target <= 21, aim 9 (Rick 9.3, range 1-29)
- FAIL camera   cuts per 10 s                                              1.97           target <= 0.9, aim 0.4 (Rick 0.4; CB: fewer cuts)
- WARN framing  first face, s                                              3.97           target <= 1.5 (Rick median 0.0)
- FAIL framing  face on screen, first 5 s, %                               21.0           target >= 50 (Rick 55-63)
- WARN framing  face on screen, first 15 s, %                              37.0           target >= 50 (Rick 55-63)
- WARN framing  head width / frame width, median                           0.2            target about 0.25 (Rick 0.25, range 0.16-0.52)
- WARN framing  same framing on the same subject in a row (stations)       4              target <= 3
- WARN story    sentences table                                            missing        target film.json needs 'sentences' so the story gates can run
- FAIL acting   pose or face changes per 10 s on screen                    2.8            target >= 4 (Rick 4.5 on one figure, range 3-7; this counts every figure on screen)
- WARN acting   longest fully frozen figure with a resting camera, s       3.7            target <= 3 unless something else moves
- FAIL acting   effects per 10 s                                           0.0            target 1-2, on the action noun or verb (Rick)
- FAIL acting   mood (light / colour) changes per minute                   0.0            target >= 12, in-shot on the word (Rick 13.7, range 3.9-15.5)
