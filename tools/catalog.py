#!/usr/bin/env python3
"""catalog.py - the picture catalog: every face, pose, outfit, hat, helmet, hair style and place item, rendered with its
name under it. Run through `python tools/make.py catalog` (after tools/build_vocab.mjs).

    python tools/catalog.py [--renderer auto|gpu|cpu] [--only faces,poses,outfits,headwear,items]

Writes catalog/pictures/*.jpg and catalog/CAST.md, catalog/ACTING.md (lists + picture links). PLACES.md and CAMERA.md
are written by hand. Build folder: catalog/_build (git-ignored).
"""
import json
import math
import re
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent
sys.path.insert(0, str(TOOLS))
from make import gallery_film, bake, render_frames, sheet, STUDIO          # noqa: E402
from compile import Camera, run_anchors, Problems                          # noqa: E402

V = json.loads((ROOT / "catalog" / "vocab.json").read_text(encoding="utf-8"))
BUILD = ROOT / "catalog" / "_build"
PICS = ROOT / "catalog" / "pictures"
CAM = Camera("vertical")
SCALE = 0.25


def renderer(arg):
    return "gpu" if arg in ("auto", "gpu") else "cpu"


def run_gallery(name, places, cast, shots, labels, per_sheet, cols, title, rend):
    fj, frames, probs = gallery_film(BUILD / name, places, cast, shots)
    if probs.errors:
        print(name, "cast errors:", probs.errors[:5])
    err = bake(fj)
    if err:
        print(name, "bake failed:", err[-800:])
        return []
    rr = render_frames(fj, frames, BUILD / name / "stills", rend, SCALE, workers=2 if rend == "gpu" else 3, label=name)
    if rr.get("error"):
        print(name, rr["error"], rr.get("log", "")[-600:])
    cells = [(BUILD / name / "stills" / f"f_{f:05d}.png", lab) for f, lab in zip(frames, labels)]
    out = []
    for k in range(0, len(cells), per_sheet):
        n = k // per_sheet + 1
        out.append(sheet(cells[k:k + per_sheet], cols, PICS / f"{name}_{n}.jpg", 200, f"{title} ({n})"))
    print(name, len(cells), "pictures ->", len(out), "sheets")
    return out


def person_cam(h=1.7, framing="M"):
    if framing == "C":                                  # catalog head shot: a long lens on the head, so faces and hats read
        return [0.0, 0.6 - 2.4, h * 0.86], [0.0, 0.6, h * 0.84], 60.0
    return CAM.person(framing, 0, 0.6, h, 0)


# ------------------------------------------------------------------------------------------------ galleries
def faces(rend):
    cast = {"f": {"label": "face model", "height": 1.7, "look": {"form": "standard", "outfit": "threePiece", "colors": {"a": "#5a6a8a"}}}}
    names = ["standard"] + sorted(x for x in V["faces"] if x != "standard") + V["kit_faces"]
    shots = [{"place": "_studio", "cast": {"f": {"pos": [0, 0.6, 0], "face": n, "pose": "stand"}}, "cam": person_cam(1.7, "C")} for n in names]
    return run_gallery("faces", {"_studio": STUDIO}, cast, shots, names, 48, 8, "FACES - write the name in \"face\"", rend)


def poses(rend):
    cast = {"p": {"label": "pose model", "height": 1.7, "look": {"form": "standard", "outfit": "ww1"}}}
    names = [p for p in V["poses"] if not re.match(r"(walk|hang|push)\d|hang_s\d|tilt[LR]", p)]
    shots = [{"place": "_studio", "cast": {"p": {"pos": [0, 0.6, 0], "pose": n, "face": "standard", "view": "34"}}, "cam": person_cam(1.7, "W")} for n in names]
    return run_gallery("poses", {"_studio": STUDIO}, cast, shots, names, 40, 8, "POSES - write the name in \"pose\" (view 34)", rend)


