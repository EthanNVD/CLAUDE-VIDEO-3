# CAMERA - framings, moves, sides (beat `shots[]`)

`{"on": "<word>", "frame": "W", "of": "<who/what>", "move": "push_in", "side": "left", "height": 0.3, "lens": 35}`
Examples of the framings in a finished film: `catalog/examples/sheet_*.jpg` (the cards that made them: `catalog/examples/01.json`, `_film.json`).

## Framings
| frame | picture | use it for | `of` |
|---|---|---|---|
| `W` | whole body, camera at knee height, slightly looking up | the action itself: walking, giving, opening, fighting. The default. | a person / [people] |
| `M` | knees or waist up | two people together, a gesture, a conversation | person(s) |
| `C` | head and chest, big head (wide lens close) | a feeling, a reaction, a quoted line, the punchline | one person |
| `L` | low hero angle from near the ground | power, threat, a towering guard, courage | person(s) |
| `H` | high angle looking down | small, alone, trapped, defeated | person(s) |
| `O` | object insert (longer lens) | the named THING: letter, map, board game, money, key, parcel | a thing id |
| `P` | wide establishing, eye level | a place, or a big thing (gate, ship, tower) | `place` or a thing id |
| `A` | aerial, high above looking down | the whole place: the camp, the city, the battlefield | `place` or a thing id |
| `B` | battle view: high three-quarter view (5-12 m up, from far left / far right) | a big scene where things would hide each other at eye level: a river battle, a fleet, an army, a village from above | `place`, a thing id (best: the thing at the centre of the action), or people |

Lenses are automatic (24 mm vertical people shots, 35 mm horizontal, 35-40 mm inserts). The compiler swings the camera
round things that would block the view.

## Moves (how the camera ARRIVES at the framing, landing on the shot's `on` word)
| move | feels like | typical use |
|---|---|---|
| `none` | a cut, or a smooth glide from the previous shot of the beat | most second shots |
| `push_in` | attention, realisation, tension | a face before a reaction, an object before its secret |
| `pull_out` | reveal, context | from a face to the whole situation; from a detail to the place |
| `crane_down` | arriving, opening a chapter | `P`/`A` of a new place |
| `crane_up` | hope, scale, rising power | a hero standing up, a tower |
| `orbit_left`, `orbit_right` | inspection, a decision, a dramatic pause | a person thinking; two people facing |
| `track_left`, `track_right` | following, passing along a row | a line of prisoners, a fence, marching |
| `fly_in` | the big opening flight | first beat of the video |
| `tilt_down` / `tilt_up` | from the sky/sign to the person / from the boots to the face | a sign then the reader; a guard's boots then his face |
| `whip` | surprise, comic snap | a sudden cut-away to the reaction |

About half of the beats should have a move; the others rely on the cut and the gentle drift the engine always adds.

## Sides
`auto` (alternates a little left/right), `front`, `left`, `right` (about 28 degrees), `far_left`, `far_right` (about 55).
`height`: metres up (+) or down (-) for the camera. `lens`: force a lens (24 wide - 50 long).

## Special cases
- **A map** (`of` = a `journey_map` item, frame `A`, `O` or `P`): the camera looks straight down (north up) or straight at a wall map,
  sized so the map fills the frame. Add `"move": "crane_down"` to come down onto it.
- **People behind furniture**: the compiler checks every person's face; a desk, counter or chair in front of a face lifts the
  camera a little, else warns. Frame people behind a desk `M`, never `L` (`playbook/10-mistakes.md`).
- **Set dressing** (`scatter`, `far`) never blocks the lens: it hides on the frames where it would.
- **Shots land in order**: a later shot's `on` word comes after the earlier one's (else the compiler warns and fixes it).
- **Transitions** are beat fields, not shots: `"transition": "dip" | "iris" | "wipe" | "flash" | "steam" | "wheel"` draws over the
  cut into that beat (`playbook/04-beats.md`).
