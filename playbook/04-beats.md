# 04 - Beat cards: one clause, one acted picture

Beats live in `cards/01.json`, `cards/02.json` ... (one file per chapter or per ~20 beats; files are read in name order).
Each file is a JSON list of beats. A beat = one clause of the narration = one picture (one cut).

## 1. The beat card - every field

```json
{
 "at": "Lính gác lật từng gói quà",
 "idea": "the fat guard opens a parcel at the gate and sniffs a sausage, the POW watches nervously",
 "place": "gate_yard",
 "light": "snow_day",
 "cast": {
   "guard": {"spot": "center", "view": "34", "facing": "pow1", "pose": "hold_out", "face": "sus", "prop": "box", "hand": "R"},
   "pow1":  {"spot": "right", "view": "34", "facing": "guard", "pose": "stand", "face": "k:nervous"}
 },
 "acts": [
   {"on": "từng gói quà", "who": "guard", "face": "k:smirk"},
   {"on": "không thấy gì", "who": "pow1", "face": "k:nervousSmile", "pose": "shrug"}
 ],
 "shots": [
   {"frame": "M", "of": ["guard", "pow1"], "side": "left"},
   {"on": "gói quà", "frame": "O", "of": "parcel", "move": "push_in"}
 ],
 "fx": [{"on": "gói quà", "kind": "glint", "at": "parcel"}],
 "sfx": [{"on": "lật", "name": "paper"}],
 "mood": "cool_blue",
 "kick": "đập"
}
```

| field | needed | what |
|---|---|---|
| `at` | yes | the FIRST words of the clause, copied exactly from `work/transcript.md` (3-6 words). Beats must follow the narration order. |
| `idea` | yes | what we SEE: doer + visible action + thing + result. Written before the rest. Shown on the review sheets. |
| `place` | yes | a place id from `_film.json` |
| `light` | no | light for this beat only (the same place at night, at dawn ...). Names: `catalog/PLACES.md` §Lights |
| `cast` | yes (can be `{}`) | everyone on screen in this beat and how they stand at its start. Anyone not listed is hidden. |
| `acts` | no | changes ON A WORD inside the beat (a face, a pose, a walk, a lip-synced line) |
| `extras` | no | a crowd made from one look: soldiers cheering behind the heroes, villagers, a whole army (below) |
| `things` | no | THINGS of the place that move or change on a word: a boat sails in and crashes, a cart rolls, a house catches fire, a flag appears (below) |
| `shots` | yes | 1-3 camera shots. The first starts at the cut; later ones land on their `on` word, in order |
| `fx` | no | a drawn effect on a word: `glint`, `glow`, `spark`, `dust_puff`, `smoke`, `steam`, `paper_flutter`, `stamp`, `knock`, `sweat`, `drop`, `scream`, `ring` ... |
| `sfx` | no | a sound on a word: `{"on": "...", "name": "<sound>", "seconds": 1.5 (for long sounds), "gain": -3}` - names in `catalog/SOUNDS.md`. Whooshes, dings, pops, steps and contact sounds are added automatically; write only what the picture alone does not sound (an explosion, a door, a crowd, a bell). |
| `music` | no | the film's melody for this beat: `low` (the low point), `build`, `silence`, `hit`, `hook`, `payoff` (`catalog/SOUNDS.md`) |
| `mood` | no | a colour wash at the cut: `warm_up`, `warm_glow`, `gold_wash`, `cool_blue`, `cold`, `flash_red`, `spot_hero`, `dark` |
| `kick` | no | a word (or list of words) where the camera shakes (impact, explosion, slam) |
| `transition` | no | a drawn transition over THIS beat's cut: `dip` (fade through black: time passes, a new chapter), `iris` (circle closes: end of an episode), `wipe` (band sweeps: change of side or place), `flash` (white: a shock, an explosion, a memory), `steam`, `wheel`. Use it on 1 beat in 6 at most; plain cuts are the style. |
| `chapter` | no | the title of a YouTube chapter that starts on this beat (horizontal videos) |
| `revisit` | no | `true` = this beat may repeat the previous beat's shot on purpose (a callback) |

