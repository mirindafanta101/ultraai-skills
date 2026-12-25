# Style rules and data fields

## Style rules

- Flat vectors, dark outline of constant width, one darker flat shade per surface. No gradients except the night sky.
- Head is more than half of the visible body. One clothing colour per person, never shared.
- Size means power: the main person in a shot is 1.3-1.6 times larger than the others.
- Night navy for tension, flat pale rooms for flashbacks, `dim` 0.55 behind a paper slip.
- Hard cuts only. Shots last 1.8-3.3 s. Constant slow push-in; headlines, clock and subtitles never move with the camera.
- Headline colours: white = fact, yellow = the point or a question, coral = failure.
- Tilt the camera 3-5 degrees only when things go wrong.
- Small dry sounds on information (pop, ding, tick), not on every cut.

## Layout: one world, four frames

All x and y are world units; heights marked as a fraction are fractions of 1920. The frame decides which part of the world is seen, so the same numbers work in every frame. The table, its people and the headlines keep their heights; a wider frame shows more to both sides.

| aspect | file px | world seen x | world seen y | place people at x |
|---|---|---|---|---|
| 9:16 | 1080x1920 | 0 to 1080 | 0 to 1920 | 150 to 930 |
| 4:5 | 1080x1350 | -92 to 1172 | 190 to 1770 | 80 to 1000 |
| 1:1 | 1080x1080 | -225 to 1305 | 230 to 1760 | -60 to 1140 |
| 16:9 | 1920x1080 | -802 to 1882 | 270 to 1780 | -500 to 1580 |

- 16:9 and 1:1: use the width. Spread the people, put the chat card or the paper next to a person instead of over the table, and use `y` headlines only in the middle.
- In every frame but 9:16 keep subtitles at `subY` 0.86 or less and notes at 0.9 or less; lower ones are lifted into the frame.
- Series label and clock move to the corners of the frame by themselves.

Heights in 9:16:

| Height | Content |
|---|---|
| 0-12% | lanterns or empty wall |
| 15% | series label left, clock pill right |
| 22-29% | headlines |
| 33-39% | number bubbles |
| 40-70% | faces |
| 72-81% | dialogue subtitle |
| 84-100% | table front, kept free for the app's buttons |

## Top level of story.json

| Field | Meaning |
|---|---|
| `title` | name of the episode |
| `aspect` | `9:16`, `4:5`, `1:1` or `16:9`; the app's choice wins |
| `series`, `episode` | small label top left |
| `numberUnit` | unit inside every bubble, for example `นาที`; `""` for none |
| `caption_chars` | `20`; put `\|` in a line to choose the break |
| `narrator` | `{"voice": {...}}` |
| `cast` | `{"id": {"name", "voice", look...}}`, see below. `voice` is `{"sex": "m" or "f", "age": number, "persona": "a few English words"}` |
| `music` | `tense`, `eerie`, `sad`, `warm`, `comic`, `pulse`, `none`, or `{bpm, key, mode, progression, instrument (pluck, pad), drums, gain}`, or `{"file", "gain"}` |
| `sets` | the story's own places: `{"id": {"code": "places/id.js"}}`, see below |
| `shots` | list of `{id, scene, lead, tail, min_dur, dur, lines[{who, text, say, gap, voice}], sfx[], ...fields below}` |

`sfx`: whoosh swish pop ding thud tick riser impact, or a sound file next to story.json; `{"name","at","gain"}` places it.

### Cast look

| Field | Values |
|---|---|
| `name` | shown above the subtitle |
| `skin`, `hair`, `top`, `inner`, `pants`, `shoes`, `capColor`, `accColor` | `#RRGGBB`, six digits |
| `style` | short, spiky, curly, bob, long, pony, bun, cap, bald |
| `wear` | tee, stripe, collar, hoodie, cardigan, apron |
| `acc` | list of glasses, earrings, moustache, hairband, rollers, towel |
| `wide` | shoulder width, 0.9-1.2 |
| `lashes`, `blush`, `stubble`, `sweat` | true or false |
| `brow` | brow thickness, 17 by default |

## Times

Every `at`, `until`, `statusAt`, `textAt`, `totalAt` is in seconds from the start of its shot, or follows the voice: `"start"`, `"end"`, `"end+0.2"`, `"start2-0.1"` (second line of the shot). Voices differ in length every time they are made, so use these for anything that must come with or after a sentence.

## Fields of a shot

