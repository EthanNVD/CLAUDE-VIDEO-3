# 09 - When the kit lacks something

## A thing (prop, building, vehicle) is missing
1. First compose it from existing items: a "market" = `market_stall` x3 + `crate` + `sacks` + `basket`; a "harbour" =
   `bridge` (as a pier) + `boat` + `ship` + `barrel`; a "prison cell" = indoor room `walls: "stone"` + `bed` + `barrel` + `candle`... The
   recipes in `catalog/PLACES.md` show more.
2. If it truly does not exist (a specific machine, an animal, a monument): add a maker to `kit/story_kit.js` inside
   `MAKERS`, following the existing ones:
   ```js
   anvil(H, p) {                                  // one comment line: what it is
     H.box('anvil_body', 'metal', 0.6, 0.3, 0.3, [0, 0, 0.5], p.color || '#3a3a3a');
     H.box('anvil_foot', 'metal', 0.4, 0.3, 0.5, [0, 0, 0], '#2a2a2a');
     H.anchor(p.name, [0, -0.6, 0.6]);            // where the camera/actor relates to it
   },
   ```
   Helpers: `H.box(name, role, w, d, h, [x, y, z], colour, {tex, rot..})`, `H.cyl(name, role, r, h, [x,y,z], colour, {axis: 'x'|'y', r2, seg})`,
   `H.cone(...)`, `H.ball(name, role, r, [x,y,z], colour, {sz: [sx, sy, sz]})`, `H.gable(...)` (a roof),
   `H.text(name, text, w, h, [x,y,z], {bg, fg})`, `H.plane(...)`, `H.anchor(name, [x,y,z])`. Units: metres; z up; the
   item's own origin is at its base centre. Roles: ground, wood, metal, cloth, glass, stone, brick, plaster, roof, water,
   foliage, lamp, paper. Textures: `tex: 'planks'|'logs'|'bricks'|'stone'|'tiles'|'thatch'|'bamboo'|'plaster'|'paper'`.
3. Add the kind and its options to `catalog/PLACES.md`, run `python tools/make.py catalog` (rebuilds the pictures), and log
   it in `CHANGELOG.md`.

## A costume is missing
Pick the closest outfit and recolour it (`colors`), add a hat/helmet/hair and a signature detail. 509 outfits cover most
eras; check the groups in `catalog/CAST.md` before deciding it is missing.

## A face or pose is missing
Use the closest face (144) and pose (58). Faces carry most of the acting; a pose that is not exact is fine when the face,
the prop and the camera tell the action.

## Animals, crowds
- Animals are not in the kit yet: show their effect (a cart, a stable, tracks, a sound) or add a simple maker.
- A crowd = 3-5 cast members with the same outfit and different colours/faces, plus `back`/`far` spots.
