#!/usr/bin/env python3
"""mix.py - the soundtrack: the user's voice + an ambience bed per place + sound effects on their words (+ optional music).

    python tools/mix.py projects/<slug>

Reads  work/voice.wav (from `make.py prepare`), work/sound.json + work/film.json (from `make.py cards`), cards/_film.json
       assets/sfx/<id>.wav (made by tools/sfx_synth.py; drop a real recording with the same id to override)
       input/music.(mp3|wav) or _film.json "music": "<file in input/>" - optional, ducked under the voice
Writes work/mix.wav (-14 LUFS integrated, peaks <= -1.5 dBTP) and work/sfx_cues.json (every cue placed, with its source).
Adapted from the old repo's tools/mix_audio.py.
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parent.parent
SFX = ROOT / "assets" / "sfx"
SR = 48000
CHUNK = SR * 30
GAIN = {"amb": -24, "explosion": -6, "explosion_big": -4, "artillery": -6, "stamp": -8, "pop": -16, "whoosh": -16,
        "whoosh_soft": -20, "whoosh_fast": -16, "paper": -14, "typewriter": -14, "chalk": -16, "pen": -18,
        "map_draw": -20, "clock_tick": -18, "tick": -18, "impact": -8, "riser": -16, "plane_flyby": -10,
        "plane_dive": -10, "machinegun": -10, "gunshot": -10, "cannon": -8, "boom_distant": -14, "heartbeat": -12,
        "footsteps": -17, "footsteps_snow": -17, "thud": -12, "tank_engine": -16, "truck": -16, "train": -16, "cash": -14,
        "bell": -14, "church_bell": -12, "door": -12, "metal_clank": -14, "splash": -12, "cheer": -14}
LOOP_IDS = {"footsteps", "footsteps_snow", "clock_tick", "typewriter", "chalk", "pen", "map_draw", "machinegun", "plane_engine",
            "tank_engine", "truck", "train", "morse", "radio_static"}
FX_SOUND = {"stamp": "stamp", "knock": "thud", "hit": "impact", "clank": "metal_clank", "kick": "impact", "coin_glint": "cash",
            "paper_flutter": "paper", "letter": "paper", "steam": "whoosh_soft", "smoke": "whoosh_soft", "dust_puff": "thud",
            "dust_hit": "thud", "ring": "bell", "glint": "pop", "spark": "impact"}
_cache = {}


def db(g):
    return 10 ** (g / 20)


def load(name):
    if name in _cache:
        return _cache[name]
    p = SFX / f"{name}.wav"
    if not p.exists():
        print(f"  ! missing sound '{name}' (add assets/sfx/{name}.wav, or run python tools/sfx_synth.py)")
        _cache[name] = None
        return None
    with wave.open(str(p)) as w:
        sr, ch, n = w.getframerate(), w.getnchannels(), w.getnframes()
        x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
    if ch == 2:
        x = x.reshape(-1, 2).mean(1)
    if sr != SR:
        x = signal.resample_poly(x, SR, sr).astype(np.float32)
    _cache[name] = x
    return x


def read_any(path):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
    if r.returncode:
        sys.exit(r.stderr.decode(errors="replace"))
    return np.frombuffer(r.stdout, dtype=np.float32).copy()


def write(path, x, scale=1.0):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        for a in range(0, len(x), CHUNK):
            c = np.clip(x[a:a + CHUNK] * scale, -1, 1)
            w.writeframes((np.repeat(c[:, None], 2, axis=1) * 32767).astype(np.int16).tobytes())


def ambience_of(place):
    """default bed (+ optional layer) for a place card"""
    if "ambience" in place:
        a = place["ambience"]
        return (None if not a else (a if a.startswith("amb_") else "amb_" + a)), None
    kinds = {i.get("kind") for i in place.get("items", [])}
    wx, bd, typ, light = place.get("weather"), place.get("backdrop", ""), place.get("type", "outdoor"), place.get("light", "")
    layer = ("amb_fire", -30) if kinds & {"stove", "fireplace", "campfire"} else None
    if wx == "rain":
        return "amb_rain", layer
    if typ == "indoor":
        return ("amb_office" if kinds & {"typewriter", "filing_cabinet", "desk"} else "amb_room"), layer
    if "battle" in light or kinds & {"trench", "tank", "cannon"}:
        return "amb_battle", layer
    if wx == "snow" or place.get("ground") == "snow":
        return "amb_wind_cold", layer
    if bd == "sea" or kinds & {"ship", "boat", "river"}:
        return "amb_sea", layer
    if bd == "jungle" or kinds & {"palm", "bamboo", "banana", "rice_field"}:
        return "amb_jungle", layer
    if bd in ("city", "old_city") and "night" in light:
        return "amb_city_night", layer
    return "amb_wind", layer


def main(proj):
    proj = Path(proj).resolve()
    work = proj / "work"
    film = json.loads((work / "film.json").read_text(encoding="utf-8"))
    snd = json.loads((work / "sound.json").read_text(encoding="utf-8"))
    card = json.loads((proj / "cards" / "_film.json").read_text(encoding="utf-8"))
    total = film["end"] / film["fps"]
    N = int(total * SR) + SR
    voice = np.zeros(N, dtype=np.float32)
    if (work / "voice.wav").exists():
        v = read_any(work / "voice.wav")
        voice[:min(N, len(v))] = v[:N]
    BLK = SR // 100
    nb = N // BLK
    pw = (voice[: nb * BLK].reshape(nb, BLK).astype(np.float64) ** 2).mean(1)
    env_b = np.sqrt(signal.sosfiltfilt(signal.butter(2, 3 / 50, output="sos"), pw).clip(0))
    spk_b = signal.sosfiltfilt(signal.butter(1, 1.5 / 50, output="sos"), (env_b > 0.01).astype(np.float64)).clip(0, 1).astype(np.float32)

    def speaking(a, b):
        return spk_b[np.minimum(np.arange(a, b) // BLK, nb - 1)]

    amb = np.zeros(N, dtype=np.float32)
    sfx = np.zeros(N, dtype=np.float32)
    log = []
    fade = int(0.35 * SR)
    places = card.get("places", {})
    # ---- beds: one per beat, phase follows absolute time so cuts inside one place do not restart the loop
    for n, t0, t1, pid in snd["beats"]:
        bed_id, layer = ambience_of(places.get(pid, {}))
        for sid, g in ([(bed_id, GAIN["amb"] + float(places.get(pid, {}).get("ambience_gain", 0)))] if bed_id else []) + ([layer] if layer else []):
            x = load(sid)
            if x is None:
                continue
            a, b = int(t0 * SR), min(N, int(t1 * SR))
            if b <= a:
                continue
            seg = x[np.arange(a, b) % len(x)] * db(g)
            w = np.ones(b - a, dtype=np.float32)
            f = min(fade, (b - a) // 2)
            if f:
                w[:f] = np.linspace(0, 1, f)
                w[-f:] = np.linspace(1, 0, f)
            amb[a:b] += seg * w
    for a0 in range(0, N, CHUNK):
        b0 = min(N, a0 + CHUNK)
        amb[a0:b0] *= 1 - 0.45 * speaking(a0, b0)
    # ---- cues: the cards' sfx, then automatic ones from the film (walks, effects, kicks)
    cues = [(float(c["t"]), c["id"], float(c.get("dur") or 0), float(c.get("gain") or 0), "card") for c in snd.get("cues", []) if c.get("id")]
    fps = film["fps"]

    def t_of(at):
        return at["s"] if isinstance(at, dict) else float(at) / fps

    auto = []
    snowy = {pid for pid, p in places.items() if p.get("ground") == "snow" or p.get("weather") == "snow"}
    beat_place = {round(b[1], 2): b[3] for b in snd["beats"]}
    for a in film.get("acts", []):
        if a.get("walk") and "pos" in a:
            t = t_of(a["at"])
            pid = next((p for t0, p in sorted(beat_place.items()) if t0 <= t + 0.01), "")
            auto.append((t, "footsteps_snow" if pid in snowy else "footsteps", float(a.get("move_s", 0.8)), 0, "walk"))
    for e in film.get("fx", []):
        sid = FX_SOUND.get(e.get("kind", ""))
        if sid:
            auto.append((t_of(e["at"]), sid, 0, -2, "fx"))
    for k in film.get("kicks", []):
        auto.append((t_of(k["at"]), "impact", 0, 0, "kick"))
    for c in auto:
        if not any(abs(c[0] - d[0]) < 0.3 for d in cues):
            cues.append(c)
    for (t, sid, dur, vol, src) in cues:
        x = load(sid)
        if x is None:
            continue
        if dur > 0:
            n = int(dur * SR)
            if sid in LOOP_IDS and n > len(x):
                x = np.tile(x, n // len(x) + 1)
            x = x[:n].copy()
            r = min(len(x), int(0.15 * SR))
            if r:
                x[-r:] *= np.linspace(1, 0, r)
        at = int(t * SR)
        n = min(len(x), N - at)
        if n > 0 and at >= 0:
            sfx[at:at + n] += x[:n] * db(GAIN.get(sid, -12) + vol)
            log.append({"t": round(t, 3), "id": sid, "dur": dur, "source": src})
    # ---- optional music bed, ducked hard under the voice
    music = None
    mname = card.get("music")
    cands = [proj / "input" / mname] if mname else sorted((proj / "input").glob("music.*"))
    if cands and cands[0].exists():
        m = read_any(cands[0])
        music = np.zeros(N, dtype=np.float32)
        music[:min(N, len(m))] = m[:N] * db(-20 + float(card.get("music_gain", 0)))
        for a0 in range(0, N, CHUNK):
            b0 = min(N, a0 + CHUNK)
            music[a0:b0] *= 1 - 0.6 * speaking(a0, b0)
    mask = spk_b > 0.5
    if mask.any():
        voice *= np.float32(0.1 / max(float(np.sqrt(np.mean(env_b[mask] ** 2))), 1e-5))
    mix = voice + amb + sfx * np.float32(0.9) + (music if music is not None else 0)
    peak = float(np.max(np.abs(mix))) or 1.0
    raw = work / "mix_raw.wav"
    write(raw, mix, scale=1 / max(1.0, peak * 1.05))
    final = work / "mix.wav"
    gain = 0.0
    chain = "anull"
    for _ in range(4):
        chain = f"volume={gain:.2f}dB,alimiter=limit=0.84:level=disabled:attack=2:release=60"
        r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(raw), "-af", chain + ",ebur128", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace")
        try:
            meas = float(r.stderr.rsplit("I:", 1)[1].split("LUFS")[0])
        except (IndexError, ValueError):
            break
        if abs(meas + 14) < 0.3:
            break
        gain += -14 - meas
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", chain, "-ar", str(SR), str(final)], check=True)
    raw.unlink()
    (work / "sfx_cues.json").write_text(json.dumps(log, indent=0), encoding="utf-8")
    print(json.dumps({"ok": True, "mix": str(final), "seconds": round(N / SR, 2), "cues": len(log), "music": bool(music is not None)}))


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    main(sys.argv[1])
