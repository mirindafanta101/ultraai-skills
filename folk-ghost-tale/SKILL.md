---
name: folk-ghost-tale
description: สร้างคลิปการ์ตูนเรื่องผีและเรื่องเล่าชาวบ้านภาษาไทย ได้ทุกสัดส่วนภาพ (16:9, 9:16, 1:1, 4:5) — ตัวละครหน้าขาวกลมแขนเส้น ไม้เปื้อนคราบ กระดาษ ฉากที่วาดใหม่ตามเรื่องด้วยลายเส้นเดียวกัน (หรือฉากสำเร็จรูป บ้านไม้ใต้ถุนสูง ร้านชำ ต้นตะเคียน) กลางวันและกลางคืน กล่องนับงวดมุมจอ โพย สมุดหนี้ ปฏิทิน เลขไทยวงปากกาแดง ภาพละลายเข้าหากัน พร้อมเสียงพากย์จากแอป ดนตรี เอฟเฟกต์ จาก story.json เป็น MP4 ในคำสั่งเดียว. Use when the user wants a narrated Thai village, folk ghost, superstition or debt tale in this look, or a new episode of one.
---

# folk-ghost-tale

`story.json` → voices, lip sync, sound, picture → `final.mp4`, `subtitles.srt`, `sheet.png`, `result.json`, QA.
Everything is inside this folder. Needs Python 3.10+ with numpy (`CUTOUT_VENV`), Node 22+, FFmpeg and Chrome or Edge.
Voices and the aspect come from UltraAI Video Studio: `ULTRAAI_TTS` (the app's voice tool) and `ULTRAAI_ASPECT`. Without `ULTRAAI_TTS` the
build stops; there is no other voice source.

## Workflow

1. **Script**: short Thai lines, one subtitle row each (38 characters at most). Hook in the first shot, one idea per shot, end on a turn. If the user gave only a topic, write the story yourself and go on.
2. **New cast and places for every story.** Design the people from the story with the `design` fields below; never reuse the example's people (ต้น, ยายแม้น, ลุงดำ) or copy characters from an existing series. Paint the story's own places (see *Places*); use a ready-made scene only when the story really needs that kind of place or the user asks for it.
3. **Write** `episodes/<slug>/story.json` (and `episodes/<slug>/places/*.js`). The aspect is the one the app gives (`ULTRAAI_ASPECT`); never change it, and lay every shot out for it (see *Aspect and placing*). Voices: give each person and the narrator `sex`, `age`, `persona`; the app picks and keeps the voice.
4. **Things**: write `episodes/<slug>/continuity.md` next to story.json before the first preview: which things change place in the story and where each one is in every shot (see *Things that change place*).
5. **Preview**: `python <this folder>/make.py episodes/<slug>/story.json --preview`, then look at `sheet.png` (one still per shot, taken at 80 % of the shot). Fix cut-off heads, text over faces, overlapping people, wrong poses. Then go through `continuity.md` row by row against the stills and fix every difference before the render.
6. **Render**: the same command without `--preview`. Look at `sheet.png` again, go through `continuity.md` again (a difference = fix it and render again), and report the QA lines as printed. QA covers length, sound, black or frozen picture, loudness, subtitle length and overlapping voices, not acting or voice quality. You cannot hear the clip: ask the user to listen.

Exit code 0 = made, 2 = made with QA problems, 1 = not made. `--out DIR` changes the output folder, `--check` tests the machine.
If the voice tool fails, the build stops with its message; finished voices are cached (`CACHE/<sha1>.wav`) and only missing lines are asked for again.
Rendering takes about 3 s per second of video on a 6-core laptop; use the background for more than 45 s of video.

## Things that change place

A thing that is given, taken, sold, eaten, broken or moved is gone from where it was, in every later shot, until the story puts it back. "The last one" is one: never two in a picture, or one in a hand and one still in its old place.

- `continuity.md` has one row per shot: `shot | thing | where it is (place, whose hand, gone) | how many are seen`. Count also what a pose or `hold` puts in a hand.
- Never paint such a thing inside `paint` (the place is painted once and stays for good). Put it on the shot with `props`, which does not carry over; a kind of your own goes at the top of a place file: `PROPS.umbrella = (g, p) => {…}` (drawn around 0,0, placed by the shot's `x`, `y`), then `"props": [{"kind": "umbrella", "x": 880, "y": 470}]` only on the shots where it is there. For a part of the place itself (open door, empty shelf) use a second set id with other options, as `dormOpen` below.
- When a thing changes hands in the middle of a shot, start a new shot there, so that no shot shows it in both places.
- People too: what someone wears or carries stays with them from shot to shot, and time, weather and light agree with the story.
- In the last answer, say that the things were checked in the finished clip, and name any difference left.

## Rhythm

- 11 shots in 30 s, median 2.3 s, soft dissolves, one black gap between the hook and the story. Slow push in every shot.
- First 15 s: the promise, the price, and a tip telling the viewer what to watch for. Then the title, then the narrator gives a name.
- One paper or number close-up about every four shots, circled in red pen. Write numbers with Thai digits. The counter at the top right moves one step per night or round.

## story.json

```jsonc
{
 "title": "…", "mood": "eerie|sad|warm|none", "brand": "ชื่อช่อง",   // "aspect" is set by the app; do not write or change it
 "sets": {"dorm": {"code": "places/dorm.js", "sign": "๓๐๗"}, "shop": {"board": "งดเซ็น"}, "temple": {"image": "temple.png"}},
 "narrator": {"voice": {"sex": "m", "age": 60, "persona": "old village storyteller, slow"}},
 "cast": {"id": {"name": "…", "voice": {"sex": "f", "age": 19, "persona": "nervous student"}, "design": {}}},
 "shots": [{
   "scene": "dorm", "night": true, "lamps": [[470, 130, 340]], "hud": {"text": "คืนที่ ๑/๓", "done": 0, "total": 3},   // hud null hides it
   "cam": [zoom, cx, cy, endZoom, endCx, endCy], "follow": true, "place": "optional name for a second memory of the same scene",
   "cast": {"id": {"x": 470, "y": 640, "face": 1, "view": "side", "pose": "idle", "expr": "neutral", "paper": "โพย", "k": 1, "z": 1, "enter": {"from": 200, "dur": 2}}},
   "props": [{"kind": "bike", "x": 760, "y": 580, "k": 1, "text": "๒๔", "z": 0}],
   "docs": [{"kind": "slip", "head": "โพย", "text": "๒๔", "sub": "๒๐๐", "at": 0.1, "k": 1.2, "x": 640, "y": 320, "end": 2}],
   "titles": [{"text": "ชื่อเรื่อง", "at": 0.6, "sfx": "boom"}],
   "lines": [{"text": "ผมชื่อต้น"}, {"who": "id", "text": "กลับบ้านเถอะ"}], "blur": 0, "vignette": 0.52, "trans": "black"
 }]
}
```

- **Time**: a shot lasts as long as its voices plus `tail`. `dur` only makes it longer: a voice is never cut to fit a shot, so shorten the text when a shot must be short. `at` places a line in its shot (after the line before it has ended); `until` may speed the voice up a little (at most 1.25x).
- **Memory**: `scene`, `hud` and each person's pose, face, expression and place carry over (people per scene, or per `place` name if given). `"id": {}` keeps someone as they were; only listed people are drawn. Write `pose` again to reset it. `night` does not carry: write it on every night shot.
- **Subtitle**: `*word*` = gold, `~word~` = red. One or two marks per line. `say` gives another reading for the voice.
- **SFX** `["name", time, volume]`: tick buzz alarm skid paper bite coin cheer cricket bell knock pop ding whoosh boom hit sparkle step keys ghost.
- `trans`: cut fade black whip white. `shake`: strength, `shakeAt`: when.

## Aspect and placing

**World** (scene, people, props, `cam`, `lamps`): always 1280×720, for every aspect. Floor line about y 450–510, feet at y 600–650. A man is about 385 high, children `k` 0.62. The camera shows a window of the world:

| aspect | picture | world window at zoom 1 | subtitle row | counter (top right) | default title y |
|---|---|---|---|---|---|
| 16:9 | 1280×720 | 1280×720 | y 620–680 | x 1080–1245, y 75–130 | 98 |
| 9:16 | 720×1280 | 439×780 | y 1110–1165 | x 520–690, y 130–190 | 300 |
| 1:1 | 960×960 | 720×720 | y 850–905 | x 760–925, y 75–130 | 210 |
| 4:5 | 864×1080 | 600×750 | y 960–1015 | x 665–830, y 90–150 | 220 |

At zoom z the window is that size / z, centred on `cx, cy`. Keep faces and papers out of the subtitle row and the counter.
- **16:9** (native): the camera is exactly `cam`. Up to 4 people across the frame. Face shot: zoom 1.7–2 aimed about 270 above the feet.
- **9:16, 1:1, 4:5**: the camera follows the people. A shot with zoom under 1.5 centres on everyone (also where `keys` walk them), zooms out to at most 1 and, if they still do not fit, moves them closer together. A shot with zoom 1.5 or more is a face shot centred on its first speaker; anyone on the edge is moved fully in or out. `"follow": false` uses `cam` as written (then you keep everyone inside the window yourself).
- **9:16**: at most 2 people in a wide shot, 170–260 apart (centres); one face per face shot, zoom 1.5–1.6 aimed about 260 above the feet. Put the place's key object (door, cabinet, window) within about 220 of where the people stand.
- **1:1 / 4:5**: 2–3 people 180–300 apart; face shot zoom 1.5–1.8.
- **Screen overlays** (`docs` x/y, `titles` x/y) are in picture pixels of the aspect; leave them out to get the centred defaults. Papers shrink to fit narrow pictures. `docs` blur the scene behind them; keep the people out of those shots.

## Places (a story's own sets)

`"sets": {"<id>": {"code": "places/<id>.js", ...options}}`, the file next to story.json, then `"scene": "<id>"`. Options reach the painter as `o` (with `o.night`).
The file calls `place({ paint(g, o) {...}, lamps: [[x, y, r]] })` once (`lamps` = default glows on night shots). `paint` draws the empty place once into world
units: cover x −40…1320, y −40…760; wall/sky above, floor from about y 480 (people stand at 600–650). The night tint, lamps, people, props, grain and vignette are added for you.
Same line and colour rules as the ready-made sets: outline `K` (#0f0d10) 3–5 px, muted stained colours, `shade(c, ±k)` for light and shadow, `grime` for stains.
Helpers: `rect rr oval poly line path fs lg rg glow at text shade mix rgba hash rng R` (seeded random), materials `boards(g,x,y,w,h,c,n,vert) post(g,x,y,w,h,c) ground(g,y,c,tile) sky(g,c) trees(g,y,c,seed) banana(g,x,y,k) steps(...) shutter(g,x,y,w,h) grime(g,x,y,w,h,n,c,a)`, colours `K PAPER BLUE REDP`, `thai(n)` digits, props `PROPS.<kind>(at0(g, x, y), {}); g.restore()`.

```js
// places/dorm.js: old dorm room at night
place({
  lamps: [[700, 96, 300]],
  paint(g, o) {
    rect(g, -40, -40, 1360, 540, lg(g, 0, -40, 0, 500, '#7f8c7e', '#a3ab96')); grime(g, -40, -40, 1360, 520, 16, '#33372a', .12);   // plaster wall
    rect(g, -40, 440, 1360, 40, '#6b4a30', '#38220f', 3);                                                                       // skirting
    rect(g, 640, 110, 200, 190, '#18222f', '#5a3d22', 12); oval(g, 790, 160, 22, 22, '#efe8c8');                              // window, moon
    boards(g, 440, 200, 140, 360, '#7c5230', 3, true); rect(g, 440, 200, 140, 360, null, '#2b180c', 5);                        // wardrobe
    if (o.open) poly(g, [[512, 206], [578, 206], [578, 554], [512, 554]], '#0c0a0c');
    rect(g, 960, 150, 150, 110, PAPER, K, 4); text(g, o.sign || 'ห้อง ๓๐๗', 1035, 214, 30, BLUE, { max: 130 });
    ground(g, 480, '#7a6a56', true);                                                                                          // tiled floor
  },
});
```
One file can serve several set ids with different options (`"dorm"` and `"dormOpen": {"code": "places/dorm.js", "open": true}`).

## Ready-made parts

**Scenes**: house, under (the open space below it), room, yard, shop, terrace, tree, black. All work with `night`.
**Docs**: slip {ring, cross}, ledger {head, rows: [{text, strike, red}], hand}, drawer {count, cross}, letter {head, rows, mark, red}, photo {who, text, cross}, bike, plate, calendar {mark}
**Props**: plate jar offering bike calendar bench gas sewing chainsaw pickup mat stack ruler smoke tarp
**Poses**: idle hold point pray pat work carry up phone sit cross sleep (lying, head at the left; `x`,`y` = feet) · `view`: side or front
**Expressions**: neutral happy sad worry angry shock sleep
**Design**: `hair` messy|bob|tail|bun|longhair|curly|ghost, `hairCol`, `skin`, `outfit` shirt|plaid|flower|school|plain, `top`, `bottom`, `lower` skirt|sarong, `stubble`, `wrinkle`, `k`
`"hair": "ghost"` draws the dark floating shadow; its eyes appear with any expression except neutral.
