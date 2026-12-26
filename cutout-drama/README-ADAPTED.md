# cutout-drama: what changed for UltraAI Video Studio

The owner's own skill, adapted to `skills-bundled/CONTRACT.md`. The original copy (`D:\UltraAI-Review\skills-import\cutout-drama`) is unchanged.

| file | change | why |
|---|---|---|
| `engine/build.py` | Edge-TTS removed (no `edge_tts` import, no network). Missing lines go to `<out>/tts-jobs.json` (`text`, `voice`, `who`, `file`) and the command in `ULTRAAI_TTS` (JSON argv, shell off) is run once; a non-zero exit or a missing file stops the build with the tool's stderr. Cache file `CACHE/<sha1(json(voice, sorted keys)\|text)[:20]>.wav`. `ULTRAAI_TTS` unset: stops with "Voices come from UltraAI Video Studio (Gemini). Run this skill from the app." | Contract 1: voices only through the app, fail closed. |
| `engine/build.py` | Aspect = `ULTRAAI_ASPECT` > story `"aspect"` > 16:9 (other values stop the build); `aspect`, `authored` (the story's own aspect), `W`, `H` go into build.json. `sets.<id>.code` is checked (relative `.js` inside the story folder, no `..`) and served as `/ep/<path>`. | Contract 2 and 3. |
| `make.py` | Node is `ULTRAAI_NODE` or `node`; `code` files are copied to `--out` like images; `sheet.png` tiles follow the aspect; `--check` reports `ULTRAAI_TTS`. | App starts its own Node; previews per aspect. |
| `requirements.txt` | `numpy` only. | Contract 4. |
| `engine/render.mjs` | Video is scaled to the frame size from build.json instead of a fixed 1280x720. | Other aspects. |
| `engine/stage.js` | Any of the four frames (see below). 16:9 keeps the original code path. Story places are loaded from `code` files (`place({...})`). | Contract 2 and 3. |
| `SKILL.md` | Description no longer says 16:9 only; the app gives voices and aspect; new cast and places for every story, never the example people; per-aspect coordinate table, feet line, close-shot and keep-clear rules; the place painter API with a short example. | Contract 2-3. |
| `README.md` | Edge-TTS notes replaced by the app voice tool; new environment variables. | Matches the code. |

`engine/rig.js`, `engine/sets.js`, `engine/index.html`, fonts and examples are unchanged.

## How the aspects work
- World space stays the 1280x720 painted set in every aspect, so sets, rig and story positions mean the same thing everywhere.
- The camera has a scale of `U * zoom`, with `U = min(W,H)/720` (x1.25 for 9:16), and puts the cam point at the frame centre. 9:16 therefore sees 576x1024 of the set at zoom 1, and 1:1 and 4:5 see 720 wide. Outside 16:9 the set canvas is extended to y -300..1020: rows above -40 and below 760 continue the set's edge rows and are darkened, under anything a painter drew there.
- Wide shots (zoom < 1.6): everyone the 16:9 view would show is kept in frame. The group is centred (the pan is kept), drawn closer together around its middle (down to 45 %, never overlapping), and then the camera pulls back by up to 20 %. Close shots: the speaker's head stays whole, nobody else's face is cut by the edge, and the chin and any rings are kept above the subtitles.
- Screen overlays are laid out once per shot (the same in stills and video). Positions written for another aspect are scaled by frame fraction. Each inset, label or name then goes to the nearest spot clear of the HUD, the subtitle band, faces and bodies (faces only if nothing else fits) and shrinks to 82 % or 68 % before it may cover a face. Sizes follow U. The HUD puts the tag next to the card if it fits, otherwise under it (9:16 starts at y 112). Subtitles go up to two rows split between Thai words (`Intl.Segmenter`), with the bottom row at 85 % of the height in 9:16 and at H - 46U elsewhere.
- 16:9 with a 16:9 story uses the original arithmetic. In the check, 79 frames (every 6th frame of `examples/new-key`) were RGBA-identical to frames rendered from this copy before the stage change.
