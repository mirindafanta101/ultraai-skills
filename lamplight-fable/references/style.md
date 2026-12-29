# Style: Lamplight Fable

A 2D cut-out cartoon: dark brown ink lines, wood grain, one warm lamp, cold nights. Calm storytelling about everyday life in which one thing is not right.

## Story
- About 20-24 seconds, 11-13 shots, one new wrong detail per shot. Pattern: calm place -> odd habit -> question -> evasive answer -> a sign that states a rule -> night, somebody looks -> harmless explanation -> the detail that does not fit -> look at the viewer -> title over the last clue.
- Lines are very short (6-20 Thai letters). One line per shot. Three to five shots have no voice: a sign, a clock, the thing itself from near, a stare, the title. A spoken shot has to wait for its voice, so these short ones (0.9-1.2 s) keep the rhythm quick.
- Unsettling through logic, never through gore.
- Signs and notes in the picture carry facts. Give a sign its own shot of about 1.5 s.

## Rhythm and camera
- Shots of 0.9-2.5 s, hard cuts. Change the shot size at almost every cut: wide, insert, close, medium.
- The camera nearly always pushes in. `push` per second: entry, threat or silent insert 0.14-0.18, standard 0.09-0.13, while somebody talks in a close-up 0.05-0.08. No whips, no shakes.
- One action per shot: an arm rises, eyes slide to the viewer, somebody walks in. Around it only breathing, blinking and steam.
- An action has a beginning, a contact and an end. A hand that holds something goes to the very thing the line speaks about, touches it, does its work and leaves; it never stops beside it. "Serves rice" means: empty plate, spoon on the plate, rice on the plate, spoon away.
- `"fadeOut": 0.3` only on the last shot. Longer black fades fail the check.

## Colour and light
- Warm lamp = the wished-for life. Night and cold = the truth. Set `light` per shot: `lamp`, `cold`, `night`, `day`, `morning`, `none`.
- Wood `#7a4522`, sage boards `#8f8a5c`, teal boards `#3f6664`, cloth `#d8cfa6`, red accent `#b0402c`. Ink `#2a1a12`, never pure black.
- Choose muted colours: the light multiplies them. Pure white and neon break the look.
- Clothes must differ from the wall behind them. The lamp turns yellow, ochre, olive and cream into the same gold as the boards, so nobody who stands under the lamp in front of a yellow or green wall wears them: take dusty blue, rose, brick red or dark green.
- In close-ups (`close`) and on `hands` only a third of the `V.glow` light of the place falls on the person, plus a thin bright edge towards the lamp. The skin colour therefore stays the same from shot to shot; do not correct it in `cast`.
- `night` and `cold` tint the whole picture (`#9fb2c3`, `#b3c4bf`): paint what is seen at night a little lighter and warmer than it should look. For exact colours use `"light": "none"` and paint the night yourself.
- A thing that carries the story (the second plate, the letter) has one strong colour of its own and keeps colour, number and place in every shot, from above and from the side.

## story.json: fields of a shot
| Field | Meaning |
|---|---|
| `scene` | id in `sets`. Without a place a plain board room is drawn |
| `light`, `vignette`, `focus` | light preset; strength of the dark corners 0-1; bright centre `[across, down]` 0-1 |
| `cam` | `x`, `y` = middle of the view in world units (960, 540), `z` = zoom, `push` = zoom per second, `pan` = `[dx, dy]` over the shot |
| `blur` | background blur in close-ups, 2-4 |
| `people` | list, see below. They stand behind what the place draws in `front`; `"over": true` puts one in front |
| `hands` | arm of somebody outside the picture, see "A hand that does something" |
| `props` | loose things: `{"name","x","y","scale","acts"}`; names: plate, spoon, cup, bowl, phone, letter, torch, bag, or a prop of the place |
| `title` | `{"text","at","y"}`: fades in; `y` 0-1 = middle of the letters with their vowels and tone marks (usual: 0.2). It never comes closer to the upper edge than 6%. The place must leave 8-32% of the height empty (sky, dark wall) until the last frame: roofs, lamps and heads start below 35%, and `push` moves things above the middle upwards |
| `fadeIn`, `fadeOut` | seconds through black |
| `tall`, `square` | changes for 9:16 and 4:5, and for 1:1 (which uses `tall` when `square` is missing): `{"cam":{...},"people":{"id":{...}},"hands":[...]}` |
| own fields | anything else (such as `time`, `dish`) reaches the place as `shot.NAME` |

