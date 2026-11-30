#!/usr/bin/env python3
"""sound.py - the soundtrack, made the RicksClips way.

    python tools/sound.py projects/<slug>          (or: python tools/make.py projects/<slug> audio)

Method (RicksClips sound department, engine/templates/audio/cues.md and the sound-designer brief):
- every sound is original, synthesized in numpy with the RicksClips kit (engine/templates/audio: dsp.py, instruments.py,
  sfx_gen.py - CC BY 4.0);
- an SFX on EVERY action and effect, timed to the frame from the baked film (camera flights -> whoosh, object inserts and
  glints -> ding, face changes -> pop, walks -> footsteps, poses -> contact sounds, kicks -> impacts) plus the cards' own
  `sfx`; quieter when the camera is far, a room or valley reverb send;
- an ambience bed per place (wind, cold wind, birds, night insects, rain, sea, river, jungle, battle, crowd, room, fire);
- ONE original melody per film, composed here: stated in the hook, a minor variation at the low point, back in full on
  the payoff; ~10 LU under the voice and ducked a further 3 dB while the voice speaks;
- voice gain only (no EQ, no compression); master -15 LUFS integrated, true peak <= -1.2 dBTP (4x oversampled look-ahead
  limiter).
Reads  work/film.json, work/out/plan/{camera,performance}_baked.json, work/beats.json, work/sound.json, work/words.json,
       work/voice.wav, cards/_film.json ("music", places' "ambience")
Writes work/mix.wav, work/stems/{voice,music,sfx,beds}.wav, work/sfx_cues.json, work/sound_report.md
"""
import hashlib
import json
import math
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy import ndimage, signal

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "engine" / "templates" / "audio"))
sys.path.insert(0, str(ROOT / "tools"))
from dsp import (SR, ns, rng, dbg, lp, hp, bp, colored, smooth_noise, fades, pan, st, place, make_ir, convolve_st,  # noqa: E402
                 integrated, momentary_max, true_peak, write_wav)
import instruments as I                                                       # noqa: E402
import sfx_gen as G                                                            # noqa: E402
from vocab import SOUNDS, BEDS, MUSIC_MOODS, MUSIC_SECTIONS                   # noqa: E402

TARGET_LUFS = -15.0
CEIL_DBTP = -1.2
DUCK_DB = -3.0
SFX_DB = -6.0          # RicksClips: every event sits 6 dB under its "naive" level


# ============================================================================== small generators (built on the kit)
def _n(d):
    return np.zeros(ns(d))


def pop(r, f0=None):
    f0 = f0 or r.uniform(520, 720)
    t = np.arange(ns(0.09)) / SR
    f = f0 * np.exp(-t / 0.035) + 180
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.028)
    return fades(y + 0.2 * hp(colored(len(t), r), 2000) * np.exp(-t / 0.006), 0.0005, 0.02)


def boing(r):
    t = np.arange(ns(0.55)) / SR
    f = 220 * (1 + 0.35 * np.sin(2 * np.pi * 9 * t) * np.exp(-t / 0.25)) * (1 + 0.6 * np.exp(-t / 0.05))
    return fades(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.22), 0.001, 0.05)


def ding(r, midi=None, vel=0.8):
    return I.glock(I.m2f(midi or r.choice([88, 91, 93, 96])), vel=vel, r=r, dur=1.6)


def chime(r):
    y = _n(1.8)
    for k, m in enumerate([84, 88, 91, 96]):
        g = I.glock(I.m2f(m), vel=0.6 + 0.1 * k, r=r, dur=1.4)
        a = ns(0.07 * k)
        y[a:a + len(g)] += g[: len(y) - a]
    return y


def rustle(r, dur=0.35, bright=1.0):
    n = ns(dur)
    env = np.interp(np.arange(n), [0, n * 0.2, n * 0.6, n], [0, 1, 0.6, 0]) * (0.6 + 0.4 * smooth_noise(n, r, 18))
    return bp(colored(n, r, -0.5), 900 * bright, 5200 * bright) * env


def paper(r, dur=0.45):
    y = rustle(r, dur, 1.2)
    for _ in range(int(dur * 14)):
        a = ns(r.uniform(0, dur - 0.02))
        y[a:a + ns(0.012)] += hp(colored(ns(0.012), r), 2500) * r.uniform(0.4, 1.0) * 1.5
    return y


def pen(r, dur=1.0):
    n = ns(dur)
    env = np.clip(smooth_noise(n, r, 9) * 1.4, 0, 1)
    return bp(colored(n, r, 0.3), 2500, 7000) * env * 0.6


def thud(r, big=1.0):
    t = np.arange(ns(0.35)) / SR
    body = np.sin(2 * np.pi * (70 + 60 * np.exp(-t / 0.03)) * t) * np.exp(-t / 0.08)
    return fades((body + 0.35 * lp(colored(len(t), r), 900) * np.exp(-t / 0.03)) * big, 0.0005, 0.05)


def boom(r, dur=2.2, far=False):
    n = ns(dur)
    t = np.arange(n) / SR
    y = lp(colored(n, r, -1.0), 180 if far else 420, 2) * np.exp(-t / (0.6 if far else 0.45)) * 4
    if not far:
        c = G.wood_crack(r)
        y[: len(c)] += c[:n] * 0.5
    return fades(y, 0.002, 0.3)


def explosion(r):
    y = boom(r, 2.6)
    for _ in range(14):                                   # debris
        c = G.clink(r, r.uniform(1500, 3500), 0.08, 0.6) if r.uniform() < 0.5 else thud(r, 0.25)
        a = ns(r.uniform(0.35, 1.6))
        y[a:a + len(c)] += c[: len(y) - a] * r.uniform(0.1, 0.35)
    return y


def gunshot(r):
    t = np.arange(ns(0.6)) / SR
    crack = hp(colored(len(t), r), 900) * np.exp(-t / 0.012) * 2.2
    body = lp(colored(len(t), r, -1), 600) * np.exp(-t / 0.09)
    return fades(crack + body, 0.0002, 0.1)


