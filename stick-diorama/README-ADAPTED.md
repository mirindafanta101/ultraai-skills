# stick-diorama: changes for UltraAI Video Studio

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

## stick-diorama/engine/style.js (look)

- Approach: the room is real 3D in metres, so nothing moves in the world; each aspect gets its own lens (`LENS[aspect]` = projection centre
  x, y and focal factor): 16:9 640,270 x0.8; 1:1 480,384 x0.9; 4:5 432,454 x0.95 (native 360,600 x1). Wider frames see more of the room,
  the puppets keep a good size. Screen-space gradients (sky, wall, floor, ceiling, skylight) follow `SY()`; the sky and vignette use W/H.
  The street gets two more houses on each side on wider frames.
- Overlays per frame: note/brand line (`NOTE`), subtitles (`subAt`), bubbles moved from the story's own frame (`design`) to this one and
  scaled (`UI`).
- Places: `sets.<id>.code` -> `place({paint(g, o, sh, T, t), front?, frontZ?, cam?})`; `paint` draws the room behind the lens blur with the
  built-in room helpers; `front` is depth-sorted with the people like the bar counter.
- Native 9:16: the lens, gradients and loops keep the original numbers; the 9:16 stills of `examples/umbrella.story.json` are pixel-identical
  before/after (8 stills, 0 differing pixels, same voice-stub timings).

## Docs
- `SKILL.md`: description (not 9:16 only), app workflow (voices and aspect come from the app, never change the aspect), new cast and
  places every story (ready-made rooms only when needed, never the example characters), painter API with a dorm example, per-frame table.
- `README.md`: Edge-TTS note replaced by the app voice note; aspects and env vars listed.
