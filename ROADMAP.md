# ROADMAP - known limits and next work

## Known limits (work around them, do not fight them)
- **Engine plan gates** (`engine_gates` in the compile output) are tuned on Rick's long-flight, few-cut shorts. Our style cuts
  every 3-5 s, so `cuts per 10 s`, `camera speed` and `mood changes per minute` FAIL by design. Use the review sheets.
- **No animals** in the kit yet (horse, buffalo, dog). Show their effect, or add a maker (`playbook/09-extending.md`).
- **Cuts only between beats** (no dissolves); inside a beat the camera glides between its shots.
- **People are flat cards** that turn to the camera (by design of the style); `view` picks front / 3/4 / side / back drawings.
- **Lip-sync** only on `acts[].say` words; otherwise mouths stay still while the narrator talks (as in the reference style).
- **Held props** are the 17 drawn objects (`box`, `lantern`, `scroll`, `sword` ...); a held board game is shown as `box`.
- **Catalog item pictures**: far items in `items_*.jpg` stand past the ground disc (pale floor); cosmetic only.

## Next
- [ ] Blind test: rebuild "Một bàn cờ đánh lừa cả trại tù" from the user's voice/SRT with a fresh agent, compare with the reference reel.
- [ ] Animals and a crowd helper (N people in a row from one look).
- [ ] Optional dissolve between beats of the same place (`"cut": false`).
- [ ] More place recipes as stories need them (Vietnamese palace, Đông Dương street, naval battle).
