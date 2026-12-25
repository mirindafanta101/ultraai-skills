---
name: stick-diorama
description: สร้างคลิปการ์ตูนเล่าเกร็ดหรือเรื่องตลกภาษาไทย (9:16, 16:9, 1:1 หรือ 4:5) — หุ่นหัวกลมแขนขาก้านเส้นหนายืนในห้องสามมิติจริง เลนส์เบลอ ตัดภาพแบบสะบัด วงกลมไอคอนและเหรียญเด้ง ซับตัวหนาขาวเหลืองทีละวลี พร้อมเสียงพากย์ เอฟเฟกต์ ดนตรี จาก story.json เป็น MP4 ในคำสั่งเดียว. Use when the user wants a fast Thai fun-fact, history, comedy or story-advert cartoon short in this paper-puppet diorama look, or a new episode of one.
---

# stick-diorama

`story.json` → voices, lip sync, sound, picture → `final.mp4`, `subtitles.srt`, `sheet.png`, `result.json`, QA.
Everything is inside this folder. Needs Python 3.10+, Node 22+, FFmpeg and Chrome or Edge.
Run from UltraAI Video Studio: the app gives the voices (`ULTRAAI_TTS`), the frame (`ULTRAAI_ASPECT`), Node (`ULTRAAI_NODE`) and the venv (`CUTOUT_VENV`).
Without `ULTRAAI_TTS` the build stops: there is no other voice service.

## Workflow

1. **Script**: short Thai lines, one subtitle row each (26 characters at most). Hook in the first shot, one idea per shot, end on a turn. If the user gave only a topic, write the story yourself and go on.
2. **New cast and places for every story.** Design the puppets from the story with the design fields below; never reuse the example characters (โป้ง, the aunt, uncle and boy) or copy an existing series. Paint the story's own rooms (`sets` with `code`, see *Your own places*). Use a ready-made room (bar, entry, room, street) only when the story really needs that kind of place or the user asks for it. `examples/umbrella.story.json` shows the format only.
3. **Frame**: the app has chosen the aspect; never change it. Write `"aspect": "<that aspect>"` into story.json and place everything for that frame (see *Frames*).
4. **Voices**: give the narrator and each person `voice: {"sex": "m|f", "age": 30, "persona": "a few words"}`; the app picks and keeps the voice.
5. **Write** `episodes/<slug>/story.json` (and `episodes/<slug>/places/*.js`) in the project folder.
6. **Things**: write `episodes/<slug>/continuity.md` next to story.json before the first preview: which things change place in the story and where each one is in every shot (see *Things that change place*).
7. **Preview**: `python <this folder>/make.py episodes/<slug>/story.json --preview`, then look at `sheet.png` (one still per shot, taken at 80 % of the shot). Fix cut-off heads, text over faces, overlapping people, wrong poses. Then go through `continuity.md` row by row against the stills and fix every difference before the render.
8. **Render**: the same command without `--preview`. Look at `sheet.png` again, go through `continuity.md` again (a difference = fix it and render again), and report the QA lines as printed. QA covers length, sound, black or frozen picture, loudness, subtitle length and overlapping voices, not acting or voice quality. You cannot hear the clip: ask the user to listen.

Exit code 0 = made, 2 = made with QA problems, 1 = not made (`result.json` "error" says why). `--out DIR` changes the output folder, `--check` tests the machine.
Rendering takes about 3 s per second of video on a 6-core laptop; use the background for more than 45 s of video.

## Things that change place

A thing that is given, taken, sold, eaten, broken or moved is gone from where it was, in every later shot, until the story puts it back. "The last one" is one: never two in a picture, or one in a hand and one still in its old place.

- `continuity.md` has one row per shot: `shot | thing | where it is (place, whose hand, gone) | how many are seen`. Count also what a pose or `hold` puts in a hand.
- Never paint such a thing in `paint` for every shot. Name the things that are there on each shot, `"has": ["umbrella"]` (a field of your own; it does not carry over), and draw them only then: `if (sh.has?.includes('umbrella')) {…}` in `paint` or `front`. The ready-made `props` are also per shot: leave them out once the thing is gone.
- When a thing changes hands in the middle of a shot, start a new shot there, so that no shot shows it in both places.
- People too: what someone wears or carries stays with them from shot to shot, and time, weather and light agree with the story.
- In the last answer, say that the things were checked in the finished clip, and name any difference left.

