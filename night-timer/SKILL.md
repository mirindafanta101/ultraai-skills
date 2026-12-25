---
name: night-timer
description: สร้างคลิปการ์ตูนระทึกภาษาไทยแบบจับเวลา (9:16, 16:9, 1:1 หรือ 4:5) — กลางคืนในเมือง กล่องเลขแดงนับถอยหลังไม่หยุด การ์ดกฎ มือถือแจ้งเตือน แผนที่จุดแดง ซับทองและแดง พร้อมเสียงพากย์ เอฟเฟกต์ ดนตรี จาก story.json เป็น MP4 ในคำสั่งเดียว. Use when the user wants a Thai countdown, rules, mystery or suspense cartoon short in this night-city look, or a new episode of one.
---

# night-timer

`story.json` → voices, lip sync, sound, picture → `final.mp4`, `subtitles.srt`, `sheet.png`, `result.json`, QA.
Everything is inside this folder. Needs Python 3.10+, Node 22+, FFmpeg and Chrome or Edge.
Run from UltraAI Video Studio: the app gives the voices (`ULTRAAI_TTS`), the frame (`ULTRAAI_ASPECT`), Node (`ULTRAAI_NODE`) and the venv (`CUTOUT_VENV`).
Without `ULTRAAI_TTS` the build stops: there is no other voice service.

## Workflow

1. **Script**: short Thai lines, one subtitle row each (27 characters at most). Hook in the first shot, one idea per shot, end on a turn. If the user gave only a topic, write the story yourself and go on.
2. **New cast and places for every story.** Design the people from the story with the design fields below; never reuse the example characters (พลอย) or copy an existing series. Paint the story's own places (`sets`, see *Your own places*). Use a ready-made scene only when the story really needs that kind of place (phone, map, the bus-stop street ...) or the user asks for it. `examples/dont-turn.story.json` shows the format only.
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
- Never paint such a thing inside a `layer(…)` (it is painted once and stays for good). Name the things that are there on each shot, `"has": ["umbrella"]` (a field of your own; it does not carry over), and draw them in `paint` after the layers: `if (sh.has?.includes('umbrella')) {…}`.
- When a thing changes hands in the middle of a shot, start a new shot there, so that no shot shows it in both places.
- People too: what someone wears or carries stays with them from shot to shot, and time, weather and light agree with the story.
- In the last answer, say that the things were checked in the finished clip, and name any difference left.

## Rhythm

- 59 s, 24 shots, median about 2.4 s. Hard cuts. The number on top never stops: it is the engine of the story.
- Order: threat on the phone → rule card → who and where → rule tested → proof it is real → map shows the target → twist passes the rule on.
- About one phone or map insert in every four shots. Gold for facts, red for danger.

## story.json

```jsonc
{
 "title": "…", "aspect": "16:9|9:16|1:1|4:5", "mood": "pulse|tense|sad|none", "brand": "ช่องของคุณ",
 "opts": {"signs": ["ร้านชำ", "ส้มตำ"], "bus": "60", "banner": "ข้อความบนราวสะพาน"},
 "narrator": {"voice": {"sex": "m|f", "age": 40, "persona": "low calm storyteller"}},
 "sets": {"dorm": {"code": "places/dorm.js"}},                      // the story's own places, painted by you
 "cast": {"id": {"name": "…", "voice": {"sex": "f", "age": 22, "persona": "brave student"}, "design": {}}},
 "shots": [{
   "scene": "dorm", "count": [49, 45], "hud": {"unit": "วินาที", "label": "ถึงตาคุณ"},   // count: number at start and end of the shot, [39] = still
   "cam": [zoom, cx, cy, endZoom, endCx, endCy],
   "cast": {"id": {"x": 246, "y": 918, "face": 1, "pose": "phone", "expr": "worry", "enter": {"from": -60, "dur": 2}}},
   "keys": [{"id": "id", "at": 1.1, "pose": "idle", "expr": "shock"}, {"id": "id", "at": 0, "to": 40, "dur": 1.1, "pose": "run"}],
   "lines": [{"text": "กฎข้อ 1 ~ห้ามขานรับ~", "say": "…", "who": "id"}],
   "rules": [{"head": "กฎข้อ 1", "text": "ห้ามขานรับ", "at": 0.3, "sfx": "alarm"}, {"kind": "place", "head": "23:40 · ซอย 9", "text": "ทางกลับหอ", "at": 0.3}],
   "sfx": [["buzz", 0.1, 0.6]], "red": 0.3, "vignette": 0.72, "shake": 1.5, "shakeAt": 1.3, "tail": 0.1
 }]
}
```

- **Time**: a shot lasts as long as its voices plus `tail`. `dur` only makes it longer: a voice is never cut to fit a shot, so shorten the text when a shot must be short. `at` places a line in its shot (after the line before it has ended); `until` may speed the voice up a little (at most 1.25x).
- **Memory**: `scene`, `hud` and each person's pose, face, expression and place carry over (people per scene, or per `place` name if given). `"id": {}` keeps someone as they were; only listed people are drawn. Write `pose` again to reset it.
- **Subtitle**: `*word*` = gold, `~word~` = red. One or two marks per line. `say` gives another reading for the voice.
- **SFX** `["name", time, volume]`: tick buzz alarm skid paper bite coin cheer cricket bell knock pop ding whoosh boom hit sparkle step keys ghost.
- `trans`: cut fade black whip white. `shake`: strength, `shakeAt`: when.

