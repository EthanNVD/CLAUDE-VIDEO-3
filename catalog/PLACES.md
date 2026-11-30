# PLACES - everything a place in `cards/_film.json` may use

Pictures of every item: `catalog/pictures/items_N.jpg`. Place fields are explained in `playbook/03-preproduction.md`.

## Place fields
| field | values |
|---|---|
| `type` | `outdoor`, `indoor` |
| `ground` | outdoor: `snow`, `grass`, `dirt`, `sand`, `mud`, `stone`, `concrete`, `paddy`, `water` - indoor floor: `wood`, `tile`, `stone`, `dirt` |
| `room` (indoor) | `w` (9), `d` (7), `h` (3.2), `walls`: `logs` `planks` `plaster` `brick` `stone` `bamboo` `paper`; `color`; `floor` colour; `windows` (0-4); `window_light`: `day` `night` `warm` `snow`; `door`: `right` `left` `back` `none`; `beams`, `ceiling` (true/false) |
| `backdrop` (outdoor) | `mountains`, `snow_mountains`, `hills`, `forest`, `snow_forest`, `jungle`, `city`, `old_city`, `sea`, `desert`, `none` |
| `weather` | `snow`, `rain`, `none` |
| `light` | see Lights |
| `items` | list of items (below) |
| `spots` | extra standing points `{"name": [x, y]}` (the stage spots always exist) |
| `ambience` | sound bed override: `catalog/SOUNDS.md` |

## Lights (`place.light`, or a beat's `"light"`)
| light | when |
|---|---|
| `day`, `morning`, `golden` (late afternoon), `dawn`, `dusk` | outdoor times of day |
| `night`, `moonlight` | outdoor night (blue, readable) |
| `snow_day`, `snow_night` | winter, snow on the ground |
| `overcast`, `rain` | grey, sad, dramatic |
| `jungle`, `desert` | tropical green / hot dry |
| `battle` | smoke-filled orange-grey sky |
| `interior` (neutral), `interior_lamp` (warm night lamp), `interior_day` (bright, windows), `interior_cold` (cold blue cell), `office` (neutral bright office) | indoor |

## Stage spots (where actors stand) - `"spot": "<name>"`
`center` (0, 0.6) - `left` / `right` (+-0.95, 1.0 vertical; +-1.6 horizontal) - `back` (0, 2.6) - `back_left` / `back_right` -
`front_left` / `front_right` (in front, close to the camera) - `far` (0, 6) - `far_left` / `far_right`.
An item id is also a spot: the actor stands at that item's front anchor (`"spot": "table"`, `"spot": "gate"`).

## Item fields (every item)
`{"kind": "<kind>", "at": [x, y], "rot": 0, "scale": 1, "z": 0, "id": "<name>", "when": ["<light>"], "color": "#hex", ...options}`
- `at` metres (X right, Y away from the camera); `rot` degrees (turns the item round its base); `scale` resizes;
  `z` lifts the base (e.g. on a platform); `id` = the name beats use (`of`, `spot`, `fx.at`) - default is the kind
  (`table`, `table_2` ...); `when` = only under those lights.
- **Small things on a table**: put them at the table's `at` and give `"z0": 0.76` (table top height; desk 0.83, counter 1.0).

