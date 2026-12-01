"""vocab.py - every name a card may use. Engine names come from catalog/vocab.json (tools/build_vocab.mjs reads them
from the character kit); camera, light, mood and effect names are defined here. catalog/*.md shows them with pictures."""
import difflib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
_V = json.loads((ROOT / "catalog" / "vocab.json").read_text(encoding="utf-8"))

POSES = set(_V["poses"])
FACES = set(_V["faces"]) | set(_V["kit_faces"])
FORMS = _V["forms"]
SIZES = _V["sizes"]
HAIRS = set(_V["hair"])
HATS = set(_V["hats"])
HELMETS = _V["helmets"]
MORE_HATS = set(_V.get("more_hats", []))
MORE_HELMETS = set(_V.get("more_helmets", []))
BEARDS = _V["beards"]
STACHES = _V["staches"]
ACCESSORIES = _V["accessories"]
OUTFITS = _V["outfits"]
CAST_SHEETS = set(_V["cast"])
HELD = _V["held_objects"]
VIEWS = ["front", "34", "side", "back"]
# 2D animals (kit/animals.mjs): kind -> default height (m); their poses
ANIMALS = {"horse": 1.7, "buffalo": 1.45, "elephant": 2.9, "dog": 0.6, "chicken": 0.42, "pigeon": 0.32, "pig": 0.75}
ANIMAL_POSES = ["stand", "run", "eat", "lie", "sit", "fly"]

# our light names -> (engine preset, override of its colours). Pick by the story clock and the mood of the place.
LIGHTS = {
    "day": ("day", None),
    "morning": ("morning", None),
    "golden": ("golden", None),
    "night": ("night", {"top": "#0d1538", "hor": "#33487e", "sun": "#b4c6ff", "si": 1.5, "amb": "#5a6aa8", "ai": 1.6, "tint": "#d4dcff"}),
    "interior": ("interior", None),
    "snow_day": ("day", {"top": "#9fc3e8", "hor": "#e8f0f8", "sun": "#ffffff", "si": 2.2, "amb": "#c8d8ee", "ai": 1.4, "tint": "#f4f8ff"}),
    "snow_night": ("night", {"top": "#0e1a44", "hor": "#3c5592", "sun": "#bcd0ff", "si": 1.6, "amb": "#6676b4", "ai": 1.8, "tint": "#d8e0ff"}),
    "dawn": ("morning", {"top": "#5a6fa8", "hor": "#f6c7a0", "sun": "#ffd6b0", "si": 1.8, "amb": "#a8b0d0", "ai": 1.2, "tint": "#fff0e4"}),
    "dusk": ("golden", {"top": "#3a3a6a", "hor": "#f0a070", "sun": "#ff9a5a", "si": 1.9, "amb": "#7a6a9a", "ai": 1.1, "tint": "#ffd8c0"}),
    "overcast": ("day", {"top": "#8a96a4", "hor": "#c4cad2", "sun": "#e8ecf0", "si": 1.3, "amb": "#a8b0bc", "ai": 1.6, "tint": "#f2f4f6"}),
    "rain": ("day", {"top": "#5a6470", "hor": "#9aa4ae", "sun": "#c8d0d8", "si": 1.0, "amb": "#7a8490", "ai": 1.5, "tint": "#e4e8ee"}),
    "jungle": ("day", {"top": "#5a9a6a", "hor": "#cfe6b8", "sun": "#fff2c8", "si": 2.3, "amb": "#9ab88a", "ai": 1.3, "tint": "#f6fff0"}),
    "desert": ("day", {"top": "#4a90d0", "hor": "#f4dca8", "sun": "#fff0d0", "si": 2.8, "amb": "#d8c8a0", "ai": 1.3, "tint": "#fff8ec"}),
    "battle": ("golden", {"top": "#4a4a4a", "hor": "#a08870", "sun": "#ffc890", "si": 1.7, "amb": "#7a6a5a", "ai": 1.2, "tint": "#ffeedd"}),
    "moonlight": ("night", {"top": "#0a1030", "hor": "#26386a", "sun": "#b8c8ff", "si": 1.2, "amb": "#4a5a96", "ai": 1.4, "tint": "#c4ceff"}),
    "interior_lamp": ("interior", {"top": "#140e0a", "hor": "#3a2a1c", "sun": "#ffcf8a", "si": 1.1, "amb": "#4a3a2a", "ai": 1.0, "tint": "#ffe2b8"}),
    "interior_day": ("interior", {"top": "#3a3430", "hor": "#8a7a6a", "sun": "#fff2dc", "si": 1.8, "amb": "#9a8a7a", "ai": 1.4, "tint": "#fff8f0"}),
    "interior_cold": ("interior", {"top": "#1a2230", "hor": "#3a4a5a", "sun": "#cfe0ff", "si": 1.2, "amb": "#4a5a6a", "ai": 1.2, "tint": "#e8f0ff"}),
    "office": ("interior", {"top": "#2a2a2a", "hor": "#6a6a5a", "sun": "#fff6e0", "si": 1.6, "amb": "#8a8a7a", "ai": 1.4, "tint": "#fffaf0"}),
}