def drop(r):
    t = np.arange(ns(0.12)) / SR
    f = 900 + 1700 * (1 - np.exp(-t / 0.02))                    # a water drop: a quick upward chirp
    return fades(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.03), 0.0005, 0.02)


def gasp(r):
    return lp(G.whoa(r, dur=0.35), 3000) * 0.6


def engine_hum(r, dur=3.0, f0=38.0, rough=0.25):
    n = ns(dur)
    t = np.arange(n) / SR
    f = f0 * (1 + 0.02 * smooth_noise(n, r, 1.5))
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * ph) / k ** 0.8 for k in range(1, 9))
    y = y * (1 + rough * smooth_noise(n, r, 22)) + 0.3 * lp(colored(n, r, -1), 300)
    return fades(lp(y, 1400) * 0.4, 0.4, 0.6)


def plane(r, dur=4.0):
    return engine_hum(r, dur, 95.0, 0.5) * 0.8 + G.whoosh(dur, r, peak=0.5, f_lo=200, f_hi=1200) * 0.6


def train(r, dur=3.0):
    y = engine_hum(r, dur, 30.0, 0.2) * 0.6
    k = 0
    while k * 0.32 < dur - 0.2:
        c = thud(r, 0.5) + G.clink(r, r.uniform(900, 1400), 0.06, 0.4) * 0.4
        a = ns(k * 0.32 + (0.1 if k % 2 else 0))
        y[a:a + len(c)] += c[: len(y) - a]
        k += 1
    return y


def clock(r, dur=3.0):
    y = _n(dur)
    for k in range(int(dur)):
        c = G.clink(r, 2800 if k % 2 else 2400, 0.05, 0.5)
        a = ns(k + 0.05)
        y[a:a + len(c)] += c[: len(y) - a]
    return y


def steps(r, dur=1.5, kind="ground", rate=0.27):
    y = _n(dur + 0.4)
    k = 0
    while k * rate < dur:
        if kind == "snow":
            s = bp(colored(ns(0.16), r, 0.2), 500, 4000) * np.exp(-np.arange(ns(0.16)) / SR / 0.05) * 0.8
            s += lp(thud(r, 0.25), 300)[: len(s)]
        elif kind == "wood":
            s = G.boot(r, 0.55)
        else:
            s = G.stroll_step(r, 0.5)
        a = ns(k * rate + r.uniform(-0.01, 0.01))
        y[a:a + len(s)] += s[: len(y) - a] * (0.8 + 0.2 * (k % 2))
        k += 1
    return y


def crowd(r, dur=2.5, people=8, cheer=False):
    out = np.zeros((2, ns(dur)))
    for v in range(people):
        base, scale = (r.uniform(100, 150), 1.0) if v % 2 else (r.uniform(180, 240), 1.15)
        if cheer:
            h = G.hurrah(r, base, scale)
            place(out, pan(lp(h, 4000) * r.uniform(0.4, 1.0), r.uniform(-0.8, 0.8)), r.uniform(0, 0.6))
        else:
            y = G.babble(dur, r, base, scale, r.uniform(3.6, 4.8), r.uniform(0.55, 0.8), fmax=3400)
            out += pan(lp(y, 3000) * r.uniform(0.3, 1.0), r.uniform(-0.85, 0.85))
    return fades(out, 0.08, 0.4)


def drumroll(r, dur=1.5, v0=0.2, v1=0.9):
    """snare buzz roll: the kit gives the strokes (t, vel), each stroke is a buzz snare hit"""
    y = np.zeros((2, ns(dur + 0.5)))
    for t, v in I.snare_roll(0.0, dur, v0, v1, r):
        place(y, st(I.snare(v, r, 0.18, buzz=True)), t)
    return y


def march(r, dur=2.0):
    """a column of boots, one stomp per half second (the kit's column_stomp)"""
    y = np.zeros((2, ns(dur + 0.8)))
    for k in range(max(1, int(dur / 0.5))):
        x, pre = G.column_stomp(r, 1.0, k % 2, boots=12)
        place(y, x, max(0.0, k * 0.5 - pre))
    return y


def stab(r, root=58):
    y = _n(1.2)
    for m in (root, root + 4, root + 7, root + 12):
        b = I.brass(I.m2f(m), 0.5, vel=0.85, r=r, kind="stab")
        y[: len(b)] += b[: len(y)]
    return y


