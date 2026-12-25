---
name: number-over-head-cartoon
description: สร้างคลิปการ์ตูน 2D เวกเตอร์แนวเรื่องสั้นหักมุม (9:16, 4:5, 1:1 หรือ 16:9) ตัวละครหัวโตมีตัวเลขลับลอยเหนือหัว (เช่น นาทีที่มาสาย ชั่วโมงที่นอน หนี้ที่ค้าง) พร้อมเสียงพากย์ไทย ขยับปาก ซับ และเสียงประกอบ ใช้เมื่อผู้ใช้อยากได้คลิปเล่าเรื่องชีวิตประจำวัน ออฟฟิศ เพื่อน ครอบครัว หรือคลิป Reels/TikTok/Shorts แบบการ์ตูนเส้นหนาสีแบน. Makes 15-40 s flat-vector cartoon drama clips in Thai where a hidden number floats over each character's head, with voices, lip sync, captions and SFX. Use for relatable everyday, office, friends or family stories, or any request for a flat cartoon Reel/TikTok/Short.
---

# Number-over-head cartoon

`story.json` -> voices, lip sync, subtitles, music, picture -> `final.mp4`, `subtitles.srt`, `sheet.png`, `result.json`, in one command.
All drawing is code. `SKILL` below is the folder that holds this file.

## Requirements

- Python 3.10+, Node 22+, ffmpeg, Chrome or Edge. `python SKILL/make.py --check` tests the computer.
- Voices come only from the app that runs the skill (UltraAI Video Studio or Skill Forge) through `ULTRAAI_TTS`. Without it the build stops; there is no other voice.
- The app also decides the frame (`ULTRAAI_ASPECT`) and the user's subtitle, music, sound effect and narrator settings (`ULTRAAI_OPTIONS`). Never work around them.

## Steps

1. **Pick the hidden number.** One value per person that makes status or guilt visible: minutes late, hours slept, unread messages, days since the last gym visit. Put its unit in `numberUnit`.
2. **Write the script**, 7-9 shots, about 20-30 s:
   - Hook: open on the problem, headline readable in the first frame, `note` explains the number.
   - Rewind: earlier the same day (change `clock`), 1-2 people show what they say against what is true (`chat` card).
   - Build-up: a wide shot, then one speaker per shot.
   - Turn: a paper slip or a changed number (`count`) that flips the meaning.
   - End: a question to the viewer.
   When the user turned the narrator off, every line needs a speaker (`who`).
3. **Design new people and places for this story, every time.** New names, faces, hair, clothes and colours from the look fields in `references/style.md`; never reuse the people, the series title or the restaurant of the example. Paint the story's own places as `places/NAME.js` (see "The story's own places" there). Use a ready-made scene (`street`, `room`, `office`, `top`) only when the story really happens in such a place.
4. **Write `story.json`** in a new work folder, with `places/` next to it. `examples/late-dinner.story.json` shows the format, `references/style.md` lists every field. Place everything for the chosen frame (table of frames there).
5. **Preview**: `python SKILL/make.py story.json --preview`, then open `sheet.png` (one still per shot, at 80% of the shot). `--times 0.3,1.5,4` shows those seconds instead. Fix `story.json` and repeat until the checklist passes. Finish the wording first: every changed line is a new voice.
6. **Render**: the same command without `--preview`. Open `sheet.png` again and read the check that make.py prints.
7. **Deliver** `final.mp4` and `subtitles.srt`. You cannot hear the clip: ask the user to listen.

`--out DIR` puts the results somewhere else. Exit code 0 = made and checked, 2 = made but the check found problems (listed in `result.json`), 1 = not made (`error` in `result.json` says why).

## story.json

```jsonc
{
 "title": "...", "aspect": "9:16", "series": "...", "episode": "EP.1", "numberUnit": "ชั่วโมง", "music": "comic",
 "narrator": {"voice": {"sex": "f", "age": 35, "persona": "dry, teasing storyteller"}},
 "cast": {"nok": {"name": "นก", "voice": {"sex": "f", "age": 27, "persona": "tired, polite"}, "skin": "#E8BF98", "hair": "#2A2024", "style": "pony", "top": "#3F7D5C", "wear": "collar"}},
 "sets": {"clinic": {"code": "places/clinic.js"}},
 "shots": [{
   "id": "hook", "scene": "clinic", "front": "desk", "clock": "จันทร์ 08:10", "tail": 0.6,
   "lines": [{"text": "นกบอกหมอว่า|นอนวันละแปดชั่วโมง"}, {"who": "nok", "text": "หลับสบายค่ะ"}],
   "chars": [{"id": "nok", "x": 540, "scale": 0.95, "number": 8, "mood": "smile", "armL": "table", "armR": "wave", "acts": [{"at": "end", "mood": "sleepy"}], "count": [{"at": "end+0.1", "to": 3, "dur": 0.4}]}],
   "headlines": [{"text": "นอนพอไหม?", "color": "yellow"}],
   "sfx": [{"name": "ding", "at": "end+0.1"}]
 }]
}
```

- A line without `who` is the narrator. `|` chooses where the subtitle breaks. `say` is for a word the voice must read differently. A line may change the acting with `"voice": {"persona": "whispering"}`.
- A shot lasts as long as its voices plus `tail`; `dur` and `min_dur` only make it longer. A voice is never cut: shorten the text to shorten the shot.
- Times are seconds from the start of the shot, or follow the voice: `"start"`, `"end+0.1"`, `"start2"`.
- sfx: whoosh, swish, pop, ding, thud, tick, riser, impact, or a sound file next to story.json.

## Checklist

- No headline covers a bubble or a face. Two headline rows need heads of scale 0.85 or less.
- Phones and hands do not touch the subtitle box (about 72-81% of the 1920 height).
- Bubbles do not cover each other: stagger scales or use `bubbleDy`.
- Nobody important is cut by the frame edge; cards do not cover faces.
- `acts`, `count`, `statusAt`, `totalAt` land on or after the words they belong to. Word times are in `build.json`.
- Every shot has something new after 0.4-1.5 s: a second headline, a mood change, a pill, a total.
- Headlines are 2-5 words and add to the subtitle instead of repeating it.
- A thing that was given, taken or eaten is gone from where it was in every later shot.
- The people and places are this story's own, and the clock runs in the order of the story.

## When something fails

- `ULTRAAI_TTS is not set`: start the skill from the app. Do not look for another voice.
- `The voice command failed`: the message says why (quota, network, budget). Finished lines are kept; run again later.
- Two people sound alike: give one a different `age` or `persona`.
- `unknown mood / pose / prop / scene`: the message lists the valid names.
- `is not a time`: `at` takes a number or start, end, end+0.2, start2.