## Items by kind
### Buildings and structures
| kind | options | extra anchors |
|---|---|---|
| `hut` | `w` 6, `d` 4, `h` 2.6, `wall` `logs`/`planks`, `snow`, `lit` (warm windows), `night`, `windows` 2, `door` true, `chimney`, `roof_color` | `<id>_door` |
| `house` | European house: `w` 5, `d` 4, `floors` 1-2, `wall` `plaster`/`brick`/`stone`, `color`, `roof_color`, `snow`, `lit`, `chimney` | `<id>_door` |
| `house_vn` | Vietnamese village house: `w` 6.5, `d` 4.5, `roof` `thatch`/`tile`, `color` (earth walls) | `<id>_porch` |
| `pagoda` | Asian temple/pagoda: `tiers` 2, `w` 5, `color` (pillars), `roof_color` | |
| `temple_gate` | three-entrance gate (tam quan): `text` sign, `color`, `roof_color` | |
| `church` | nave + tower + spire: `color`, `roof_color`, `lit` | `<id>_tower` |
| `castle_wall` | `len` 10, `h` 5 | |
| `castle_tower` | `r` 2.2, `h` 9, `roof` true, `roof_color` | |
| `watchtower` | camp guard tower: `h` 5.5, `snow`, `light` true (searchlight), `lit` (beam sweeps), `phase` | `<id>_base` |
| `gate` | `w` 4.5, `h` 3.6, `text` (sign on the beam), `barbed`, `doors` true, `sign_bg`, `sign_fg` | `<id>_sign` |
| `fence` | wooden fence along X: `len` 6 | |
| `barbed_fence` | prison wire fence: `len` 10, `h` 2.8 | |
| `wall` | `len` 6, `h` 2.2, `material` `stone`/`brick`/`plaster`/`concrete`/`earth` | |
| `bamboo_fence` | `len` 6 | |
| `tent` | military ridge tent: `w`, `d`, `h`, `color` | |
| `sandbags` | `len` 3, `rows` 3 | |
| `trench` | a trench seen from inside (actors stand in it at Y 0..1): `len` 8, `back` wall height 1.25, `front` lip 0.35 | `<id>_parapet`, `<id>_step` |
| `bunker` | concrete box with a slit: `w`, `d` | |
| `flagpole` | `h` 6, `colors` [stripes], `vertical` - plain colours only, never a real political emblem | |
| `signpost` | `signs`: ["TEXT", ...] (arrows) | |
| `sign` | board on posts: `text`, `w`, `h`, `height`; `wall: true` + `zz` = on a wall | |
| `notice_board` | `text` title | |
| `well`, `bridge` (`len`), `lamp_post` (`lit`), `market_stall` (`color`), `cart` (`load` `hay`/`sacks`), `bicycle`, `haystack`, `woodpile`, `campfire` | | |

### Vehicles
`truck` (`color`, `canvas`), `jeep`, `tank` (anchor `<id>_gun`), `cannon`, `train_wagon`, `locomotive`, `boat` (`len`, `roof` = sampan),
`ship` (`funnel` colour), `plane` (propeller turns), `car` (1940s).

### Nature
`pine` (`h`, `snow`), `tree` (`h`, `snow`), `palm`, `bamboo` (`n` stems), `banana`, `bush` (`snow`), `rock` (`size`), `grass` (`n`, `r`),
`flowers`, `mountain` (`h`, `r`, `snow`), `hill` (`r`), `rice_field` (`w`, `d`, `ripe`), `river` (`len`, `w`), `crater` (`r`), `stump` (`r`, `h`).

### Furniture (indoor and outdoor)
| kind | options | extra anchors |
|---|---|---|
| `table` | `w` 1.7, `d` 0.95, `h` 0.76 | `<id>_top` |
| `desk` | office desk with a lamp and papers: `lamp`, `papers` | `<id>_top` (0.83) |
| `counter` | shop counter: `w` 3.6 | `<id>_top` (1.0) |
| `chair`, `bench` (`len`), `bunk` (`blanket` colour), `bed` (`blanket`), `stove` (iron, glowing), `fireplace`, `shelf` (`w`), `bookcase`, `cabinet`, `filing_cabinet`, `crate` (`n`, `text`), `barrel` (`n`), `sacks` (`n`) | | `bunk` -> `<id>_top` |
| `hanging_lamp` (`height`, `power`), `oil_lamp` (`z0`), `candle` (`z0`), `lantern` (`z0`), `paper_lantern` (`height`, `color`) | lights that really light the scene | |
| `wall_map` (`w`, `h`, `zz`, `text`, `wall: true` on a wall else on an easel), `poster` (`text`), `clock` (`zz`), `rug`, `mat` (sleeping mat) | | |
| `printing_press`, `typewriter` (`z0`), `radio` (`z0`), `telephone` (`z0`), `altar` (Vietnamese ancestral altar), `throne` | | |
| `rifle_rack`, `christmas_tree` (`snow`), `text_card` (`text`: a big readable card standing in the place) | | |

