#!/usr/bin/env python3
"""compile.py - scene cards -> a film the engine can play.

    python tools/compile.py projects/<slug>

Reads   cards/_film.json   title, format, cast (looks), places (layouts)
        cards/NN.json      the beats, in file-name order (01.json, 02.json, ...)
        work/words.json    word timings (made by `make.py prepare`)
Writes  work/film.json, work/sets/<place>.js (+ _story_kit.js), work/cast/sheets/story_cast.mjs,
        work/beats.json (every beat with its time window), work/sound.json (sfx cues), work/compile_report.md
Then bakes the plan (engine/tools/film_plan.py check) and prints ONE JSON line:
        {"ok": true|false, "errors": [...], "warnings": [...], "beats": N, "seconds": S}
Every error names the card file, the beat number and what to change.
"""
import json, math, os, re, shutil, subprocess, sys, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENGINE = ROOT / "engine"
KIT_JS = ROOT / "kit" / "story_kit.js"
CODE_DIR = ENGINE / "templates" / "vector2d_characters" / "code"
sys.path.insert(0, str(Path(__file__).resolve().parent))
from vocab import (LIGHTS, FRAMINGS, MOVES, VIEWS, POSES, FACES, FX_KINDS, MOODS, HATS, HELMETS, HAIRS, BEARDS, STACHES,  # noqa: E402
                   ACCESSORIES, FORMS, SIZES, CAST_SHEETS, SOUNDS, BEDS, MUSIC_MOODS, MUSIC_SECTIONS, MOTIONS, MOTION_ACTIONS,
                   MORE_HATS, MORE_HELMETS, ANIMALS, ANIMAL_POSES, pick_motion, motion_view, close_names)

FPS = 30
LEAD = 5                       # the engine lands the camera 5 frames before its word
SENSOR = 36.0
# where actors stand (plan metres). A vertical frame is narrow: people stand closer together than in a horizontal one.
DEFAULT_SPOTS = {
    "vertical": {"center": [0, 0.6, 0], "left": [-0.95, 1.0, 0], "right": [0.95, 1.0, 0], "back": [0, 2.6, 0], "back_left": [-1.5, 2.7, 0],
                 "back_right": [1.5, 2.7, 0], "front_left": [-0.7, -0.15, 0], "front_right": [0.7, -0.15, 0], "far": [0, 6, 0],
                 "far_left": [-2.2, 5, 0], "far_right": [2.2, 5, 0]},
    "horizontal": {"center": [0, 0.6, 0], "left": [-1.6, 1.1, 0], "right": [1.6, 1.1, 0], "back": [0, 2.8, 0], "back_left": [-2.4, 2.9, 0],
                   "back_right": [2.4, 2.9, 0], "front_left": [-1.2, -0.15, 0], "front_right": [1.2, -0.15, 0], "far": [0, 6.5, 0],
                   "far_left": [-3.5, 5.5, 0], "far_right": [3.5, 5.5, 0]},
}


# ----------------------------------------------------------------------------------------------- helpers
class Problems:
    def __init__(self):
        self.errors, self.warnings = [], []

    def err(self, where, msg):
        self.errors.append(f"{where}: {msg}")

    def warn(self, where, msg):
        self.warnings.append(f"{where}: {msg}")


def norm_word(w):
    w = unicodedata.normalize("NFC", str(w)).lower()
    return re.sub(r"^[\s\"'“”‘’.,!?;:()\[\]…\-–—]+|[\s\"'“”‘’.,!?;:()\[\]…\-–—]+$", "", w)


def tokens(phrase):
    return [t for t in (norm_word(x) for x in str(phrase).split()) if t]


def fov_v(lens):
    return 2 * math.degrees(math.atan(SENSOR / 2 / lens))


def rnd3(v):
    return [round(float(x), 3) for x in v]


def load_json(path, probs, where):
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    except FileNotFoundError:
        probs.err(where, f"file not found: {path}")
    except json.JSONDecodeError as e:
        probs.err(where, f"is not valid JSON (line {e.lineno}, column {e.colno}: {e.msg}). Fix the comma/quote there.")
    return None


# ----------------------------------------------------------------------------------------------- words
NO_SPACE = {"zh", "ja", "th", "lo", "km", "my"}


class Words:
    def __init__(self, words, lang="vi"):
        self.w = words
        self.lang = lang
        self.k = [norm_word(x["w"]) for x in words]

    def toks(self, phrase):
        if self.lang in NO_SPACE:          # one word = one character: compare character by character
            return [c for c in (norm_word(ch) for ch in re.sub(r"\s+", "", str(phrase))) if c]
        return tokens(phrase)

    def find(self, phrase, start=0, stop=None):
        """index of the first word of `phrase` at or after `start` (exact token match), else None"""
        t = self.toks(phrase)
        if not t:
            return None
        stop = len(self.k) if stop is None else stop
        for i in range(start, max(start, stop - len(t) + 1)):
            if self.k[i:i + len(t)] == t:
                return i
        return None

    def near(self, i, n=12):
        i = max(0, min(len(self.w) - 1, i))
        return " ".join(x["w"] for x in self.w[max(0, i - 2): i + n])


# ----------------------------------------------------------------------------------------------- cast
def gaz_key(name):
    """gazetteer match: case and Vietnamese marks do not matter ("Hà Nội" = "ha noi" = "Ha Noi")"""
    s = unicodedata.normalize("NFD", str(name).lower().replace("đ", "d").replace("Đ", "d"))
    return re.sub(r"\s+", " ", "".join(ch for ch in s if unicodedata.category(ch) != "Mn")).strip()


def load_gazetteer(extra):
    g = json.loads((ROOT / "kit" / "gazetteer.json").read_text(encoding="utf-8"))
    g.update(extra or {})
    out = {gaz_key(k): v for k, v in g.items() if not k.startswith("_")}
    out["_names"] = [k for k in g if not k.startswith("_")]
    return out


def install_cast_kit(cast_dir):
    """our extra character modules (kit/*.mjs) go into the project's cast package, next to its sheets"""
    Path(cast_dir).mkdir(parents=True, exist_ok=True)
    for name in ("gear_more.mjs", "outfits_more.mjs", "animals.mjs"):
        shutil.copy(ROOT / "kit" / name, Path(cast_dir) / name)