| Field | Meaning |
|---|---|
| `scene` | an id of `sets` (the story's own place), or a ready-made one: `street` (night city with elevated train), `room`, `office`, `top` (table from above) |
| `front` | `cloth`, `desk`, `counter`, `bed`, `road`, `none` |
| `frontY` | table edge as a fraction of height; 0.845 by default, 0.8 for a wide shot |
| `clock` | text in the clock pill |
| `headlines` | `[{text, color: white/yellow/coral, y, at, until, size}]`; `y` is a fraction, 0.235 by default. A later one on the same `y` replaces the earlier. Two rows: 0.222 and 0.292 |
| `note` | `{text, y, at, until}` or a list: dark pill for a rule or explanation |
| `subY` | subtitle height as a fraction, 0.765 by default; 0.905 for a wide shot |
| `subtitles` | false hides the subtitle in this scene |
| `hideSeries` | true hides the series label |
| `dim` | 0-1 dark overlay between the stage and the cards |
| `camera` | `{zoom, push (per second, 0.011), rot (degrees), rotTo, x, y (pivot), dx (drift px/s), shakeAt, cuts:[{at, zoom}]}` |
| `chars`, `props`, `cards` | see below |

Only for `street`: `sign {text,x,y,size,color}` neon sign, `scroll` (px/s, moving street), `shops` true, `train` false hides the train, `trainAt` (seconds) shifts it, `lanterns` list of colours.
Only for `room`: `wall`, `curtain`, `poster` colours, `windowX` (70 or 600), `sky` day/evening/night. `office` takes `wall` and `sky`. `bed` takes `blanket`.
Only for `top`: `seats` list of 2-6 cast ids, `number` shown over everyone.

### `chars[]`

Any cast field can be overridden here for one shot (for example `"acc":["rollers"]`).

| Field | Meaning |
|---|---|
| `id` | cast id |
| `x`, `scale` | centre and size. 1.0 = medium shot, 0.6-0.7 = wide, 0.64-0.68 on a road |
| `y` | waist height; leave out, the table or road sets it |
| `mood` | neutral happy smile smug worried panic shock sleepy bored angry sad |
| `look`, `lookY` | -1 to 1, eyes and face turn |
| `tilt` | head tilt in degrees |
| `armL`, `armR` | screen left and right: down hip table chest hold up wave cheek cheeks point shrug phone pray chin head, or `[x,y]` from the waist (negative x = left, negative y = up; reach is about 300 from the shoulder at x ±142, y -252) |
| `hold` | `[left, right]`, each null or `{type, scale, rot, dx, dy}`; made for hands: phone, dryer, sticks |
| `acts` | keyframes `[{at, dur, mood, look, lookY, tilt, armL, armR}]`; unnamed values stay |
| `move` | `run` or `walk` in place; use with `front: road` and `scroll` |
| `enter` | `{dx, at, dur, run}` comes in from `dx` pixels away |
| `number`, `unit`, `numberColor`, `numberAt` | the bubble; leave `number` out for none |
| `count` | `[{at, to, dur}]` rolls the number |
| `bubbleDx`, `bubbleDy` | nudge the bubble |

Mouths move by themselves for the person whose id is in `lines[].who`. Blinking and breathing are automatic.

### `props[]`

`{type, x, y, scale, rot, at, behind}`. `y` is where it touches the table; leave it out for the table. `behind: true` puts it behind people. `at` pops it in.
Types: glass (`color`, `level`), bowl (`food`, `color`, `steam`), plate, hotpot, coffee (`color`), laptop, chair (`color`), pillow (`color`), sign (`text`), image (`src` file next to story.json, `w`).

### `cards[]`

`{type, x, y (centre), scale, rot, at, push}`

- `chat`: `title, text, textAt, status, statusAt, statusColor`. Typing dots, the message, then the truth in a red pill. 440x330 px: x 280 or 800, y about 1000.
- `paper`: `title, rows [[left,right]], total [label,value], totalAt, foot`. Hold the total back about 0.9 s.
- `arrow`: bouncing arrow, tip at x,y.
- `tag`: `text, color`, small price tag.

## The story's own places

`"sets": {"clinic": {"code": "places/clinic.js"}}` and `"scene": "clinic"`. The file lies next to story.json and calls `place({...})` once:

```js
place({
  paint(g, shot, T, u, t, V) {
    V.layer(.6, () => {                                                     // deeper layers (smaller numbers) move less with the camera
      rect(X0, -300, XW, 2600, '#CFE3DC')                                   // wall: always from X0, XW wide, so no frame shows an edge
      for (let x = X0; x < X0 + XW; x += 420) { shape(rr(x + 60, 560, 300, 380, 8), '#FFFDF8', 7); line(`M${x + 210} 640V860M${x + 100} 750H${x + 320}`, 26, '#C24135') }   // posters
      rect(X0, 1190, XW, 1200, '#9DBDB3')
    })
  },
  // front(g, shot, T, u, t, V) draws in front of the people, people: false leaves them out (both optional)
})
```

- `T` seconds in the shot, `u` 0 to 1 through it, `t` seconds in the clip, `V.x0 V.y0 V.x1 V.y1` the part of the world that is seen.
- Helpers from engine/draw.js: `rect(x,y,w,h,colour)`, `shape(path,fill,lineWidth)`, `shaded(path,fill,lineWidth,shadeFn)`, `rr(x,y,w,h,r)`, `oval(x,y,rx,ry)`, `P('M0 0L10 10')`, `line(d,width,colour)`, `text(s,x,y,size,colour)`, `dark(c,p)`, `light(c,p)`, `withG(fn)`. From engine/sets.js: `skyWindow(x,y,w,h,'day'|'evening'|'night',t,wallColour)`, `towers`, `tiles(pan,width,fn)`, `NIGHT` colours. Random numbers only from `Clip.rng(seed)`.
- People, table (`front`), props and cards are drawn over it as usual. The table edge is at y 1622, faces are between about y 850 and 1300: keep the wall quiet there.
- Look: flat fills, dark outline 5 to 8 wide on things, no outline on wall areas, no gradients.
