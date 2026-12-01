# 03 - Pre-production: the cast and the places (cards/_film.json)

Before any beat card, every person and every place of the story exists in `cards/_film.json` and has been LOOKED AT
on the preview sheets. Changing a costume or a place later is cheap; discovering in review that the guard wears a
cowboy hat is not.

```json
{
 "title": "Bàn cờ đánh lừa trại tù",
 "format": "vertical",
 "language": null,
 "cast": { "<cast id>": { "label": "...", "height": 1.7, "look": { ... } } },
 "places": { "<place id>": { "type": "outdoor", "ground": "snow", "items": [ ... ] } }
}
```
- `format`: `"vertical"` (1080x1920, Shorts/Reels/TikTok) or `"horizontal"` (1920x1080, YouTube).
- `language`: leave `null` - it is detected from the voice/SRT (`work/language.json`). Set it only to force one.
- `"music": {"mood": "comic"}` - the film's own melody, composed in code (moods: `comic`, `march`, `heroic`, `warm`, `tense`, `sad`, `mystery`; `catalog/SOUNDS.md`), or `"music": false`.
- Optional: `"caption": {"y": 0.7}` (move captions), `"captions": false`.
- ids are short lowercase words without spaces: `guard`, `pow1`, `officer`, `camp`, `hut_inside`.

## 1. Cast: every person

```json
"guard": { "label": "lính gác Đức béo", "height": 1.75,
  "look": { "form": "dad", "size": "fat", "outfit": "ww2Soldier", "colors": {"a": "#5f6a52", "b": "#3c4234", "c": "#2a2a2a"},
            "helmet": "soldier", "stache": "walrus", "face": "standard" } }
```

| key | what | values (all names: `catalog/CAST.md`) |
|---|---|---|
| `label` | who this is, for you and the sheets | any text |
| `height` | metres. Adult 1.6-1.8, child 1.1-1.3 | number |
| `look` | either a ready character `"cast:<name>"` (150 on `catalog/cast_sheets/`) or a description object: | |
| `look.form` | body | `standard` (adult man), `lady`, `dad` (older/heavy man), `elder`, `kid`, `teen`, `teengirl`, `chad` (strong), `bigboi`, `noodle` (thin), `brute`, `baby`, `toddler`, `ghost` |
| `look.size` | build | `thin`, `standard`, `fat` |
| `look.outfit` | costume from the 533-outfit library (Vietnam: `aoBaBa`, `aoNau`, `aoTuThan`, `aoThe`, `aoDaiNam`, `thayDo`, `quanNguyen`, `vuaNguyen`, `tuongTran`, `linhTran`; wars: `vietMinh`, `boDoi`, `duKich`, `linhMyVN`, `linhDuc`, `siQuanDuc`, `linhAnh`, `siQuanAnh`, `linhMy`, `linhXo`, `linhNhat`, `linhPhap`, `siQuanPhap`, `tuBinh`) | e.g. `ww2Soldier`, `armyOfficer`, `ww1`, `prisoner`, `peasant`, `aoDai`, `kimono`, `monk`, `knight`, `redcoat`, `navyOfficer`, `factory`, `detective`, `nurse40s` |
| `look.colors` | recolour the outfit: `a` main, `b` second, `c` accent | hex colours. Uniform of an army = its real colour (field grey, khaki, olive, navy) |
| `look.hat` / `look.hat_color` | headwear | Vietnam: `nonQuaiThao`, `khanXep`, `khanDong`, `muCanhChuon`, `muCoi`, `muTaiBeo`, `khanRan`; soldiers: `fieldCap`, `officerCap`, `japCap`; `kepi`, `conical` (nón lá), `pith` (mũ cối), `flatcap`, `fedora`, `beret`, `ushanka`, `crown`, `turban`, `headscarf`, `police`, `sailor`, `tophat`, `tricorn` ... |
| `look.helmet` | a helmet instead of a hat | armies: `stahlhelm` (German), `brodie` (British), `m1` (US), `ssh40` (Soviet), `type90` (Japanese), `adrian` (French), `tranHelmet` (Ly-Tran general; `hat_color` recolours these); `soldier`, `pilot`, `knight`, `roman`, `viking`, `kabuto`, `spartan`, `hardhat`, `fire` ... |
| `look.hair` / `look.hair_color` | hair (era styles) | `sidePart`, `slickBack`, `buzz`, `queue` (Qing), `topknot`, `lowBun`, `victoryRolls` (1940s women), `powderWig` (1700s) ... |
| `look.beard` / `look.stache` | facial hair | beards: `full`, `short`, `goatee` ...; staches: `walrus`, `handlebar`, `pencil`, `chevron`, `imperial` ... |
| `look.acc` | accessories list | `monocle`, `roundGlasses`, `pipe`, `eyePatchMed`, `scar` ... |
| `look.face` | resting face | `standard` (default) or any face in `catalog/ACTING.md` |
| `look.animal` | an ANIMAL instead of a person | `horse`, `buffalo`, `elephant` (+ `"war": true`), `dog`, `chicken`, `pigeon`, `pig`; optional `color`; `height` defaults per animal |