def motions(rend):
    """every animated motion, three moments of it (0.3 s, 0.8 s, 1.4 s), in the view it is drawn in"""
    cast = {"m": {"label": "motion model", "height": 1.7, "look": {"form": "standard", "outfit": "ww1", "colors": {"a": "#5a6a8a"}}}}
    shots, labels = [], []
    for mid, m in sorted(V["motions"].items()):
        view = m["views"][0]
        for k, t in enumerate((0.3, 0.8, 1.4)):
            shots.append({"place": "_studio", "cast": {"m": {"pos": [0, 0.6, 0], "pose": f"m:{mid}@={t}" + ("" if m["action"] == "lantern" else "+props"), "face": "standard", "view": view}}, "cam": person_cam(1.7, "W")})
            labels.append(f"m:{mid} [{view}] {', '.join(m['feelings'][:2])}" if k == 0 else f"  {t} s")
    return run_gallery("motions", {"_studio": STUDIO}, cast, shots, labels, 48, 12, "ANIMATED MOTIONS - \"pose\": \"m:<action>\" or \"m:<action>/<style>\" (3 moments each)", rend)


def outfits(rend):
    keys = sorted(V["outfits"], key=lambda k: (V["outfits"][k]["group"], k))
    made = []
    for b in range(0, len(keys), 64):
        part = keys[b:b + 64]
        cast, shots, labels = {}, [], []
        for i, k in enumerate(part):
            o = V["outfits"][k]
            form = "lady" if o["g"] == "f" else "standard"
            cid = f"o{i}"
            cast[cid] = {"label": k, "height": 1.7, "look": {"form": form, "outfit": k}}
            shots.append({"place": "_studio", "cast": {cid: {"pos": [0, 0.6, 0], "pose": "stand", "face": "standard"}}, "cam": person_cam(1.7, "W")})
            labels.append(f"{k} - {o['label']} [{o['group']}]")
        made += run_gallery(f"outfits{b // 64 + 1:02d}", {"_studio": STUDIO}, cast, shots, labels, 32, 8, "OUTFITS - \"outfit\": \"<name>\" (recolour with colors a/b/c)", rend)
    return made


def headwear(rend):
    cast, shots, labels = {}, [], []
    items = [("hat", h) for h in V["hats"]] + [("helmet", h) for h in V["helmets"]] + [("hair", h) for h in V["hair"]]
    for i, (kind, name) in enumerate(items):
        cid = f"h{i}"
        look = {"form": "standard", "outfit": "threePiece", "colors": {"a": "#6a6a6a"}}
        look[kind] = name
        if kind != "hair":
            look["hair"] = "buzz"
        cast[cid] = {"label": name, "height": 1.7, "look": look}
        shots.append({"place": "_studio", "cast": {cid: {"pos": [0, 0.6, 0], "pose": "stand", "face": "standard"}}, "cam": person_cam(1.7, "C")})
        labels.append(f"{kind}: {name}")
    return run_gallery("headwear", {"_studio": STUDIO}, cast, shots, labels, 48, 8, "HATS, HELMETS, HAIR - \"hat\" / \"helmet\" / \"hair\"", rend)


ITEM_OPTS = {"gate": {"text": "STALAG VIII-B", "barbed": True}, "sign": {"text": "CẤM VÀO"}, "poster": {"text": "TIN TỨC"},
             "temple_gate": {"text": "VĂN MIẾU"}, "text_card": {"text": "1941"}, "notice_board": {"text": "THÔNG BÁO"},
             "signpost": {"signs": ["BERLIN", "HÀ NỘI"]}, "crate": {"n": 2, "text": "RED CROSS"}, "parcel": {"mark": "cross"},
             "board_game": {"text": "GAME"}, "hut": {"lit": True, "chimney": True}, "watchtower": {"lit": False},
             "flagpole": {"colors": ["#c23d33", "#f2f2f2"]}, "chest": {"open": True}, "bowl": {"rice": True}, "basket": {"fill": "#e0453a"},
             "cart": {"load": "hay"}, "cong_lang": {"text": "LÀNG ĐÔNG NGẠC"}, "pho_hanoi": {"signs": ["HIỆU THUỐC", "TẠP HÓA", "MAY MẶC", "CÀ PHÊ"]}, "boat": {"roof": True, "crew": 1, "oars": True}, "market_stall": {}, "rice_field": {"w": 6, "d": 4}, "river": {"len": 10, "w": 3},
             "karst": {"h": 14, "r": 4}, "troops": {"n": 14, "area": [-2.5, -1, 2.5, 1]}, "war_boat": {"sail": True}, "coc_bach_dang": {"w": 6, "n": 15},
             "splash_fx": {"loop": 2}}