### A person in a shot
- Close or medium: `{"id":"a","close":0.62,"frame":[0.5,0.47]}`. `close` = head height as a share of the picture (0.56-0.66 close, 0.3 medium), `frame` = where the face is. Keep faces above 80% of the height, the subtitle is below.
- In the room: `x`, `y` (feet), `scale` (0.6-0.75 in a wide shot).
- Start state: `turn` -1..1, `look` `[x, y]` -1..1 (`[0,0]` = at the viewer), `tilt`, `lean`, `mood`, `pose`, `hold`, `flip`, `depth`, `hide`.
- `acts`: changes over time, in order. `{"at":"end-0.4","look":[0,0],"mood":"scared","dur":0.4}`. Each may set any start field, or `walkTo` (x), `x`/`y` with `jump` (height of the hop), `lids`, `smile`.
- An animal that jumps: one act with `x`, `y` and `jump`, `dur` 0.4-0.6. During it the engine draws the stretched jump pose, turned along the flight and towards its direction, then a short squash on landing. Afterwards it is back in its `pose` (`eat` faces left; `"flip": true` when it jumps to the right). Put the `thud` at the end of the jump.
- moods: calm, smile, happy, sad, worried, scared, surprised, angry, sly, tired, asleep.
- poses: rest, hold, carry, chin, mouth, wave, point, reach, give, hips, up, belly; animals: sit, eat, jump. Or free: `{"l":[-66,120],"r":[40,130],"lh":"fist","rh":"open"}` = wrists measured from the middle of the shoulders; hands: rest, open, fist, point.
- `hold`: `{"r":"cup"}` or `{"l":{"name":"plate","food":"rice egg","r":92,"dx":34,"dy":-14}}`; `dx`, `dy` move the thing in the hand (here to the middle between both hands), `rot` turns it, `size` makes it larger.

### A hand that does something
```json
"serve": [{"at": 0.5, "food": "rice"}],
"hands": [{"who": "a", "from": [2060, 1240], "start": [2020, 1290], "hold": {"name": "spoon", "size": 1.5, "load": "rice"}, "moves": [
  {"at": 0, "touch": [1270, 540], "dur": 0.45},
  {"at": 0.45, "touch": [1240, 555], "rot": -0.7, "dur": 0.25},
  {"at": 0.75, "to": [2020, 1290], "dur": 0.35, "hold": {"name": "spoon", "size": 1.5}}]}]
```
- `from` = where the arm comes from and `start` = where the hand waits, both outside the picture in every shape (give 9:16 and 4:5 their own `hands` in `tall`). `scale` 2-2.4.
- `moves` follow each other: come in, do it, go out, and again if needed. `touch` = the point the working end of the held thing (the bowl of the spoon) reaches; `to` = the point of the wrist. `rot` turns the thing in the hand, 0 = along the arm. A move may change `hold` or `hand` when it starts. `spoon` carries `"load": "rice"` or `"egg"`.
- What the hand brings appears by time in the place: `plate(g, x, y, rx, ry, served(shot.serve, T), rim)` in `V.live`; `served(list, T, first)` lets each food grow at its `at`. Put that time into the middle of the turning move.
- The shot needs `min_dur` until the hand has left again.

### cast: the design of a person
`name`, `voice`, and:
`skin` (needed), `heads` (body height in heads: adult 4.7, child 4), `build` 0.8-1.3, `jaw` 0.85-1.15, `headSize`, `wrinkles` 0-1, `marks` freckles|mole, `stubble`, `blush`, `lips`, `earring`, `glasses`, `moustache`, `scarf`, `apron`, `shoes`,
`hair` `{"style","color","tie","side","part"}` with style short, crop, side, parted, bun, long, bob, ponytail, curly, bald;
`brows` `{"color","w"}`; `eyes` `{"size","color","lashes"}`; `hat` `{"kind":"cap|straw","color"}`;
`top` `{"kind":"shirt|blouse|polo|tee|none","color","pattern","sleeve":"long|short","collar","trim"}`;
`bottom` `{"kind":"trousers|shorts|skirt|sarong","color","pattern","hem"}`. Patterns: plain, stripes, check, dots, flowers.
Animals: `"kind":"cat"` or `"dog"` with `fur`, `fur2`, `stripes`, `glow` (eye colour), `collar`.
Colours are `#rrggbb`.