How to dress a person (do it in this order):
1. **Era and country** from the story (`understanding.md` §3). Search `catalog/CAST.md` by group: `History`, `1900-1960`,
   `Europe history`, `East and Southeast Asia`, `Uniform and rescue`, `Medieval`, `Ancient` ... Pick the outfit whose
   label matches the role (an officer is not a private; a 1940s farmer is not a medieval peasant).
2. **Side colours**: two armies must be told apart at a glance - recolour with `colors` (German field grey `#5f6a52`,
   British khaki `#8a7a4a`, Soviet olive `#6b6a3a`, US olive drab `#5d5a3a`, French horizon blue `#7a8aa8`,
   Vietnamese peasant black/brown `#2f2a28`, áo bà ba `#3a3a3a`...).
3. **Headwear decides the silhouette**: the viewer reads a person by the hat. Soldiers: helmet or field cap; officers: peaked
   cap (`police` hat recoloured) or `kepi`; Vietnamese farmers: `conical`; colonial French: `pith`.
4. **One signature detail** per main character (a walrus moustache, a monocle, round glasses, a red scarf colour).
5. Run `preview` and look: right era? right side? could you tell everyone apart in a 1-second glance?

## 2. Places: every location

```json
"camp": { "type": "outdoor", "ground": "snow", "backdrop": "snow_forest", "weather": "snow", "light": "snow_day",
  "items": [
    {"kind": "hut", "at": [-4.5, 7], "snow": true, "lit": true, "chimney": true, "w": 8},
    {"kind": "watchtower", "at": [6, 5], "snow": true, "lit": true},
    {"kind": "barbed_fence", "at": [0, 12], "len": 26},
    {"kind": "gate", "id": "gate", "at": [-1, 3.5], "text": "STALAG VIII-B", "barbed": true},
    {"kind": "pine", "at": [-8, 4], "snow": true}, {"kind": "pine", "at": [-9.5, 9], "snow": true, "h": 6}
  ] }
```