GEN = {
    "whoosh": lambda r, d: G.whoosh(d or 0.8, r),
    "whoosh_long": lambda r, d: G.whoosh(d or 2.2, r, peak=0.45, f_lo=220, f_hi=1500, width=1.0, tail=0.4),
    "whoosh_fast": lambda r, d: G.whoosh(d or 0.35, r, peak=0.4, f_lo=600, f_hi=3200, width=0.6, tail=0.12),
    "swish": lambda r, d: G.whoosh(d or 0.3, r, peak=0.5, f_lo=900, f_hi=4000, width=0.5, tail=0.08) * 0.6,
    "ding": lambda r, d: ding(r), "chime": lambda r, d: chime(r),
    "bell": lambda r, d: I.vibes(I.m2f(r.choice([76, 79, 81])), vel=0.8, r=r, dur=2.2),
    "triangle": lambda r, d: I.triangle(0.7, r, 1.6),
    "pop": lambda r, d: pop(r), "boing": lambda r, d: boing(r),
    "thud": lambda r, d: thud(r), "impact": lambda r, d: thud(r, 1.3) + G.wood_crack(r) * 0.25, "boom": lambda r, d: boom(r, far=True),
    "explosion": lambda r, d: explosion(r), "crack": lambda r, d: G.wood_crack(r), "gunshot": lambda r, d: gunshot(r),
    "hammer": lambda r, d: G.hammer_hit(r, 1.0), "stamp": lambda r, d: G.hammer_hit(r, 0.5), "knock": lambda r, d: np.concatenate([G.hammer_hit(r, 0.3)[: ns(0.18)], G.hammer_hit(r, 0.35)]),
    "clink": lambda r, d: G.clink(r), "chain": lambda r, d: G.rattle(d or 1.0, r), "creak": lambda r, d: G.creak(d or 0.6, r),
    "door": lambda r, d: np.concatenate([G.creak(0.5, r), thud(r, 0.8)]),
    "splash": lambda r, d: G.splash_big(r), "drop": lambda r, d: drop(r), "water": lambda r, d: G.water_bed(d or 3.0, r),
    "paper": lambda r, d: paper(r), "pen": lambda r, d: pen(r, d or 1.0), "rustle": lambda r, d: rustle(r), "grab": lambda r, d: rustle(r, 0.18) + G.push_thump(r) * 0.4,
    "steps": lambda r, d: steps(r, d or 1.5), "steps_snow": lambda r, d: steps(r, d or 1.5, "snow"), "steps_wood": lambda r, d: steps(r, d or 1.5, "wood"),
    "run": lambda r, d: steps(r, d or 1.5, "ground", 0.17), "march": lambda r, d: march(r, d or 2.0),
    "oof": lambda r, d: G.oof(r), "whoa": lambda r, d: G.whoa(r), "gasp": lambda r, d: gasp(r),
    "cheer": lambda r, d: crowd(r, d or 2.5, 10, cheer=True), "crowd": lambda r, d: crowd(r, d or 3.0, 10),
    "applause": lambda r, d: G.applause(d or 2.5, r, 30),
    "engine": lambda r, d: engine_hum(r, d or 3.0), "plane": lambda r, d: plane(r, d or 4.0), "train": lambda r, d: train(r, d or 3.0),
    "drumroll": lambda r, d: drumroll(r, d or 1.5),
    "timpani": lambda r, d: I.timpani(I.m2f(41), 0.9, r), "cymbal": lambda r, d: I.cymbal(0.8, r), "stab": lambda r, d: stab(r),
    "clock": lambda r, d: clock(r, d or 3.0), "flag": lambda r, d: G.flag_flutter(d or 2.0, r),
}
# naive level of each sound: LU of its loudest moment relative to the voice (before SFX_DB)
NAIVE = {"whoosh": -2, "whoosh_long": -2, "whoosh_fast": -2, "swish": -6, "ding": -1, "chime": -1, "bell": -2, "triangle": -3,
         "pop": -3, "boing": -2, "thud": 0, "impact": 2, "boom": 0, "explosion": 3, "crack": 1, "gunshot": 2, "hammer": 0,
         "stamp": 0, "knock": -1, "clink": -3, "chain": -3, "creak": -4, "door": -2, "splash": 1, "drop": -6, "water": -6,
         "paper": -5, "pen": -9, "rustle": -9, "grab": -6, "steps": -9, "steps_snow": -9, "steps_wood": -8, "run": -7,
         "march": -3, "oof": 0, "whoa": 0, "gasp": -4, "cheer": 0, "crowd": -4, "applause": -2, "engine": -6, "plane": -3,
         "train": -4, "drumroll": -3, "timpani": -2, "cymbal": -3, "stab": -1, "clock": -8, "flag": -8}
assert set(GEN) == set(SOUNDS) == set(NAIVE), (set(GEN) ^ set(SOUNDS), set(NAIVE) ^ set(SOUNDS))


# ============================================================================== beds
def _loop(gen, dur, r, seg=14.0):
    """long beds: synthesize `seg` seconds once and tile it with 1 s crossfades"""
    if dur <= seg:
        return st(gen(dur, r))
    x = st(gen(seg, r))
    n, xf = ns(dur), ns(1.0)
    out = np.zeros((2, n))
    pos, k = 0, 0
    w = np.ones(x.shape[1])
    w[:xf] = np.linspace(0, 1, xf)
    w[-xf:] = np.linspace(1, 0, xf)
    while pos < n:
        m = min(x.shape[1], n - pos)
        out[:, pos:pos + m] += (x * w)[:, :m]
        pos += x.shape[1] - xf
        k += 1
    return out


def rain_bed(dur, r):
    n = ns(dur)
    y = hp(colored(n, r, -0.3), 700) * 0.5 * (0.85 + 0.15 * smooth_noise(n, r, 0.4))
    return y + G.bubbles(dur, r, 60, 1800, 6000, (0.003, 0.008)) * 0.25


def fire_bed(dur, r):
    n = ns(dur)
    y = lp(colored(n, r, -1.2), 400) * 0.3
    for _ in range(int(dur * 9)):
        a = ns(r.uniform(0, dur - 0.02))
        y[a:a + ns(0.006)] += hp(colored(ns(0.006), r), 1500) * r.uniform(0.3, 1.2)
    return y


def room_bed(dur, r):
    return lp(colored(ns(dur), r, -1.0), 350) * 0.4


def battle_bed(dur, r):
    y = lp(colored(ns(dur), r, -1.0), 160) * 0.6
    for _ in range(max(1, int(dur / 3))):
        b = boom(r, 2.0, far=True) * r.uniform(0.4, 1.0)
        a = ns(r.uniform(0, max(0.1, dur - 2.0)))
        y[a:a + len(b)] += b[: len(y) - a]
    return y


