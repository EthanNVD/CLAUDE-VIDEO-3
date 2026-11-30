# SOUNDS - the soundtrack, made the RicksClips way

Everything is original and synthesized in code by the RicksClips sound kit (`engine/templates/audio`: `dsp.py`,
`instruments.py`, `sfx_gen.py`) through `tools/sound.py`. Reference: Rick's measured shorts make 8-24 SFX per minute
(about 15), 62 % whooshes, 29 % dings, 9 % pops; music is one original melody ~10 LU under the voice.

## Automatic (you write nothing)
| what happens in the film | sound |
|---|---|
| the camera flies (any travel between stations) | `whoosh` (short), `whoosh_long` (flights over 1.6 s), `whoosh_fast` (fast moves) |
| a cut to another place without a flight | `swish` |
| an object insert (`O` shot) lands | `ding` |
| a face changes inside a beat | `pop` |
| a pose changes inside a beat | `hold_out`/`hold_up`/`reach_up` -> `grab`, `knock` -> `knock`, `push` -> `thud`, `flinch` -> `oof`, `cheer` -> `cheer`, `clap` -> `applause`, `write` -> `pen`, `bend_down`/`kneel`/`crouch` -> `rustle`, `sit` -> `creak`, `point_*`/`shrug`/`hands_hips` -> `swish`, `hand_mouth` -> `gasp`, `lie_*` -> `thud` |
| someone walks (`"to": ..., "walk": true`) | `steps` / `steps_snow` (snow ground) / `steps_wood` (indoor) |
| an `fx` | glint/coin/shine -> `ding`, glow -> `chime`, stamp -> `stamp`, knock -> `knock`, hit/kick -> `impact`, clank/spark -> `clink`, smoke/steam -> `whoosh_fast`, dust -> `thud`, paper/letter -> `paper`, sweat/drop/ink -> `drop`, scream -> `whoa`, ring/sound -> `bell` |
| a `kick` word | `impact` |
Sounds closer than 0.25 s to a more important one are dropped; far shots (W/P) play contact sounds 4 dB softer and duller.

## Card sounds: `"sfx": [{"on": "<word>", "name": "<sound>", "seconds": 2.0, "gain": 3}]`
| family | names |
|---|---|
| air / motion | `whoosh`, `whoosh_long`, `whoosh_fast`, `swish` |
| accents | `ding`, `chime` (rising bells: an idea, a discovery), `bell`, `triangle`, `pop`, `boing` (comic), `stab` (brass chord: a shock), `cymbal`, `timpani`, `drumroll` (`seconds`) |
| hits | `thud`, `impact`, `crack` (wood breaks), `hammer`, `stamp`, `knock`, `clink`, `chain` (`seconds`), `creak`, `door` |
| war | `gunshot`, `boom` (far), `explosion` (near, with debris), `march` (a column of boots, `seconds`), `engine` (truck/tank, `seconds`), `plane`, `train` |
| water | `splash`, `drop`, `water` (`seconds`) |
| paper / hands | `paper`, `pen` (`seconds`), `rustle`, `grab` |
| feet | `steps`, `steps_snow`, `steps_wood`, `run` (`seconds`) |
| voices (no words) | `oof`, `whoa`, `gasp`, `cheer` (a crowd hurrah), `crowd` (murmur, `seconds`), `applause` |
| time | `clock` (`seconds`), `flag` (flapping, `seconds`) |
`gain` = dB up or down from the sound's standard level.

## Ambience beds (per place; chosen automatically, or `"ambience": "<bed>"` in the place)
`wind`, `cold_wind` (snow), `birds` (day outdoors, the default), `night` (insects), `rain`, `sea`, `river`, `jungle`,
`battle` (distant rumble and booms), `crowd`, `room` (indoor tone), `fire` (stove/fireplace/campfire), `office` (room + clock), `none`.

## Music: one original melody per film
`cards/_film.json`: `"music": {"mood": "comic", "tempo": 116, "gain": 0}` or `"music": false`.
| mood | sound | use for |
|---|---|---|
| `comic` (default) | Bb major, glockenspiel lead, plucked bass/after-beats, brushes | light true stories, clever tricks, the reference channel |
| `march` | Bb major 120, fife lead | soldiers, parades, camps with a funny twist |
| `heroic` | D major, horn lead | courage, victories, escapes |
| `warm` | F major 84, music box, no drums | family, home, memory |
| `tense` | D minor 92, plucked lead | danger, spies, a plan going wrong |
| `sad` | A minor 72, vibraphone | loss, defeat |
| `mystery` | E minor 80, vibraphone | secrets, investigations |

Sections follow the beats. Default: the first beat = `hook` (theme in full), the last = `payoff` (theme back in full with a
button at the very end), all others `story` (accompaniment, a short theme fragment every 4 bars). Mark a beat with
`"music": "<section>"` to change it: `low` (the low point: minor key, music box, no drums), `build` (timpani + drum roll
rising into the next beat), `silence` (no music: the shock, the fall), `hit` (a brass stab + cymbal on the cut), `hook`, `payoff`.
