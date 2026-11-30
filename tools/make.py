#!/usr/bin/env python3
"""make.py - the one entry point. Every step prints JSON; "ok": false always says what to fix.

  python tools/make.py new <slug> [--format vertical|horizontal] [--title "..."]   make projects/<slug>/
  python tools/make.py projects/<slug> prepare [--model small|large-v3] [--lang auto]   voice/srt -> words, language, transcript
  python tools/make.py projects/<slug> preview      pre-production check: every cast member + every place, as pictures
  python tools/make.py projects/<slug> cards        compile the beat cards (repeat until "ok": true, no warnings left)
  python tools/make.py projects/<slug> review [--beats 3,7-9]   3 frames per beat -> review/sheet_NN.jpg (look at all)
  python tools/make.py projects/<slug> audio        the RicksClips way: synthesized sfx on every action, beds, one melody -> work/mix.wav
  python tools/make.py projects/<slug> video [--workers N] [--scale 1] [--keep-frames]   -> out/<slug>.mp4
  python tools/make.py projects/<slug> status       what is done, what is next
  python tools/make.py projects/<slug> mux          new work/mix.wav onto out/<slug>.mp4 (no picture render)
  python tools/make.py projects/<slug> still --beat N [--at 0.6]   one full-size frame of beat N -> out/still_bN.png (thumbnail base)
  python tools/make.py catalog                      rebuild catalog/vocab.json and the catalog pictures (after engine/kit changes)

Every render command takes --renderer auto|gpu|cpu (default auto: the graphics card through Chrome's D3D11/ANGLE -
NVIDIA, AMD or Intel - and the CPU (SwiftShader) when no usable GPU answers). Never run two render commands at once.
"""
import json
import math
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOOLS = ROOT / "tools"
ENGINE = ROOT / "engine"
RENDER = ENGINE / "templates" / "threejs_film" / "render_gpu.mjs"
sys.path.insert(0, str(TOOLS))


def out(obj, code=0):
    print(json.dumps(obj, ensure_ascii=False, indent=1))
    sys.exit(code)


def run(cmd, **kw):
    return subprocess.run([str(c) for c in cmd], capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)


# ----------------------------------------------------------------------------------------- renderer
def pick_renderer(work, want):
    if want in ("gpu", "cpu"):
        return want
    cache = work / "renderer.json"
    if cache.exists():
        try:
            return json.loads(cache.read_text())["renderer"]
        except (json.JSONDecodeError, KeyError):
            pass
    film = work / "film.json"
    probe = film if film.exists() else None
    r = run(["node", RENDER, probe, "--gpu-info"]) if probe else None
    txt = (r.stdout + r.stderr) if r else ""
    gpu = bool(r) and r.returncode == 0 and "WebGL renderer" in txt and not re.search(r"SwiftShader|llvmpipe|Software", txt, re.I)
    choice = "gpu" if gpu else "cpu"
    m = re.search(r"WebGL renderer: ([^|]+)", txt)
    if probe:
        cache.write_text(json.dumps({"renderer": choice, "device": m.group(1).strip() if m else None}))
    return choice


def ranges(frames):
    frames = sorted(set(frames))
    outr, a = [], None
    for i, f in enumerate(frames):
        if a is None:
            a = p = f
        elif f == p + 1:
            p = f
        else:
            outr.append(f"{a}-{p}" if p > a else str(a))
            a = p = f
        if i == len(frames) - 1:
            outr.append(f"{a}-{p}" if p > a else str(a))
    return ",".join(outr)


