---
name: lamplight-fable
description: สร้างคลิปนิทานชวนขนลุกแบบการ์ตูน 2 มิติ บ้านไม้ แสงตะเกียง ลายเส้นหมึกเข้ม ตัวละครขยับปากตามเสียงพากย์ไทย ใช้เมื่ออยากได้คลิปสั้นเล่าเรื่องใกล้ตัวที่มีจุดผิดปกติหรือหักมุม - Makes short 2D cut-out cartoon fables with wood grain, lamplight, lip sync and Thai voices; use it for everyday, eerie or twist-ending stories
---

# Lamplight Fable

Turns a topic into a finished clip (picture, voices, music, subtitles). You write `story.json` and paint the places; the engine draws, animates and checks.
`SKILL` below is the folder of this file.

## Needs
Python 3.10+, Node 22+, ffmpeg, Chrome or Edge. `python SKILL/make.py --check` tells what is missing.
Voices come from the command in `ULTRAAI_TTS`, which the app sets. Without it the build stops; there is no other voice. Never look for a voice service or an API key yourself.

## Steps
1. **Read** `SKILL/references/style.md` (rules, every field, how to paint a place) and look at `SKILL/examples/second-plate.story.json` with `SKILL/examples/places/` for the format.
2. **Topic to script.** One everyday situation, one thing that is not right, a harmless explanation, and a last detail that breaks it. About 11-13 shots for 20-24 seconds, 7-9 short spoken lines, one line per shot, three to five silent shots of about 1 s between them.
3. **New people.** Every story gets newly designed people: new names, faces, hair, clothes, ages and voices, through the design fields of `cast`. The people, animal, house and plot of the example are only there to show the format; do not use them again.
4. **New places.** Paint each place in `places/NAME.js` next to `story.json` and name it in `sets`: `"sets": {"NAME": {"code": "places/NAME.js"}}`. A shot uses it with `"scene": "NAME"`. Two to four places are enough; use one place at several times of day and from several distances.
5. **Write** `story.json` in a working folder of its own, never inside SKILL.
6. **Preview:** `python SKILL/make.py story.json --preview`, then open `sheet.png` and really look: heads cut off, things over faces, subtitles over faces or signs, feet in the air, empty walls, wrong light. `--times 1.2,4` shows other moments. Fix and repeat. Then check these one by one:
   - **Things that matter to the story:** list every thing that is seen in more than one shot (a plate, a cup, a letter, a bag) and compare all its shots: same colour, same number, same place and order from left to right, nothing in front of it. Also when it is held, seen from above or shown clean the next day. Write its colour once as a constant in the place file.
   - **Hands:** the hand or the thing in it touches what the line speaks about, and what it brings appears at that moment. Look at 5-6 times inside the shot.
   - **Close-ups:** face, clothes and wall are three different colours, and the skin of a person looks the same in every warm shot.
   - **Title:** clear space above and below it.
7. **Render:** `python SKILL/make.py story.json`. Look at `sheet.png` again and read `result.json`. When another shape than 16:9 is wanted, render the whole clip in that shape and look at the moving shots; correct them with `tall` or `square`.

At most 9 new lines per minute are voiced and finished lines are kept. So finish the script before the first preview; a changed line, persona or age is voiced again.

`--out DIR` puts the results elsewhere (default: next to `story.json`).

## Results
`final.mp4`, `subtitles.srt`, `sheet.png`, `build.json` (all times) and `result.json` (`ok`, `mp4`, `subtitles`, `sheet`, `duration`, `loudness`, `problems`, `error`).

| Exit code | Meaning |
|---|---|
| 0 | made, all checks passed |
| 2 | made, but the check found problems: read `problems`, fix the story, render again |
| 1 | not made: read `error` |

## story.json
```json
{
 "title": "ชื่อเรื่อง", "aspect": "16:9", "music": "eerie",
 "narrator": {"voice": {"sex": "f", "age": 38, "persona": "natural lively storyteller, quietly mysterious"}},
 "cast": {
  "nid": {"name": "นิด", "voice": {"sex": "f", "age": 29, "persona": "practical, a little tired"},
   "skin": "#c08a5e", "hair": {"style": "bob", "color": "#33211a"}, "eyes": {"color": "#5a3216", "lashes": true},
   "top": {"kind": "polo", "color": "#4f7a78"}, "bottom": {"kind": "trousers", "color": "#4a4038"}}
 },
 "sets": {"shop": {"code": "places/shop.js"}},
 "shots": [
  {"id": "s1", "scene": "shop", "light": "lamp", "lead": 0.2, "tail": 0.3, "cam": {"z": 1, "push": 0.15},
   "lines": [{"text": "ร้านนี้ปิดสามทุ่ม"}],
   "people": [{"id": "nid", "x": 900, "y": 900, "scale": 0.7, "pose": "hold"}]},
  {"id": "s2", "scene": "shop", "light": "lamp", "blur": 3, "cam": {"x": 1100, "y": 380, "z": 1.7, "push": 0.05},
   "lines": [{"who": "nid", "text": "แล้วใครมาซื้อตอนตีสอง"}],
   "people": [{"id": "nid", "close": 0.62, "frame": [0.5, 0.47], "look": [0.8, 0], "acts": [{"at": "end-0.4", "look": [0, 0], "mood": "scared", "dur": 0.4}]}]}
 ]
}
```
- **voice** always has `sex` ("m" or "f"), `age` (a number) and `persona` (a few English words on how they speak). A line may have its own `"voice": {"persona": "..."}`.
- **lines:** a line without `who` is the narrator. If the user turned the narrator off, every line needs a `who`; let the people tell the story. `|` in the text chooses the subtitle breaks. `say` is for a word the voice must read differently. `gap` is a pause before the line.
- **Times:** a shot lasts as long as its voice, plus `lead` and `tail`; `min_dur` is for silent shots (then `"lines": []`). `at` is seconds from the start of the shot, or follows the voice: `start`, `end`, `end+0.2`, `start2`. Use the words for everything that belongs to a word, because every voice has another pace.
- **sfx:** whoosh, swish, pop, ding, thud, tick, riser, impact, or a sound file next to `story.json`: `{"name": "ding", "at": "end+0.1", "gain": 0.3}`. Two to five in a clip are enough.
- **music:** eerie, warm, sad, tense, comic, pulse, none, or `{"bpm","key","mode","progression","instrument","drums","gain"}`.
- **aspect:** 16:9, 9:16, 1:1, 4:5. The app may choose another one than the story says; a shot can carry changes in `tall` and `square`. Preview in the shape that was asked for.
- A visible speaker needs a face in the picture: the mouth follows the voice by itself.

Do not change `make.py`, `requirements.txt` or `engine/`. Put new things into `places/NAME.js`.
