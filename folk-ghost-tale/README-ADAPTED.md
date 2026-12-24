# folk-ghost-tale: what was changed for UltraAI Video Studio

The owner's own skill, adapted to `skills-bundled/CONTRACT.md`. The drawing style, sets, people, papers, sound and music are unchanged.

## 1. Voices only from the app (no Edge-TTS)
- `engine/build.py`: the edge-tts code (`_fetch`, Edge voice names, asyncio) is gone. `tts_all` writes `<out>/tts-jobs.json`
  (`{"jobs": [{"text", "voice", "who", "file"}]}`, only lines not cached yet), runs the argv from `ULTRAAI_TTS` once with no shell, and stops with
  the tool's stderr if the exit code is not 0 or a `file` is missing. `ULTRAAI_TTS` unset or not a JSON string array: stops with
  "Voices come from UltraAI Video Studio (Gemini). Run this skill from the app." There is no fallback.
- Cache: `CACHE/<sha1(JSON of the voice dict, sorted keys + "|" + spoken text)>[:20].wav` (`CUTOUT_CACHE` still moves it). Voice dicts are passed
  through whole: `sex`, `age`, `persona`, `name`, `pitch`, `rate`, `fx`, `gain`.
- `requirements.txt`: numpy only. `examples/debt-book.story.json` voices now carry `age` and `persona`.

## 2. Every aspect, designed for the frame
- `build.py`: aspect = `ULTRAAI_ASPECT` > story.json `"aspect"` > native (style.json `size`, 16:9). Unknown aspect: stop. build.json gets
  `size` (the picture: 1280x720, 720x1280, 960x960, 864x1080), `native` (the world, 1280x720) and `aspect`.
- Approach: the world stays 1280x720 (all sets, places, people, props, cam and lamps keep their coordinates). Each aspect has a world window
  at zoom 1 (`STYLE.views[aspect].view` = world height seen: 9:16 780 -> 439x780, 1:1 720x720, 4:5 600x750). In non-native aspects the camera
  follows the people (`core.js frame()`): wide shots centre on everyone, zoom out to at most 1, then bring people closer together around their
  middle (never closer than about one body) so no one is cut, allowing for the slow push; face shots (zoom >= 1.5) centre on the shot's first
  speaker and move a bystander on the edge fully in or out. `"follow": false` on a shot keeps the written cam. The camera never shows past the
  painted world.
- Screen-space parts are laid out per aspect: tint, vignette (scaled by the picture diagonal) and dust fill W x H; brand and counter keep their
  distance to the top-right corner (`top` lowers them on tall frames); title default y per aspect; subtitle y/max/size per aspect
  (`VIEW.sub`); docs default to the picture centre and shrink to fit narrow pictures (`DOC_SIZE`). Set layers are cached at
  `sqrt(FIT)` higher resolution for the closer views.
- Native 16:9 is unchanged: every new path is skipped when the picture is the native size (`NATIVE`, `FIT = 1`). Checked: the 8 preview stills
  of the example, rendered before and after the change, are byte-identical (decoded RGB).
- `make.py`: the contact sheet cell follows the picture drawn (16:9 still 4 x 480x270).

## 3. New places per story
- story.json `"sets": {"<id>": {"code": "places/<id>.js", ...options}}`. `build.py` checks the file is a `.js` inside the story folder and puts
  its text into build.json; `core.js init` runs it in the headless page with `place({ paint(g, o), lamps })`; `style.js` looks the scene up in
  `PLACES` before the ready-made `SETS`. The painter uses the same helpers, materials and outline/colour rules as the built-in sets; the night
  tint, lamps, people, grain and vignette are added as for any set.
- `cover()` for `image` sets now fills the native world (the camera frames it like a painted set).

## 4. SKILL.md, README.md, make.py
- SKILL.md: description no longer 16:9 only; workflow says voices and the aspect come from the app, never change the aspect, design new cast and
  places for every story, ready-made scenes only when needed or asked, never reuse the example's people; per-aspect table (picture, world
  window, subtitle row, counter, title) and placing rules (feet line, face-shot zoom, spacing, keep-clear zones); the place painter API with a
  short dorm-room example.
- make.py runs Node as `ULTRAAI_NODE` or `node` (the app passes its own binary), `--check` reports `ULTRAAI_TTS`.
- `engine/render.mjs` needed no change (it already encodes at `ep.size`).

Shared files (`make.py`, `engine/build.py`, `engine/core.js`, `engine/render.mjs`) are byte-identical in night-timer and stick-diorama before this
change; the changes to them are commented where they happen so they can be compared with the sibling adaptations.