## Painting a place
`places/NAME.js` calls `place({...})` once. The world is 1920 x 1080 at zoom 1; other picture shapes see more or less, so draw walls and floors from `V.x0, V.y0` to `V.x1, V.y1`, and keep the important things between x 520 and 1400.

```js
place({
  paint(g, shot, T, u, t, V) {              // behind the people. T = seconds in the shot, u = 0..1
    V.layer('wall', .8, g => {               // still picture: drawn once, moved by the camera. depth 1 = people, less = farther
      planks(g, V.x0, V.y0, V.w, 800 - V.y0, '#6f7a5c', 11, { peel: .5 })
      windowFrame(g, 1200, 200, 260, 280, { time: shot.time || 'day' })
      floorBoards(g, V.x0, 800, V.w, V.y1 - 800, '#80502c', 12, 960, 380)
    })
    V.live(1, g => { g.translate(900, 170); g.rotate(Math.sin(t) * .01); hangingLamp(g, 0, 0) })   // moves
    V.glow(900, 190, 760, '#ffd890', .8)     // light that also falls on people
  },
  front(g, shot, T, u, t, V) { V.layer('table', 1, g => table(g, 560, 716, 800, 250)) },   // in front of the people
  over(g, shot, T, u, t, V) { V.layer('leaf', 1.5, g => leafBig(g, 80, 1100, 600, -1), 3) },   // nearest, blurred by 3
  props: { kite(g, o, T, t) { shape(g, poly([[0,-50],[40,0],[0,60],[-40,0]]), '#b0402c', 3) } },   // own things for "props"
})
```
- Draw through `V.layer` and `V.live`: they use world units and follow the camera. The `g` that `paint`, `front` and `over` receive directly is in picture pixels (`Clip.W` x `Clip.H`) and does not move.
- Everything must depend only on `t`, `T` and `u`. For chance use `Clip.rng(seed)`. No Math.random, Date or timers.
- Never put something that moves into `V.layer`, and give every layer of a place its own name.
- Surfaces: `planks(g,x,y,w,h,color,seed,{dir,size,peel,wood})`, `plaster(g,x,y,w,h,color,seed)`, `floorBoards(g,x,y,w,h,color,seed,vx,vy)`, `board(g,x,y,w,h,color,seed)`, `skyBox(g,x,y,w,h,time)`, `tinRoof(g,[4 corners],color)`.
- Things (x, y = middle of the bottom edge): `jar`, `pot`, `bowl`, `bottle`, `tin`, `cup`, `chair`, `cupboard(g,x,y,w,h,color)`, `bush(g,x,y,w,h,color,seed)`. From the left end of the top: `shelf`, `table`, `cloth`. From the top left: `windowFrame`. From the middle: `clock(g,x,y,r,hour,minute)`, `plate(g,x,y,rx,ry,food,rim)`, `sign(g,x,y,w,h,[{text,size,color}],'board'|'paper',tilt)`. Also `hangingLamp`, `leafBig(g,x,y,length,angle,color)`, `steam(g,x,y,t,size)` in `V.live`.
- Light through a window or door: `V.live(.8, g => lightBeam(g, [left, right, y], [left, right, y], '#a9cfe4', .4))` = soft-edged beam from the first line to the second. Start it just below the lower edge of the window (its `y` + `h` + 24), never on the glass or the shutters, use the depth of the wall, let it widen and lean to one side, and put a `V.glow` where it lands.
- Draw your own: `shape(g, path, fill, lineWidth)` with `box`, `oval`, `poly`, `smooth`; `stroke(g, points, color, width)`; `inside(g, path, draw)`; `soft(g,x,y,r,color,alpha)`; `shadow(g,x,y,rx)`; `shade(color, -1..1)`; `alpha(color, a)`; `letter(g,text,x,y,size,color,maxWidth)`.
- Fill a wide shot with 5-7 layers: wall, window or shelf, furniture, hanging things, table in front, a dark blurred thing close to the lens.

## Subtitles
One line at a time in cream with a dark brown edge, low in the picture. Leave the lowest 15% (9:16: 60-85% down) free of important things.
