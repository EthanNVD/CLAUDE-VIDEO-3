# 10 - Mistakes that ruin a picture, and the rules that prevent them

Read this page once per video, and again whenever a review sheet looks wrong.

**Why these mistakes happen.** Every person (and animal) is a FLAT CARD standing upright in a 3D place. The card always
turns to face the camera. Anything 3D at the card's spot, or between the lens and the card, cuts through the drawing:
- a desk slices the body;
- a counter slices the face;
- a chair back covers the chest;
- two cards on one spot become one blob.

The compiler catches each case below and prints what to change. Never ignore those messages: an ERROR stops the video, a
WARNING means the picture is wrong.

## The rules (never break them)

1. **Nobody stands INSIDE a thing.** This means: desk, table, counter, market stall, chair, bench, bed, crate, barrel, cart,
   well, haystack, a vehicle, a building.
   - In front of a thing: `"spot": "<id>"`.
   - Behind a desk, table, counter or stall: `"spot": "<id>_behind"`.
   - On a chair, bench or throne: `"spot": "<id>_sit"`.
   - Never `<id>_top` for a person: `_top` is where small things lie on the table.
2. **Sitting on a chair.**
   - The person: `"spot": "<chair>_sit"` with `"pose": "sit_chair"`.
   - The chair: `"rot": 0`. That turns its back away from the camera; the camera looks at the front of the chair.
   - At a desk you may skip the chair: `"spot": "<desk>_behind"` + `"pose": "sit_chair"`. The desk hides the legs.
3. **No thing between the lens and a face.**
   - A desk or counter in front of a person is fine when the face is clearly above it.
   - Frame such people `M` (waist up), from the `front` or `left`/`right`.
   - Never `L` (low hero angle) for a person behind furniture: the low camera puts the counter edge across the chin.
4. **One card, one spot.** Two people stand at least 0.6 m apart. A person and a buffalo, horse or ox stand at least
   1.6 m apart; an elephant needs 2.3 m.
   - Riding: use the motion `"pose": "m:horse"`. It brings its own horse.
   - Walking: never walk a person `"to"` the spot where someone else stands.
5. **More than 5 named people = a crowd.**
   - Behind the heroes: `extras` (`playbook/04-beats.md`).
   - On a far bank or a hill: the item `troops`.
   - Never 10 named cast members on one stage.
6. **Furniture belongs to the edges of the stage.** The acting area is x -2..2, y 0..3. That is where the stage spots
   `center`, `left`, `right`, `back` are.
   - Put a desk or a table there only when someone uses it.
   - Then place the people with `_behind` or `_sit`, never with `center` / `left` / `right` on top of it.
7. **Shots land in the order they are written.** A later shot's `"on"` word must come after the earlier one's.
8. **A wide view of a busy place aims at a big thing**, not at `"place"`.
   - `B` or `P` of the river stakes, of the rice field, of the gate.
   - Use this when the compiler says "the camera looks through ...".
   - `"place"` aims at the middle of the 4 biggest things, which may stand behind a tree.
9. **Maps.**
   - A sea route that would cross land gets hidden way-points: names starting with `~`, as dicts
     `{"name": "~1", "lon": 110.4, "lat": 20.15}`.
   - Set `"era"` (or `"year"`) to draw the real coasts, borders and rivers of that time.
   - Name only places the viewer must read.
10. **Things that move** are named by `"id"`, and their moves are written in the beat's `things` (on the words).
    - Never hide a moving thing with `"when"`: it would vanish in that light.
    - Never write seconds by hand in `_film.json`.
11. **Set dressing (`scatter`, `far`) never stands in the acting area.** The kit keeps the stage clear by itself; never set
    `"keep_stage": false` near people. Trees that would cover the lens hide themselves.

## The four classic mistakes, with pictures

### 1. A person inside a desk, a table or a counter

![desk](img/mistake_1_desk.jpg)

- **What you see:** the desk top cuts across the body (or across the face when the desk is tall or the camera is low).
- **Why:** the person's spot is inside the desk, for example `"spot": [0, 2.6]` when the desk is at `[0, 2.6]`, or
  `"spot": "desk_top"`.
- **Compiler:** ERROR `'officer' stands INSIDE 'desk' (desk) ...`. The message prints the exact `[x, y]` in front and
  behind.
- **Fix:** `"spot": "desk_behind"` (behind it, seen over it) or `"spot": "desk"` (in front of it).

### 2. A chair in front of the person who sits on it

![chair](img/mistake_2_chair.jpg)

