---
name: dark-room-cartoon-story
description: สร้างคลิปการ์ตูน 2D เล่าเรื่องชีวิตประจำวันแบบลุ้นปนขำ ตัวละครขยับแขนขาและปากตามเสียงพูด ฉากห้องโทนมืดมีแสงเฉพาะจุด ใช้เมื่อผู้ใช้อยากได้คลิปการ์ตูนเล่าเรื่องสั้นภาษาไทยจากหัวข้อหรือบท. Makes 2D cartoon story clips with jointed lip-synced characters in dark moody rooms, funny suspenseful everyday stories told in first person. Use when the user wants a short animated cartoon story from a topic or script.
---

# Dark room cartoon story

Turns a topic into a finished clip: `story.json` in, `final.mp4` with voices, music, effects and subtitles out. SKILL below is the folder of this file.

Needs Python 3.10+, Node 22+, ffmpeg, and Chrome or Edge. `python SKILL/make.py --check` tells what is missing.

**Every story gets newly designed people and new places.** The example shows the format only. Do not reuse its people, rooms, names, jokes or script.

## Steps
1. **Read** `references/style.md` (rules of the look, all fields, how to paint a place) and `examples/pudding.story.json` with `examples/places/` (format).
2. **Script.** First person, spoken to a friend. For 20 s: 8-10 shots, one short sentence each (10-25 Thai characters, about 10 per second). Start with the prize, then the obstacle, a boast, a joke that undercuts it, a threat, a reveal and the price to pay. Finish the script before rendering: at most 9 new lines per minute are voiced, finished lines are kept.
3. **People.** Make a new folder for the episode, outside SKILL. Design each person in `cast`: skin, face, build, height, hair, top, bottom, shoes, extras. The hero wears a warm colour, the others cool ones. Give each a `voice`.
4. **Places.** Write 2-3 new files `places/NAME.js` next to story.json and name them in `sets`: `"sets": {"shop": {"code": "places/shop.js"}}`. Things of the story that are not in the prop list are drawn there too (`props`).
5. **Shots.** Write `story.json`. Change framing and mood from shot to shot. Tie gestures, badges and effects to the voice with `start`, `end-0.8`, `start2`.
6. **Look first:** `python SKILL/make.py story.json --preview`, then open `sheet.png` (one still per shot). `--times 1.2,4` shows other moments. Fix covered faces, cut-off text, people standing in furniture, things hidden behind a badge, pictures that are too dark.
7. **Make it:** `python SKILL/make.py story.json`. Open `sheet.png` again and read `result.json`.

## Commands
| Command | Result |
|---|---|
| `python SKILL/make.py story.json --preview` | only stills, in `sheet.png` |
| `python SKILL/make.py story.json` | `final.mp4`, `subtitles.srt`, `sheet.png`, `result.json` |
| `--out DIR` | where the results go (default: next to story.json) |
| `python SKILL/make.py --check` | does this computer have what is needed |

Exit code: **0** made and checked, **2** made but the check found problems (read `problems` in result.json, fix, make again), **1** not made (read `error`).
`result.json`: `ok`, `mp4`, `subtitles`, `sheet`, `duration`, `loudness`, `problems`, `error`.

## Voices
They come from the command in `ULTRAAI_TTS`, which the app sets. Without it the build stops; there is no other voice. Never look for a key or another voice service.
Every `voice` needs `sex` (`m` or `f`), `age` (a number) and `persona` (a few English words on how they speak). A line may have its own `"voice": {"persona": "whispering"}`.
A line without `who` is spoken by the `narrator`. In this style the hero tells the story and is seen speaking, so give the lines a `who`. **When the user turned the narrator off, every line needs a `who`.**

## story.json
```json
{
  "title": "ร่มคันสุดท้าย",
  "aspect": "16:9",
  "narrator": {"voice": {"sex": "m", "age": 35, "persona": "dry, quick storyteller"}},
  "cast": {
    "ton": {
      "name": "ต้น",
      "voice": {"sex": "m", "age": 27, "persona": "nervous, funny, talks fast"},
      "skin": "#D9A27A", "face": "long", "build": 0.9,
      "hair": {"style": "quiff", "color": "#4A3328"}, "glasses": true,
      "top": {"type": "hoodie", "color": "#D8644A", "sleeve": "long"},
      "bottom": {"type": "trousers", "color": "#34435C"},
      "shoes": {"type": "sneakers", "color": "#D9D2BC"}
    }
  },
  "music": "comic",
  "sets": {"shop": {"code": "places/shop.js"}},
  "shots": [
    {"id": "hook", "scene": "shop", "mood": "night", "lead": 0.1, "tail": 0.2,
     "people": [{"id": "ton", "x": 0.27, "pose": "think", "face": "worried"}],
     "card": {"chip": "ฝนตกหนัก", "head": "ร่มคันสุดท้าย", "sub": "มีคนจ้องอยู่เหมือนกัน"},
     "lines": [{"who": "ton", "text": "ร่มเหลืออยู่คันเดียว"}],
     "sfx": [{"name": "pop", "at": 0.3, "gain": 0.3}]},
    {"id": "run", "scene": "shop", "mood": "proud",
     "people": [{"id": "ton", "x": 0.2, "face": "happy", "move": {"x": 0.6, "gait": "run"}}],
     "lines": [{"who": "ton", "text": "ผมวิ่งไวที่สุดในซอย"}], "sfx": ["whoosh"]}
  ]
}
```
- `aspect`: 16:9 (usual), 9:16, 1:1, 4:5. The app may choose another one than the story; fields in `narrow` adjust a shot or a person for the three narrow ones. Check with `--preview`.
- `music`: tense eerie sad warm comic pulse none. `sfx`: whoosh swish pop ding thud tick riser impact, or a sound file next to story.json.
- `lead`, `tail`: silence before and after the voice, `min_dur`: shortest length. A shot is never shorter than its voice.
- The word being spoken is coloured in the subtitle. When the user does not want that: `"highlight": false` at the top of story.json.
- `|` in a text chooses where the subtitle breaks; `say` is what the voice reads when it differs from the text.

## Before you hand it over
- Exit code 0, and you looked at the last `sheet.png`.
- The hero is the brightest warm shape in every shot; no badge or card hides a face or the thing the sentence is about.
- Nothing from the example is in the story.
- Do not edit `make.py` or `engine/`. A new look for one story belongs in its `cast` and `places/`.