SKIP_ITEMS = {"grass", "flowers"}


def items(rend):
    src = (ROOT / "kit" / "story_kit.js").read_text(encoding="utf-8")
    kinds = [k for k in re.findall(r"^\s{4}(\w+)\(H, p\) \{", src, re.M) if k not in SKIP_ITEMS]
    places, where = {}, {}
    for g in range(0, len(kinds), 16):                 # 16 items per place on a 4x4 grid, 32 m apart: inside the ground and the sky
        pid = f"items{g // 16}"
        lay_items = []
        for i, k in enumerate(kinds[g:g + 16]):
            lay_items.append({"kind": k, "id": k, "at": [(i % 4 - 1.5) * 32.0, (i // 4) * 32.0 + 6], **ITEM_OPTS.get(k, {})})
            where[k] = pid
        places[pid] = {"type": "outdoor", "ground": "grass", "backdrop": "none", "light": "day", "items": lay_items}
    # boxes of every item, from the same code that draws them
    from make import gallery_film as gf
    gf(BUILD / "items_probe", places, {}, [{"place": pid, "cast": {}, "cam": ([0, -5, 2], [0, 0, 1], 24)} for pid in places])
    geo = run_anchors(BUILD / "items_probe", [(pid, pid) for pid in places], Problems())
    shots, labels = [], []
    for k in kinds:
        b = geo.get(where[k], {}).get("boxes", {}).get(k)
        if not b:
            continue
        c, s = b["c"], b["s"]
        big = max(s)
        pos, aim, lens = CAM.place(c, big, 20) if big > 2.2 else CAM.thing(c, s, 25)
        shots.append({"place": where[k], "cast": {}, "cam": (pos, aim, lens)})
        opts = ", ".join(f"{kk}" for kk in ITEM_OPTS.get(k, {}))
        labels.append(k + (f" ({opts})" if opts else ""))
    return run_gallery("items", places, {}, shots, labels, 40, 8, "PLACE ITEMS - {\"kind\": \"<name>\", \"at\": [x, y]}", rend)


# ------------------------------------------------------------------------------------------------ markdown
def write_cast_md():
    L = ["# CAST - every name for `cards/_film.json` -> `cast.<id>.look`", "",
         "Pictures: `catalog/pictures/outfits*_N.jpg` (every outfit on a body), `headwear_N.jpg` (hats, helmets, hair),",
         "`catalog/cast_sheets/*.jpg` (150 ready characters). GENERATED by tools/catalog.py from the engine - do not edit.", "",
         "## Bodies", "", "`form`: " + ", ".join(f"`{f}`" for f in V["forms"]), "", "`size`: " + ", ".join(f"`{s}`" for s in V["sizes"]), "",
         "## Ready characters (`\"look\": \"cast:<name>\"`)", "", "| name | label | sheet picture |", "|---|---|---|"]
    for n, rows in sorted(V["cast"].items()):
        for r in rows:
            L.append(f"| `{n if len(rows) == 1 else r['sheet'] + '/' + n}` | {r['label']} | `catalog/cast_sheets/{r['sheet']}*.jpg` |")
    L += ["", "## Outfits (`\"outfit\": \"<name>\"`, recolour with `\"colors\": {\"a\": main, \"b\": second, \"c\": accent}`)", ""]
    groups = {}
    for k, o in V["outfits"].items():
        groups.setdefault(o["group"], []).append((k, o))
    for g in sorted(groups):
        L.append(f"### {g}")
        L.append("")
        L.append(", ".join(f"`{k}` ({o['label']}{', f' if o['g'] == 'f' else ''})" for k, o in sorted(groups[g])))
        L.append("")
    L += ["## Headwear", "", "`hat`: " + ", ".join(f"`{h}`" for h in V["hats"]), "", "`helmet`: " + ", ".join(f"`{h}`" for h in V["helmets"]), "",
          "## Hair (`hair`, colour with `hair_color`)", "", ", ".join(f"`{h}`" for h in V["hair"]), "",
          "## Face gear", "", "`beard`: " + ", ".join(f"`{h}`" for h in V["beards"]), "", "`stache`: " + ", ".join(f"`{h}`" for h in V["staches"]), "",
          "`acc` (list): " + ", ".join(f"`{h}`" for h in V["accessories"]), "",
          "## Animals (`\"look\": {\"animal\": \"<kind>\"}`, optional `color`, elephant `\"war\": true` = with a howdah)", "",
          "`horse` (1.7 m), `buffalo` (water buffalo, 1.45 m), `elephant` (2.9 m), `dog` (0.6 m), `chicken`, `pigeon` (can `fly`), `pig`.",
          "Poses: `stand`, `run`, `eat`, `lie`, `sit` (dog), `fly` (pigeon); walking = `\"to\": <spot>, \"walk\": true`. Pictures: `catalog/pictures/animals_1.jpg`.",
          "A RIDER on a horse: the person's pose `m:horse` draws the horse under them.", "",
          "## Era and country hints", "",
          "| story | outfits to start from |", "|---|---|",
          "| WW2 armies | `linhDuc` + `stahlhelm`, `siQuanDuc` + `officerCap`; `linhAnh` + `brodie`, `siQuanAnh`; `linhMy` + `m1`; `linhXo` + `ssh40`; `linhNhat` + `type90`/`japCap`; `linhPhap` + `adrian`/`kepi`, `siQuanPhap`; `tuBinh` (POW); also `ww2Soldier`, `armyOfficer`, `navyOfficer`, `bomberPilot`, `prisoner` |",
          "| WW1 | `ww1` (recolour: British khaki, German field grey, French horizon blue) + `brodie`, `stahlhelm`, `adrian` |",
          "| Vietnam (everyday, court) | `aoBaBa`, `aoNau`, `aoTuThan` + `nonQuaiThao`, `aoThe` + `khanXep`, `aoDaiNam` + `khanDong`, `aoDai` (women), `thayDo`, `quanNguyen` + `muCanhChuon`, `vuaNguyen`; farmers with `conical`, `khanRan` |",
          "| Vietnam, Ly-Tran / ancient wars | `tuongTran` + `tranHelmet`, `linhTran` + `khanXep` (red) |",
          "| Vietnam war 1945-1975 | `vietMinh` + `muCoi`, `boDoi` + `muCoi`/`muTaiBeo`, `duKich` + `khanRan`, `linhMyVN` + `m1`, `linhPhap` (colonial) |",
          "| East & Southeast Asia | groups `East and Southeast Asia`, `Asia`, `World`: `hanfu`, `qing`, `kimono`, `hanbok`, `samurai`, monks |",
          "| Imperial China / Japan / Korea | `hanRobe`, `kimono`, hair `queue`/`topknot`/`sangtu`, hats `nemes`... see groups `Asia`, `Ancient` |",
          "| Medieval Europe | group `Medieval`: `knight`, `king`, `queen`, `peasant`, `monk`, `jester`, `archer` |",
          "| 1500-1800 | group `1500-1800`: `redcoat`, musketeers, `powderWig`, `tricorn` |",
          "| 1800s | group `1800s`: `unionSoldier`, top hats, `kepi` |",
          "| Antiquity | group `Ancient`: `legionary`, `toga`, `greek`, `pharaoh`, `viking` |",
          "| Modern jobs | groups `Jobs`, `Service jobs`, `Office and formal`, `Uniform and rescue` |"]
    (ROOT / "catalog" / "CAST.md").write_text("\n".join(L) + "\n", encoding="utf-8")


def write_acting_md():
    sets = V["face_sets"]
    L = ["# ACTING - poses and faces for beat cards (`cast.<id>.pose/face`, `acts[].pose/face`)", "",
         "Pictures: `catalog/pictures/faces_N.jpg`, `catalog/pictures/poses_N.jpg`. GENERATED by tools/catalog.py - do not edit.", "",
         "## Poses", "", ", ".join(f"`{p}`" for p in V["poses"] if not re.match(r"(walk|hang|push)\d|hang_s\d|tilt[LR]", p)), "",
         "Walk cycles (`walk0/1`) are automatic when a person moves with `\"walk\": true`.", "",
         "| to show | pose |", "|---|---|",
         "| standing, listening | `stand` |", "| pointing at something / up | `point_out` / `point_up` |", "| confident, bossy | `hands_hips` |",
         "| giving / offering / showing | `hold_out` |", "| raising a thing high (a candle, a trophy) | `hold_up`, `reach_up` |",
         "| don't know / so what | `shrug` |", "| joy, victory | `cheer`, `clap` |", "| writing, signing | `write` |", "| curious, whispering | `lean_in` |",
         "| picking up, searching | `bend_down` |", "| hiding, cold, afraid | `crouch`, `crouch_low` |", "| working on the ground | `kneel`, `kneel_work`, `kneel_hammer` |",
         "| sitting | `sit`, `sit_chair` |", "| pushing a cart/door | `push` |", "| shock, crying | `hand_mouth` |", "| hit, scared | `flinch` |",
         "| knocking on a door | `knock` |", "| lifting a heavy thing | `heave` |", "| asleep / dead / wounded | `lie_flat`, `lie_back`, `lie_front` |",
         "", "## Faces", "",
         "Kit faces (smooth, the default acting set): " + ", ".join(f"`{k}`" for k in V["kit_faces"]), ""]
    for s, names in sets.items():
        if names:
            L.append(f"**{s}** faces: " + ", ".join(f"`{n}`" for n in names))
            L.append("")
    L += ["## Animated motions (`\"pose\": \"m:<action>\"`, the compiler picks style A/B/C from the face; or `\"m:<action>/<style>\"`)", "",
          "Pictures: `catalog/pictures/motions_N.jpg` (three moments of each). Options: `m:hammer/A@0.4` starts 0.4 s into the move, `m:sit/B@=1.0` freezes at 1.0 s.",
          "Motions are drawn in `side` and/or `front` view; the compiler switches the view when needed. Walk with a motion: `{\"to\": \"left\", \"walk\": \"A\"}` (A/B/C or `\"m:run/A\"`, `\"m:sneak/B\"`).", "",
          "| action | styles (feelings) |", "|---|---|"]
    by = {}
    for mid, m in sorted(V["motions"].items()):
        by.setdefault(m["action"], []).append(f"`{mid}` ({', '.join(m['feelings'][:3])})")
    L += [f"| `{a}` | {'; '.join(v)} |" for a, v in sorted(by.items())] + [""]
    L += ["| feeling | face |", "|---|---|",
          "| happy, relieved | `k:happy`, `delight`, `k:laugh` |", "| proud, smug, clever | `k:proud`, `smug`, `k:smirk`, `cool` |",
          "| surprised, shocked | `k:surprised`, `jawdrop`, `k:shocked`, `amazed` |", "| afraid | `k:scared`, `terrified`, `k:nervous` |",
          "| angry | `k:angry`, `rage`, `k:furious`, `angryFist` |", "| sad, defeated | `k:sad`, `deadInside`, `k:crying` |",
          "| suspicious, checking | `sus`, `k:skeptical`, `judging` |", "| thinking, planning | `k:think`, `k:concentrate` |",
          "| greedy (money) | `money`, `greedy` |", "| talking (with `say`) | `k:talk` |", "| tired, sleepy | `k:sleepy`, `tired` |"]
    (ROOT / "catalog" / "ACTING.md").write_text("\n".join(L) + "\n", encoding="utf-8")


def main():
    a = sys.argv[1:]
    rend = renderer(a[a.index("--renderer") + 1] if "--renderer" in a else "auto")
    only = set((a[a.index("--only") + 1] if "--only" in a else "faces,poses,motions,outfits,headwear,items").split(","))
    PICS.mkdir(parents=True, exist_ok=True)
    write_cast_md()
    write_acting_md()
    for name, fn in (("faces", faces), ("poses", poses), ("motions", motions), ("headwear", headwear), ("items", items), ("outfits", outfits)):
        if name in only:
            fn(rend)


if __name__ == "__main__":
    main()
