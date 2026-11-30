#!/usr/bin/env python3
"""words.py - the narration (voice and/or SRT) -> word timings, language and a numbered transcript.

    python tools/words.py projects/<slug> [--model small|large-v3] [--lang auto|vi|en|...]

Looks in projects/<slug>/input/ for ONE voice file (.mp3 .wav .m4a .ogg .flac) and/or ONE subtitle file (.srt).
  voice + srt : faster-whisper times every word; the SRT text is the spelling (names, numbers) and is aligned onto it.
  voice only  : faster-whisper text + times.
  srt only    : the words of every cue are spread over the cue's time (no voice: the video is silent but timed).
The LANGUAGE is detected, never asked: whisper's detection on the voice, checked against the letters of the SRT text
(Vietnamese marks, CJK, Cyrillic, Arabic, Thai, Devanagari, Hangul, Greek ...). --lang forces one.
Writes work/words.json  [{"w","s","e"}]   work/voice.wav (48 kHz mono, for the mix)
       work/transcript.md (numbered sentences with times: copy beat "at" words from here)
       work/language.json {"lang", "script", "caption": {...}, "source"}
"""
import argparse
import difflib
import json
import re
import subprocess
import sys
import time
import unicodedata
from pathlib import Path

AUDIO_EXT = (".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac", ".wma")
NO_SPACE = {"zh", "ja", "th", "lo", "km", "my"}          # languages written without spaces between words


# ------------------------------------------------------------------------------------------- language
def script_of(text):
    """the writing system of a text, from its letters"""
    counts = {}
    for ch in text:
        o = ord(ch)
        k = ("cjk" if 0x4E00 <= o <= 0x9FFF or 0x3400 <= o <= 0x4DBF else
             "kana" if 0x3040 <= o <= 0x30FF else
             "hangul" if 0xAC00 <= o <= 0xD7AF else
             "cyrillic" if 0x0400 <= o <= 0x04FF else
             "arabic" if 0x0600 <= o <= 0x06FF else
             "hebrew" if 0x0590 <= o <= 0x05FF else
             "thai" if 0x0E00 <= o <= 0x0E7F else
             "devanagari" if 0x0900 <= o <= 0x097F else
             "bengali" if 0x0980 <= o <= 0x09FF else
             "greek" if 0x0370 <= o <= 0x03FF else
             "latin" if ch.isalpha() and o < 0x0250 or 0x1E00 <= o <= 0x1EFF else None)
        if k:
            counts[k] = counts.get(k, 0) + 1
    if not counts:
        return "latin", counts
    return max(counts, key=counts.get), counts


VI_MARKS = set("ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ")


def guess_lang_from_text(text):
    t = unicodedata.normalize("NFC", text.lower())
    sc, counts = script_of(t)
    if sc == "cjk":
        return "ja" if counts.get("kana", 0) > counts["cjk"] * 0.1 else "zh"
    simple = {"kana": "ja", "hangul": "ko", "cyrillic": "ru", "arabic": "ar", "hebrew": "he", "thai": "th", "devanagari": "hi", "bengali": "bn", "greek": "el"}
    if sc in simple:
        return simple[sc]
    letters = [c for c in t if c.isalpha()]
    if letters and sum(c in VI_MARKS for c in letters) / len(letters) > 0.04:
        return "vi"
    words = re.findall(r"[a-zà-ÿ']+", t)
    common = {
        "en": {"the", "and", "of", "to", "was", "in", "that", "he", "it", "his"},
        "fr": {"le", "la", "les", "et", "des", "un", "une", "est", "que", "dans"},
        "de": {"der", "die", "und", "das", "ist", "nicht", "ein", "zu", "den", "mit"},
        "es": {"el", "la", "los", "y", "de", "que", "en", "un", "una", "por"},
        "pt": {"o", "a", "os", "e", "de", "que", "em", "um", "uma", "não"},
        "it": {"il", "la", "e", "di", "che", "un", "una", "per", "non", "gli"},
        "id": {"yang", "dan", "di", "itu", "ini", "dengan", "untuk", "tidak", "dari", "ke"},
    }
    if not words:
        return "en"
    best = max(common, key=lambda k: sum(w in common[k] for w in words))
    return best


def caption_rule(lang, fmt="vertical"):
    """how captions are cut for this language (film.js chunk mode): words per chunk and letters per chunk"""
    if lang in NO_SPACE:
        return {"max_words": 12, "max_chars": 8 if fmt == "vertical" else 14}
    if lang in ("vi", "yue"):
        return {"max_words": 3, "max_chars": 15 if fmt == "vertical" else 22}
    if lang in ("en", "id", "ms", "tl"):
        return {"max_words": 2, "max_chars": 12 if fmt == "vertical" else 20}
    return {"max_words": 2, "max_chars": 14 if fmt == "vertical" else 22}