# framings: k = (distance x height, camera height x height, aim height x height) for a person, tuned on the engine's 24 mm portrait camera
FRAMINGS = {
    "W": {"k": (1.70, 0.30, 0.71), "what": "whole body, low camera (knee) - the default acting shot"},
    "M": {"k": (1.32, 0.55, 0.72), "what": "medium: knees/waist up - two people talking, a gesture"},
    "C": {"k": (0.885, 0.92, 0.75), "what": "close: head and shoulders - a feeling, a reaction, a quoted line"},
    "L": {"k": (1.45, 0.12, 0.80), "what": "low hero angle: camera near the ground looking up - power, threat, a tall guard"},
    "H": {"k": (2.30, 1.55, 0.55), "what": "high angle looking down at a person - small, trapped, defeated"},
    "O": {"k": None, "what": "object insert: close on a THING (a board, a letter, a map, a parcel) - its box decides the distance"},
    "P": {"k": None, "what": "place: wide establishing view of a place or a big thing (camp, palace, ship)"},
    "A": {"k": None, "what": "aerial: high above, looking down on a place - the whole camp, a map-like view"},
    "B": {"k": None, "what": "battle view: high three-quarter view over a big scene (a river battle, an army, a fleet) - nothing hides behind anything"},
}

# moves: how the camera ARRIVES at the shot's framing (it lands on the shot's "on" word)
MOVES = {
    "none": {"seconds": 0.0, "what": "no move of its own: a cut (first shot) or a glide from the previous shot"},
    "push_in": {"seconds": 1.6, "what": "starts wider and moves closer - attention, realisation, tension"},
    "pull_out": {"seconds": 1.8, "what": "starts close and backs away - reveal the situation around the subject"},
    "crane_down": {"seconds": 2.2, "what": "comes down from high above - arriving in a place, opening a chapter"},
    "crane_up": {"seconds": 2.0, "what": "rises from low - hope, scale, a figure growing in importance"},
    "orbit_left": {"seconds": 2.4, "what": "circles 50 degrees around the subject from the left - a decision, inspection"},
    "orbit_right": {"seconds": 2.4, "what": "circles 50 degrees around the subject from the right"},
    "track_left": {"seconds": 2.0, "what": "slides sideways from the left - following, passing along a row"},
    "track_right": {"seconds": 2.0, "what": "slides sideways from the right"},
    "fly_in": {"seconds": 2.8, "what": "a long flight from far and high down to the subject - the big opening move"},
    "tilt_down": {"seconds": 1.6, "what": "looks down from above the subject onto it (sign, tower, sky to person)"},
    "tilt_up": {"seconds": 1.6, "what": "looks up from the ground to the subject (boots to face, base to tower top)"},
    "whip": {"seconds": 0.3, "what": "a very fast travel from the previous shot - surprise, comic snap"},
}

# SOUND (tools/sound.py, the RicksClips way). Names a card may use in "sfx": [{"on", "name"}], place "ambience", "music".
SOUNDS = ["whoosh", "whoosh_long", "whoosh_fast", "swish", "ding", "chime", "bell", "triangle", "pop", "boing", "thud", "impact",
          "boom", "explosion", "crack", "gunshot", "hammer", "stamp", "knock", "clink", "chain", "creak", "door", "splash", "drop",
          "water", "paper", "pen", "rustle", "grab", "steps", "steps_snow", "steps_wood", "run", "march", "oof", "whoa", "gasp",
          "cheer", "crowd", "applause", "engine", "plane", "train", "drumroll", "timpani", "cymbal", "stab", "clock", "flag"]
