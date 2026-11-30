# 01 - New project, input and prepare

```
python tools/make.py new <slug> --format vertical --title "Tên video"     (or --format horizontal)
```
`<slug>`: short, lowercase, hyphens (`monopoly-pow`, `bach-dang-938`). Vertical = 1080x1920 (Shorts/Reels/TikTok);
horizontal = 1920x1080 (YouTube long). You can change `format` later in `cards/_film.json`.

## Input (from the user)
Put in `projects/<slug>/input/`:
- the narration voice: ONE file `.mp3 .wav .m4a .ogg .flac .aac`, and/or
- the subtitles: ONE `.srt` (the exact text that was read: names and numbers are spelled from it), and optionally
- `music.mp3` (only if the user wants music; it is ducked under the voice).

| you have | what happens |
|---|---|
| voice + srt (best) | whisper times every word of the voice; the SRT text is aligned onto it (spelling from the SRT) |
| voice only | whisper text + times (check names/numbers in the transcript) |
| srt only | words are spread over each cue's time; the video is silent except ambience/SFX |

## Prepare
```
python tools/make.py projects/<slug> prepare            [--model large-v3] [--lang vi]
```
- The **language is detected** (whisper on the voice, checked against the letters of the SRT) - Vietnamese, English,
  French, German, Chinese, Japanese, Korean, Russian, Thai, Arabic ... `--lang` forces one if detection is wrong.
- `--model large-v3` is slower but better for hard accents; `small` (default) is fine for clean narration.
- Output: `work/words.json` (every word with start/end), `work/voice.wav`, `work/language.json` (language, caption rule),
  `work/transcript.md` (numbered sentences with times - you copy `at` words from here).
- If it warns that few subtitle words were heard in the voice, the SRT and the voice are not the same text: tell the user.

Next: read the whole transcript and fill `understanding.md` (`02-understand.md`).
