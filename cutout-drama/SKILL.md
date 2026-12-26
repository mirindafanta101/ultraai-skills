---
name: cutout-drama
description: สร้างคลิปการ์ตูนเล่าเรื่องภาษาไทย ได้ทุกสัดส่วนภาพ (16:9 9:16 1:1 4:5) สไตล์หุ่นตัดชิ้นเส้นหนาบนฉากวาดโทนมืด — ตัวละครขยับปากตามเสียง ผีเรืองแสงโปร่ง ป้ายสถานที่/เวลามุมจอ ซับแยกสีตามคนพูด ป้ายคำเด้ง คำกระแทกจอ วงกลมแทรก ตัดภาพเร็วและกล้องดันเข้าช้าๆ พร้อมเสียงพากย์ เอฟเฟกต์ ดนตรี จากไฟล์ story.json เป็น MP4 ในคำสั่งเดียว. Use when the user wants a Thai narrated drama, ghost, comedy or serial cartoon in this cut-out puppet style, or a new episode of one.
---

# cutout-drama

`story.json` → voices, lip sync, sound, picture → `final.mp4`, `subtitles.srt`, `sheet.png`, QA result.
Everything is inside this folder. Needs Python 3.10+, Node 22+, FFmpeg and Chrome or Edge on the machine.
Run it from UltraAI Video Studio: the app gives the voices (`ULTRAAI_TTS`), the aspect (`ULTRAAI_ASPECT`), Node and the venv. Without `ULTRAAI_TTS` the build stops; there is no other voice service.

## Workflow

1. **Write the script** in short Thai lines, one subtitle row each (about 34 characters, 42 at most). Hook in the first shot, one idea per shot, end on a turn or a question. If the user gave only a topic, write the story yourself and go on.
2. **Design a new cast and new places for every story.** Never reuse the example characters (น้ำ, ตาชม, ผีเฝ้าบ้าน, the room-309 cast) or copy an existing series. Paint the story's own places (see *New places*); use a ready-made set only when the story needs exactly that kind of place or the user asks for it.
3. **Write** `episodes/<slug>/story.json` in the project folder, using `examples/new-key.story.json` only as a format sample. Set `"aspect"` to the aspect the app gives (`ULTRAAI_ASPECT`) and write every coordinate for that frame (see *Space*). Never change the aspect yourself.
   Voices: give the narrator and every cast member `"voice": {"sex": "m|f", "age": 30, "persona": "a few words"}`; the app picks and keeps the voice.
4. **Things**: write `episodes/<slug>/continuity.md` next to story.json before the first preview: which things change place in the story and where each one is in every shot (see *Things that change place*).
5. **Preview**: `python <this folder>/make.py episodes/<slug>/story.json --preview`, then look at `sheet.png` (one still per shot). Fix heads cut off, labels over faces, characters overlapping, wrong poses. Then go through `continuity.md` row by row against the stills and fix every difference before the render.
6. **Render**: the same command without `--preview`. `--out DIR` changes the output folder; `result.json` holds the outcome; `make.py --check` tests the machine. Look at `sheet.png` again, go through `continuity.md` again (a difference = fix it and render again), and report the QA lines as printed. QA covers length, sound, black or frozen picture, loudness, subtitle length and overlapping voices. It does not judge acting, voice quality or jokes. You cannot hear the clip, so ask the user to listen.

If the app's voice tool fails, the build stops with its message. Finished voices are cached (`CUTOUT_CACHE`); running again only asks for the missing lines.

Rendering takes about 3 s per second of video on a 6-core laptop. Run anything over 45 s of video in the background.

## Things that change place

A thing that is given, taken, sold, eaten, broken or moved is gone from where it was, in every later shot, until the story puts it back. "The last one" is one: never two in a picture, or one in a hand and one still in its old place.

- `continuity.md` has one row per shot: `shot | thing | where it is (place, whose hand, gone) | how many are seen`. Count also what a pose or `hold` puts in a hand.
- Never paint such a thing inside `back` (it is painted once and stays for good). Give the place a `props` entry, drawn behind the cast, and name it only on the shots where the thing is there (`props` does not carry over):
  `place({ back(g, A) {…empty stand…}, props: { umbrella(g) {…} } })` and `"props": ["umbrella"]` on the shot.
- When a thing changes hands in the middle of a shot, start a new shot there, so that no shot shows it in both places.
- People too: what someone wears or carries stays with them from shot to shot, and time, weather and light agree with the story.
- In the last answer, say that the things were checked in the finished clip, and name any difference left.

## Rhythm

- Median shot 2.1 s, mean 2.4 s, 0.2–14 s range. Cut in the middle of a line when the listener's reaction matters.
- Hard cuts. A slow push of about 2 % per second in every shot (this is the default when `cam` has three values).
- Cycle: wide 1.0 → medium 1.3 → two-shot 1.9 → close 2.1–2.4 → object insert 3.4.
- One label per important line, landing on the spoken word. Narrator tells the story, characters speak at key moments.