# ------------------------------------------------------------------------------------------- srt
def parse_srt(text):
    cues = []
    for block in re.split(r"\n\s*\n", text.replace("\r", "").strip()):
        lines = [ln for ln in block.split("\n") if ln.strip()]
        k = next((i for i, ln in enumerate(lines) if "-->" in ln), None)
        if k is None:
            continue
        m = re.match(r"\s*(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)", lines[k])
        if not m:
            continue
        g = [int(x) for x in m.groups()]
        s = g[0] * 3600 + g[1] * 60 + g[2] + g[3] / 1000
        e = g[4] * 3600 + g[5] * 60 + g[6] + g[7] / 1000
        txt = " ".join(re.sub(r"<[^>]+>", "", ln).strip() for ln in lines[k + 1:])
        if txt:
            cues.append({"s": s, "e": e, "text": txt})
    return cues


def split_units(text, lang):
    """words for spaced languages; characters (punctuation glued) for languages without spaces"""
    if lang in NO_SPACE:
        units = []
        for ch in re.sub(r"\s+", "", text):
            if units and unicodedata.category(ch).startswith("P"):
                units[-1] += ch
            else:
                units.append(ch)
        return units
    return re.findall(r"\S+", text)


def srt_words(cues, lang):
    out = []
    for c in cues:
        toks = split_units(c["text"], lang)
        if not toks:
            continue
        weights = [max(1, len(re.sub(r"\W", "", t))) + 1.5 for t in toks]
        span, acc = max(0.2, c["e"] - c["s"]), 0.0
        tot = sum(weights)
        for t, wt in zip(toks, weights):
            s = c["s"] + span * acc / tot
            acc += wt
            out.append({"w": t, "s": round(s, 3), "e": round(c["s"] + span * acc / tot, 3)})
    return out


# ------------------------------------------------------------------------------------------- whisper
def norm(w):
    w = unicodedata.normalize("NFC", w.lower())
    return re.sub(r"[\W_]+", "", w)


def whisper(path, model_name, lang):
    from faster_whisper import WhisperModel
    t0 = time.time()
    model = WhisperModel(model_name, device="cpu", compute_type="int8", cpu_threads=0)
    segs, info = model.transcribe(str(path), language=None if lang in (None, "auto") else lang, word_timestamps=True,
                                  vad_filter=True, beam_size=1, condition_on_previous_text=False)
    words = []
    for s in segs:
        for w in s.words or []:
            if w.word.strip():
                words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})
    print(f"whisper {model_name}: {len(words)} words, language {info.language} ({info.language_probability:.2f}), {time.time() - t0:.0f} s", flush=True)
    return words, info.language, float(info.language_probability)


def align(script_words, asr):
    """every script word takes the time of its matching recognised word; the rest are interpolated"""
    a = [norm(x["w"]) for x in script_words]
    b = [norm(x["w"]) for x in asr]
    times = [None] * len(a)
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            times[blk.a + k] = (asr[blk.b + k]["s"], asr[blk.b + k]["e"])
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "replace":
            n, m = i2 - i1, j2 - j1
            for k in range(n):                         # spread the replaced run over the recognised run's time
                ja = j1 + int(k * m / n)
                jb = j1 + min(m - 1, int((k + 1) * m / n - 1e-9))
                times[i1 + k] = (asr[ja]["s"], asr[max(ja, jb)]["e"])
    n = len(a)
    i = 0
    while i < n:
        if times[i] is None:
            j = i
            while j < n and times[j] is None:
                j += 1
            tp = times[i - 1][1] if i > 0 else (script_words[i]["s"] if script_words[i].get("s") is not None else 0.0)
            tn = times[j][0] if j < n else tp + 0.3 * (j - i)
            span = max(0.05 * (j - i), tn - tp)
            for k in range(i, j):
                s = tp + span * (k - i) / (j - i)
                times[k] = (round(s, 3), round(s + span / (j - i), 3))
            i = j
        else:
            i += 1
    matched = sum(1 for blk in sm.get_matching_blocks() for _ in range(blk.size))
    print(f"aligned {matched}/{len(a)} subtitle words onto the voice ({100 * matched / max(1, len(a)):.0f} %)")
    return [{"w": x["w"], "s": s, "e": max(e, s + 0.04)} for x, (s, e) in zip(script_words, times)], matched / max(1, len(a))


