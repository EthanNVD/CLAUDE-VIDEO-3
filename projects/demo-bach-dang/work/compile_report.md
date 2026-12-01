# Compile report - demo-bach-dang

- beats: 5
- length: 20.3 s

## Engine plan gates (advisory; tuned on vertical 30 fps shorts)

- WARN camera   speed median px/f                                          1.92           target about 4 (Rick 4.1, middle half 2.5-6.1)
- WARN camera   speed p90 px/f                                             11.1           target about 23 (Rick 23, range 9.8-33.8)
- FAIL camera   speed peak px/f                                            132.9          target <= 60 outside planned whips
- FAIL camera   cuts per 10 s                                              1.97           target <= 0.9, aim 0.4 (Rick 0.4; CB: fewer cuts)
- WARN framing  first face, s                                              3.97           target <= 1.5 (Rick median 0.0)
- FAIL framing  face on screen, first 5 s, %                               21.0           target >= 50 (Rick 55-63)
- WARN framing  face on screen, first 15 s, %                              43.0           target >= 50 (Rick 55-63)
- WARN framing  frames with a face, %                                      44.0           target 45-68 (Rick 55, range 23-66): about a third of the film belongs to the world and the story object
- FAIL framing  head width / frame width, median                           0.14           target about 0.25 (Rick 0.25, range 0.16-0.52)
- WARN framing  whole-body rests: figure height / frame height, median     0.32           target about 0.45 (his head width of 0.25 at puppet proportions)
- WARN framing  whole-body rests: feet height (0 = top), median            0.72           target 0.80-0.95: feet near the bottom, at most a fifth of the frame is empty floor
- FAIL framing  head centres inside the caption band, % of all heads on screen 12.8           target <= 3 (Rick 2.7)
- WARN framing  face frames with the head cut by the edge, %               27.0           target <= 13 (Rick 13)
- WARN framing  shot mix W/M/C/P/O, % of time                              23/9/0/69/0    target whole body 45, medium 20, close <= 7, place 15, object insert <= 15 (Rick)
- FAIL framing  same framing on the same subject in a row (stations)       5              target <= 3
- WARN story    sentences table                                            missing        target film.json needs 'sentences' so the story gates can run
- WARN acting   pose or face changes per 10 s on screen                    3.4            target >= 4 (Rick 4.5 on one figure, range 3-7; this counts every figure on screen)
- FAIL acting   effects per 10 s                                           0.0            target 1-2, on the action noun or verb (Rick)
- FAIL acting   mood (light / colour) changes per minute                   0.0            target >= 12, in-shot on the word (Rick 13.7, range 3.9-15.5)