## Ready-made scenes (only when the story needs them)

- `street` shops and bus stop. `bill: false` removes the big billboard, `crash: 0.95` sends a pickup onto the pavement at that second
- `bust` one person from the front. `bg`: wall, road, the id of one of your sets (blurred), or the blurred street (default); `size` 1
- `pov` two hands holding the phone (`bg` as for bust); `phone` phone filling the frame, `finger: 0.15` swipes, `tilt`, `buzz: true`
- `ui` for both: `{"clock", "title", "rows": ["อีก {n} วินาที", "…"], "foot"}` or `{"kind": "chat", "name", "msgs": [{"text", "me", "red", "at"}]}`
- `map` with `map: {"place", "road", "head", "at", "reveal", "revealAt"}`; `stairs` (`down: true`), `top` from above, `back` over the shoulder, `road` with `bus: [from, to]` (0–1), `hands`

**Poses**: idle phone point shock reach run · **Expressions**: neutral worry smile shock cry angry sad
**Design**: `skin`, `hair` cap|pony|long|short, `hairCol`, `outfit` jacket|suit|tee|school, `top`, `under`, `bottom`, `shoe`, `bag`, `bagCol`, `phones`, `blush`, `cap`, `tie`, `fem`

## Your own places

`"sets": {"dorm": {"code": "places/dorm.js"}}` and `"scene": "dorm"`. The file (next to story.json) calls `place({...})` once and runs only in
the render page, with every helper of the built-in sets: `rect rr oval poly line text lg rg glow at layer shade mix rgba rng hash`,
`shops(g, x0, n, w, base, tone, seed, signs)`, `win`, `ac`, `EXT()` (the x range to paint so no frame shows an edge) and the colours `RED GOLD`.
- `paint(g, sh, T, u, t, V)` paints the place in world units (the 720×1280 native frame; people stand on y 918, about 335 high).
  `T` = seconds into the shot, `u` = 0–1 through it, `t` = clip time, `V` = `{x0, y0, x1, y1}` the world rect the camera sees.
  Paint from `EXT()[0]` to `EXT()[1]` and y -60 to 1340; put still parts in `layer(g, key, x, y, w, h, q => ...)` (painted once).
- The people of the shot are drawn after `paint`; `front(g, sh, T, u, t, V)` (optional) draws in front of them; `people: false` skips them.
- Look: flat shapes with soft vertical gradients, dark night colours, warm or cold light from `glow`, no thick outlines; the grade, bokeh and the red tint are added for you.

```js
place({ paint(g, sh, T, u, t, V) {
  const [a, b] = EXT();
  layer(g, 'dorm', a, -60, b - a, 1400, q => {
    rect(q, a, -60, b - a, 1400, lg(q, 0, 0, 0, 900, '#2a3138', '#3b4246'));                  // wall
    for (let x = Math.floor(a / 300) * 300; x < b; x += 300) rect(q, x + 70, 420, 150, 498, '#5a4330', '#1a1410', 4);  // doors
    rect(q, a, 918, b - a, 460, lg(q, 0, 918, 0, 1300, '#5b5650', '#2a2826'));               // floor at the feet line
  });
  glow(g, 360, 150, 260, '#cfe8dc', Math.sin(t * 37) > -.7 ? .35 : .15);                    // flickering tube
} });
```

## Frames

Places, people and `cam` use world units in every frame; `cam: [zoom, cx, cy, ...]` puts the world point cx, cy at the frame centre.
Feet line y 918 (people about 335 high). Camera centre without `cam`: x 360; y 600, in 16:9 720 (bust 650, phone 643, map 575, stairs 560).

| aspect | frame px | world shown at zoom 1 | keep clear (frame px) |
|---|---|---|---|
| 9:16 | 720×1280 | 720×1280 | number box y 80–158 (centre), rule/place card y 200–305, subtitle near y 834 |
| 16:9 | 1280×720 | 1422×800 (phone 2210×1240, map 2460×1380, pov 1600×900, stairs 1780×1000) | number box top-left x 32–307 y 24–94, rule card top-right x 829–1248 y 24–116, place card x 32–367 y 108–200, subtitle near y 684 |
| 1:1 | 960×960 | 1130×1130 (phone, map 1280×1280) | number box y 32–98 (centre), cards y 134–223, subtitle near y 630 |
| 4:5 | 864×1080 | 1024×1280 | as 9:16 ×0.84: number box y 68–133, cards y 170–257, subtitle near y 706 |

- 16:9: the number box and cards sit in the top corners; keep heads in the middle third or below y 110 of the frame.
- Phone and map shots hide the number box, so show the number on the phone itself. Big text in a wide frame: put people off-centre with `cam` cx.