# ------------------------------------------------------------------------------------------- transcript
def sentences(words):
    out, cur = [], []
    for i, w in enumerate(words):
        cur.append(i)
        if re.search(r"[.!?…。！？][\"”’)」』]*$", w["w"]) or len(cur) >= 40:
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return out


def fmt_t(t):
    return f"{int(t // 60):02d}:{t % 60:05.2f}"


def write_transcript(words, path, lang, src):
    sep = "" if lang in NO_SPACE else " "
    lines = [f"# Transcript ({lang}, from {src}) - {len(words)} words, {fmt_t(words[-1]['e']) if words else '0'}",
             "",
             "Every beat card's \"at\" is copied from here: the FIRST words of the clause, exactly as written (3-6 words is safest).",
             "Clauses are separated by punctuation; a long sentence usually holds 2-4 clauses = 2-4 beats.", ""]
    for n, idx in enumerate(sentences(words), 1):
        t = words[idx[0]]["s"]
        lines.append(f"[{n:03d}] {fmt_t(t)}  {sep.join(words[i]['w'] for i in idx)}")
    Path(path).write_text("\n".join(lines) + "\n", encoding="utf-8")


# ------------------------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--model", default="small")
    ap.add_argument("--lang", default="auto")
    ap.add_argument("--format", default=None)
    a = ap.parse_args()
    proj = Path(a.project).resolve()
    inp, work = proj / "input", proj / "work"
    work.mkdir(parents=True, exist_ok=True)
    voices = sorted(p for p in inp.glob("*") if p.suffix.lower() in AUDIO_EXT)
    srts = sorted(inp.glob("*.srt"))
    if not voices and not srts:
        print(json.dumps({"ok": False, "error": f"put the narration in {inp}: a voice file ({', '.join(AUDIO_EXT)}) and/or an .srt"}))
        return 1
    if len(voices) > 1 or len(srts) > 1:
        print(json.dumps({"ok": False, "error": f"input/ must hold ONE voice and/or ONE srt; found voices {[v.name for v in voices]}, srts {[s.name for s in srts]}"}))
        return 1
    voice, srt = (voices[0] if voices else None), (srts[0] if srts else None)
    cues = parse_srt(srt.read_text(encoding="utf-8-sig")) if srt else []
    srt_text = " ".join(c["text"] for c in cues)
    text_lang = guess_lang_from_text(srt_text) if srt_text else None
    lang, prob, src = None, None, None
    if voice:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(voice), "-ac", "1", "-ar", "48000", str(work / "voice.wav")], check=True)
        cache = work / f"asr_{a.model}.json"
        forced = None if a.lang == "auto" else a.lang
        if cache.exists():
            c = json.loads(cache.read_text(encoding="utf-8"))
            asr, wl, prob = c["words"], c["lang"], c["prob"]
            print(f"using cached recognition {cache.name}")
        else:
            asr, wl, prob = whisper(work / "voice.wav", a.model, forced or text_lang or "auto")
            cache.write_text(json.dumps({"words": asr, "lang": wl, "prob": prob}, ensure_ascii=False), encoding="utf-8")
        lang = forced or (text_lang if text_lang and (prob or 0) < 0.8 else wl) or text_lang
        if cues:
            words, rate = align(srt_words(cues, lang), asr)
            src = f"{voice.name} + {srt.name}"
            if rate < 0.5:
                print(f"WARNING: only {rate:.0%} of the subtitle words were heard in the voice - is it the same narration?")
        else:
            words, src = asr, voice.name
    else:
        lang = a.lang if a.lang != "auto" else text_lang
        words, src = srt_words(cues, lang), srt.name
    for w in words:
        w["w"] = unicodedata.normalize("NFC", w["w"])
    (work / "words.json").write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
    write_transcript(words, work / "transcript.md", lang, src)
    sc, _ = script_of(" ".join(w["w"] for w in words[:400]))
    fmt = a.format
    if not fmt:
        fc = proj / "cards" / "_film.json"
        try:
            fmt = json.loads(fc.read_text(encoding="utf-8")).get("format", "vertical") if fc.exists() else "vertical"
        except json.JSONDecodeError:
            fmt = "vertical"
    info = {"lang": lang, "script": sc, "source": src, "voice": bool(voice), "srt": bool(srt), "whisper_probability": prob,
            "caption": caption_rule(lang, fmt), "words": len(words), "seconds": round(words[-1]["e"], 2) if words else 0}
    (work / "language.json").write_text(json.dumps(info, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps({"ok": True, **info, "transcript": str(work / "transcript.md")}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