BEDS = ["wind", "cold_wind", "birds", "night", "rain", "sea", "river", "jungle", "battle", "crowd", "room", "fire", "office", "none"]
# one melody per film: mood -> key (MIDI of the tonic), mode, tempo, lead instrument, percussion, bass on root+fifth
MUSIC_MOODS = {
    "comic":   {"key": 58, "mode": "major", "bpm": 116, "lead": "glock", "perc": True, "bass_fifth": True},
    "heroic":  {"key": 62, "mode": "major", "bpm": 104, "lead": "horn", "perc": True, "bass_fifth": True},
    "warm":    {"key": 65, "mode": "major", "bpm": 84, "lead": "musicbox", "perc": False, "bass_fifth": False},
    "tense":   {"key": 62, "mode": "minor", "bpm": 92, "lead": "pluck", "perc": True, "bass_fifth": False},
    "sad":     {"key": 57, "mode": "minor", "bpm": 72, "lead": "vibes", "perc": False, "bass_fifth": False},
    "mystery": {"key": 64, "mode": "minor", "bpm": 80, "lead": "vibes", "perc": False, "bass_fifth": True},
    "march":   {"key": 58, "mode": "major", "bpm": 120, "lead": "fife", "perc": True, "bass_fifth": True},
}
MUSIC_SECTIONS = ["hook", "story", "low", "build", "silence", "hit", "payoff"]

FX_KINDS = ["glint", "glow", "shine", "coin_glint", "spark", "dust_puff", "dust_hit", "smoke", "steam", "paper_flutter", "letter",
            "knock", "stamp", "hit", "clank", "kick", "sweat", "drop", "ink", "scream", "ring", "sound"]
MOODS = ["warm_up", "warm_glow", "gold_wash", "cool_blue", "cold", "flash_red", "red", "spot_hero", "dark"]


# ANIMATED MOTIONS (the RicksClips motion library, engine/templates/motion_styles): "pose": "m:<action>" or "m:<action>/<A|B|C>"
MOTIONS = _V.get("motions", {})
MOTION_ACTIONS = sorted({m["action"] for m in MOTIONS.values()})
FACE_FEELING = {  # our faces -> the motion library's feeling words
    "k:happy": "happy", "delight": "happy", "k:laugh": "happy", "giggle": "happy", "k:excited": "excited", "hype": "excited",
    "k:proud": "proud", "proud": "proud", "smug": "smug", "k:smirk": "smug", "k:smug": "smug", "cool": "cool", "gloat": "smug",
    "k:scared": "scared", "terrified": "scared", "k:nervous": "nervous", "awkward": "awkward", "k:nervousSmile": "nervous", "eek": "panic",
    "scream": "panic", "k:shocked": "surprised", "k:surprised": "surprised", "jawdrop": "surprised", "amazed": "surprised",
    "k:angry": "angry", "rage": "angry", "k:furious": "furious", "angryFist": "angry", "fury": "angry", "k:frustrated": "annoyed",
    "k:sad": "sad", "k:crying": "sad", "wail": "sad", "deadInside": "dead inside", "k:sleepy": "tired", "tired": "tired",
    "sus": "suspicious", "k:skeptical": "suspicious", "judging": "suspicious", "k:think": "thinking", "k:concentrate": "determined",
    "confused": "confused", "k:confused": "confused", "curious": "curious", "standard": "neutral", "k:standard": "neutral",
}


def pick_motion(action, face=None, view=None):
    """the best style of an action for a face and a camera view (like the library's own pick())"""
    feel = FACE_FEELING.get(face or "", None)
    best, best_s = None, -99
    for k, m in MOTIONS.items():
        if m["action"] != action:
            continue
        s = 0.0
        if feel and feel in m["feelings"]:
            s += 3 - 0.5 * m["feelings"].index(feel)
        if view:
            s += 2 if view in m["views"] else -1
        if s > best_s:
            best, best_s = k, s
    return best


def motion_view(mid, view):
    """the view a motion can be drawn in, closest to the wanted one"""
    vs = MOTIONS.get(mid, {}).get("views", ["side", "front"])
    if view in vs:
        return view
    if view == "34" and "front" in vs:
        return "front"
    return "side" if "side" in vs else vs[0]


def close_names(name, pool, n=6):
    pool = list(pool)
    got = difflib.get_close_matches(str(name), pool, n=n, cutoff=0.45)
    if not got:
        low = str(name).lower()
        got = [p for p in pool if low[:3] and low[:3] in p.lower()][:n]
    return ", ".join(got) if got else "(none close - see the catalog)"