| key | what | values (`catalog/PLACES.md`) |
|---|---|---|
| `type` | | `outdoor` or `indoor` |
| `ground` | floor material | outdoor: `snow`, `grass`, `dirt`, `sand`, `mud`, `stone`, `concrete`, `paddy`, `water`; indoor: `wood`, `tile`, `stone`, `dirt` |
| `room` (indoor only) | the room shell | `{"w": 9, "d": 7, "h": 3.2, "walls": "logs"/"planks"/"plaster"/"brick"/"stone"/"bamboo"/"paper", "color": "#hex", "windows": 2, "window_light": "day"/"night"/"warm"/"snow", "door": "right"/"left"/"back"/"none"}` |
| `backdrop` (outdoor) | far horizon | `mountains`, `snow_mountains`, `hills`, `forest`, `snow_forest`, `jungle`, `city`, `old_city`, `sea`, `desert`, `none` |
| `weather` | falling particles | `snow`, `rain`, `none` |
| `far` (outdoor) | far layers that give depth | `karst`, `treeline`, `palms`, `village` (a list) |
| `haze` (outdoor) | distance haze, 0..1 | `0.3` clear, `0.5` humid river or jungle air, `0.8` fog |
| `light` | default light of this place | `day`, `morning`, `golden`, `dawn`, `dusk`, `night`, `moonlight`, `snow_day`, `snow_night`, `overcast`, `rain`, `jungle`, `desert`, `battle`, `interior`, `interior_lamp`, `interior_day`, `interior_cold`, `office` |
| `items` | the things | list of `{"kind", "at": [x, y], "rot": deg, "scale": 1, "id": "name", "when": [lights], ...options}` |
| `spots` | extra named standing points | `{"guard_post": [6, 3]}` |
| `ambience` | sound bed override (chosen automatically otherwise) | `wind`, `cold_wind`, `birds`, `night`, `rain`, `sea`, `river`, `jungle`, `battle`, `crowd`, `room`, `fire`, `office`, `none` |

**The stage plan** (metres, seen from above; the camera usually stands at negative Y looking toward +Y):
```
 Y 12+  far background: fences, forest edge, mountains, the far side of a yard
 Y 4-10 background: huts, houses, towers, walls - the things that say WHERE we are
 Y 0-3  the ACTING AREA: people stand here (spots: center 0,0.6 / left / right / back 0,2.6 / back_left / back_right)
 Y -1..0 front spots (front_left, front_right)
 Y < -1 keep EMPTY of tall things (the camera stands here). Low things only (a rock, a crate) for foreground framing.
        X: -3..3 is what a vertical frame sees around the actors; a horizontal frame sees -6..6.
```
- Put **6-15 story items** per place (the things the narration needs): big things (huts, towers) at Y 5-12; small story
  things (a parcel, a board, a lantern) near the actors or on a table (`"z0": 0.76` puts a small thing on a table top).
- **Then make it FULL - a place must never look empty.** Outdoors, add set dressing:
  - `scatter` lines and areas of trees, reeds, palms, bamboo, rocks (5-10 entries);
  - `far` layers (mountains, karst, a tree line, a far village);
  - `haze` (0.3-0.6).
  - A battlefield also gets `troops` on the far side and smoke (`smoke_fx`).
  - Set dressing never enters the acting area, and it hides itself when it would cover the lens. A dressed river bank is
    10 lines of JSON (`projects/demo-bach-dang/cards/_film.json`).
- **People and furniture.** A person is a flat card: a table, desk, counter or stall in the acting area is used with the
  spots `"<id>"` (in front), `"<id>_behind"` and `"<id>_sit"` (chairs). Never put a person on `center` / `left` / `right` when
  a thing stands there. Pictures: `playbook/10-mistakes.md`.
- Give an `id` to every thing a beat will frame or point at (`"id": "gate"`, `"id": "board"`).
- `"when": ["dawn"]` shows a thing only in beats with that light (the football that appears in the morning).
- A place seen at another time of day is the SAME place with a beat `"light"` override - not a new place.
- A place whose things change (a room before and after a raid) = two place ids.
- Indoor places: the room is built from `room`; put furniture against the back wall (Y 3-5) and the story table in the
  acting area (Y 1.5-2.5). The people at that table use `"table"` (in front of it) or `"table_behind"`. Chairs face the
  camera (`"rot": 0`) and people sit with `"<chair>_sit"` + `"pose": "sit_chair"`.

Ready recipes (copy, then adapt): `catalog/PLACES.md` §Recipes - POW camp, barracks inside, WW1 trench, no man's land,
Vietnamese village, rice fields, French colonial office, war room, palace hall, European street, market, harbour with
ships, battlefield, forest at night, factory floor, printing workshop.