## Rhythm

- 13 shots in 27 s, median 1.8 s, joined by a very short whip blur. A new subtitle about every 1.2 s, two to six words, popping in.
- One object per idea: a round bubble, a coin, a growing pile. Numbers climb in steps; each step gets its own shot and a bigger reaction.
- Order: strange fact → where → how it works → who walks in → numbers climb → everyone reacts → hook or product. If there is an advert, make the last line the bridge to it.

## story.json

The room is real 3D measured in metres: x left/right (0 = middle), y up, z towards the lens (0 = back wall). People are about 1.7 high.

```jsonc
{
 "title": "…", "aspect": "16:9|9:16|1:1|4:5", "mood": "rag|comic|warm|none", "brand": "", "opts": {"note": "เรื่องสมมติ • ภาพประกอบ"},      // note "" hides it
 "sets": {"dorm": {"code": "places/dorm.js"},                            // your own room (see Your own places)
          "shop": {"base": "bar", "wall": "#4f6f6a", "ceil": "#…", "floor": "#…", "counter": "#…", "sign": ["ร่มคันละ", "10฿"]}},
 "narrator": {"voice": {"sex": "m", "age": 35, "persona": "cheeky storyteller"}},
 "cast": {"id": {"voice": {"sex": "f", "age": 20, "persona": "bossy roommate"}, "design": {}}},
 "shots": [{
   "scene": "dorm",
   "cam": [x, y, z, lookX, lookY, lookZ], "camTo": [x, y, z, lookX, lookY, lookZ],   // camTo optional, default is a slow push
   "cast": {"id": {"x": 0.4, "z": 2.7, "y": 0, "face": 1, "pose": "eat", "hold": "oyster", "expr": "chew", "enter": {"from": 2, "dur": 1.2}}},
   "props": [{"kind": "pile", "x": 0.3, "n": 24}], "bubbles": [{"icon": "pizza", "text": "", "no": false, "x": 360, "y": 220, "at": 0.2}, {"kind": "coin", "icon": "10฿", "x": 540, "y": 540, "at": 0.1}],
   "bursts": [{"x": -0.3, "y": 0.95, "z": 2.7, "at": 0.1}], "lines": [{"text": "คันละ*สิบบาท*"}], "sign": true, "blur": 0
 }]
}
```

- **Time**: a shot lasts as long as its voices plus `tail`. `dur` only makes it longer: a voice is never cut to fit a shot, so shorten the text when a shot must be short. `at` places a line in its shot (after the line before it has ended); `until` may speed the voice up a little (at most 1.25x).
- **Memory**: `scene`, `hud` and each person's pose, face, expression and place carry over (people per scene, or per `place` name if given). `"id": {}` keeps someone as they were; only listed people are drawn. Write `pose` again to reset it.
- **Subtitle**: `*word*` = gold, `~word~` = red. One or two marks per line. `say` gives another reading for the voice.
- **SFX** `["name", time, volume]`: tick buzz alarm skid paper bite coin cheer cricket bell knock pop ding whoosh boom hit sparkle step keys ghost.
- `trans`: cut fade black whip white. `shake`: strength, `shakeAt`: when.

## Placing

- Camera z: 7–7.5 whole room, 5–6 two people, 4–4.8 one person, 3.3–3.8 face. y 1.6–1.8, look at y 1.3–1.6. Half the visible width is about k × distance to the person (k per frame below).
- In `bar` the counter stands at z 1.5–2.1: staff at z 1.1, customers at z 2.4–3.1. Space people 0.55 apart or more.
- Bubbles and coins use the pixels of the story's own `aspect` frame (moved and scaled when the app renders another one).

## Frames

The room, the people and `cam` are in metres in every frame; only the lens changes. The look point of `cam` lands at the lens centre.