def render_frames(film_json, frames, stills_dir, renderer, scale, workers=1, label="render"):
    """render the listed frames into stills_dir/f_#####.png with `workers` processes; skips frames already there"""
    stills_dir = Path(stills_dir)
    stills_dir.mkdir(parents=True, exist_ok=True)
    todo = [f for f in sorted(set(frames)) if not (stills_dir / f"f_{f:05d}.png").exists()]
    if not todo:
        return {"rendered": 0}
    workers = max(1, min(workers, len(todo) // 30 + 1))
    parts = [todo[i::1] for i in range(1)] if workers == 1 else [todo[k * len(todo) // workers:(k + 1) * len(todo) // workers] for k in range(workers)]
    procs, t0 = [], time.time()
    for part in parts:
        cmd = ["node", str(RENDER), str(film_json), "--frames", ranges(part), "--scale", str(scale), "--stills-dir", str(stills_dir)]
        if renderer == "cpu":
            cmd.append("--software")
        procs.append(subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace"))
    logs = [p.communicate()[0] for p in procs]
    bad = [(p.returncode, lg[-1500:]) for p, lg in zip(procs, logs) if p.returncode != 0]
    missing = [f for f in todo if not (stills_dir / f"f_{f:05d}.png").exists()]
    if bad or missing:
        return {"error": f"{label}: {len(missing)} frames missing", "log": bad[0][1] if bad else logs[-1][-1500:]}
    return {"rendered": len(todo), "seconds": round(time.time() - t0, 1), "ms_per_frame": round(1000 * (time.time() - t0) * workers / max(1, len(todo)))}


# ----------------------------------------------------------------------------------------- sheets
FONTS = {"latin": ["arial.ttf", "segoeui.ttf"], "cjk": ["msyh.ttc", "msgothic.ttc"], "kana": ["msgothic.ttc", "YuGothR.ttc"], "hangul": ["malgun.ttf"],
         "thai": ["LeelawUI.ttf", "leelawad.ttf"], "devanagari": ["Nirmala.ttf"], "bengali": ["Nirmala.ttf"], "arabic": ["segoeui.ttf", "arial.ttf"],
         "hebrew": ["arial.ttf"], "cyrillic": ["arial.ttf"], "greek": ["arial.ttf"]}


def font_for(text, size):
    from PIL import ImageFont
    from words import script_of
    sc, _ = script_of(text)
    for name in FONTS.get(sc, []) + FONTS["latin"]:
        for d in (Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts", Path("/usr/share/fonts/truetype/dejavu")):
            p = d / name
            if p.exists():
                try:
                    return ImageFont.truetype(str(p), size)
                except OSError:
                    continue
    return ImageFont.load_default()


def sheet(cells, cols, path, cell_w, title=None):
    """cells = [(png path or None, label)] -> one JPG grid with a label under every picture"""
    from PIL import Image, ImageDraw
    ims = []
    for p, lab in cells:
        im = Image.open(p).convert("RGB") if p and Path(p).exists() else Image.new("RGB", (cell_w, int(cell_w * 1.5)), "#333")
        k = cell_w / im.width
        ims.append((im.resize((cell_w, int(im.height * k))), lab))
    ch = max(im.height for im, _ in ims) if ims else 100
    lab_h = 58
    rows = math.ceil(len(ims) / cols)
    top = 46 if title else 0
    S = Image.new("RGB", (cols * cell_w + (cols + 1) * 6, top + rows * (ch + lab_h + 6) + 6), "#151515")
    d = ImageDraw.Draw(S)
    if title:
        d.text((10, 8), title, fill="#ffd84a", font=font_for(title, 26))
    for i, (im, lab) in enumerate(ims):
        x, y = 6 + (i % cols) * (cell_w + 6), top + 6 + (i // cols) * (ch + lab_h + 6)
        S.paste(im, (x, y))
        lines, cur = [], ""
        f = font_for(lab, 17)
        for w in str(lab).split(" "):
            if d.textlength(cur + " " + w, font=f) > cell_w - 6 and cur:
                lines.append(cur)
                cur = w
            else:
                cur = (cur + " " + w).strip()
        lines.append(cur)
        for k, ln in enumerate(lines[:3]):
            d.text((x + 3, y + im.height + 2 + k * 19), ln, fill="#f0f0f0" if k else "#ffd84a", font=f)
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    S.save(path, quality=86)
    return str(path)


# ----------------------------------------------------------------------------------------- gallery films (preview, catalog)
STUDIO = {"type": "outdoor", "ground": "concrete", "backdrop": "none", "items": []}


def gallery_film(work_dir, places, cast_specs, shots, fmt="vertical", light_of=None):
    """a throwaway film: shots = [{"place", "cast": {id: {pos, view, dir, pose, face}}, "cam": (pos, aim, lens)}], 10 frames each.
    Returns (film.json path, [frame to render per shot])."""
    from compile import SET_TEMPLATE, cast_js, Problems, install_cast_kit
    from vocab import LIGHTS
    work_dir = Path(work_dir)
    if work_dir.exists():
        shutil.rmtree(work_dir)
    (work_dir / "sets").mkdir(parents=True)
    shutil.copy(ROOT / "kit" / "story_kit.js", work_dir / "sets" / "_story_kit.js")
    film_places = {}
    for pid, lay in places.items():
        (work_dir / "sets" / f"{pid}.js").write_text(SET_TEMPLATE.format(place=pid, layout=json.dumps({k: v for k, v in lay.items() if k not in ("light", "note", "label", "ambience")}, ensure_ascii=False)), encoding="utf-8")
        lt = (light_of or {}).get(pid) or lay.get("light") or ("interior_lamp" if lay.get("type") == "indoor" else "day")
        base, over = LIGHTS.get(lt, LIGHTS["day"])
        film_places[pid] = {"set": pid, "light": base, "backdrop": 40.0 if lay.get("type", "outdoor") == "outdoor" else 9.0, **({"light_over": over} if over else {})}
    probs = Problems()
    (work_dir / "cast" / "sheets").mkdir(parents=True)
    install_cast_kit(work_dir / "cast")
    (work_dir / "cast" / "sheets" / "story_cast.mjs").write_text(cast_js(cast_specs, probs), encoding="utf-8")
    film_cast = {}
    for cid, c in cast_specs.items():
        look = c.get("look")
        h = float(c.get("height", 1.7))
        film_cast[cid] = {"puppet": (look if str(look).startswith(("cast:", "form:")) else "cast:" + look) if isinstance(look, str) else f"cast:story_cast/{cid}", "height": h, "heads_tall": 2.4 if h < 1.35 else 2.8}
    takes, acts, frames, seen = [], [], [], {}
    for k, sh in enumerate(shots):
        f0 = k * 10
        pos, aim, lens = sh["cam"]
        takes.append({"id": f"s{k}", "place": sh["place"], "stations": [{"at": f0, "pos": [round(v, 3) for v in pos], "aim": [round(v, 3) for v in aim], "lens": lens, "framing": "W", "hold": 0.2}]})
        frames.append(f0 + 6)
        on = sh.get("cast", {})
        for cid in film_cast:
            if cid in on:
                st = on[cid]
                a = {"who": cid, "at": f0, "visible": True, "view": st.get("view", "front"), "pose": st.get("pose", "stand"), "face": st.get("face", "standard"), "dir": st.get("dir", 1)}
                if cid not in seen:
                    acts.append({**a, "at": 0, "pos": st["pos"], "visible": k == 0})
                    if k:
                        acts.append(a)
                else:
                    if seen[cid] != st["pos"]:
                        acts.append({"who": cid, "at": max(0, f0 - 2), "pos": st["pos"], "move_s": 0.034, "linear": True})
                    acts.append(a)
                seen[cid] = st["pos"]
            elif cid in seen and seen.get(cid) is not None:
                acts.append({"who": cid, "at": f0, "visible": False})
    for cid in film_cast:
        if cid not in seen:
            acts.append({"who": cid, "at": 0, "pos": [0, 30, 0], "visible": False})
    W, H = (1920, 1080) if fmt == "horizontal" else (1080, 1920)
    film = {"title": "gallery", "fps": 30, "size": [W, H], "end": len(shots) * 10 + 2, "words": "words.json",
            "puppet_pkg": [os.path.relpath(ENGINE / "templates" / "vector2d_characters" / "code", work_dir).replace("\\", "/"), "cast"],
            "caption": {"y": 2.0}, "cast": film_cast, "places": film_places, "takes": takes, "acts": acts, "post": {"dof": 0.4, "dust": 0.5}}
    (work_dir / "words.json").write_text("[]", encoding="utf-8")
    (work_dir / "film.json").write_text(json.dumps(film, ensure_ascii=False), encoding="utf-8")
    return work_dir / "film.json", frames, probs


def bake(film_json):
    r = run([sys.executable, ENGINE / "tools" / "film_plan.py", "check", film_json])
    if "RESULT:" not in r.stdout:
        return r.stdout[-1200:] + r.stderr[-1200:]
    return None


# ----------------------------------------------------------------------------------------- commands
def cmd_new(slug, fmt, title):
    proj = ROOT / "projects" / slug
    if proj.exists():
        out({"ok": False, "error": f"{proj} exists already"}, 1)
    for d in ("input", "cards", "work", "review", "out"):
        (proj / d).mkdir(parents=True)
    tpl = json.loads((ROOT / "templates" / "_film.json").read_text(encoding="utf-8"))
    tpl["title"] = title or slug
    tpl["format"] = fmt
    (proj / "cards" / "_film.json").write_text(json.dumps(tpl, ensure_ascii=False, indent=1), encoding="utf-8")
    shutil.copy(ROOT / "templates" / "STATUS.md", proj / "STATUS.md")
    shutil.copy(ROOT / "templates" / "understanding.md", proj / "understanding.md")
    out({"ok": True, "project": str(proj), "next": f"put the voice (.mp3/.wav) and/or the .srt in {proj / 'input'}, then: python tools/make.py projects/{slug} prepare"})


def cmd_prepare(proj, args):
    r = run([sys.executable, TOOLS / "words.py", proj] + args)
    line = (r.stdout.strip().splitlines() or ["{}"])[-1]
    try:
        res = json.loads(line)
    except json.JSONDecodeError:
        out({"ok": False, "error": (r.stdout + r.stderr)[-2000:]}, 1)
    if res.get("ok"):
        res["next"] = "read ALL of work/transcript.md, fill understanding.md, then write cards/_film.json (cast, places) and run preview"
    out(res, 0 if res.get("ok") else 1)


def cmd_cards(proj):
    from compile import compile_project
    res = compile_project(proj)
    if res["ok"] and not res["warnings"]:
        res["next"] = "python tools/make.py " + rel(proj) + " review   (then open every review/sheet_*.jpg)"
    elif res["ok"]:
        res["next"] = "fix the warnings (or say in STATUS.md why one stays), compile again, then review"
    out(res, 0 if res["ok"] else 1)


def rel(p):
    try:
        return str(Path(p).resolve().relative_to(ROOT)).replace("\\", "/")
    except ValueError:
        return str(p)


def cmd_preview(proj, renderer_want):
    from compile import compile_project, Camera
    proj = Path(proj).resolve()
    work = proj / "work"
    card = json.loads((proj / "cards" / "_film.json").read_text(encoding="utf-8"))
    res = compile_project(proj)                      # writes work/sets + cast and checks every look and place
    pre_errors = [e for e in res["errors"] if "_film.json" in e or "places" in e]
    if pre_errors:
        out({"ok": False, "errors": pre_errors, "hint": "fix cards/_film.json first"}, 1)
    geo = json.loads((work / "geo.json").read_text(encoding="utf-8")) if (work / "geo.json").exists() else {}
    fmt = card.get("format", "vertical")
    cam = Camera(fmt)
    cast = card.get("cast", {})
    places = card.get("places", {})
    ids = list(cast)
    per = 3 if fmt == "vertical" else 5
    shots, labels = [], []
    xs = {3: [-1.25, 0.0, 1.25], 5: [-2.6, -1.3, 0.0, 1.3, 2.6]}[per]
    for g in range(0, len(ids), per):
        grp = ids[g:g + per]
        span = xs[len(grp) - 1] - xs[0] if len(grp) > 1 else 0
        hmax = max(float(cast[c].get("height", 1.7)) for c in grp)
        for view, d in (("front", 1), ("34", -1)):
            on = {c: {"pos": [xs[i] - (xs[len(grp) - 1] + xs[0]) / 2, 1.0, 0], "view": view, "dir": d, "pose": "stand", "face": "standard"} for i, c in enumerate(grp)}
            pos, aim, lens = cam.person("W", 0, 1.0, hmax, 0, span + 0.8)
            shots.append({"place": "_studio", "cast": on, "cam": (pos, aim, lens)})
            labels.append(" / ".join(f"{c} ({cast[c].get('label', '')})" for c in grp) + f"  [{view}]")
    pl_all = {"_studio": STUDIO, **places}
    for pid, lay in places.items():
        g = geo.get(pid, {})
        BX = g.get("boxes", {})
        big = sorted(BX.values(), key=lambda x: -(x["s"][0] * x["s"][2]))[:4]
        c = [sum(x["c"][0] for x in big) / len(big), sum(x["c"][1] for x in big) / len(big), 1.4] if big else [0, 3.5, 1.4]
        size = max((max(x["s"][0], x["s"][1]) for x in big), default=6)
        shots.append({"place": pid, "cast": {}, "cam": cam.place(c, min(size, 14), 8)})
        labels.append(f"{pid}: wide (P)")
        shots.append({"place": pid, "cast": {}, "cam": cam.place(c, min(size, 14), -10, high=True)})
        labels.append(f"{pid}: aerial (A)")
        stand = ids[0] if ids else None
        if stand:
            on = {stand: {"pos": [0, 0.6, 0], "view": "front", "dir": 1, "pose": "stand", "face": "standard"}}
            shots.append({"place": pid, "cast": on, "cam": cam.person("W", 0, 0.6, float(cast[stand].get("height", 1.7)), 12)})
            labels.append(f"{pid}: actor at spot 'center' (W)")
    fj, frames, probs = gallery_film(work / "preview", pl_all, cast, shots, fmt)
    err = bake(fj)
    if err:
        out({"ok": False, "error": "preview plan failed", "log": err}, 1)
    rend = pick_renderer(work, renderer_want)
    rr = render_frames(fj, frames, work / "preview" / "stills", rend, 0.4 if fmt == "vertical" else 0.3, label="preview")
    if rr.get("error"):
        out({"ok": False, **rr}, 1)
    cells = [(work / "preview" / "stills" / f"f_{f:05d}.png", lab) for f, lab in zip(frames, labels)]
    ncast = 2 * math.ceil(len(ids) / per)
    sheets = []
    if ncast:
        sheets.append(sheet(cells[:ncast], 4 if fmt == "vertical" else 2, proj / "review" / "preview_cast.jpg", 300 if fmt == "vertical" else 640, "CAST - every person, front and 3/4"))
    if len(cells) > ncast:
        sheets.append(sheet(cells[ncast:], 3, proj / "review" / "preview_places.jpg", 300 if fmt == "vertical" else 560, "PLACES - wide, aerial, actor for scale"))
    out({"ok": True, "renderer": rend, "sheets": sheets, "next": "open every preview sheet: right era/costume/colours for every person, every place reads at a glance and fits the story. Fix _film.json, preview again. Then write the beat cards."})


def cmd_review(proj, beats_sel, renderer_want, scale):
    proj = Path(proj).resolve()
    work = proj / "work"
    if not (work / "beats.json").exists():
        out({"ok": False, "error": "compile first: python tools/make.py " + rel(proj) + " cards"}, 1)
    rows = json.loads((work / "beats.json").read_text(encoding="utf-8"))
    film = json.loads((work / "film.json").read_text(encoding="utf-8"))
    fps = film["fps"]
    want = set()
    for part in (beats_sel or "").split(","):
        if "-" in part:
            a, b = part.split("-")
            want |= set(range(int(a), int(b) + 1))
        elif part.strip():
            want.add(int(part))
    rows_sel = [r for r in rows if not want or r["n"] in want]
    frames, cells_by = [], {}
    last = film["end"] - 1
    for r in rows_sel:
        t0, t1 = r["t0"], r["t1"]
        end_f = round(t1 * fps) - 9 if r["n"] < rows[-1]["n"] else round(t1 * fps) - 3     # the next beat's cut comes 5 frames before its word
        fs = [min(last, round((t0 + min(0.45, (t1 - t0) * 0.3)) * fps)), min(last, round((t0 + t1) / 2 * fps)), min(last, max(0, end_f))]
        cells_by[r["n"]] = fs
        frames += fs
    stills = work / "review_stills"
    if want:
        for f in frames:
            p = stills / f"f_{f:05d}.png"
            if p.exists():
                p.unlink()
    else:
        shutil.rmtree(stills, ignore_errors=True)
        for old in (proj / "review").glob("sheet_*.jpg"):     # a full review replaces every sheet
            old.unlink()
    rend = pick_renderer(work, renderer_want)
    rr = render_frames(work / "film.json", frames, stills, rend, scale, workers=2 if rend == "gpu" else 3, label="review")
    if rr.get("error"):
        out({"ok": False, **rr}, 1)
    vertical = film["size"][1] > film["size"][0]
    per_sheet = 4 if vertical else 5
    made = []
    for k in range(0, len(rows_sel), per_sheet):
        grp = rows_sel[k:k + per_sheet]
        cells = []
        for r in grp:
            for j, f in enumerate(cells_by[r["n"]]):
                lab = f"#{r['n']} {['start', 'middle', 'end'][j]} - {r['place']}" + (f" | {r['text'][:90]}" if j == 0 else (f" | {r.get('idea') or r.get('says', '')}"[:100] if j == 1 else ""))
                cells.append((stills / f"f_{f:05d}.png", lab))
        name = f"sheet_{grp[0]['n']:03d}-{grp[-1]['n']:03d}.jpg"
        made.append(sheet(cells, 3, proj / "review" / name, 280 if vertical else 470, f"{proj.name}  beats {grp[0]['n']}-{grp[-1]['n']}"))
    out({"ok": True, "renderer": rend, "sheets": made, **rr, "next": "open EVERY sheet and answer the checklist in playbook/06-review.md; fix only the wrong beats, then: review --beats <those numbers>"})


def cmd_audio(proj):
    r = run([sys.executable, TOOLS / "sound.py", proj])
    line = (r.stdout.strip().splitlines() or ["{}"])[-1]
    try:
        res = json.loads(line)
    except json.JSONDecodeError:
        out({"ok": False, "error": (r.stdout + r.stderr)[-2000:]}, 1)
    out(res)


def cmd_video(proj, renderer_want, workers, scale, keep):
    proj = Path(proj).resolve()
    work = proj / "work"
    film = json.loads((work / "film.json").read_text(encoding="utf-8"))
    if not (work / "mix.wav").exists():
        r = run([sys.executable, TOOLS / "sound.py", proj])
        if r.returncode:
            out({"ok": False, "error": "audio mix failed", "log": (r.stdout + r.stderr)[-1500:]}, 1)
    rend = pick_renderer(work, renderer_want)
    n = film["end"]
    frames_dir = work / "frames"
    stamp = frames_dir / "_film_stamp.json"
    sig = {"mtime": (work / "film.json").stat().st_mtime, "scale": scale}
    if stamp.exists() and json.loads(stamp.read_text()) != sig:
        shutil.rmtree(frames_dir)                    # the film changed: old frames are stale
    frames_dir.mkdir(parents=True, exist_ok=True)
    stamp.write_text(json.dumps(sig))
    w = workers or (2 if rend == "gpu" else max(2, (os.cpu_count() or 4) // 4))
    rr = render_frames(work / "film.json", range(n), frames_dir, rend, scale, workers=w, label="video")
    if rr.get("error"):
        out({"ok": False, **rr, "hint": "run the same command again: finished frames are kept"}, 1)
    (proj / "out").mkdir(exist_ok=True)
    mp4 = proj / "out" / f"{proj.name}.mp4"
    cmd = ["ffmpeg", "-v", "error", "-y", "-framerate", str(film["fps"]), "-start_number", "0", "-i", str(frames_dir / "f_%05d.png"),
           "-i", str(work / "mix.wav"), "-map", "0:v:0", "-map", "1:a:0", "-af", "apad", "-shortest",
           "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(mp4)]
    r = run(cmd)
    if r.returncode:
        out({"ok": False, "error": "ffmpeg encode failed", "log": r.stderr[-1500:]}, 1)
    if not keep:
        shutil.rmtree(frames_dir, ignore_errors=True)
    out({"ok": True, "video": str(mp4), "renderer": rend, "frames": n, **rr, "next": "watch it whole once with sound; fix wrong beats (cards -> review --beats -> video)"})


def cmd_mux(proj):
    """put a new work/mix.wav on the finished video without rendering the picture again"""
    proj = Path(proj).resolve()
    mp4 = proj / "out" / f"{proj.name}.mp4"
    if not mp4.exists() or not (proj / "work" / "mix.wav").exists():
        out({"ok": False, "error": "needs out/<slug>.mp4 (video) and work/mix.wav (audio)"}, 1)
    tmp = mp4.with_suffix(".tmp.mp4")
    r = run(["ffmpeg", "-v", "error", "-y", "-i", mp4, "-i", proj / "work" / "mix.wav", "-map", "0:v:0", "-map", "1:a:0", "-af", "apad", "-shortest",
             "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp])
    if r.returncode:
        out({"ok": False, "error": r.stderr[-1200:]}, 1)
    tmp.replace(mp4)
    out({"ok": True, "video": str(mp4)})


def cmd_still(proj, beat, at, renderer_want):
    """one full-size frame of a beat (thumbnail base): out/still_b<N>.png"""
    proj = Path(proj).resolve()
    work = proj / "work"
    rows = json.loads((work / "beats.json").read_text(encoding="utf-8"))
    film = json.loads((work / "film.json").read_text(encoding="utf-8"))
    r = next((x for x in rows if x["n"] == beat), None)
    if not r:
        out({"ok": False, "error": f"no beat {beat}"}, 1)
    f = min(film["end"] - 1, round((r["t0"] + (r["t1"] - r["t0"]) * at) * film["fps"]))
    d = work / "stills_full"
    p = d / f"f_{f:05d}.png"
    if p.exists():
        p.unlink()
    rr = render_frames(work / "film.json", [f], d, pick_renderer(work, renderer_want), 1.0, label="still")
    if rr.get("error"):
        out({"ok": False, **rr}, 1)
    (proj / "out").mkdir(exist_ok=True)
    dst = proj / "out" / f"still_b{beat:03d}.png"
    shutil.copy(p, dst)
    out({"ok": True, "still": str(dst), "frame": f})


def cmd_status(proj):
    proj = Path(proj).resolve()
    work = proj / "work"
    have = lambda p: (proj / p).exists()
    steps = [("input", bool(list((proj / "input").glob("*")))), ("prepare (words.json)", have("work/words.json")),
             ("cards/_film.json cast+places", bool(json.loads((proj / "cards" / "_film.json").read_text(encoding="utf-8")).get("cast"))),
             ("preview sheets", have("review/preview_cast.jpg")), ("beat cards", bool([p for p in (proj / "cards").glob("*.json") if not p.name.startswith("_")])),
             ("compiled film", have("work/film.json")), ("review sheets", bool(list((proj / "review").glob("sheet_*.jpg")))),
             ("audio mix", have("work/mix.wav")), ("video", have(f"out/{proj.name}.mp4"))]
    nxt = next((s for s, ok in steps if not ok), None)
    lang = json.loads((work / "language.json").read_text(encoding="utf-8")) if (work / "language.json").exists() else {}
    out({"ok": True, "steps": {s: ok for s, ok in steps}, "language": lang.get("lang"), "next": nxt or "YouTube package (playbook/08-youtube.md)"})


def cmd_catalog(renderer_want):
    r = run(["node", TOOLS / "build_vocab.mjs"])
    if r.returncode:
        out({"ok": False, "error": r.stdout + r.stderr}, 1)
    r2 = run([sys.executable, TOOLS / "catalog.py", "--renderer", renderer_want])
    out({"ok": r2.returncode == 0, "vocab": r.stdout.strip()[-400:], "catalog": (r2.stdout + r2.stderr)[-1500:]}, r2.returncode)


def main():
    a = sys.argv[1:]
    if not a or a[0] in ("-h", "--help"):
        print(__doc__)
        return

    def opt(name, default=None):
        if name in a:
            i = a.index(name)
            return a[i + 1] if i + 1 < len(a) else default
        return default

    if a[0] == "new":
        return cmd_new(a[1], opt("--format", "vertical"), opt("--title"))
    if a[0] == "catalog":
        return cmd_catalog(opt("--renderer", "auto"))
    proj = Path(a[0])
    if not proj.is_absolute():
        proj = (ROOT / proj) if (ROOT / proj).exists() else proj.resolve()
    if not (proj / "cards").exists():
        out({"ok": False, "error": f"{proj} is not a project (no cards/ folder). Make one: python tools/make.py new <slug>"}, 1)
    cmd = a[1] if len(a) > 1 else "status"
    rend = opt("--renderer", "auto")
    if cmd == "prepare":
        extra = []
        for k in ("--model", "--lang"):
            if opt(k):
                extra += [k, opt(k)]
        return cmd_prepare(proj, extra)
    if cmd == "cards":
        return cmd_cards(proj)
    if cmd == "preview":
        return cmd_preview(proj, rend)
    if cmd == "review":
        return cmd_review(proj, opt("--beats"), rend, float(opt("--scale", "0.3")))
    if cmd == "audio":
        return cmd_audio(proj)
    if cmd == "video":
        return cmd_video(proj, rend, int(opt("--workers", "0")), float(opt("--scale", "1")), "--keep-frames" in a)
    if cmd == "status":
        return cmd_status(proj)
    if cmd == "mux":
        return cmd_mux(proj)
    if cmd == "still":
        return cmd_still(proj, int(opt("--beat", "1")), float(opt("--at", "0.6")), rend)
    out({"ok": False, "error": f"unknown command '{cmd}'"}, 1)


if __name__ == "__main__":
    main()
