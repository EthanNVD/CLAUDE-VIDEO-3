# Compile report - demo-christmas-truce

- beats: 12
- length: 21.3 s

## Warnings (fix them unless the playbook says the case is fine)

- cards/01.json beat 4 shots[1]: the 'track_right' move would start behind a thing of the place; it was dropped. Choose another move or side.

## Engine plan gates (advisory; tuned on vertical 30 fps shorts)

- FAIL camera   speed median px/f                                          1.41           target about 4 (Rick 4.1, middle half 2.5-6.1)
- FAIL camera   speed p90 px/f                                             4.3            target about 23 (Rick 23, range 9.8-33.8)
- FAIL camera   dead still (reads under 0.3 px/f when measured), % of frames 29.8           target <= 21, aim 9 (Rick 9.3, range 1-29)
- FAIL camera   cuts per 10 s                                              5.16           target <= 0.9, aim 0.4 (Rick 0.4; CB: fewer cuts)
- WARN framing  whole-body rests: feet height (0 = top), median            0.75           target 0.80-0.95: feet near the bottom, at most a fifth of the frame is empty floor
- FAIL framing  shot mix W/M/C/P/O, % of time                              36/23/22/15/5  target whole body 45, medium 20, close <= 7, place 15, object insert <= 15 (Rick)
- WARN story    sentences table                                            missing        target film.json needs 'sentences' so the story gates can run
- WARN acting   effects per 10 s                                           0.9            target 1-2, on the action noun or verb (Rick)
- FAIL acting   mood (light / colour) changes per minute                   0.0            target >= 12, in-shot on the word (Rick 13.7, range 3.9-15.5)