### `cast.<id>` - how a person stands at the start of the beat
| key | values | notes |
|---|---|---|
| `spot` | `center`, `left`, `right`, `back`, `back_left`, `back_right`, `front_left`, `front_right`, `far`, `far_left`, `far_right`, a place spot (`spots`), an item anchor (`gate`, `table`, `hut_door` ...) or `[x, y]` | where the feet are. Two people talking: `left` + `right`. A person at a thing: the thing's id (they stand in front of it). **Behind** a desk, table, counter or market stall: `"<id>_behind"` (an officer at his desk, a seller at her stall). **Sitting** on a chair, bench or throne: `"<id>_sit"` + pose `sit_chair`. **Never** a spot inside a thing, and never two people (or a person and an animal) on one spot: see [10-mistakes](10-mistakes.md). |
| `nudge` | `[dx, dy]` metres | small shift from the spot |
| `view` | `front`, `34`, `side`, `back` | which drawing. `34` (three-quarter) is the natural acting view; `back` = walking away; `side` = profile. |
| `dir` | `1` (faces right) / `-1` (faces left) | |
| `facing` | another cast id | turns this person toward that one (sets `dir`, and `view: 34` if it was `front`) |
| `pose` | `catalog/ACTING.md` | `stand`, `point_out`, `point_up`, `hands_hips`, `hold_out`, `hold_up`, `reach_up`, `shrug`, `cheer`, `clap`, `write`, `lean_in`, `bend_down`, `crouch`, `kneel`, `sit`, `sit_chair`, `push`, `hand_mouth`, `flinch`, `knock`, `heave`, `lie_flat` ... and **animated motions** `m:<action>` - `m:hammer`, `m:cheer`, `m:walk`, `m:run`, `m:eat`, `m:drink`, `m:write`, `m:phone`, `m:dig`, `m:ladder`, `m:horse` (rides a horse), `m:bike`, `m:drive` (a car), `m:fish`, `m:sword`, `m:revolver`, `m:handshake`, `m:fall`, `m:jump`, `m:sneak`, `m:laugh`, `m:facepalm` ... 61 actions (`catalog/ACTING.md`, pictures `catalog/pictures/motions_*.jpg`). The compiler picks style A/B/C from the face and switches to the view the motion is drawn in; the motion brings its own things (the bike, the ladder, the horse). **Animals** (`look.animal`) use `stand`, `run`, `eat`, `lie`, `sit`, `fly`. |
| `face` | `catalog/ACTING.md` | memes (`smug`, `jawdrop`, `terrified`, `rage`, `money`, `sus`, `cool`, `deadInside`, `delight` ...) and kit faces `k:happy`, `k:sad`, `k:angry`, `k:surprised`, `k:nervous`, `k:think`, `k:smirk`, `k:laugh`, `k:scared`, `k:proud` ... |
| `prop` + `hand` | a held object: `box`, `bag`, `lantern`, `torch`, `scroll`, `sign`, `sword`, `spear`, `shield`, `staff`, `pole`, `hammer`, `shovel`, `broom`, `bucket`, `pointer`, `handles`; hand `R` or `L` | drawn in the hand |

### `acts[]` - on a word inside the beat
`{"on": "<words inside this beat>", "who": "<cast id on stage>", ...}` with any of: `pose`, `face`, `view`, `dir`, `prop`,
`hand`, `to` (walk to a spot: `"to": "left"`, `"walk": true`, `"seconds": 0.8`; `"walk": "A"` / `"B"` / `"C"` = an animated walk, or `"m:run/A"`, `"m:sneak/B"`), `exit: true` (leaves the picture),
`say: "<words>"` (lip-sync this person on those words - for quoted lines).
**Face changes are the strongest acting tool**: put one on every emotional word (afraid, laugh, angry, surprised, proud).

### `extras[]` - a crowd from one look (soldiers, villagers, an army)
`{"like": "<cast id>", "n": 18, "area": "back", "pose": "m:cheer", "face": "k:excited"}`
| key | values | notes |
|---|---|---|
| `like` | a cast id described by a look object | the crowd copies that look; each extra gets another body form, a slightly lighter/darker costume, most without a beard. Or `"look": {...}` for a look of its own. |
| `n` | 1-40 | how many (18 behind three heroes is a good army; 6 is a work gang) |
| `area` | `back` (behind the stage), `left`, `right`, `wide`, or `[x0, y0, x1, y1]` metres | they stand in shifted rows inside it, never on one spot |
| `pose` | any pose or motion | a motion (`m:cheer`, `m:hammer`, `m:march`) starts at another moment for each extra, so they do not move like clones |
| `face`, `view`, `dir` (`1`, `-1`, `"mix"`), `facing` (a cast id) | | as for `cast` |