def cast_js(cast, probs):
    """work/cast/sheets/story_cast.mjs: one castkit spec per character built from a JSON look"""
    lines = ["// GENERATED by tools/compile.py from cards/_film.json -> cast. Do not edit: change the card and recompile.",
             "import { wear } from '../head_wear.mjs';", "import { withGear } from '../head_gear.mjs';", "import { withFace } from '../face_gear.mjs';",
             "import '../outfits_more.mjs';", "import { MORE_HATS, MORE_HELMETS } from '../gear_more.mjs';", "import { animal } from '../animals.mjs';",
             "const C = [];"]
    for cid, c in cast.items():
        look = c.get("look")
        if isinstance(look, str):
            continue
        L = dict(look or {})
        where = f"_film.json cast.{cid}.look"
        if L.get("animal"):                       # a 2D animal drawn by kit/animals.mjs
            if L["animal"] not in ANIMALS:
                probs.err(where, f"animal '{L['animal']}' unknown. Use one of: {', '.join(ANIMALS)}")
            opts = {k: L[k] for k in ("color", "war") if k in L}
            lines.append(f"C.push(animal({json.dumps(L['animal'])}, {json.dumps(cid)}, {json.dumps(opts)}));")
            continue
        form = L.get("form", "standard")
        if form not in FORMS:
            probs.err(where, f"form '{form}' is not a body form. Use one of: {', '.join(FORMS)}")
        size = L.get("size", "standard")
        if size not in SIZES:
            probs.err(where, f"size '{size}' unknown. Use one of: {', '.join(SIZES)}")
        spec = {"name": cid, "label": c.get("label", cid), "form": form, "size": size, "face": L.get("face", "standard")}
        if L.get("outfit"):
            spec["outfit"] = L["outfit"]
            pal = L.get("colors") or {}
            if pal:
                spec["outfitPal"] = {k: v for k, v in pal.items() if k in ("a", "b", "c")}
        if L.get("coat"):
            spec["coat"] = L["coat"]
        js = json.dumps(spec, ensure_ascii=False)
        hair = L.get("hair")
        if hair and hair not in HAIRS:
            probs.err(where, f"hair '{hair}' unknown. Close names: {close_names(hair, HAIRS)}. All: catalog/CAST.md")
        hat, helmet = L.get("hat"), L.get("helmet")
        if (hat or helmet) and not hair:          # the hat library draws hair under the brim: give a plain one that fits the body
            hair = {"lady": "lowBun", "teengirl": "ponytail", "elder": "elderGrey", "kid": "bowlCut", "toddler": "toddlerCurls", "baby": "babyWisp"}.get(form, "buzz")
        if hat and hat not in HATS:
            probs.err(where, f"hat '{hat}' unknown. Close names: {close_names(hat, HATS)}. All: catalog/CAST.md")
        if helmet and helmet not in HELMETS:
            probs.err(where, f"helmet '{helmet}' unknown. Use one of: {', '.join(HELMETS)}")
        if helmet in MORE_HELMETS:                # story3d helmets (kit/gear_more.mjs) are drawn through wear(), so they take a colour
            js = f"wear({js}, {json.dumps(hair)}, {{hat: MORE_HELMETS[{json.dumps(helmet)}]{', hatCol: ' + json.dumps(L['hat_color']) if L.get('hat_color') else ''}}})"
        elif helmet:
            js = f"withGear({js}, {json.dumps(hair)}, {json.dumps({'helmet': helmet})})"
        elif hat in MORE_HATS:
            js = f"wear({js}, {json.dumps(hair)}, {{hat: MORE_HATS[{json.dumps(hat)}]{', hatCol: ' + json.dumps(L['hat_color']) if L.get('hat_color') else ''}}})"
        elif hat or hair:
            opts = {}
            if hat:
                opts["hat"] = hat
            if L.get("hat_color"):
                opts["hatCol"] = L["hat_color"]
            js = f"wear({js}, {json.dumps(hair)}, {json.dumps(opts)})"
        fo = {}
        for key, table, name in (("beard", BEARDS, "beard"), ("stache", STACHES, "stache")):
            if L.get(key):
                if L[key] not in table:
                    probs.err(where, f"{key} '{L[key]}' unknown. Use one of: {', '.join(table)}")
                fo[name] = L[key]
        if L.get("acc"):
            bad = [a for a in L["acc"] if a not in ACCESSORIES]
            if bad:
                probs.err(where, f"acc {bad} unknown. Use any of: {', '.join(ACCESSORIES)}")
            fo["acc"] = L["acc"]
        if L.get("hair_color"):
            fo["col"] = L["hair_color"]
        if fo:
            js = f"withFace({js}, {json.dumps(fo)})"
        lines.append(f"C.push({js});")
    lines.append("export const CAST = C;")
    return "\n".join(lines) + "\n"


# ----------------------------------------------------------------------------------------------- places
SET_TEMPLATE = """// GENERATED by tools/compile.py from cards/_film.json -> places.{place}. Do not edit: change the card and recompile.
import {{ buildStage }} from './_story_kit.js';
export const layout = {layout};
export function build(THREE, scene, film, ctx) {{ return buildStage(THREE, scene, film, ctx, layout); }}
"""


def run_anchors(work, pairs, probs):
    cmd = ["node", str(ROOT / "tools" / "anchors.mjs"), str(work)] + [f"{p}={s}" for p, s in pairs]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", env=chrome_env())
    if r.returncode != 0:
        probs.err("places", "could not build the places in the browser:\n" + (r.stderr or r.stdout)[-1500:])
        return {}
    try:
        data = json.loads(r.stdout)
    except json.JSONDecodeError:
        probs.err("places", "anchors tool printed no JSON:\n" + r.stdout[-800:] + r.stderr[-800:])
        return {}
    for w in data.pop("_warnings", []):
        if "unknown item kinds" in w:
            probs.err("_film.json places", w)
        elif "THREE.WebGLRenderer" not in w:
            probs.warn("places", w[:300])
    for p, v in data.items():
        if "error" in v:
            probs.err(f"_film.json places.{p}", "the place did not build: " + v["error"][:600])
    return data


def chrome_env():
    env = dict(os.environ)
    if not env.get("CHROME_PATH"):
        base = Path(os.environ.get("LOCALAPPDATA", "")) / "ms-playwright"
        # playwright finds its own build; CHROME_PATH is only a fallback for a newer playwright with an older cache
    return env


# ----------------------------------------------------------------------------------------------- camera
class Camera:
    def __init__(self, fmt):
        self.landscape = fmt == "horizontal"
        self.W, self.H = (1920, 1080) if self.landscape else (1080, 1920)
        self.base_lens = 35.0 if self.landscape else 24.0
        self.k = math.tan(math.radians(fov_v(24.0) / 2)) / math.tan(math.radians(fov_v(self.base_lens) / 2))   # distance factor so a figure fills the same share of the height

    def hfov(self, lens):
        return 2 * math.degrees(math.atan(math.tan(math.radians(fov_v(lens) / 2)) * self.W / self.H))

    def person(self, framing, sx, sy, height, side_deg, extra_width=0.0):
        d0, cz, az = FRAMINGS[framing]["k"]
        H = max(0.9, height)
        d = d0 * H * self.k
        if extra_width > 0:                       # two or more people side by side: back off until they all fit
            need = (extra_width + 1.3) / 2 / math.tan(math.radians(self.hfov(self.base_lens) / 2))
            d = max(d, need)
        a = math.radians(side_deg)
        pos = [sx + math.sin(a) * d, sy - math.cos(a) * d, cz * H]
        aim = [sx, sy, az * H]
        return pos, aim, self.base_lens

    def thing(self, c, s, side_deg, framing="O"):
        """object insert (O) on a box centre c with size s"""
        lens = 35.0 if not self.landscape else 40.0
        m = max(0.32, s[0], min(s[2], 1.2) * 0.8)          # small things keep some of their surroundings in frame
        d = max(0.75, m / 0.62 / (2 * math.tan(math.radians(self.hfov(lens) / 2))))
        if self.landscape:
            d = max(0.75, m / 0.45 / (2 * math.tan(math.radians(fov_v(lens) / 2))) * 0.7)
        a = math.radians(side_deg)
        pos = [c[0] + math.sin(a) * d * 0.9, c[1] - math.cos(a) * d * 0.9, c[2] + d * 0.5]
        return pos, list(c), lens

    def place(self, c, size, side_deg, high=False):
        m = max(4.0, size)
        d = max(6.5, m * 1.25) * (1.0 if not self.landscape else 0.85)
        a = math.radians(side_deg)
        if high:
            pos = [c[0] + math.sin(a) * d * 0.8, c[1] - math.cos(a) * d * 0.8, max(7.0, d * 0.9)]
            aim = [c[0], c[1], 0.2]
        else:
            pos = [c[0] + math.sin(a) * d, c[1] - math.cos(a) * d, 1.9]
            aim = [c[0], c[1], max(1.1, min(c[2], 2.4))]
        return pos, aim, self.base_lens