BED_GEN = {
    "wind": lambda d, r: G.breeze(d, r, 0.8), "cold_wind": lambda d, r: G.breeze(d, r, 1.0, 0.35, 1300),
    "birds": lambda d, r: G.breeze(d, r, 0.5) + G.bird_chirps(d, r, 0.35), "night": lambda d, r: G.breeze(d, r, 0.35) + G.crickets(d, r, 3),
    "rain": rain_bed, "sea": lambda d, r: G.water_bed(d, r, 0.6, 0.5) + G.breeze(d, r, 0.6), "river": lambda d, r: G.water_bed(d, r, 1.0, 0.9),
    "jungle": lambda d, r: G.bird_chirps(d, r, 0.8) + G.bird_chirps(d, r, 0.5, "finch") + G.crickets(d, r, 5) * 0.6,
    "battle": battle_bed, "crowd": lambda d, r: crowd(r, d, 8), "room": room_bed,
    "fire": lambda d, r: room_bed(d, r) + fire_bed(d, r), "office": lambda d, r: room_bed(d, r) + clock(r, d) * 0.25,
}
BED_LU = {"wind": -24, "cold_wind": -22, "birds": -24, "night": -24, "rain": -21, "sea": -21, "river": -22, "jungle": -22,
          "battle": -20, "crowd": -22, "room": -30, "fire": -26, "office": -28}
assert set(BED_GEN) == set(BEDS) - {"none"}


def bed_of(place, light):
    a = place.get("ambience")
    if a in BEDS:
        return None if a == "none" else a
    kinds = {i.get("kind") for i in place.get("items", [])}
    wx, bd, typ = place.get("weather"), place.get("backdrop", ""), place.get("type", "outdoor")
    if wx == "rain":
        return "rain"
    if typ == "indoor":
        if kinds & {"stove", "fireplace", "campfire"}:
            return "fire"
        return "office" if kinds & {"typewriter", "filing_cabinet", "desk", "clock"} else "room"
    if "battle" in (light or "") or kinds & {"tank", "cannon", "crater"} and "trench" in kinds:
        return "battle"
    if kinds & {"campfire"}:
        return "fire"
    if wx == "snow" or place.get("ground") == "snow":
        return "cold_wind"
    if bd == "sea" or kinds & {"ship", "boat"}:
        return "sea"
    if kinds & {"river"}:
        return "river"
    if bd == "jungle" or kinds & {"palm", "bamboo", "banana", "rice_field"}:
        return "jungle"
    if kinds & {"market_stall"}:
        return "crowd"
    if "night" in (light or "") or "moon" in (light or "") or "dusk" in (light or ""):
        return "night"
    return "birds"


# ============================================================================== music: one melody per film
SCALE = {"major": [0, 2, 4, 5, 7, 9, 11], "minor": [0, 2, 3, 5, 7, 8, 10]}
PROG = {"major": [0, 4, 5, 3, 0, 3, 4, 0], "minor": [0, 5, 3, 4, 0, 3, 4, 0]}       # scale degrees of the chord roots, 8 bars
RHYTHMS = [[1, 1, 1, 1], [1, .5, .5, 1, 1], [.75, .25, 1, 1, 1], [1.5, .5, 1, 1], [.5, .5, .5, .5, 1, 1], [1, 1, 2], [2, 1, 1]]
ENDS = [[1, 1, 2], [2, 2], [1.5, .5, 2]]


def compose(seed, mood):
    """an 8-bar theme: [(bar, beat, length, scale degree)] - deterministic per film"""
    r = rng(seed)
    mode = MUSIC_MOODS[mood]["mode"]
    notes, deg = [], 4 + int(r.integers(0, 3))
    for bar in range(8):
        rh = ENDS[int(r.integers(0, len(ENDS)))] if bar in (3, 7) else RHYTHMS[int(r.integers(0, len(RHYTHMS)))]
        root = PROG[mode][bar]
        chord = [root, root + 2, root + 4]
        beat = 0.0
        for k, ln in enumerate(rh):
            last = k == len(rh) - 1
            if last and bar == 7:
                deg = 7                                          # home: the tonic an octave up
            elif last and bar == 3:
                deg = 4 + 7 * (deg > 8)                          # half cadence on the fifth
            elif beat in (0.0, 2.0):
                deg = min((c + 7 * o for c in chord for o in (0, 1)), key=lambda c: abs(c - deg) + r.uniform(0, 1.2))
            else:
                deg += int(r.choice([-1, 1, 1, -2, 2]))
            deg = int(np.clip(deg, 0, 11))
            notes.append((bar, beat, ln, deg))
            beat += ln
    return notes