### Small props (use `"z0"` to put them on a table)
`board_game` (`text` on the board, `size` 0.6; anchor `<id>_centre`), `dice` (`n`), `parcel` (`mark: "cross"` = relief parcel, `text` label),
`letter`, `book`, `papers` (`n`), `map_paper` (`silk: true` = silk escape map), `compass`, `money` (`n` stacks), `coins`, `bottle`,
`cup`, `teapot`, `bowl` (`rice`), `rifle`, `sword`, `shield`, `crown`, `scroll`, `chest` (`open` = gold), `bag`, `suitcase`,
`basket` (`fill` colour), `pot`, `vase`, `ball` (`modern`).

Missing a thing? `playbook/09-extending.md`.

## Recipes (copy into `places`, then change things for YOUR story)

**POW camp, winter, outside**
```json
"camp": {"type": "outdoor", "ground": "snow", "backdrop": "snow_forest", "weather": "snow", "light": "snow_day", "items": [
  {"kind": "hut", "at": [-4.5, 7], "snow": true, "lit": true, "chimney": true, "w": 8},
  {"kind": "hut", "at": [5, 9], "rot": -12, "snow": true, "w": 8},
  {"kind": "watchtower", "id": "tower", "at": [6.5, 4.5], "snow": true, "lit": true},
  {"kind": "barbed_fence", "at": [0, 12], "len": 26},
  {"kind": "gate", "id": "gate", "at": [-1, 3.6], "text": "STALAG VIII-B", "barbed": true},
  {"kind": "pine", "at": [-8, 4], "snow": true}, {"kind": "pine", "at": [-9.5, 9], "snow": true, "h": 6},
  {"kind": "signpost", "at": [3, 1.8], "signs": ["LAGER", "BERLIN 300 km"]}, {"kind": "sandbags", "at": [-3, 1.5], "len": 2}]}
```
**Barracks inside, night**
```json
"hut_inside": {"type": "indoor", "ground": "wood", "light": "interior_lamp",
  "room": {"w": 9, "d": 7, "walls": "logs", "windows": 2, "window_light": "night", "door": "right"}, "items": [
  {"kind": "bunk", "at": [-3.2, 3.6]}, {"kind": "bunk", "at": [3.2, 3.6]}, {"kind": "stove", "at": [-2.6, 1.6]},
  {"kind": "table", "id": "table", "at": [0, 1.9]}, {"kind": "board_game", "id": "board", "at": [0, 1.9], "z0": 0.76},
  {"kind": "hanging_lamp", "at": [0, 1.6]}, {"kind": "bench", "at": [0, 1.2]}, {"kind": "crate", "at": [3.5, 1.2], "n": 2}]}
```
**WW1 trench (night)** - `trench` + `sandbags` + `barbed_fence` behind + `crate` + `lantern` (`z0` 0.55) + `rifle_rack`, ground `mud`, weather `snow`, light `snow_night`.
**No man's land** - ground `snow`/`mud`, `crater` x2-3, `barbed_fence` at Y 7+ (never in front), `stump`s, `sandbags` (the far trench).
**Vietnamese village** - ground `dirt`, backdrop `hills`, light `morning`: `house_vn` (thatch) x2, `bamboo` x2, `banana`, `well`, `haystack`,
`cart`, `bamboo_fence`, `rice_field` at Y 10+, `palm`.
**Rice fields** - ground `paddy`, backdrop `mountains`: `rice_field` x2-3 (one `ripe`), `house_vn` far, `palm`, `bamboo`, people with `conical` hats.
**French colonial office** - indoor `plaster` walls `color` `#e8dcc4`, light `office`: `desk`, `chair`, `filing_cabinet`, `wall_map` (`wall`), `flagpole` (plain colours), `clock`, `bookcase`.
**War room / intelligence office (1940s)** - indoor `brick`, light `interior_lamp`: `wall_map` x2, `desk` with `typewriter` (`z0` 0.83) and `telephone`, `table` with `map_paper` + `compass`, `filing_cabinet`, `radio`, `hanging_lamp`.
**Palace hall** - indoor `stone`, `color` `#b8a27a`, light `interior_day`: `throne` (back centre), `paper_lantern` x2 or `candle`s, `rug` (red), `shield`s, `pagoda`/`temple_gate` outside for Asian courts.
**European street** - ground `stone`, backdrop `old_city`: `house` x3-4 (`floors` 2, varied colours), `lamp_post` x2, `market_stall`, `barrel`, `cart`, `sign`.
**Harbour** - ground `stone`, backdrop `sea`: `bridge` (pier) going away (`rot` 90), `boat` x2, `ship` far (Y 25+), `crate`, `barrel`, `sacks`.
**Battlefield** - ground `mud`, light `battle`, backdrop `hills`: `crater` x3, `tank`, `cannon`, `sandbags`, `barbed_fence`, `stump`, `truck`.
**Forest at night** - ground `grass`/`snow`, backdrop `forest`/`snow_forest`, light `moonlight`: `pine` x6-10 around the acting area (not in front), `rock`, `bush`, `campfire`.
**Printing workshop / factory** - indoor `brick`, light `interior_day`: `printing_press` x2, `table` with `papers`, `crate`s, `shelf`, `hanging_lamp`s.