Extras are not "the people the clause is about": the 5-people warning does not count them and shots never aim at them. The
same `like` reuses the same extras in every beat (fewer drawings). Far away crowds (another river bank, a hill) are cheaper as
the place item `troops` (small cut-out people, `catalog/PLACES.md`).

### `things[]` - a thing of the place moves or changes ON A WORD
`{"id": "<item id>", "on": "<words inside this beat>", ...}`. The item needs an `"id"` in `_film.json` places. Keys:
| key | what |
|---|---|
| `to` | `[x, y]` (metres, like an item's `at`) or a stage spot: it travels there (a boat sails in, a cart rolls, a tank advances) |
| `seconds` | how long the move takes (default 1). It may run past the end of the beat: start the fleet in beat 2, crash in beat 3. |
| `ease` | `linear` (steady: ships, marching columns), `out` (stops hard: a crash), `in` (speeds up), `smooth` (default) |
| `turn` | new heading in degrees (like `rot`) |
| `roll`, `pitch` | tilt in degrees (a boat stuck on stakes: `roll` 14, `pitch` -6; a sinking ship: more) |
| `sink`, `rise` | metres down / up (a ship sinks, stakes come out of the water as the tide falls) |
| `fire`, `smoke`, `splash` | `true`: flames + smoke start on the thing, or water is thrown up (a splash sound is added) |
| `hide`, `show` | `true`: the thing disappears / appears on the word |
| `offset` | seconds after the word (`-0.2` = just before) |

Several entries may name the same thing (sail in, then crash, then sink). Boats (`boat`, `junk`, `war_boat`) row their oars while they move.

### `shots[]` - the camera
`{"on": "<word>", "frame": "W", "of": "<cast id | [ids] | thing id | place>", "move": "push_in", "side": "left", "height": 0.3, "lens": 35}`

**frame** (`catalog/CAMERA.md` has pictures):
| frame | for | of |
|---|---|---|
| `W` whole body, knee-high camera | action: walking, giving, fighting - the default | a person or a list of people |
| `M` medium | two people, a gesture, a conversation | person(s) |
| `C` close | the face on a feeling, a reaction, a quoted line | one person |
| `L` low hero angle | power, threat, a towering guard, a brave act | person(s) |
| `H` high angle down on a person | small, trapped, defeated, alone | person(s) |
| `O` object insert | the named THING: a letter, a map, a board, money, a key | a thing id |
| `P` place | establishing a place, or a big thing (a ship, a gate, a tower) | `place` or a thing id |
| `A` aerial | the whole place from above: a camp, a city, a battlefield | `place` or a thing id |
| `B` battle view | a high three-quarter view over a big scene: a river battle, a fleet, an army, a village. Nothing hides behind anything. Default side: far left / far right | `place`, a thing id (best: the thing at the centre of the action) or people |

**move** - how the camera arrives at the frame (it lands on the shot's `on` word, or ~half-way through the beat):
`none` (default: a cut, or a glide from the previous shot), `push_in` (closer: attention), `pull_out` (reveal),
`crane_down` (arrive in a place from above), `crane_up` (rise: hope, scale), `orbit_left` / `orbit_right` (circle the
subject: a decision, inspection), `track_left` / `track_right` (slide sideways along a row), `fly_in` (a long flight from
far and high: the opening), `tilt_down` / `tilt_up` (from the sky to the person / from the boots to the face),
`whip` (a very fast move to the next shot: surprise).

**side**: `auto` (default, alternates), `front`, `left`, `right`, `far_left`, `far_right` - where the camera stands
relative to the subject. Use it to vary repeated subjects and to put a foreground thing in or out of frame.
`height` lifts (+) or lowers (-) the camera in metres; `lens` (mm) overrides the lens (24 wide ... 50 long).

The compiler keeps the view clear: if a thing of the place stands between the camera and the subject, it swings the
camera round or moves in; if no clear angle exists it warns you. It also checks every person's FACE: a desk, a counter or a
chair in front of a face lifts the camera a little; if that is not enough you get a warning. Set dressing (`scatter`, far
layers) hides by itself on the frames where it would cover the lens. Shots must land in the order they are written (a later
shot's `on` must come after the earlier one's); the compiler warns and fixes the order.

## 2. How to choose the shots (the reference channel's grammar)
1. **New place or new chapter** -> `P` or `A` with `crane_down` / `fly_in` (1 beat), then go in.
2. **The doer does the verb** -> `W` (or `L` if the doer is strong/threatening), on the doer.
3. **The thing the narration names** -> `O` on that thing, landing on its word (`"on": "bản đồ"`).
4. **A feeling, a reaction, a punchline, a quoted line** -> `C` on the face, with a face change on the word.
5. **Two people / a relationship** -> `M` of both (`"of": ["a", "b"]`), people `facing` each other.
6. **Numbers and scale** ("hàng nghìn", "hàng trăm km") -> `A`/`P` of a crowd or a long fence/road, or `H` on a small figure.
7. **Inside one beat** you can use 2 shots: a `W`/`M` then an `O` on the noun; or a `P` then a `C` on the reaction.
8. **Vary**: never the same place + frame + subject twice in a row; alternate sides; ~half the beats have a `move`.
9. **Close the loop**: the last beat answers the first (the same place in new light, the same object, a callback).

Target mix over a video: W+L 30-40 %, M 15-25 %, C 15-25 %, O 10-15 %, P+A 10-20 %.

## 3. Patterns (copy and adapt)

**Establish a place**
```json
{"at": "Năm 1941,", "idea": "aerial of the snowy POW camp at dawn, searchlights still on", "place": "camp", "light": "dawn", "cast": {},
 "shots": [{"frame": "A", "of": "place", "move": "crane_down"}]}
```
**A person does the verb, the thing on its word**
```json
{"at": "người lính gác mở gói quà", "idea": "the guard opens the parcel at the gate table", "place": "gate_yard",
 "cast": {"guard": {"spot": "table", "view": "34", "dir": 1, "pose": "bend_down", "face": "sus"}},
 "shots": [{"frame": "W", "of": "guard", "side": "left"}, {"on": "gói quà", "frame": "O", "of": "parcel", "move": "push_in"}]}
```
**Reaction close-up with a face change on the word**
```json
{"at": "Anh ta không tin vào mắt mình.", "idea": "the POW stares, jaw drops", "place": "hut",
 "cast": {"pow1": {"spot": "center", "view": "front", "pose": "stand", "face": "k:surprised"}},
 "acts": [{"on": "không tin", "who": "pow1", "face": "jawdrop", "pose": "hand_mouth"}],
 "shots": [{"frame": "C", "of": "pow1", "move": "push_in"}]}
```
**Two people, one gives, one takes**
```json
{"at": "Hội Chữ thập đỏ gửi quà", "idea": "a Red Cross worker hands a parcel to the commandant", "place": "gate_yard",
 "cast": {"worker": {"spot": "left", "facing": "boss", "pose": "hold_out", "prop": "box", "hand": "R", "face": "k:happy"},
          "boss": {"spot": "right", "facing": "worker", "pose": "hands_hips", "face": "smug"}},
 "acts": [{"on": "gửi quà", "who": "boss", "pose": "hold_out", "prop": "box", "hand": "L"}],
 "shots": [{"frame": "M", "of": ["worker", "boss"], "side": "right"}]}
```
**Walk / movement**
```json
{"at": "họ lặng lẽ bò qua hàng rào", "idea": "three POWs crawl under the wire at night", "place": "fence_night", "light": "snow_night",
 "cast": {"pow1": {"spot": "front_left", "pose": "crouch", "face": "k:scared", "view": "side", "dir": 1}},
 "acts": [{"on": "bò qua", "who": "pow1", "to": "right", "walk": true, "seconds": 2.0}],
 "shots": [{"frame": "W", "of": "pow1", "move": "track_right", "height": -0.2}]}
```
**A map moment (a journey, a front line, where it happened)** - the place has a `journey_map` item (`playbook/03-preproduction.md` §4); its route draws during THIS beat:
```json
{"at": "Năm 938, quân Nam Hán", "idea": "the enemy fleet sails from Guangzhou to the Bach Dang river", "place": "bando", "cast": {},
 "shots": [{"frame": "A", "of": "map", "move": "crane_down"}]}
```
**Animals and riders**: a buffalo grazing `"trau": {"spot": "right", "pose": "eat"}` (a person next to it stands on `left`, never on the same spot); a messenger on horseback `"pose": "m:horse"`; a war elephant `"look": {"animal": "elephant", "war": true}`.

**At a desk, a counter, a stall; sitting** - behind the thing with `_behind`, on a seat with `_sit` (pictures in [10-mistakes](10-mistakes.md)):
```json
{"at": "Viên sĩ quan ngồi sau bàn giấy", "idea": "the officer sits behind his desk and looks up", "place": "office",
 "cast": {"officer": {"spot": "desk_behind", "pose": "sit_chair", "face": "k:think"},
          "clerk": {"spot": "ghe_sit", "pose": "sit_chair", "face": "k:nervous", "view": "34", "facing": "officer"}},
 "shots": [{"frame": "M", "of": "officer", "side": "front"}]}
```
**A crowd behind the heroes** (extras):
```json
{"at": "Quân ta từ hai bờ đổ ra,", "idea": "the army pours out and cheers", "place": "song",
 "cast": {"linh1": {"spot": "left", "pose": "m:cheer", "face": "k:excited"}, "ngoquyen": {"spot": "back", "pose": "hands_hips", "face": "k:proud"}},
 "extras": [{"like": "linh1", "n": 18, "area": "back", "pose": "m:cheer", "face": "k:excited"}],
 "shots": [{"frame": "W", "of": ["linh1", "ngoquyen"], "move": "pull_out"}]}
```
**Things that move on the words: a fleet sails in and crashes** (place items `junk` with ids `j1`, `j2` far up the river, stakes `coc`):
```json
{"at": "Thuyền giặc tràn vào,", "idea": "the junks pour in and run onto the stakes; the tide falls and they stick, tilting", "place": "song", "cast": {}, "kick": "mắc kẹt",
 "things": [{"id": "j1", "on": "tràn vào", "to": [6.6, 22.6], "seconds": 1.2, "ease": "linear"},
            {"id": "j1", "on": "mắc kẹt", "roll": 14, "pitch": -6, "sink": 0.2, "seconds": 0.35, "ease": "out", "splash": true},
            {"id": "coc", "on": "nước rút", "rise": 0.55}, {"id": "j1", "on": "nước rút", "roll": 22, "sink": 0.45}],
 "shots": [{"frame": "B", "of": "coc", "side": "far_left"}, {"on": "mắc kẹt", "frame": "B", "of": "coc", "side": "left", "move": "push_in"}]}
```
The whole river battle is `projects/demo-bach-dang/cards` (copy: `catalog/examples/bach-dang`).

**Power / threat**: `{"frame": "L", "of": "commandant", "move": "crane_up"}` with face `rage` or `smug`.
**Defeat / small**: `{"frame": "H", "of": "pow1"}` with face `deadInside`, pose `crouch`.

## 4. Checklist before compiling
- [ ] every clause of the transcript has a beat; the first beat starts on the first word
- [ ] every beat has an `idea` with a doer, an action and a thing
- [ ] every named thing is visible on its word (item in the place, held prop, or an `O` shot)
- [ ] faces change on the emotional words
- [ ] no two beats in a row with the same place + frame + subject
- [ ] places come back as the story returns to them; the same people play the same roles
- [ ] nobody stands inside a desk, table, counter, stall, chair or vehicle (`<id>_behind`, `<id>_sit`, or the thing's id = in front)
- [ ] nobody shares a spot with another person or an animal (people 0.6 m apart, a person and a buffalo/horse 1.6 m)
- [ ] a scale moment (an army, a fleet, a market) has `extras` or `troops`, not 10 named people
- [ ] the list of [10-mistakes](10-mistakes.md) is read once per video
Then compile: `05-compile.md`.