## story.json

```jsonc
{
 "title": "…", "mood": "tense|sad|comic|warm|none", "music_gain": 1,
 "aspect": "9:16",                                                   // the app's aspect; ULTRAAI_ASPECT wins over it
 "narrator": {"voice": {"sex": "m|f", "age": 40, "persona": "calm storyteller"}},   // pitch/rate allowed, the app may ignore them
 "sets": {"hall": {"code": "places/hall.js"}, "temple": {"image": "temple.png"}},  // the story's own places, paths next to story.json
 "cast": {"id": {"name": "ชื่อบนซับ", "sub": "gold", "ghost": false, "voice": {…, "fx": "ffmpeg audio filter"}, "design": {…}}},
 "shots": [{
   "set": "house", "hud": {"place": "…", "time": "วันศุกร์ 22:00", "tag": "optional, top right"},   // both carry over
   "cam": [zoom, cx, cy, endZoom, endCx, endCy],                    // last three optional
   "cast": {"id": {"x": 300, "y": 560, "face": 1, "pose": "idle", "expr": "neutral", "look": [0.35, 0], "z": 1, "k": 1,
                   "enter": {"from": -60, "dur": 1.5}}},            // only listed characters are drawn
   "keys": [{"id": "nam", "at": 1.2, "pose": "point", "expr": "angry"}, {"id": "nam", "at": 2, "to": 500, "dur": 1}],
   "lines": [{"who": "nam", "text": "ซับ", "say": "คำอ่านถ้าต่างจากซับ", "gap": 0.16, "thought": false}],   // no who = narrator
   "labels": [{"text": "บรรทัด\nสอง", "x": 900, "y": 200, "color": "gold", "size": 48, "at": 0.8, "end": 3, "rot": -1.6, "fill": false, "slam": false, "sfx": "pop"}],
   "insets": [{"id": "ta", "x": 137, "y": 212, "color": "cream", "at": 1, "zoom": 0.7, "off": [0, 0], "st": {"pose": "idle"}}],
   "names": [{"name": "เพชร", "sub": "เพื่อนข้างห้อง", "x": 600, "y": 200, "color": "gold", "at": 0.3}],
   "sfx": [["whoosh", 0.1, 0.4]], "rings": [{"x": 0, "y": 0, "at": 0}], "sparkles": [[330, 300]],
   "shake": 0.8, "flash": true, "dim": 0.5, "blur": 1, "darken": 0.6, "vignette": 0.42, "tail": 0.1, "dur": 2.2
 }]
}
```

- **Time**: a shot lasts as long as its voices plus `tail`. `dur` only makes it longer: a voice is never cut to fit a shot, so shorten the text when a shot must be short. `at` places a line in its shot (after the line before it has ended); `until` may speed the voice up a little (at most 1.25x).
- **Memory**: position, pose, face and expression carry over per character per set. `"nam": {}` keeps her as she was. Write `pose` again to reset it.
- **Space**: `cam`, `x`, `y`, `rings`, `sparkles` are *set* coordinates, the same 1280×720 world in every aspect (sets paint x -40..1320). Feet stand at y 545–590; an adult head is 250–300 above the feet. `cam: [zoom, cx, cy]` puts set point (cx, cy) at the frame centre; labels, insets, names are *screen* pixels of the frame below, and their sizes grow with U.

  | aspect | frame | U | set area seen at zoom 1 | feet (y 560) on screen | keep clear: card / subtitles |
  |---|---|---|---|---|---|
  | 16:9 | 1280×720 | 1 | 1280×720 | y 560 | top left to y 90 / y 600–690 |
  | 9:16 | 720×1280 | 1.25 | 576×1024 | y 890 | y 112–262 (tag under the card) / y 900–1100, bottom 180 empty |
  | 1:1 | 960×960 | 1.33 | 720×720 | y 747 | to y 115 / y 750–910 |
  | 4:5 | 864×1080 | 1.2 | 720×900 | y 780 | to y 108 / y 880–1035 |

  The seen area shrinks with zoom (width ÷ zoom). In 9:16 two people side by side need about 400 of set width, so put them 200–260 apart at zoom 1–1.3, one person per close shot.
- **Close shot** (zoom ≥ 1.6): aim `cam` at the head. In 16:9 add 40 to y so the subtitle row does not cover the mouth; in the other aspects the skill keeps the chin and any `rings` above the subtitles itself.
- **Fitting** (all aspects but 16:9, which draws exactly as written): in wide shots everyone the 16:9 view would show stays in frame (the group is centred, drawn closer together down to 45 %, then the camera pulls back up to 20 %); in close shots the speaker's head stays whole and nobody else's face is cut by the edge; labels, insets and names move to the nearest spot clear of faces, bodies, the card and the subtitles, shrinking if needed; subtitles wrap to two rows between Thai words. Screen positions of a story written for another `aspect` are scaled to this frame first. Still check `sheet.png`.
- `face`: 1 looks right, -1 looks left. Characters in a conversation face each other.