## More items (2026-12)
### Vehicles by country and era (plain markings)
`tank_tiger` (German, anchor `<id>_gun`), `tank_t34` (Soviet), `tank_sherman` (US), `plane_biplane` (WW1), `plane_fighter` (WW2),
`plane_bomber` (four engines), `helicopter` (Vietnam war, turning rotor), `warship` (`len`), `submarine`, `cyclo` (xích lô; anchor
`<id>_seat`), `cargo_bike` (xe đạp thồ, `load` colour). `color` recolours any of them.

### Vietnam and Asia
| kind | what | options |
|---|---|---|
| `dinh_lang` | village communal house: stone platform, many columns, sweeping tiled roof | `w`, `d`, `roof_color` (anchor `<id>_porch`) |
| `cong_lang` | village gate with a small tiled roof | `text` (the village name), `color`, `roof_color` |
| `cau_tre` | bamboo bridge with a hand rail | `len` |
| `thuyen_thung` | round basket boat | `r` |
| `ngo_mon` | imperial gate (Hue citadel style): three arches + two-tier yellow-roofed pavilion | `w`, `color`, `roof_color` |
| `nha_san` | stilt house with a ladder | `w`, `d` |
| `dia_dao` | tunnel entrance with a lifted, leaf-covered trapdoor | |
| `coc_bach_dang` | sharp wooden stakes in a river | `n`, `w` |
| `pho_hanoi` | a row of 1940s shophouses: yellow walls, green shutters, balconies, shop signs | `n`, `signs` (list of texts) |
| `banyan` | cây đa: massive trunk, hanging roots, wide canopy | `h` |
| `cho_que` | country market corner: mats, baskets of produce, stools, a parasol | `n` |

Existing items that fit Vietnam: `house_vn`, `pagoda`, `temple_gate`, `bamboo`, `banana`, `palm`, `rice_field`, `well`, `haystack`,
`bamboo_fence`, `altar`, `paper_lantern`, `boat` (`roof` = sampan).

### Maps
`journey_map` - `playbook/03-preproduction.md` §4 (route, points, marker, title, `wall`).

### More recipes
**Bạch Đằng river (938)** - ground `mud`, backdrop `hills`, light `dusk`: `river` (`len` 40, `w` 7) at Y 7, `coc_bach_dang` at Y 6.5,
`boat` (`roof`) x2 on the water, `flagpole` (plain colours), `bamboo`, `rock`. Cast: `tuongTran` + `tranHelmet`, `linhTran` + `khanXep`.
**Vietnamese village with a buffalo** - ground `dirt`, light `morning`: `house_vn`, `banyan`, `rice_field` (Y 12+), `haystack`,
`bamboo_fence`, `well`; cast: a farmer (`aoNau` + `conical`) and `{"animal": "buffalo"}`.
**Hue imperial city** - ground `stone`, backdrop `old_city`: `ngo_mon` at Y 14, `paper_lantern`s, `flagpole`; mandarins `quanNguyen` + `muCanhChuon`.
**Hanoi street 1940s** - ground `stone`: `pho_hanoi` (`signs`), `cyclo`, `cargo_bike`, `lamp_post`, `market_stall`, `bicycle`.
**Cu Chi tunnels** - ground `dirt`, backdrop `jungle`, light `jungle`: `dia_dao`, `bamboo`, `banana`, `bush`, `sandbags`; cast `duKich` + `khanRan`.
**Airfield / naval war** - `plane_fighter` x2, `plane_bomber`, `jeep`, `tent`; or `warship` + `submarine` with backdrop `sea`.