- **What you see:** the back of the chair covers the chest. The person seems to sit inside a box.
- **Why:**
  - the chair is turned with its back toward the camera (`"rot": 180`); or
  - the person sits behind the chair; or
  - the person sits at the chair's centre while the camera looks from behind.
- **Compiler:** WARNING `the back of 'ghe_sai' is between the camera and 'clerk' ...`.
- **Fix:** `"rot": 0` on the chair, `"spot": "<chair>_sit"`, `"pose": "sit_chair"`. To film from behind, turn the chair
  instead.

### 3. A counter or a market stall across the face

![stall](img/mistake_3_stall.jpg)

- **What you see:** the counter edge cuts the face at the chin or the mouth.
- **Why:** either cause below.
  - The seller stands inside the stall (`"spot": "stall"` is IN FRONT, `[0, 2.0]` at the stall's own `at` is INSIDE).
  - A low camera (`W`, `L`) looks at a person standing just behind it.
- **Compiler:**
  - ERROR `stands INSIDE`.
  - WARNING `'stall' stands between the camera and seller's face` (the camera is lifted first when a lift is enough).
- **Fix:** `"spot": "stall_behind"` and a `M` shot from the front. If goods on the counter still cover the chin, add
  `"height": 0.3` to the shot.

### 4. Two cards on one spot

![overlap](img/mistake_4_overlap.jpg)

- **What you see:** the farmer merges into the buffalo; two people melt into one shape.
- **Why:** both have the same `spot` (`center`), or someone walks `"to"` the other's spot.
- **Compiler:** WARNING `'farmer' and 'trau' stand on the same spot ...` or `'nongdan' walks to where 'trau' stands`.
- **Fix:** different spots: `left` and `right`, or `[-1.3, 1.0]` and `[1.2, 1.4]`. Turn them toward each other with
  `facing` or `dir`.

## Other mistakes the tools catch (no picture needed)

| message | what is wrong | what to do |
|---|---|---|
| `the camera looks through X and no clear angle was found` | a big thing stands between the lens and the subject from every side tried | aim at another thing, use `side`, or move X in `_film.json` |
| `the 'push_in' move would start behind a thing ... it was dropped` | the move's start is behind a wall or a tree | another `move` or `side` |
| `lands at ... not after the shot before it` | two shots in the wrong order | change the `"on"` words |
| `N people on stage: more than 5` | too many named people | keep the clause's people, make the rest `extras` |
| `same place, framing, subject and move as the beat before` | the picture does not change | change frame, side or move |
| `map place 'X' is not in the gazetteer` | unknown place name | add it to `_film.json` `"gazetteer"` or give `{"name", "lon", "lat"}` |
| `region 'X' is not on the <year> map inside this view` | the country name is spelled as on the era map | copy a name from the list the message prints |

## Before the review sheets: three questions per beat

- **Faces:** is every face completely visible? Nothing crosses it: no desk, no counter, no chair, no tree, no other person.
- **Feet:** do all feet stand on the ground, outside every thing? Seated people sit on a seat or behind a desk.
- **Crowd:** does a big moment (an army, a market, a fleet) look big? It needs `extras`, `troops`, a `scatter` of things,
  and a `B` or `P` shot.

If one answer is no, fix that beat's card and check it again: `review --beats N`.

---

## Tóm tắt (tiếng Việt)

Nhân vật là **tấm bìa phẳng** đứng trong cảnh 3D. Mọi đồ vật trùng chỗ đứng hoặc chắn giữa ống kính và mặt sẽ **cắt ngang**
tấm bìa: bàn cắt bụng, quầy cắt cằm, lưng ghế che ngực, hai người cùng chỗ thành một cục.

**Không bao giờ:**
- đặt người vào trong bàn, quầy, ghế hay xe;
- để lưng ghế quay về máy quay;
- dùng góc thấp `L` cho người đứng sau bàn;
- cho hai người, hoặc người với trâu, đứng cùng chỗ;
- dựng hơn 5 nhân vật có tên. Đông người thì dùng `extras` hoặc `troops`.

**Luôn dùng:**
- `<id>_behind`: đứng sau bàn, quầy, sạp;
- `<id>_sit` + `sit_chair`: ngồi ghế;
- tên món: đứng trước món đó;
- khung `M` cho người sau bàn.

Compiler báo **ERROR** khi người đứng trong đồ vật, kèm tọa độ sửa. Nó báo **WARNING** khi lưng ghế che người, đồ vật chắn
mặt hoặc hai người trùng chỗ.