**Poses**: idle chest point keys reach reach_keys folded gasp gasp_phone guard slump accuse grab phone mic fight cross wai
  Elbows: the rig bends every arm like a real one (back when it hangs, down when it reaches forward; only `grab` lifts the elbow behind the head). In `sheet.png` no elbow may point forward out of the belly. A new pose in `engine/rig.js` needs only hand targets; add `low` (far hand crosses the chest) or `up` (near hand on the head) for those two cases, and look at it on a narrow and a wide body (`tw` 56 and 106).
**Expressions**: neutral worry smile sly cold angry shock sad pain up
**Colours**: white cream gold red green blue lilac pink, or any CSS colour
**Ready-made sets**: trophy_hall market alley house room dorm dorm_open dorm_day corridor void. (dorm: wardrobe x 60–290, bed x 400–780, door x 1000–1196; corridor: doors 308/309/310.) `props: ["stool"]` works in trophy_hall
**SFX**: pop ding whoosh boom hit sparkle step keys knock ghost

## Design keys

- `hair`: spiky elder swoosh short long bun ghost; `hairCol`, `skin`
- `outfit`: tee jacket shirt track tank apron open bare; `top`, `bottom`, `bottomKind` pants|shorts, `belt`, `waist`, `sleeve`, `shortSleeve`, `legStripe`, `shoe` flip|bare, `shoeCol`, `sole`
- Size: `hw` `hh` head half-size (about 52×50), `torsoH` 82–130, `legH` 105–173, `tw` 56–106 width, `arm` `leg` thickness, `armLen` about 0.85 with `poseH` = torsoH + 25
- Face: `nose` `wrinkle` `stubble` `noseTape` `scarBrow` `moustache` `glove` (true), `bandaids` 1, `brow` thickness, `browCol`, `round` 2.3 round to 3.1 square
- `"ghost": true` gives the green glowing body with fading legs. `"headband": 0` removes the boxing headband, `"moustache": false` the moustache.

Tell characters apart by hair shape first, clothing colour second. Keep one design per character across episodes: copy the `cast` block.

## New places

Paint each place of the story in its own file next to story.json and name it in `"sets": {"<id>": {"code": "places/<id>.js"}}`. The file calls `place({...})` once; the code runs only inside the skill's headless page.

- `back(g, A)` paints the set once in set coordinates: x -40..1320, y -40..760 (floor line near y 500). `A = {top, bottom, W, H, aspect}`: tall frames see from `A.top` to `A.bottom`; rows you leave empty above -40 and below 760 are continued from your top and bottom rows and darkened.
- optional: `shadow` (colour under feet), `live(g, st)` (moving things, every frame, `st.t` seconds), `over(g)` (in front of the cast).
- Helpers (the built-in sets use them): `box(g,x,y,w,h,col,lw)`, `fillPoly(g,[[x,y]...],col,lw)`, `poly`, `frame` (moulding), `brush(g,x,y,w,h,col,n,a)` (texture), `glow(g,x,y,r,col,a,sy)`, `floorTo(g,y,top,bottom)`, `cracks`, `dusk(g,a,x,y)` (dark edges), `bulb`, `crate`, `pot`, `palm`, `shade(col,k)`, `rnd()` (seed it: `_r = 131`), `L` (line colour), `TAU`.
- Rules: dark 2–3 px outlines, brush texture on walls, one warm light, `dusk` last, no people, no text other than signs.

```js
// places/hall.js — a small dorm corridor
place({ shadow: '#070a12', back(g, A) {
  _r = 131; g.fillStyle = '#3a3550'; g.fillRect(-40, -40, 1360, 800); brush(g, -40, -40, 1360, 540, '#1a1828', 160, .09);
  [[90, '201'], [520, '202'], [950, '203']].forEach(([x, n]) => { box(g, x, 150, 190, 354, '#17151f', 3.2); box(g, x + 12, 162, 166, 340, '#5a5468', 2.8);
    g.textAlign = 'center'; g.fillStyle = '#2a2236'; g.font = '900 22px Kanit'; g.fillText(n, x + 95, 195); });
  for (const x of [380, 830]) { box(g, x - 70, 30, 140, 12, '#e8f2ff', 2.2); glow(g, x, 60, 260, '#cfe0ff', .4); }
  floorTo(g, 500, '#4a4a5c', '#1c1b26'); dusk(g, .62, 640, 320); } });
```

Ready-made sets (only when the story needs that place or the user asks) are listed above. A painted image without people (1360×800 or larger) also works through `"image"`; ask before using a paid image generator.
