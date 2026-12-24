# night-timer: changes for UltraAI Video Studio

Why: the app gives the voices (Gemini through the app, never a metered or unofficial service), lets the user choose 16:9, 9:16, 1:1 or 4:5,
and wants a new cast and new places for every story. See `../CONTRACT.md`.

## Shared engine files (same bytes in night-timer and stick-diorama; folk-ghost-tale is adapted separately)

- `engine/build.py`
  - Edge-TTS removed (no `edge_tts`/`asyncio` import). `tts_all()` writes `<out>/tts-jobs.json` (`{"jobs": [{text, voice, who, file}]}`) with only the
    uncached lines, runs the `ULTRAAI_TTS` argv prefix + that file (no shell) and stops with the tool's stderr when the exit code is not 0 or a file
    is missing. `ULTRAAI_TTS` unset: stops with "Voices come from UltraAI Video Studio (Gemini). Run this skill from the app." No fallback.
  - Cache: `CACHE/<sha1(json.dumps(voice, sort_keys=True) + "|" + text)>[:20].wav`; `CUTOUT_CACHE` still moves it. Voice dicts may carry
    `sex`, `age`, `persona`, `name`, `pitch`, `rate`, `fx`, `gain`; the whole dict goes to the job and into the key.
  - Aspect: `ULTRAAI_ASPECT` > story `"aspect"` > `style.json` `"aspect"` (native 9:16). build.json gets `size` (16:9 1280x720, 9:16 720x1280,
    1:1 960x960, 4:5 864x1080), `aspect`, `native` and `design` (the size of the story's own aspect, for screen positions written in the story).
  - Sets: `"code": "places/<id>.js"` must be a relative `.js` file inside the story folder (no `..`); it is served as `/ep/places/<id>.js`.
- `make.py`: Node is `ULTRAAI_NODE` or `node` (all calls, also `--check`); set `code` files are copied to `--out` like set images; the contact
  sheet keeps each frame's own shape (9:16 270x480 x7, 4:5 384x480 x5, 1:1 360x360 x5, 16:9 480x270 x4); build.py's stop message goes into
  `result.json` "error".
- `engine/core.js`: `NAT` (true on the native aspect); `STYLE.subAt[aspect]` overrides the subtitle box per frame; `init()` loads each set's
  `code` with `fetch` and runs it as `new Function('place', src)`, so the file sees every core/style helper and calls `place(painter)` once.
- `engine/render.mjs`: unchanged (it already sizes the video from build.json and serves `/ep/` files).
- `requirements.txt`: numpy only. `engine/style.json`: `"aspect": "9:16"` (native).

## night-timer/engine/style.js (look)

- Approach: the world stays in the native 720x1280 units (feet line y 918). Each aspect shows a window of it: `FRAME[aspect]` gives the
  screen px per world unit (F) per scene and the default window centre y. 1:1 (F .85; phone and map .75) and 4:5 (F .84) keep the native
  height and widen; 16:9 shows a shorter band around the people (F .9; phone .58, map .52, pov .8, stairs .72, hands 1) with per-scene
  centres. `cam` still means "world point at the frame centre"; the clamp keeps the window inside the painted range.
- Every set is painted out to `EXT()` on wider frames: more shops (other seeds) beside the native row, longer pavement, kerb, crossing,
  rails and posts; extra building blocks in `road` and `top`; walls and blurred backgrounds widened; phone/map backgrounds fill the window.
  The 16:9 map pushes in less so its header and reveal stay in the short frame.
- Screen overlays are laid out per frame (`OVER`): 16:9 number box top-left, rule card top-right, place card under the number box, brand
  small bottom-right; 1:1 and 4:5 the native layout scaled (1:1 a little higher). Subtitles per frame (`subAt`). Bokeh, grade, vignette,
  dust and red tint use W/H and reduce to the native numbers on 9:16.
- Places: `sets.<id>.code` -> `place({paint(g, sh, T, u, t, V), front?, people?})`; drawn like a scene (people between paint and front);
  `bust`/`pov` accept `bg: "<set id>"` (blurred). Unknown scene check now also accepts set ids with a painter.
- Native 9:16: all new branches keep the original numbers; the 9:16 stills of `examples/dont-turn.story.json` are pixel-identical before/after
  (9 stills, 0 differing pixels, same voice-stub timings).

## Docs
- `SKILL.md`: description (not 9:16 only), app workflow (voices and aspect come from the app, never change the aspect), new cast and
  places every story (ready-made scenes only when needed, never the example characters), painter API with a dorm example, per-frame table.
- `README.md`: Edge-TTS note replaced by the app voice note; aspects and env vars listed.