def resolve_pose(pose, face, view, where, probs):
    """a still pose or an animated motion ("m:<action>" / "m:<action>/<style>[@t][+props]") -> (engine pose, view it can be drawn in)"""
    pose = str(pose)
    if not pose.startswith("m:"):
        if pose not in POSES:
            probs.err(where, f"pose '{pose}' unknown. Close names: {close_names(pose, POSES)}. Animated: \"m:<action>\" ({', '.join(MOTION_ACTIONS[:12])} ...). All: catalog/ACTING.md")
        return pose, view
    m = re.match(r"m:([^@+]+)(.*)$", pose)
    mid, rest = m.group(1), m.group(2)
    if mid not in MOTIONS:
        if mid in MOTION_ACTIONS:
            mid = pick_motion(mid, face, view)
        else:
            probs.err(where, f"motion '{mid}' unknown. Close actions: {close_names(mid.split('/')[0], MOTION_ACTIONS)}. All: catalog/ACTING.md")
            return "stand", view
    if "+props" not in rest and "-props" not in rest and MOTIONS[mid]["action"] not in NO_PROPS:
        rest += "+props"                      # the motion draws its own things: the bike, the ladder, the horse, the phone ...
    return f"m:{mid}{rest.replace('-props', '')}", motion_view(mid, view)


NO_PROPS = {"lantern"}                         # its props are a dark night box: only on request ("m:lantern/A+props")


SEE_THROUGH = {"trench", "rice_field", "river", "crater", "rug", "mat", "grass", "flowers", "hill", "mountain", "text_card"}


def seg_hits_box(p, q, c, s, pad=0.05):
    """does the segment p->q pass through the axis-aligned box (centre c, size s)?"""
    t0, t1 = 0.0, 1.0
    for i in range(3):
        lo, hi = c[i] - s[i] / 2 - pad, c[i] + s[i] / 2 + pad
        d = q[i] - p[i]
        if abs(d) < 1e-9:
            if p[i] < lo or p[i] > hi:
                return False
            continue
        a, b = (lo - p[i]) / d, (hi - p[i]) / d
        if a > b:
            a, b = b, a
        t0, t1 = max(t0, a), min(t1, b)
        if t0 > t1:
            return False
    return True


def blockers(pos, aim, boxes, skip=()):
    q = [pos[i] + (aim[i] - pos[i]) * 0.86 for i in range(3)]
    out = []
    for name, b in boxes.items():
        if name in skip or b.get("kind") in SEE_THROUGH or b["s"][2] < 0.25:
            continue
        if seg_hits_box(pos, q, b["c"], b["s"]):
            out.append(name)
    return out


def unblock(pos, aim, boxes, skip=()):
    """keep the camera's view clear of the place's things: swing round the aim or move in until nothing is in the way"""
    if not blockers(pos, aim, boxes, skip):
        return pos, []
    d = [pos[i] - aim[i] for i in range(3)]
    for k in (1.0, 0.82, 0.66):
        for deg in (0, 22, -22, 40, -40, 60, -60):
            a = math.radians(deg)
            p2 = [aim[0] + (d[0] * math.cos(a) - d[1] * math.sin(a)) * k, aim[1] + (d[0] * math.sin(a) + d[1] * math.cos(a)) * k, aim[2] + d[2] * k]
            if not blockers(p2, aim, boxes, skip):
                return p2, []
    return pos, blockers(pos, aim, boxes, skip)


def tighter(fr):
    return {"P": "W", "A": "W", "W": "M", "M": "C", "C": "C", "L": "M", "H": "M", "O": "O"}[fr]


def wider(fr):
    return {"C": "M", "M": "W", "W": "W", "L": "W", "H": "W", "O": "O", "P": "P", "A": "A"}[fr]


