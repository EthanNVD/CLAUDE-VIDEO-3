# 08 - YouTube package

Write `projects/<slug>/out/youtube.md`, in the narration's language (`work/language.json`). Never upload anything.

## 1. Three titles (one recommended)
From `understanding.md` §1 write three different curiosities about the same story:
- **the twist**: "Một bàn cờ đã đánh lừa cả trại tù Đức" / "The board game that fooled the Nazis";
- **the person / the decision**: who did the clever thing and why it mattered;
- **the number or the stakes**: "35.000 người", "100 dặm", "một tấm bản đồ lụa".
Rules: under 60 characters for Shorts, under 70 for long videos; one strong word in capitals at most; no lie the video
does not show; the language of the narration.

## 2. Description
1. Two sentences: the hook + what the viewer will learn.
2. For horizontal long videos: chapters. Add `"chapter": "Tên chương"` to the first beat of each part, compile, and copy
   `work/chapters.txt` (YouTube format, first line 00:00).
3. Three to five facts with their sources if the user gave them; a line separating fact from legend if the story has both.
4. 3-4 hashtags at the end (`#lichsu #thechien2 #shorts`).

## 3. Tags
20-29 tags, under 500 characters in total: the topic, the people, the place, the era, the language's search words.

## 4. Thumbnail
- Base picture: `python tools/make.py projects/<slug> still --beat N` on the payoff beat (the biggest face, the reveal).
- Headline: 1-4 words, one accent word, readable at 25 % size. Put it on the still with any editor, or write an
  image-model prompt (layout, the characters with expression and pose, background, palette, the headline) - the old repo's
  guide is in `reference/old-repo/skill-references/thumbnails.md` and `metadata.md`.

## 5. Shorts specifics (vertical)
- The first 1-2 seconds are the hook: a strange action or the twist question on screen.
- Loop: the last beat can return to the first picture so the replay feels seamless.
