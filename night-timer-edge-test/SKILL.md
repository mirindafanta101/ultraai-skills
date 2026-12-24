---
name: night-timer-edge-test
description: สร้างคลิปการ์ตูนระทึกแนวตั้ง 9:16 ภาษาไทยแบบจับเวลา — กลางคืนในเมือง กล่องเลขแดงนับถอยหลังไม่หยุด การ์ดกฎ มือถือแจ้งเตือน แผนที่จุดแดง ซับทองและแดง พร้อมเสียงพากย์ เอฟเฟกต์ ดนตรี จาก story.json เป็น MP4 ในคำสั่งเดียว. Use when the user wants a Thai countdown, rules, mystery or suspense cartoon short in this night-city look, or a new episode of one.
---

> **Changed by UltraAI Video Studio when this skill was added.** Voices come only from the app (Gemini), never from Edge-TTS; ignore what is
> said below about Edge-TTS voices. Give the narrator and every character a voice dict with "sex" ("m"/"f"), "age" (a number) and "persona" (a few words), and "gemini": "<name>" when the user chose a voice; leave out Edge "name", "pitch" and "rate".
> This skill's build does not read the app's subtitle, music, sound-effect and narrator settings (ULTRAAI_OPTIONS): follow the user's choices in the
> brief yourself, in story.json, or in this copy of the skill when story.json has no field for one. It draws only its own frame.

# night-timer

`story.json` → voices, lip sync, sound, picture → `final.mp4`, `subtitles.srt`, `sheet.png`, `result.json`, QA.
Everything is inside this folder. Needs Python 3.10+, Node 22+, FFmpeg and Chrome or Edge.
Voices use Edge-TTS: free, but the script lines are sent to Microsoft. Say so if the script is sensitive.

## Workflow

1. **Script**: short Thai lines, one subtitle row each (27 characters at most). Hook in the first shot, one idea per shot, end on a turn. If the user gave only a topic, write the story yourself and go on.
2. **Original cast.** Do not copy characters or stories from an existing series unless the user owns it. Start from `examples/dont-turn.story.json`.
3. **Write** `episodes/<slug>/story.json` in the project folder.
4. **Preview**: `python <this folder>/make.py episodes/<slug>/story.json --preview`, then look at `sheet.png` (one still per shot, taken at 80 % of the shot). Fix cut-off heads, text over faces, overlapping people, wrong poses.
5. **Render**: the same command without `--preview`. Look at `sheet.png` again and report the QA lines as printed. QA covers length, sound, black or frozen picture, loudness, subtitle length and overlapping voices, not acting or voice quality. You cannot hear the clip: ask the user to listen.

Exit code 0 = made, 2 = made with QA problems, 1 = not made. `--out DIR` changes the output folder, `--check` tests the machine.
If Edge-TTS does not answer, run the same command again after a few minutes: finished voices are cached and only missing lines are fetched.
Rendering takes about 3 s per second of video on a 6-core laptop; use the background for more than 45 s of video.

## Rhythm

- 59 s, 24 shots, median about 2.4 s. Hard cuts. The number on top never stops: it is the engine of the story.
- Order: threat on the phone → rule card → who and where → rule tested → proof it is real → map shows the target → twist passes the rule on.
- About one phone or map insert in every four shots. Gold for facts, red for danger.

## story.json (720×1280)

```jsonc
{
 "title": "…", "mood": "pulse|tense|sad|none", "brand": "ช่องของคุณ",
 "opts": {"signs": ["ร้านชำ", "ส้มตำ"], "bus": "60", "banner": "ข้อความบนราวสะพาน"},
 "narrator": {"voice": {"sex": "m|f", "pitch": 2, "rate": 4}},
 "cast": {"id": {"name": "…", "voice": {}, "design": {}}},
 "shots": [{
   "scene": "street", "count": [49, 45], "hud": {"unit": "วินาที", "label": "ถึงตาคุณ"},   // count: number at start and end of the shot, [39] = still
   "cam": [zoom, cx, cy, endZoom, endCx, endCy],
   "cast": {"id": {"x": 246, "y": 918, "face": 1, "pose": "phone", "expr": "worry", "enter": {"from": -60, "dur": 2}}},
   "keys": [{"id": "id", "at": 1.1, "pose": "idle", "expr": "shock"}, {"id": "id", "at": 0, "to": 40, "dur": 1.1, "pose": "run"}],
   "lines": [{"text": "กฎข้อ 1 ~ห้ามขานรับ~", "say": "…", "who": "id"}],
   "rules": [{"head": "กฎข้อ 1", "text": "ห้ามขานรับ", "at": 0.3, "sfx": "alarm"}, {"kind": "place", "head": "23:40 · ซอย 9", "text": "ทางกลับหอ", "at": 0.3}],
   "sfx": [["buzz", 0.1, 0.6]], "red": 0.3, "vignette": 0.72, "shake": 1.5, "shakeAt": 1.3, "tail": 0.1
 }]
}
```

- **Time**: a shot lasts as long as its voices plus `tail`. `dur` cuts early and lets the voice run on over the next shot. `at`/`until` on a line pin it to a window and stretch the voice to fit.
- **Memory**: `scene`, `hud` and each person's pose, face, expression and place carry over (people per scene, or per `place` name if given). `"id": {}` keeps someone as they were; only listed people are drawn. Write `pose` again to reset it.
- **Subtitle**: `*word*` = gold, `~word~` = red. One or two marks per line. `say` gives another reading for the voice.
- **SFX** `["name", time, volume]`: tick buzz alarm skid paper bite coin cheer cricket bell knock pop ding whoosh boom hit sparkle step keys ghost.
- `trans`: cut fade black whip white. `shake`: strength, `shakeAt`: when.

## Scenes

- `street` shops and bus stop. `bill: false` removes the big billboard, `crash: 0.95` sends a pickup onto the pavement at that second
- `bust` one person from the front. `bg`: wall, road or the blurred street (default); `size` 1
- `pov` two hands holding the phone; `phone` phone filling the frame, `finger: 0.15` swipes, `tilt`, `buzz: true`
- `ui` for both: `{"clock", "title", "rows": ["อีก {n} วินาที", "…"], "foot"}` or `{"kind": "chat", "name", "msgs": [{"text", "me", "red", "at"}]}`
- `map` with `map: {"place", "road", "head", "at", "reveal", "revealAt"}`; `stairs` (`down: true`), `top` from above, `back` over the shoulder, `road` with `bus: [from, to]` (0–1), `hands`

**Poses**: idle phone point shock reach run · **Expressions**: neutral worry smile shock cry angry sad
**Design**: `skin`, `hair` cap|pony|long|short, `hairCol`, `outfit` jacket|suit|tee|school, `top`, `under`, `bottom`, `shoe`, `bag`, `bagCol`, `phones`, `blush`, `cap`, `tie`, `fem`

Keep clear: number box y 80–158, rule card to y 305, subtitle near y 820. Phone and map shots hide the number box, so show the number on the phone itself.