| aspect | frame px | lens centre | k (half width ÷ distance) | note / brand y | subtitle y | bubble scale |
|---|---|---|---|---|---|---|
| 9:16 | 720×1280 | 360, 600 | 0.24 | 163 | 864 | 1 |
| 16:9 | 1280×720 | 640, 270 | 0.53 | 46 | 684 | 0.72 |
| 1:1 | 960×960 | 480, 384 | 0.36 | 64 | 890 | 0.85 |
| 4:5 | 864×1080 | 432, 454 | 0.30 | 86 | 990 | 0.9 |

- In 16:9 heads come near the top and the subtitle crosses the legs of people at z 2.4–3: put bubbles beside the heads (never over a face), not under the note line.
- Wide frames see more room: in 16:9 at z 7.2 the back wall shows from about x -3.8 to 3.8, so spread people (x -1.6 to 1.6) and fill the sides with props.

**Ready-made rooms**: bar, entry (stairs, skylight, balloon), room (`night` in sets), street (`night`, `houses`: 5 colours, `seed`). A set with `"image": "file.png"` (no people, at least the frame size) replaces the room.
**Props**: pile, stool, table, sign {rows, rot, k}, icon {icon, k}, bar (chart column: h, color, text). **Icons**: oyster, pizza, no, money such as `10฿`, or any emoji
**Poses**: idle hips eat point cheer think show cross wave hold head · `hold`: an icon, or `sign`
**Expressions**: happy grin laugh smile neutral flat chew worry shock sad angry wink
**Design**: `hat` bowler|top|cap|flat|chef|cone|crown, `hatCol`, `hair` curl|short|bun|long, `hairCol`, `skin`, `outfit` tunic|overall|dress|vest|coat|suit|apron, `top`, `under`, `moustache`, `stubble`, `k` size

## Your own places

`"sets": {"dorm": {"code": "places/dorm.js", "wall": "#6b7f8c"}}` and `"scene": "dorm"`. The file (next to story.json) calls `place({...})` once and
runs only in the render page, with the helpers of the built-in rooms (metres; x 0 = middle, y up, z towards the lens, back wall z 0):
`siding(g, colour, height, x0, x1)` board wall, `ceiling(g, colour, height)`, `floorBoards(g, colour)`, `wallZ(g, x0, y0, x1, y1, z, fill, stroke, w)`
flat thing on a wall, `flat(g, x0, z0, x1, z1, y, fill)` floor/ceiling patch, `box3(g, x0, y0, z0, x1, y1, z1, colour, top)` furniture,
`quad3(g, [[x,y,z]...], fill, stroke)`, `line3(g, a, b, colour, width m)`, `light(g, [x,y,z], radius m, colour, alpha)`, `sconce(g, x, y)`,
`sign(g, x, y, z, rot, [small, big])`, `inPlane(g, x, y, z, g => ...)` (100 units = 1 m, upright), `counter(g, o)`, `INK`, `shade`, `mix`, `lg`, `SY(y)`.
- `paint(g, o, sh, T, t)` is the room behind the lens blur; `o` = this set's fields from story.json. Room 12 m wide (x -6 to 6), 3 m high, so every frame is filled.
- `front(g, o, sh, T, t)` + `frontZ` (optional): something between the lens and the people, sorted by z like the bar counter. `cam` (optional) = this room's default camera.
- Look: flat colours with an `INK` outline (2–3 px), boards and lines in the colour of the wall, warm sconce light; keep the floor clear where people stand (z 1–3.2).

```js
place({ cam: [0, 1.6, 6.6, 0, 1.4, 0], paint(g, o, sh, T, t) {
  siding(g, o.wall || '#6b7f8c'); ceiling(g, '#3b3836', 2.9); floorBoards(g, '#5d4a3c');
  wallZ(g, -2.4, 1.2, -.9, 2.3, .03, '#e9e0c8', INK, 2); wallZ(g, -2.3, 1.3, -1, 2.2, .04, '#16203f');   // window at night
  box3(g, .5, 0, .05, 2.4, .45, 1.05, '#7b5236'); box3(g, .5, .45, .05, 2.4, .6, 1.05, '#d9d2c2', '#efe9dc'); // bunk bed
  sconce(g, -.2, 2.35);
} });
```