def deg2midi(key, mode, deg, octave=0):
    sc = SCALE[mode]
    return key + 12 * (deg // 7 + octave) + sc[deg % 7]


def render_music(spans, dur, mood, tempo, seed):
    """spans = [(t0, t1, section)] -> stereo music stem. The grid runs from t = 0 at `tempo`."""
    M = MUSIC_MOODS[mood]
    key, mode, bpm = M["key"], M["mode"], tempo or M["bpm"]
    q = 60.0 / bpm
    bar = 4 * q
    theme = compose(seed, mood)
    r = rng(seed + 7)
    out = np.zeros((2, ns(dur) + ns(3)))
    lead = M["lead"]

    def note(inst, midi, t, ln, vel, p=0.0):
        f = I.m2f(midi)
        if inst == "glock":
            y = I.glock(f, vel, r, 1.4)
        elif inst == "musicbox":
            y = I.musicbox(f, vel, r, 1.6)
        elif inst == "vibes":
            y = I.vibes(f, vel, r, max(1.0, ln * q * 1.6))
        elif inst == "fife":
            y = I.fife(f, max(0.12, ln * q * 0.92), vel, r)
        elif inst == "horn":
            y = I.brass(f, max(0.15, ln * q * 0.9), vel, r, kind="horn")
        elif inst == "tuba":
            y = I.brass(f, max(0.15, ln * q * 0.8), vel, r, kind="tuba")
        else:
            y = I.pluck(f, vel, r, max(0.4, ln * q * 1.2), 0.45 if inst == "pluck" else 0.25)
        place(out, pan(y, p), t)

    def chord_midis(bar_i, mode_now, octave):
        root = PROG[mode_now][bar_i % 8]
        return [deg2midi(key, mode_now, root + d, octave) for d in (0, 2, 4)]

    for t0, t1, sec in spans:
        if sec == "silence":
            continue
        mode_now = "minor" if sec == "low" and mode == "major" else mode
        b0 = int(math.floor(t0 / bar))
        b1 = int(math.ceil(t1 / bar))
        for b in range(b0, b1):
            tb = b * bar
            cm = chord_midis(b, mode_now, -1)
            # pad under everything (warm), quieter in the story
            if tb + bar > t0 and tb < t1:
                pv = {"hook": 0.35, "payoff": 0.4, "low": 0.45, "build": 0.3, "hit": 0.3}.get(sec, 0.22)
                a, e = max(tb, t0), min(tb + bar, t1)
                y = I.pad([I.m2f(m) for m in cm], e - a + 0.4, pv, r, 0.25, 0.5)
                place(out, st(y), a)
            for beat in range(4):
                tq = tb + beat * q
                if not (t0 <= tq < t1):
                    continue
                if sec in ("hook", "payoff", "story", "hit"):
                    if beat in (0, 2):        # bass on 1 and 3
                        place(out, pan(I.pluck(I.m2f(cm[0] - 12 + (7 if beat == 2 and M["bass_fifth"] else 0)), 0.75 if sec != "story" else 0.55, r, q * 1.6, 0.3), -0.1), tq)
                    else:                     # after-beat chord
                        for m in cm:
                            place(out, pan(I.pluck(I.m2f(m + 12), 0.32 if sec == "story" else 0.45, r, q * 0.8, 0.6), 0.25), tq + 0.004 * (m % 3))
                    if M["perc"] and sec != "story" or (M["perc"] and beat in (1, 3)):
                        place(out, pan(I.brush(0.35 if sec == "story" else 0.55, r, 0.3, swish=beat % 2 == 1), 0.15), tq)
                elif sec == "build":
                    place(out, st(I.timpani(I.m2f(key - 24 + 7), 0.35 + 0.5 * (tq - t0) / max(0.5, t1 - t0), r, 1.2)), tq)
                elif sec == "low" and beat == 0:
                    place(out, pan(I.pluck(I.m2f(cm[0] - 12), 0.4, r, bar, 0.2), -0.1), tq)
            # the melody: full in hook / payoff, a two-bar fragment every 4 bars in the story, slow music box at the low point
            if sec in ("hook", "payoff", "hit") or (sec == "story" and b % 4 in (0, 1)) or sec == "low":
                phrase_bar = (b % 4) + (4 if sec == "payoff" else 0)
                for (nb, nbeat, ln, dg) in theme:
                    if nb != phrase_bar:
                        continue
                    tn = tb + nbeat * q
                    if not (t0 <= tn < t1):
                        continue
                    vel = {"hook": 0.8, "payoff": 0.85, "hit": 0.8, "low": 0.5}.get(sec, 0.42)
                    inst = "musicbox" if sec == "low" else lead
                    note(inst, deg2midi(key, mode_now, dg, 1), tn, ln, vel, 0.1)
        if sec == "build":
            a = max(t0, t1 - 1.6)
            place(out, drumroll(r, t1 - a, 0.15, 0.85), a)
        if sec == "hit":
            place(out, st(stab(r, key - 12)), t0)
            place(out, st(I.cymbal(0.6, r, 2.0)), t0)
        if sec == "payoff" and abs(t1 - dur) < 0.05:          # the button at the very end
            for m in chord_midis(7, mode, 0):
                place(out, st(I.glock(I.m2f(m + 12), 0.7, r, 2.0)), max(0, t1 - 0.35))
            place(out, st(I.triangle(0.6, r, 1.8)), max(0, t1 - 0.35))
    return out[:, : ns(dur)]


# ============================================================================== mix helpers (from RicksClips mix.py)
def speech_spans(words, merge=0.3):
    sp = []
    for w in words:
        s, e = float(w["s"]), float(w["e"])
        if sp and s - sp[-1][1] < merge:
            sp[-1][1] = max(sp[-1][1], e)
        else:
            sp.append([s, e])
    return sp


def duck_db(spans, n, depth=DUCK_DB, pre=0.08, post=0.12, att=0.07, rel=0.45):
    ctrl = 1000
    nc = int(n / SR * ctrl) + 2
    va = np.zeros(nc)
    for s, e in spans:
        va[max(0, int((s - pre) * ctrl)): int((e + post) * ctrl)] = 1.0
    ka, kr = 1 - np.exp(-1 / (att * ctrl)), 1 - np.exp(-1 / (rel * ctrl))
    env = np.zeros(nc)
    e = 0.0
    for i in range(nc):
        e += (va[i] - e) * (ka if va[i] > e else kr)
        env[i] = e
    return np.interp(np.arange(n) / SR, np.arange(nc) / ctrl, depth * env)


def limiter(x, ceil_db=CEIL_DBTP, look=0.003, rel=0.08):
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g2 = g1.copy()
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1 - np.exp(-1 / (rel * SR))
        gap = ns(rel * 8)
        brk = np.flatnonzero(np.diff(idx) > gap)
        starts = np.concatenate([[idx[0]], idx[brk + 1]])
        ends = np.concatenate([idx[brk], [idx[-1]]])
        for a, b_ in zip(starts, ends):
            e = min(n, b_ + gap)
            seg = g1[a:e]
            o = np.empty(len(seg))
            g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1 - g) * kr)
                o[k] = g
            g2[a:e] = o
    g3 = np.minimum(ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest"), 1.0)
    return x * g3[None, :], g3


def lufs(x):
    v = integrated(x)
    return float(v) if np.isfinite(v) else -99.0


def read_voice(path, n):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f64le", "-"], capture_output=True)
    v = np.frombuffer(r.stdout, dtype=np.float64) if r.returncode == 0 else np.zeros(0)
    out = np.zeros(n)
    out[: min(n, len(v))] = v[:n]
    return st(out)


# ============================================================================== events from the film
POSE_SOUND = {"hold_out": "grab", "hold_up": "grab", "reach_up": "grab", "grip_box": "grab", "grip_two": "grab", "heave": "grab",
              "knock": "knock", "push": "thud", "flinch": "oof", "cheer": "cheer", "clap": "applause", "write": "pen",
              "bend_down": "rustle", "kneel": "rustle", "kneel_work": "rustle", "crouch": "rustle", "crouch_low": "rustle",
              "sit": "creak", "sit_chair": "creak", "point_out": "swish", "point_up": "swish", "shrug": "swish", "hands_hips": "swish",
              "hand_mouth": "gasp", "lie_flat": "thud", "lie_back": "thud", "lie_front": "thud", "kneel_hammer_hit": "hammer"}
MOTION_SOUND = {"hammer": "hammer", "ladder": "creak", "push": "thud", "dig": "thud", "sweep": "rustle", "write": "pen", "desk": "pen",
                "board": "pen", "phone": "bell", "handshake": "grab", "cheer": "cheer", "fall": "oof", "thrown": "whoa", "freefall": "whoa",
                "dragged": "rustle", "jump": "whoosh_fast", "drive": "engine", "wheel": "creak", "revolver": "gunshot", "sword": "clink",
                "spear": "swish", "rope": "creak", "jail": "chain", "window": "creak", "pour": "water", "fish": "splash", "lantern": "clink",
                "smoke": "swish", "eat": "pop", "drink": "drop", "facepalm": "thud", "phew": "gasp", "bike": "bell", "counter": "knock",
                "button": "clink", "inspect": "rustle", "bin": "clink", "carry": "grab", "crawl": "rustle", "kneel": "rustle", "sit": "creak",
                "react": "pop", "wave": "swish", "thumbs": "swish", "shrug": "swish", "whisper": "swish", "peek": "swish", "laugh": "pop",
                "horse": "steps", "run": "run", "sneak": "steps", "walk": "steps", "queue": "steps", "lie": "thud", "lean": "rustle"}
FX_SOUND = {"glint": "ding", "coin_glint": "ding", "shine": "ding", "glow": "chime", "stamp": "stamp", "knock": "knock", "hit": "impact",
            "kick": "impact", "clank": "clink", "spark": "clink", "smoke": "whoosh_fast", "steam": "whoosh_fast", "dust_puff": "thud",
            "dust_hit": "thud", "paper_flutter": "paper", "letter": "paper", "sweat": "drop", "drop": "drop", "ink": "drop",
            "scream": "whoa", "ring": "bell", "sound": "bell"}
PRIORITY = {"card": 0, "kick": 1, "fx": 2, "insert": 3, "camera": 4, "walk": 5, "pose": 6, "face": 7, "cut": 8}


def events_from_film(work, film, beats, places, card_cues):
    fps = film["fps"]
    plan = work / "out" / "plan"
    cam = json.loads((plan / "camera_baked.json").read_text(encoding="utf-8"))
    frames = cam["frames"] if isinstance(cam, dict) else cam
    perf = json.loads((plan / "performance_baked.json").read_text(encoding="utf-8"))
    cuts = [c["f"] for c in frames if c.get("cut")]
    near_cut = lambda f: any(abs(f - c) <= 3 for c in cuts)
    framing_at = lambda f: frames[min(len(frames) - 1, max(0, f))].get("framing", "W")
    place_of = {}
    for b in beats:
        for f in range(int(b["t0"] * fps) - 6, int(b["t1"] * fps) + 1):
            place_of[f] = b["place"]
    ev = []
    # camera flights: every run of 'travel' frames gets a whoosh sized to the move
    run = None
    for c in frames + [{"f": len(frames), "state": "end"}]:
        if c.get("state") == "travel" and (run is None or c["f"] == run[1] + 1 and c.get("take") == run[2]):
            run = [run[0] if run else c["f"], c["f"], c.get("take"), (run[3] if run else []) + [c["pos"]]]
            continue
        if run:
            a, b, _, ps = run
            dur = (b - a + 1) / fps
            if dur >= 0.25:
                dist = sum(math.dist(ps[i], ps[i + 1]) for i in range(len(ps) - 1))
                name = "whoosh_long" if dur > 1.6 else ("whoosh_fast" if dist / dur > 4 else "whoosh")
                ev.append({"t": a / fps - 0.05, "name": name, "dur": dur + 0.25, "src": "camera", "gain": float(np.clip(20 * math.log10(max(0.3, dist) / 2.0), -6, 2))})
            run = None
        if c.get("state") == "travel":
            run = [c["f"], c["f"], c.get("take"), [c["pos"]]]
    # a place change at a cut without a flight: a short swish (Rick's transitions)
    for f in cuts:
        if place_of.get(f) != place_of.get(f - 2) and not any(e["src"] == "camera" and abs(e["t"] - f / fps) < 0.5 for e in ev):
            ev.append({"t": f / fps - 0.08, "name": "swish", "src": "cut"})
    # object inserts land with a ding
    for tk in film["takes"]:
        for s in tk["stations"]:
            if s.get("framing") == "O":
                ev.append({"t": s["at"]["s"] - 5 / fps, "name": "ding", "src": "insert"})
    # acting: face changes (pop), pose changes (contact), walks (steps)
    for who, runs in perf.items():
        prev = None
        walk_on = None
        for rn in runs:
            stt, f = rn["state"], rn["f0"]
            if not stt.get("visible"):
                prev = None
                continue
            pose = stt.get("pose") or ""
            if prev is not None and not near_cut(f):
                if stt.get("face") != prev.get("face"):
                    ev.append({"t": f / fps, "name": "pop", "src": "face", "f": f})
                p0 = prev.get("pose") or ""
                act = pose[2:].split("/")[0] if pose.startswith("m:") else None          # an animated motion: its action decides
                act0 = p0[2:].split("/")[0] if p0.startswith("m:") else None
                if act and act != act0 and act in MOTION_SOUND:
                    name = MOTION_SOUND[act]
                    if name in ("steps", "run"):
                        pl = places.get(place_of.get(f, ""), {})
                        name = "run" if name == "run" else ("steps_snow" if pl.get("ground") == "snow" else "steps_wood" if pl.get("type") == "indoor" else "steps")
                        nxt = next((x["f0"] for x in runs if x["f0"] > f and not (x["state"].get("pose") or "").startswith("m:" + act)), f + 45)
                        ev.append({"t": f / fps, "name": name, "dur": max(0.4, (nxt - f) / fps), "src": "walk", "f": f})
                    else:
                        ev.append({"t": f / fps, "name": name, "src": "pose", "f": f})
                elif pose != p0 and not pose.startswith("walk") and not p0.startswith("walk") and pose in POSE_SOUND:
                    ev.append({"t": f / fps, "name": POSE_SOUND[pose], "src": "pose", "f": f})
            if pose.startswith("walk") and walk_on is None:
                walk_on = f
            if walk_on is not None and not pose.startswith("walk"):
                pl = places.get(place_of.get(walk_on, ""), {})
                kind = "steps_snow" if pl.get("ground") == "snow" else "steps_wood" if pl.get("type") == "indoor" else "steps"
                ev.append({"t": walk_on / fps, "name": kind, "dur": max(0.3, (f - walk_on) / fps), "src": "walk", "f": walk_on})
                walk_on = None
            prev = stt
    for e in film.get("fx", []):
        nm = FX_SOUND.get(e.get("kind", ""))
        if nm:
            ev.append({"t": e["at"]["s"], "name": nm, "src": "fx"})
    for k in film.get("kicks", []):
        ev.append({"t": k["at"]["s"], "name": "impact", "src": "kick"})
    for c in card_cues:
        if c.get("id") in GEN:
            ev.append({"t": c["t"], "name": c["id"], "dur": c.get("dur"), "gain": float(c.get("gain") or 0), "src": "card"})
    # one sound at a time per 0.25 s (the more important wins); cards and kicks always stay
    ev.sort(key=lambda e: (e["t"], PRIORITY[e["src"]]))
    kept = []
    for e in ev:
        clash = [k for k in kept if abs(k["t"] - e["t"]) < 0.25 and e["src"] not in ("card", "kick") and k["src"] != "camera" and e["src"] != "camera"]
        if clash and PRIORITY[e["src"]] >= min(PRIORITY[k["src"]] for k in clash):
            continue
        kept.append(e)
    for e in kept:
        f = int(e["t"] * fps)
        fr = framing_at(f)
        e["far"] = fr in ("W", "P") and e["src"] in ("pose", "walk", "face")
        e["indoor"] = places.get(place_of.get(f, ""), {}).get("type") == "indoor"
    return kept


# ============================================================================== main
def main(proj):
    proj = Path(proj).resolve()
    work = proj / "work"
    film = json.loads((work / "film.json").read_text(encoding="utf-8"))
    beats = json.loads((work / "beats.json").read_text(encoding="utf-8"))
    snd = json.loads((work / "sound.json").read_text(encoding="utf-8"))
    words = json.loads((work / "words.json").read_text(encoding="utf-8"))
    card = json.loads((proj / "cards" / "_film.json").read_text(encoding="utf-8"))
    places = card.get("places", {})
    fps = film["fps"]
    dur = film["end"] / fps
    N = ns(dur)
    seed = int(hashlib.md5(card.get("title", proj.name).encode("utf-8")).hexdigest()[:8], 16) % 100000
    r = rng(seed)
    voice = read_voice(work / "voice.wav", N) if (work / "voice.wav").exists() else np.zeros((2, N))
    Lv = lufs(voice)
    has_voice = Lv > -70
    ref = Lv if has_voice else -20.0                         # without a voice (SRT only) levels follow a virtual -20 LUFS voice

    # ---- SFX events
    ev = events_from_film(work, film, beats, places, snd.get("cues", []))
    sfx = np.zeros((2, N))
    send_in, send_out = np.zeros((2, N)), np.zeros((2, N))
    log = []
    for e in ev:
        try:
            x = GEN[e["name"]](r, e.get("dur"))
        except Exception as ex:                             # one bad generator never kills the mix
            log.append({**e, "error": str(ex)[:120]})
            continue
        x = st(x) if np.asarray(x).ndim == 1 else np.asarray(x)
        if e.get("dur") and e["name"] in ("steps", "steps_snow", "steps_wood", "run", "pen", "engine", "chain", "train", "clock", "water", "flag", "crowd"):
            x = x[:, : ns(e["dur"] + 0.3)]
        mm = momentary_max(x)
        if not np.isfinite(mm):
            continue
        gain_db = ref + NAIVE[e["name"]] + SFX_DB + float(e.get("gain") or 0) - mm
        if e.get("far"):
            gain_db -= 4
            x = np.stack([lp(x[0], 6000), lp(x[1], 6000)])
        p = float(np.clip(r.normal(0, 0.18), -0.5, 0.5))
        x = np.stack([x[0] * math.cos((p + 1) * math.pi / 4) * math.sqrt(2), x[1] * math.sin((p + 1) * math.pi / 4) * math.sqrt(2)])
        place(sfx, x, max(0.0, e["t"]), dbg(gain_db))
        place(send_in if e.get("indoor") else send_out, x, max(0.0, e["t"]), dbg(gain_db) * (0.18 if e.get("indoor") else 0.12))
        log.append({"t": round(e["t"], 3), "name": e["name"], "src": e["src"], "db": round(gain_db, 1)})
    for bus, rt, sd in ((send_in, 0.55, 11), (send_out, 1.4, 23)):
        if np.abs(bus).max() > 0:
            ir = make_ir(rt, sd, hf=0.6 if bus is send_out else 1.0)
            sfx += convolve_st(bus, ir)[:, :N]

    # ---- ambience beds: one per run of beats in the same place and bed kind, 0.35 s crossfades
    beds = np.zeros((2, N))
    runs = []
    for b in beats:
        pl = places.get(b["place"], {})
        light = b.get("light", "")
        kind = bed_of(pl, light.split("__")[-1] if "__" in light else pl.get("light"))
        if runs and runs[-1][2] == kind:
            runs[-1][1] = b["t1"]
        else:
            runs.append([b["t0"] if runs else 0.0, b["t1"], kind])
    if runs:
        runs[-1][1] = dur
    bed_log = []
    for a, b_, kind in runs:
        if not kind:
            continue
        x = _loop(BED_GEN[kind], b_ - a + 0.7, r)
        L = lufs(x)
        if L < -90:
            continue
        x = x * dbg(ref + BED_LU[kind] - L)
        xf = ns(0.35)
        w = np.ones(x.shape[1])
        w[:xf] = np.linspace(0, 1, xf)
        w[-xf:] = np.linspace(1, 0, xf)
        place(beds, x * w, max(0.0, a - 0.2))
        bed_log.append((round(a, 2), round(b_, 2), kind))
    beds = beds[:, :N]

    # ---- music: one melody per film
    mus_cfg = card.get("music", {})
    music = np.zeros((2, N))
    music_map = []
    if mus_cfg is not False:
        mus_cfg = mus_cfg or {}
        mood = mus_cfg.get("mood", "comic")
        if mood not in MUSIC_MOODS:
            mood = "comic"
        secs = []
        for i, b in enumerate(beats):
            s = b.get("music")
            if s not in MUSIC_SECTIONS:
                s = "hook" if i == 0 or (i == 1 and beats[0]["t1"] - beats[0]["t0"] < 4) else \
                    "payoff" if i == len(beats) - 1 or (i == len(beats) - 2 and beats[-1]["t1"] - beats[-1]["t0"] < 4) else "story"
            if secs and secs[-1][2] == s:
                secs[-1][1] = b["t1"]
            else:
                secs.append([b["t0"] if secs else 0.0, b["t1"], s])
        if secs:
            secs[-1][1] = dur
        music_map = [(round(a, 2), round(b_, 2), s) for a, b_, s in secs]
        music = render_music(secs, dur, mood, mus_cfg.get("tempo"), seed)
        sp = speech_spans(words) if has_voice else []
        Lm = lufs(music)
        if Lm > -90:
            music *= dbg(ref - 10.0 + float(mus_cfg.get("gain", 0)) - Lm)      # RicksClips: music ~10 LU under the voice
        lift = np.zeros(N)                                                    # hook / payoff a little up, low point down
        for a, b_, s in secs:
            lift[ns(a): ns(b_)] = {"hook": 2.0, "payoff": 2.0, "low": -2.0, "build": 1.0, "hit": 1.0}.get(s, 0.0)
        lift = ndimage.uniform_filter1d(lift, ns(0.4), mode="nearest")
        music *= dbg(lift + (duck_db(sp, N) if sp else 0.0))[None, :]

    # ---- master
    mix = voice + music + sfx + beds
    Lmix = lufs(mix)
    g = dbg(TARGET_LUFS - Lmix) if Lmix > -90 else 1.0
    mixed, gr = limiter(mix * g)
    stems = work / "stems"
    stems.mkdir(exist_ok=True)
    for name, x in (("voice", voice), ("music", music), ("sfx", sfx), ("beds", beds)):
        write_wav(str(stems / f"{name}.wav"), x * g)
    write_wav(str(work / "mix.wav"), mixed)
    tp = float(true_peak(mixed))
    final_lufs = lufs(mixed)
    per_min = len([e for e in log if "error" not in e]) / max(1e-6, dur / 60)
    kinds = {}
    for e in log:
        kinds[e["name"]] = kinds.get(e["name"], 0) + 1
    (work / "sfx_cues.json").write_text(json.dumps(log, ensure_ascii=False, indent=0), encoding="utf-8")
    rep = [f"# Sound report - {proj.name}", "", "Made the RicksClips way (tools/sound.py). Compare with Rick's measured shorts: 8-24 SFX/min (avg ~15), whoosh 62 % / ding 29 % / pop 9 %.", "",
           f"- master: {final_lufs:.1f} LUFS integrated (target {TARGET_LUFS}), true peak {tp:.1f} dBTP (ceiling {CEIL_DBTP}), limiter max reduction {(-20 * math.log10(max(1e-6, float(gr.min())))):.1f} dB",
           f"- stems at mix gain: voice {lufs(voice * g):.1f}, music {lufs(music * g):.1f}, sfx {lufs(sfx * g):.1f}, beds {lufs(beds * g):.1f} LUFS" + ("" if has_voice else "  (no voice: levels follow a virtual -20 LUFS voice)"),
           f"- SFX: {len(log)} events = {per_min:.1f} per minute; by kind: " + ", ".join(f"{k} {v}" for k, v in sorted(kinds.items(), key=lambda kv: -kv[1])), "",
           "## Music map (mood: " + (str((card.get('music') or {}).get('mood', 'comic')) if card.get("music") is not False else "off") + ")", ""]
    rep += [f"- {a:6.2f}-{b_:6.2f} s  {s}" for a, b_, s in music_map] + ["", "## Beds", ""] + [f"- {a:6.2f}-{b_:6.2f} s  {k}" for a, b_, k in bed_log]
    rep += ["", "## Events", "", "| t | sound | from | dB |", "|---|---|---|---|"] + [f"| {e['t']:.2f} | {e['name']} | {e['src']} | {e.get('db', '')} |" for e in log]
    (work / "sound_report.md").write_text("\n".join(rep) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "mix": str(work / "mix.wav"), "lufs": round(final_lufs, 1), "true_peak": round(tp, 1), "sfx_events": len(log),
                      "sfx_per_min": round(per_min, 1), "kinds": kinds, "music": music_map[:12], "beds": bed_log, "report": str(work / "sound_report.md")}, ensure_ascii=False))


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    main(sys.argv[1])