# ----------------------------------------------------------------------------------------------- main compile
def compile_project(proj):
    proj = Path(proj).resolve()
    probs = Problems()
    cards_dir, work = proj / "cards", proj / "work"
    work.mkdir(parents=True, exist_ok=True)
    film_card = load_json(cards_dir / "_film.json", probs, "cards/_film.json")
    words_raw = load_json(work / "words.json", probs, "work/words.json (run: python tools/make.py <project> prepare)")
    if film_card is None or words_raw is None:
        return finish(proj, probs, None, [])
    langinfo = json.loads((work / "language.json").read_text(encoding="utf-8")) if (work / "language.json").exists() else {}
    lang = film_card.get("language") or langinfo.get("lang") or "en"
    W = Words(words_raw, lang)
    fmt = film_card.get("format", "vertical")
    if fmt not in ("vertical", "horizontal"):
        probs.err("_film.json format", "must be \"vertical\" (1080x1920) or \"horizontal\" (1920x1080)")
        fmt = "vertical"
    cam = Camera(fmt)
    cast = film_card.get("cast") or {}
    places = film_card.get("places") or {}
    mus = film_card.get("music")
    if isinstance(mus, dict) and mus.get("mood") and mus["mood"] not in MUSIC_MOODS:
        probs.err("_film.json music", f"mood '{mus['mood']}' unknown. Use one of: {', '.join(MUSIC_MOODS)}, or \"music\": false for none")
    for pid, pl in (film_card.get("places") or {}).items():
        if "ambience" in pl and pl["ambience"] is not None and pl["ambience"] not in BEDS:
            probs.err(f"_film.json places.{pid}.ambience", f"'{pl['ambience']}' unknown. Use one of: {', '.join(BEDS)}")
    if not cast:
        probs.err("_film.json", "cast is empty: add every person who appears (see playbook/03-preproduction.md)")
    if not places:
        probs.err("_film.json", "places is empty: add every place of the story (see playbook/03-preproduction.md)")

    # ---------------- beats from all card files
    beats = []
    files = sorted(p for p in cards_dir.glob("*.json") if not p.name.startswith("_"))
    if not files:
        probs.err("cards/", "no beat cards yet: write cards/01.json, cards/02.json ... (playbook/04-beats.md)")
    for f in files:
        data = load_json(f, probs, f"cards/{f.name}")
        if data is None:
            continue
        if isinstance(data, dict):
            data = data.get("beats", [])
        for i, b in enumerate(data, 1):
            b = dict(b)
            b["_where"] = f"cards/{f.name} beat {i}"
            beats.append(b)

    # ---------------- times: every beat starts at its `at` words, searched in order
    cursor = 0
    for b in beats:
        if not b.get("at"):
            probs.err(b["_where"], "has no \"at\" (the first words of its clause, copied from work/transcript.md)")
            b["_i"] = None
            continue
        i = W.find(b["at"], cursor)
        if i is None:
            j = W.find(b["at"], 0)
            if j is not None:
                probs.err(b["_where"], f"\"at\": \"{b['at']}\" is found only BEFORE the previous beat (word {j}). Beats must follow the narration order; copy the right occurrence or reorder.")
            else:
                probs.err(b["_where"], f"\"at\": \"{b['at']}\" is not in the narration after word {cursor}. The narration there reads: \"{W.near(cursor)}\". Copy the words exactly from work/transcript.md.")
            b["_i"] = None
            continue
        b["_i"] = i
        cursor = i + 1
    good = [b for b in beats if b.get("_i") is not None]
    end_t = (W.w[-1]["e"] + 0.8) if W.w else 3.0
    for b in good:
        b["_t0"] = W.w[b["_i"]]["s"]
    for n, b in enumerate(good):
        b["_t1"] = good[n + 1]["_t0"] if n + 1 < len(good) else end_t
        b["_i1"] = good[n + 1]["_i"] if n + 1 < len(good) else len(W.w)
        b["_n"] = n + 1
        dur = b["_t1"] - b["_t0"]
        if dur > 12:
            probs.warn(b["_where"], f"lasts {dur:.1f} s: more than 12 s on one picture. Split it into two beats at a new clause.")
        if dur < 0.6:
            probs.warn(b["_where"], f"lasts only {dur:.2f} s: merge it with the next beat or start it on an earlier word.")
    if good and good[0]["_i"] > 3:
        probs.warn(good[0]["_where"], f"the first beat starts at word {good[0]['_i']}: the opening words have no picture. Start beat 1 on the first word.")

    # ---------------- places (+ light variants)
    set_dir = work / "sets"
    if set_dir.exists():
        shutil.rmtree(set_dir)
    set_dir.mkdir(parents=True)
    shutil.copy(KIT_JS, set_dir / "_story_kit.js")
    variants = {}                 # (place, light, beat or None) -> film place name
    beat_times = {}
    has_map = {pid for pid, pl in places.items() if any(it.get("kind") == "journey_map" for it in pl.get("items", []))}
    for b in good:
        pid = b.get("place")
        if pid not in places:
            probs.err(b["_where"], f"place '{pid}' is not in _film.json places (have: {', '.join(places) or 'none'})")
            b["_place"] = None
            continue
        light = b.get("light") or places[pid].get("light") or ("interior_lamp" if places[pid].get("type") == "indoor" else "day")
        if light not in LIGHTS:
            probs.err(b["_where"], f"light '{light}' unknown. Use one of: {', '.join(LIGHTS)}")
            light = "day"
        key = (pid, light, b["_n"] if pid in has_map else None)     # a map place gets its own module per beat: its route draws during THAT beat
        if key not in variants:
            variants[key] = f"{pid}__{light}" + (f"__b{b['_n']}" if key[2] else "")   # the plain <pid>.js stays the full set (anchors, preview)
            beat_times[key] = (b["_t0"], b["_t1"])
        b["_place"] = variants[key]
        b["_pid"] = pid
    spots = DEFAULT_SPOTS["horizontal" if fmt == "horizontal" else "vertical"]
    gaz = load_gazetteer(film_card.get("gazetteer") or {})

    def resolve_map(it, where):
        names = list(dict.fromkeys(list(it.get("route") or []) + list(it.get("points") or [])))
        pts = []
        for nm in names:
            if isinstance(nm, dict):                       # {"name", "lon", "lat"} given in the card
                pts.append({"name": nm.get("name", ""), "lon": float(nm["lon"]), "lat": float(nm["lat"]), **({"label": nm["label"]} if nm.get("label") else {})})
                continue
            ll = gaz.get(gaz_key(nm))
            if ll is None:
                probs.err(where, f"map place '{nm}' is not in the gazetteer. Add it to _film.json \"gazetteer\": {{\"{nm}\": [longitude, latitude]}} (close names: {close_names(nm, gaz['_names'])})")
                continue
            pts.append({"name": nm, "lon": ll[0], "lat": ll[1]})
        idx = {p["name"]: i for i, p in enumerate(pts)}
        route = [idx[(r.get("name") if isinstance(r, dict) else r)] for r in (it.get("route") or []) if (r.get("name") if isinstance(r, dict) else r) in idx]
        out = {k: v for k, v in it.items() if k not in ("route", "points")}
        out.update(points=pts, route=route)
        out.setdefault("w", 3.0 if fmt == "vertical" else 4.6)
        out.setdefault("d", 4.4 if fmt == "vertical" else 2.8)
        return out

    def layout_of(pid, light=None, beat=None):
        lay = {k: v for k, v in places[pid].items() if k not in ("light", "note", "label", "ambience", "ambience_gain")}
        lay["spots"] = {**spots, **(places[pid].get("spots") or {})}
        items = []
        for k, it in enumerate(lay.get("items", []), 1):
            if light is not None and it.get("when") and light not in it["when"]:
                continue                       # things with "when": [lights] appear only under those lights
            if it.get("kind") == "journey_map":
                it = resolve_map(it, f"_film.json places.{pid}.items[{k}]")
                if beat is not None and "t0" not in it:
                    t0, t1 = beat
                    it["t0"], it["t1"] = round(t0 + 0.35, 3), round(max(t0 + 0.8, t1 - 0.45), 3)
            items.append(it)
        lay["items"] = items
        return lay

    for pid in places:
        (set_dir / f"{pid}.js").write_text(SET_TEMPLATE.format(place=pid, layout=json.dumps(layout_of(pid), ensure_ascii=False, indent=1)), encoding="utf-8")
    for key, pname in variants.items():
        pid, light, bn = key
        (set_dir / f"{pname}.js").write_text(SET_TEMPLATE.format(place=pname, layout=json.dumps(layout_of(pid, light, beat_times[key] if bn else None), ensure_ascii=False, indent=1)), encoding="utf-8")
    for pid, pl in places.items():
        for k, it in enumerate(pl.get("items", []), 1):
            bad = [x for x in it.get("when", []) if x not in LIGHTS]
            if bad:
                probs.err(f"_film.json places.{pid}.items[{k}]", f"\"when\" names unknown lights {bad}. Use light names: {', '.join(LIGHTS)}")
    geo = run_anchors(work, [(pid, pid) for pid in places], probs) if places else {}
    (work / "geo.json").write_text(json.dumps(geo, ensure_ascii=False), encoding="utf-8")

    # ---------------- cast
    (work / "cast" / "sheets").mkdir(parents=True, exist_ok=True)
    install_cast_kit(work / "cast")
    (work / "cast" / "sheets" / "story_cast.mjs").write_text(cast_js(cast, probs), encoding="utf-8")
    film_cast = {}
    for cid, c in cast.items():
        look = c.get("look")
        is_animal = isinstance(look, dict) and look.get("animal") in ANIMALS
        h = float(c.get("height", ANIMALS[look["animal"]] if is_animal else 1.2 if (isinstance(look, dict) and look.get("form") in ("kid", "toddler", "baby")) else 1.7))
        if isinstance(look, str):
            nm = look.split(":", 1)[1] if look.startswith("cast:") else look
            if nm.split("/")[-1] not in CAST_SHEETS:
                probs.err(f"_film.json cast.{cid}.look", f"'{look}' is not a ready character. Close names: {close_names(nm, CAST_SHEETS)}. Or describe a look object (form, outfit, hat ...).")
            film_cast[cid] = {"puppet": look if look.startswith("cast:") else "cast:" + look, "height": h}
        else:
            film_cast[cid] = {"puppet": f"cast:story_cast/{cid}", "height": h}
        film_cast[cid]["heads_tall"] = 2.4 if h < 1.35 else 2.8

    # ---------------- positions and acts
    def spot_xy(pid, spot, where):
        g = geo.get(pid, {})
        A = g.get("anchors", {})
        if isinstance(spot, (list, tuple)) and len(spot) >= 2:
            return [float(spot[0]), float(spot[1]), 0.0]
        if isinstance(spot, str):
            if "spot_" + spot in A:
                return [A["spot_" + spot][0], A["spot_" + spot][1], 0.0]
            if spot in A:
                return [A[spot][0], A[spot][1], 0.0]
        probs.err(where, f"spot '{spot}' unknown in place '{pid}'. Use a stage spot (center, left, right, back, back_left, back_right, front_left, front_right, far), an item anchor of the place ({', '.join(sorted(k for k in A if not k.startswith('spot_'))[:25])}) or [x, y].")
        return [0.0, 0.6, 0.0]

    acts, cur = [], {}          # cur[who] = {"pos", "visible", "place"}
    animals = {cid for cid, c in cast.items() if isinstance(c.get("look"), dict) and c["look"].get("animal")}
    first_beat_cast = set((good[0].get("cast") or {}).keys()) if good else set()
    for cid in cast:
        cur[cid] = {"pos": None, "visible": False, "place": None}
    beat_rows = []
    sound = []
    for b in good:
        if not b.get("_place"):
            continue
        pid = b["_pid"]
        t0, t1 = b["_t0"], b["_t1"]
        cut = max(0, round(t0 * FPS) - LEAD) if b["_n"] > 1 else 0
        bc = b.get("cast") or {}
        if not isinstance(bc, dict):
            probs.err(b["_where"], "\"cast\" must be an object: {\"<cast id>\": {\"spot\": ..., \"pose\": ..., \"face\": ...}}")
            bc = {}
        if len(bc) > 5:
            probs.warn(b["_where"], f"{len(bc)} people on stage: more than 5 crowds the frame. Keep the ones the clause is about.")
        pos_now = {}
        for cid, st in bc.items():
            w = f"{b['_where']} cast.{cid}"
            if cid not in cast:
                probs.err(w, f"'{cid}' is not in _film.json cast (have: {', '.join(cast)})")
                continue
            st = st or {}
            p = spot_xy(pid, st.get("spot", "center"), w)
            if st.get("nudge"):
                p = [p[0] + float(st["nudge"][0]), p[1] + float(st["nudge"][1]), 0.0]
            pos_now[cid] = p
            view = st.get("view", "front")
            if view not in VIEWS:
                probs.err(w, f"view '{view}' unknown. Use one of: {', '.join(VIEWS)}")
            face = st.get("face", "standard")
            if face not in FACES and not str(face).startswith("k:"):
                probs.err(w, f"face '{face}' unknown. Close names: {close_names(face, FACES)}. All: catalog/ACTING.md")
            d = st.get("dir")
            if st.get("facing") and st["facing"] in pos_now:
                d = 1 if pos_now[st["facing"]][0] > p[0] else -1
                if view == "front":
                    view = "34"
            if cid in animals:
                pose = st.get("pose", "stand")
                if pose not in ANIMAL_POSES:
                    probs.err(w, f"'{cid}' is an animal: pose must be one of {', '.join(ANIMAL_POSES)} (walking is \"to\" + \"walk\": true)")
                    pose = "stand"
                view, face = "side", "standard"
            else:
                pose, view = resolve_pose(st.get("pose", "stand"), face, view, w, probs)
            state = {"who": cid, "visible": True, "view": view, "pose": pose, "face": face}
            if d is not None:
                state["dir"] = 1 if float(d) >= 0 else -1
            if st.get("prop"):
                state["prop"] = st["prop"]
                state["hand"] = st.get("hand", "R")
            c = cur[cid]
            if c["pos"] is None:              # the very first act of this character: its start position
                acts.append({"who": cid, "at": 0, "pos": rnd3(p), "visible": b["_n"] == 1, "view": state["view"], "pose": pose, "face": face, **({"dir": state["dir"]} if "dir" in state else {})})
                if b["_n"] > 1:
                    acts.append(dict(state, at=cut))
            else:
                if [round(x, 3) for x in c["pos"]] != rnd3(p):
                    acts.append({"who": cid, "at": max(0, cut - 2), "pos": rnd3(p), "move_s": 1.0 / FPS, "linear": True})
                acts.append(dict(state, at=cut))
            c.update(pos=p, visible=True, place=b["_place"], pose=pose, face=face, view=view)
        for cid, c in cur.items():           # everyone else leaves the picture at the cut
            if cid not in bc and c["visible"]:
                acts.append({"who": cid, "at": cut, "visible": False})
                c["visible"] = False
        # later changes inside the beat
        for k, a in enumerate(b.get("acts") or [], 1):
            w = f"{b['_where']} acts[{k}]"
            who = a.get("who")
            if who not in bc:
                probs.err(w, f"'who': '{who}' is not on stage in this beat (cast: {', '.join(bc) or 'nobody'}). Add them to the beat's cast first.")
                continue
            i = W.find(a.get("on", ""), b["_i"], b["_i1"]) if a.get("on") else None
            if i is None:
                probs.err(w, f"\"on\": \"{a.get('on')}\" is not inside this beat's words: \"{W.near(b['_i'], b['_i1'] - b['_i'])}\"")
                continue
            f = max(cut + 1, round(W.w[i]["s"] * FPS) - 2)
            act = {"who": who, "at": f}
            for key in ("pose", "face", "view", "prop", "hand", "dir"):
                if key in a:
                    act[key] = a[key]
            if "face" in act and act["face"] not in FACES and not str(act["face"]).startswith("k:"):
                probs.err(w, f"face '{act['face']}' unknown. Close names: {close_names(act['face'], FACES)}")
            if who in animals:
                if "pose" in act and act["pose"] not in ANIMAL_POSES:
                    probs.err(w, f"'{who}' is an animal: pose must be one of {', '.join(ANIMAL_POSES)}")
                    act.pop("pose")
                act.pop("face", None)
                if isinstance(a.get("walk"), str):
                    a = dict(a, walk=True)
            if "pose" in act and who not in animals:
                act["pose"], v2 = resolve_pose(act["pose"], act.get("face", cur[who].get("face")), act.get("view", cur[who].get("view", "front")), w, probs)
                if v2 != act.get("view", cur[who].get("view")):
                    act["view"] = v2
                cur[who]["pose"] = act["pose"]
            if "face" in act:
                cur[who]["face"] = act["face"]
            if a.get("to") is not None:
                p2 = spot_xy(pid, a["to"], w)
                p_from = pos_now.get(who, cur[who]["pos"]) or p2
                act["pos"] = rnd3(p2)
                act["move_s"] = float(a.get("seconds", 0.8))
                wk = a.get("walk", True)
                if isinstance(wk, str):                   # walk with an animated walk/run/sneak cycle: "A", "B", "C" or "m:run/B"
                    mv = wk if wk.startswith("m:") else f"m:walk/{wk.upper()}"
                    before = cur[who].get("pose", "stand")
                    act["pose"], act["view"] = resolve_pose(mv, act.get("face", cur[who].get("face")), "side", w, probs)
                    act["dir"] = 1 if p2[0] >= p_from[0] else -1
                    act["linear"] = True
                    act["move_s"] = max(act["move_s"], math.dist(p_from[:2], p2[:2]) / 1.1)
                    acts.append(act)
                    act = {"who": who, "at": f + int(act["move_s"] * FPS) + 1, "pose": before, "view": cur[who].get("view", "front")}
                else:
                    act["walk"] = bool(wk)
                pos_now[who] = p2
                cur[who]["pos"] = p2
            if a.get("exit"):
                act["exit"] = True
                cur[who]["visible"] = False
            if a.get("say"):                    # lip-sync this character on these words
                j = W.find(a["say"], b["_i"], b["_i1"])
                if j is None:
                    probs.err(w, f"\"say\": \"{a['say']}\" is not inside this beat's words")
                else:
                    act["say"] = [j, j + len(W.toks(a["say"])) - 1]
            acts.append(act)
        b["_pos"] = pos_now
        beat_rows.append(b)

    # ---------------- camera: one take per beat (a cut), shots inside it are stations
    takes, used_combo = [], {}
    side_flip = 1
    for n, b in enumerate(beat_rows):
        pid, pname = b["_pid"], b["_place"]
        g = geo.get(pid, {})
        A, BX = g.get("anchors", {}), g.get("boxes", {})
        shots = b.get("shots") or [{"frame": "W", "of": next(iter(b.get("cast") or {}), "place")}]
        stations = []
        t0, t1 = b["_t0"], b["_t1"]
        prev_land = t0
        n_sh = len(shots)
        for si, sh in enumerate(shots):
            w = f"{b['_where']} shots[{si + 1}]"
            fr = sh.get("frame", "W")
            if fr not in FRAMINGS:
                probs.err(w, f"frame '{fr}' unknown. Use one of: {', '.join(FRAMINGS)} (catalog/CAMERA.md)")
                fr = "W"
            mv = sh.get("move", "none")
            if mv not in MOVES:
                probs.err(w, f"move '{mv}' unknown. Use one of: {', '.join(MOVES)} (catalog/CAMERA.md)")
                mv = "none"
            # landing time
            if sh.get("on"):
                i = W.find(sh["on"], b["_i"], b["_i1"])
                if i is None:
                    probs.err(w, f"\"on\": \"{sh['on']}\" is not inside this beat's words: \"{W.near(b['_i'], b['_i1'] - b['_i'])}\"")
                    land = t0 + (t1 - t0) * si / max(1, n_sh)
                else:
                    land = W.w[i]["s"]
            elif si == 0:
                land = t0 if mv in ("none", "whip") else min(t1 - 0.3, t0 + max(1.0, min(2.6, (t1 - t0) * 0.55)))
            else:
                land = t0 + (t1 - t0) * si / n_sh
            land = min(max(land, t0), max(t0, t1 - 0.25))
            # side
            side = sh.get("side", "auto")
            if side == "auto":
                side_deg = 14 * side_flip
                side_flip *= -1
            else:
                side_deg = {"front": 0, "left": -28, "right": 28, "far_left": -55, "far_right": 55}.get(side)
                if side_deg is None:
                    probs.err(w, "side must be auto, front, left, right, far_left or far_right")
                    side_deg = 0
            of = sh.get("of", "place")
            subjects = of if isinstance(of, list) else [of]
            # target
            target_kind, pos_aim = None, None
            heights = []
            if all(s in film_cast for s in subjects):
                pts = []
                for s in subjects:
                    p = b["_pos"].get(s)
                    if p is None:
                        probs.err(w, f"'of': '{s}' is not on stage in this beat. Put them in the beat's cast or frame something else.")
                        p = [0, 0.6, 0]
                    pts.append(p)
                    heights.append(film_cast[s]["height"])
                cx = sum(p[0] for p in pts) / len(pts)
                cy = sum(p[1] for p in pts) / len(pts)
                spread = (max(p[0] for p in pts) - min(p[0] for p in pts)) if len(pts) > 1 else 0.0
                if fr in ("O", "P", "A"):
                    probs.err(w, f"frame '{fr}' is for things and places; for people use W, M, C, L or H")
                    fr = "W"
                pos, aim, lens = cam.person(fr, cx, cy, max(heights), side_deg, spread)
                target_kind = "person"
            else:
                sname = subjects[0]
                if sname == "place":
                    big = sorted(BX.values(), key=lambda x: -(x["s"][0] * x["s"][2]))[:4]
                    if big:
                        c = [sum(x["c"][0] for x in big) / len(big), sum(x["c"][1] for x in big) / len(big), 1.4]
                        size = max(max(x["s"][0], x["s"][1]) for x in big)
                    else:
                        c, size = [0, 3.5, 1.4], 6
                    if fr not in ("P", "A"):
                        fr = "P"
                    pos, aim, lens = cam.place(c, min(size, 14), side_deg, high=(fr == "A"))
                    target_kind = "place"
                elif sname in BX or sname in A:
                    bx = BX.get(sname)
                    c = bx["c"] if bx else A[sname]
                    s = bx["s"] if bx else [0.4, 0.4, 0.4]
                    if bx and bx.get("kind") == "journey_map" and fr in ("O", "A", "P"):
                        # a map fills the frame: straight down on a lying map (north up), straight at a wall map
                        lens = cam.base_lens
                        tv, th = math.tan(math.radians(fov_v(lens) / 2)), math.tan(math.radians(cam.hfov(lens) / 2))
                        if s[2] > s[1]:
                            dist = max(s[2] / (2 * tv), s[0] / (2 * th)) * 1.06
                            pos, aim = [c[0], c[1] - dist, c[2]], list(c)
                        else:
                            hgt = max(s[1] / (2 * tv), s[0] / (2 * th)) * 1.06
                            pos, aim = [c[0], c[1] - 0.02, c[2] + hgt], list(c)
                        target_kind = "map"
                    elif fr in ("O",):
                        pos, aim, lens = cam.thing(c, s, side_deg)
                    elif fr in ("P", "A"):
                        pos, aim, lens = cam.place(c, max(s[0], s[1], s[2]), side_deg, high=(fr == "A"))
                    else:
                        # framing a thing like a person-sized subject: W/M/C around its centre
                        hh = max(1.0, min(4.0, s[2] * 1.2))
                        pos, aim, lens = cam.person(fr, c[0], c[1] - s[1] / 2, hh, side_deg)
                        aim[2] = c[2]
                    target_kind = "thing"
                else:
                    names = sorted(set(list(BX) + [k for k in A if not k.startswith("spot_")]))
                    probs.err(w, f"'of': '{sname}' is neither a cast id on stage nor a thing in place '{pid}'. Things here: {', '.join(names[:30])}")
                    pos, aim, lens = cam.place([0, 3.5, 1.4], 6, side_deg)
            if sh.get("lens"):
                lens = float(sh["lens"])
            if sh.get("height") is not None:      # lift / lower the camera (metres) for a stronger angle
                pos[2] = max(0.12, pos[2] + float(sh["height"]))
            own = set(subjects)                    # never let the place's things block the view of the subject
            pos, still = unblock(pos, aim, BX, skip=own)
            if still:
                probs.warn(w, f"the camera looks through {', '.join(still)} and no clear angle was found. Move that thing in _film.json, frame tighter, or pick another side.")
            combo = (pid, fr, tuple(subjects), mv)
            if n and combo == used_combo.get("last") and not b.get("revisit"):
                probs.warn(w, f"same place, framing, subject and move as the beat before ({fr} of {', '.join(map(str, subjects))}). Change the framing/side/move, or set \"revisit\": true if the repeat is on purpose.")
            used_combo["last"] = combo
            st_land = {"at": {"s": round(land, 3)}, "pos": rnd3(pos), "aim": rnd3(aim), "lens": round(lens, 1), "framing": "W" if fr in ("L", "H") else ("P" if fr == "A" else fr),
                       "subject": subjects[0] if target_kind == "person" else None, "shows": [s for s in subjects if s != "place"], "hold": 0.6}
            if not st_land["subject"]:
                st_land.pop("subject")
            # the move: a start station before the landing
            if mv != "none" and not (si == 0 and land <= t0 + 0.05):
                start_t = prev_land if si else t0
                dur_want = MOVES[mv]["seconds"]
                start_t = max(start_t, land - dur_want)
                if land - start_t >= 0.35:
                    spos, saim = move_start(mv, pos, aim, target_kind)
                    mirror = {"track_left": "track_right", "track_right": "track_left", "orbit_left": "orbit_right", "orbit_right": "orbit_left"}.get(mv)
                    if mirror and blockers(spos, saim, BX, skip=own):      # the other way round may be clear
                        s2, a2 = move_start(mirror, pos, aim, target_kind)
                        if not blockers(s2, a2, BX, skip=own):
                            spos, saim = s2, a2
                    if blockers(spos, saim, BX, skip=own):          # the move would start behind a thing: start halfway instead
                        spos = [(spos[i] + pos[i]) / 2 for i in range(3)]
                        saim = [(saim[i] + aim[i]) / 2 for i in range(3)]
                        if blockers(spos, saim, BX, skip=own):
                            spos, saim = list(pos), list(aim)
                            probs.warn(w, f"the '{mv}' move would start behind a thing of the place; it was dropped. Choose another move or side.")
                    st_start = {"at": {"s": round(start_t, 3)}, "pos": rnd3(spos), "aim": rnd3(saim), "lens": round(lens, 1), "framing": st_land["framing"], "hold": 0.05, "lead": LEAD if si == 0 else 2}
                    if "subject" in st_land:
                        st_start["subject"] = st_land["subject"]
                    st_land["travel"] = round(max(0.3, land - start_t - 0.05 - (LEAD - 2) / FPS), 3)
                    if si == 0:
                        st_start["at"] = {"s": round(t0, 3)}
                        st_land["travel"] = round(max(0.3, land - t0 - 0.05), 3)
                    stations.append(st_start)
            elif mv == "whip" and si > 0:
                st_land["travel"] = 0.3
            if si == 0 and (mv == "none" or land <= t0 + 0.05):
                st_land["at"] = {"s": round(t0, 3)}
            stations.append(st_land)
            prev_land = land
        # stations must be in time order and not collide
        stations.sort(key=lambda s: s["at"]["s"])
        for k in range(1, len(stations)):
            if stations[k]["at"]["s"] - stations[k - 1]["at"]["s"] < 0.25:
                stations[k]["at"]["s"] = round(stations[k - 1]["at"]["s"] + 0.25, 3)
        takes.append({"id": f"b{b['_n']:03d}", "place": pname, "stations": stations})
        b["_stations"] = stations

        # sound cues and effects
        if b.get("music") is not None and b["music"] not in MUSIC_SECTIONS:
            probs.err(b["_where"], f"\"music\": \"{b['music']}\" unknown. Use one of: {', '.join(MUSIC_SECTIONS)} (playbook/07-sound-video.md)")
        for k, s in enumerate(b.get("sfx") or [], 1):
            if s.get("name") not in SOUNDS:
                probs.err(f"{b['_where']} sfx[{k}]", f"sound '{s.get('name')}' unknown. Close names: {close_names(s.get('name'), SOUNDS)}. All: catalog/SOUNDS.md")
                continue
            i = W.find(s.get("on", ""), b["_i"], b["_i1"]) if s.get("on") else b["_i"]
            if i is None:
                probs.err(f"{b['_where']} sfx[{k}]", f"\"on\": \"{s.get('on')}\" is not inside this beat's words")
                continue
            sound.append({"t": round(W.w[i]["s"] + float(s.get("offset", 0)), 3), "id": s.get("name"), "gain": s.get("gain"), "dur": s.get("seconds"), "beat": b["_n"]})

    # ---------------- effects, moods, kicks, transitions
    fx, moods, kicks, transitions = [], [], [], []
    TRANS_FRAMES = {"dip": 14, "flash": 8, "iris": 18, "wipe": 14, "steam": 20, "wheel": 20}
    for b in beat_rows:
        pid = b["_pid"]
        tr = b.get("transition")
        if tr:
            if tr not in TRANS_FRAMES:
                probs.err(b["_where"], f"transition '{tr}' unknown. Use one of: {', '.join(TRANS_FRAMES)} (soft: dip, iris, wipe; shock: flash)")
            elif b["_n"] > 1:                    # centred on this beat's cut, which comes LEAD frames before its first word
                transitions.append({"at": max(0, round(b["_t0"] * FPS) - LEAD), "kind": tr, "frames": TRANS_FRAMES[tr]})
        g = geo.get(pid, {})
        A, BX = g.get("anchors", {}), g.get("boxes", {})
        for k, e in enumerate(b.get("fx") or [], 1):
            w = f"{b['_where']} fx[{k}]"
            i = W.find(e.get("on", ""), b["_i"], b["_i1"]) if e.get("on") else b["_i"]
            if i is None:
                probs.err(w, f"\"on\": \"{e.get('on')}\" is not inside this beat's words")
                continue
            kind = e.get("kind", "glint")
            if kind not in FX_KINDS:
                probs.err(w, f"kind '{kind}' unknown. Use one of: {', '.join(FX_KINDS)}")
            tgt = e.get("at")
            if tgt in b["_pos"]:
                p = b["_pos"][tgt]
                pos = [p[0], p[1], film_cast[tgt]["height"] * 0.85]
            elif tgt in BX:
                pos = BX[tgt]["c"]
            elif tgt in A:
                pos = A[tgt]
            else:
                probs.err(w, f"'at': '{tgt}' is not a person on stage or a thing of place '{pid}'")
                continue
            fx.append({"at": {"s": round(W.w[i]["s"], 3)}, "kind": kind, "pos": rnd3(pos), **({"size": e["size"]} if "size" in e else {})})
        if b.get("mood"):
            if b["mood"] not in MOODS:
                probs.err(b["_where"], f"mood '{b['mood']}' unknown. Use one of: {', '.join(MOODS)}")
            moods.append({"at": {"s": round(b["_t0"], 3)}, "look": b["mood"]})
        for k, kw in enumerate([b["kick"]] if isinstance(b.get("kick"), str) else (b.get("kick") or []), 1):
            i = W.find(kw, b["_i"], b["_i1"])
            if i is None:
                probs.err(f"{b['_where']} kick", f"\"{kw}\" is not inside this beat's words")
                continue
            kicks.append({"at": {"s": round(W.w[i]["s"], 3)}, "amp": 1.6})

    # ---------------- the film
    places_out = {}
    for (pid, light, _bn), pname in variants.items():
        base, over = LIGHTS[light]
        places_out[pname] = {"set": pname, "light": base, "backdrop": 40.0 if places[pid].get("type", "outdoor") == "outdoor" else 9.0}
        if over:
            places_out[pname]["light_over"] = over
    from words import caption_rule
    cap = {"y": 0.715, "size": 0.039} if fmt == "vertical" else {"y": 0.885, "size": 0.056}
    cap.update(caption_rule(lang, fmt))
    if lang in NO_SPACE:
        cap["sep"] = ""
    if lang in ("ar", "he", "fa", "ur"):
        cap["rtl"] = True
    cap.update(film_card.get("caption") or {})
    film = {
        "title": film_card.get("title", proj.name), "fps": FPS, "size": [cam.W, cam.H], "words": "words.json",
        "end": int(math.ceil(end_t * FPS)),
        "puppet_pkg": [os.path.relpath(CODE_DIR, work).replace("\\", "/"), "cast"],
        "caption": cap,
        "cast": film_cast, "places": places_out, "props": {},
        "takes": takes, "acts": acts, "fx": fx, "moods": moods, "kicks": kicks, "transitions": transitions,
        "tween": {"frames": 4, "ease": "out"},
    }
    if film_card.get("captions") is False:
        film["caption"] = {"y": 2.0}
    (work / "film.json").write_text(json.dumps(film, ensure_ascii=False, indent=1), encoding="utf-8")
    (work / "sound.json").write_text(json.dumps({"cues": sound, "places": {b["_n"]: b["_pid"] for b in beat_rows}, "beats": [[b["_n"], b["_t0"], b["_t1"], b["_pid"]] for b in beat_rows]}, ensure_ascii=False, indent=1), encoding="utf-8")
    rows = []
    for b in beat_rows:
        rows.append({"n": b["_n"], "where": b["_where"], "t0": round(b["_t0"], 3), "t1": round(b["_t1"], 3), "place": b["_pid"], "light": b["_place"],
                     "text": ("" if lang in NO_SPACE else " ").join(x["w"] for x in W.w[b["_i"]:b["_i1"]]), "idea": b.get("idea", ""), "says": b.get("says", ""),
                     "music": b.get("music"),
                     "cast": list((b.get("cast") or {}).keys()), "shots": [{k: v for k, v in s.items()} for s in (b.get("shots") or [])],
                     "stations": [s["at"]["s"] for s in b.get("_stations", [])]})
    (work / "beats.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    chapters = [(b["_t0"], b["chapter"]) for b in beat_rows if b.get("chapter")]
    if chapters:                                   # YouTube chapters: the first must start at 00:00
        lines = [f"{int(t // 60):02d}:{int(t % 60):02d} {name}" for t, name in chapters]
        if chapters[0][0] > 0.5:
            lines[0] = "00:00 " + chapters[0][1]
        (work / "chapters.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return finish(proj, probs, film, beat_rows)


def move_start(mv, pos, aim, kind):
    """where a move starts so that it ARRIVES at (pos, aim)"""
    d = [pos[i] - aim[i] for i in range(3)]
    dist = math.sqrt(sum(x * x for x in d)) or 1.0
    if mv == "push_in":
        return [aim[i] + d[i] * 1.75 for i in range(3)], list(aim)
    if mv == "pull_out":
        return [aim[i] + d[i] * 0.55 for i in range(3)], list(aim)
    if mv == "crane_down":
        return [pos[0] - d[0] * 0.4, pos[1] + d[1] * 0.4, pos[2] + max(2.5, dist * 0.9)], [aim[0], aim[1], aim[2] - 0.2]
    if mv == "crane_up":
        return [pos[0], pos[1], max(0.15, pos[2] - max(0.8, dist * 0.35))], [aim[0], aim[1], aim[2] + 0.35]
    if mv in ("orbit_left", "orbit_right"):
        a = math.radians(-50 if mv == "orbit_left" else 50)
        x, y = d[0], d[1]
        return [aim[0] + x * math.cos(a) - y * math.sin(a), aim[1] + x * math.sin(a) + y * math.cos(a), pos[2]], list(aim)
    if mv in ("track_left", "track_right"):
        s = -1 if mv == "track_left" else 1
        rx, ry = d[1], -d[0]
        n = math.hypot(rx, ry) or 1
        k = max(1.0, dist * 0.45) * s
        return [pos[0] + rx / n * k, pos[1] + ry / n * k, pos[2]], [aim[0] + rx / n * k * 0.6, aim[1] + ry / n * k * 0.6, aim[2]]
    if mv == "fly_in":
        return [aim[i] + d[i] * 3.2 for i in range(2)] + [pos[2] + max(3.0, dist * 1.2)], [aim[0], aim[1], aim[2] - 0.3]
    if mv == "tilt_down":
        return list(pos), [aim[0], aim[1], aim[2] + max(1.5, dist * 0.6)]
    if mv == "tilt_up":
        return list(pos), [aim[0], aim[1], max(0.0, aim[2] - max(1.2, dist * 0.5))]
    return list(pos), list(aim)


def finish(proj, probs, film, beat_rows):
    work = Path(proj) / "work"
    plan = {"fail": None, "warn": None, "lines": []}
    if film is not None and not probs.errors:
        r = subprocess.run([sys.executable, str(ENGINE / "tools" / "film_plan.py"), "check", str(work / "film.json")],
                           capture_output=True, text=True, encoding="utf-8", errors="replace")
        out = (r.stdout or "") + (r.stderr or "")
        m = re.search(r"RESULT: (\d+) FAIL, (\d+) WARN", out)
        if r.returncode not in (0, 1) and not m:
            probs.err("engine plan check", "film_plan.py crashed:\n" + out[-1500:])
        if m:
            plan["fail"], plan["warn"] = int(m.group(1)), int(m.group(2))
            plan["lines"] = [ln.strip() for ln in out.splitlines() if ln.strip().startswith(("FAIL", "WARN"))]
    seconds = round(film["end"] / FPS, 2) if film else 0
    rep = [f"# Compile report - {Path(proj).name}", "", f"- beats: {len(beat_rows)}", f"- length: {seconds} s", ""]
    if probs.errors:
        rep += ["## ERRORS (fix every one, then compile again)", ""] + [f"- {e}" for e in probs.errors] + [""]
    if probs.warnings:
        rep += ["## Warnings (fix them unless the playbook says the case is fine)", ""] + [f"- {w}" for w in probs.warnings] + [""]
    if plan["lines"]:
        rep += ["## Engine plan gates (advisory; tuned on vertical 30 fps shorts)", ""] + [f"- {ln}" for ln in plan["lines"]] + [""]
    (work).mkdir(parents=True, exist_ok=True)
    (work / "compile_report.md").write_text("\n".join(rep), encoding="utf-8")
    res = {"ok": not probs.errors, "errors": probs.errors, "warnings": probs.warnings, "beats": len(beat_rows), "seconds": seconds,
           "engine_gates": {"fail": plan["fail"], "warn": plan["warn"]}, "report": str(work / "compile_report.md")}
    return res


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    res = compile_project(sys.argv[1])
    print(json.dumps(res, ensure_ascii=False, indent=1))
    sys.exit(0 if res["ok"] else 1)