## 3. Check: preview
```
python tools/make.py projects/<slug> preview
```
It compiles the cast and places (errors are listed with the closest valid names) and renders:
- `review/preview_cast.jpg` - every person front and 3/4. Check: era and country right; sides distinguishable; no one
  looks like another; the signature detail shows; children are smaller.
- `review/preview_places.jpg` - every place wide, aerial, and with an actor at `center` for scale. Check: you can say
  where and when it is in one glance; 6+ telling things; nothing tall right in front of the actors; the light matches.
Fix `_film.json`, run preview again, until both sheets are right. Then write the beats (`04-beats.md`).

## 4. Maps (a journey, a front line, where it happened)
A map is a place with one `journey_map` item. It has:
- a parchment map;
- with `era`: the real coasts, countries, rivers and lakes of that time;
- pins at the real positions;
- a red route that draws on during the beat that shows it;
- picture icons riding the route (one, or a fleet with `count`).
```json
"bando": {"type": "outdoor", "ground": "dirt", "backdrop": "none", "light": "golden",
  "items": [{"kind": "journey_map", "id": "map", "at": [0, 1.5], "title": "SÔNG BẠCH ĐẰNG 938", "era": 1100,
             "route": [{"name": "Quảng Châu", "lon": 113.26, "lat": 23.13}, {"name": "~1", "lon": 110.4, "lat": 20.15},
                       {"name": "Bạch Đằng", "lon": 106.78, "lat": 20.88}],
             "points": [{"name": "Đại La", "lon": 105.85, "lat": 21.03}],
             "regions": [{"name": "Song Empire", "label": "NAM HÁN", "tint": "#ead2b8"}],
             "labels": [{"text": "BIỂN ĐÔNG", "at": [112.3, 18.6]}],
             "marker": "ship", "count": 5}]}
```
- `route`: places in travel order - gazetteer names, or `{"name", "lon", "lat"}` (label shown = `name`, or `"label"`).
- **Way-points** named `~...` bend the route without a pin: put them in the sea so a fleet follows the coast instead of
  crossing land (check the review sheet: the line must stay on the water).
- `points`: extra pins.
- `marker`: `ship` (sails), `steamship`, `plane`, `truck`, `tank`, `train`, `army`, `walk`, `none`. `count`: how many icons
  follow each other (a fleet, a convoy).
- `era`: one of the years of `kit/maps` (bc323, bc200, bc1, 100, 400, 800, 1100, 1200, 1279, 1400, 1492, 1600, 1700, 1715,
  1783, 1800, 1815, 1880, 1914, 1920, 1938, 1945, 1960, 1994, 2010).
  - Or `"year": 938`: the nearest map is used.
  - Pick the map whose borders fit the story best: Bạch Đằng 938 uses 1100 (Đại Việt independent); a WW2 film uses 1938 or
    1945.
- `view` (optional) = the area shown [west lon, south lat, east lon, north lat]. Without it the map fits the pins.
- `regions`:
  - colour (`tint`) and name (`label`) countries of the era map. The `name` must be spelled as on that map;
  - a wrong name is an error that lists the countries in view;
  - label in the narration's language, never an anachronism you are unsure of.
- `labels`: free text at a place: a sea, a front.
- `rivers` / `borders`: `false` hides them.
- Names come from `kit/gazetteer.json` (340+ places: Europe, Vietnam, Asia; marks and case do not matter). A missing name goes in
  `_film.json` as `"gazetteer": {"Làng Đông Ngạc": [105.78, 21.09]}` (longitude, latitude).
- Frame it with `{"frame": "A", "of": "map", "move": "crane_down"}`: the camera looks straight down, north up, the map fills the frame.
- A wall map in an office: the same item with `"wall": true, "zz": 1.0` against the back wall, framed with `"O"`.
- Example: `catalog/examples/bach-dang/` (cards + review sheets).
