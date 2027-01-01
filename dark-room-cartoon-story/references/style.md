# Style guide: dark room cartoon story

2D cut-out cartoon. Jointed people act on flat drawn sets. A first-person everyday story told with suspense and undercut by a joke.

## 1. Rules of the look
- **Cool, dark rooms; the hero is the only large warm shape** (mustard, orange, coral, brick). Others wear blue, violet, grey, green.
- Walls teal-grey `#5B7F86`, furniture `#3E5664` `#466271`, floor navy `#2A3A4E`, cream `#D9D2BC`, wood `#A06A48`. Outline `#0E1423`, round joins, on nearly everything.
- Gold `#F5C674` = money and the headline only. Mint `#7FE3D2` = small labels.
- A soft pool of light behind the subject, near-black corners. Night is the same set with the light taken away; lamps, torches and an open fridge cut holes in the dark.
- Flat fill, one hard-edged darker shape on one side, no texture. Sets are front-on: 4-7 big shapes, one large anchor, one or two story props.

## 2. Rhythm
- 8-10 shots in 20 s, middle length 2.2 s, range 1.1-4 s. **One short sentence = one shot = one picture idea**, 10-25 Thai characters. Hard cuts only.
- Neighbours contrast: wide / close, dark / bright, warm / cold. The same set and framing with a new pose and `mood` is a joke cut (`proud`, then `cold`).
- One clear action per shot. The camera is locked in most shots; a push of 3-6 % on threat and close-ups only.
- Story pattern: prize -> obstacle -> "yes, me" to the viewer -> boast -> joke that undercuts it -> gets the prize -> threat behind -> reveal -> price to pay (number returns, larger).
- Sound: `ding` + `pop` for money, `whoosh` for fast moves, `pop` for a new thing, `impact` for a joke hit, `riser` before a reveal. Leave some shots without effects.

## 3. Fields of a shot
Times (`at`, `until`, `...At`) are seconds in the shot or follow the voice: `start`, `end-0.8`, `start2`.
x and y of people, cards and badges are fractions of the picture. S = the height of a 16:9 picture.

| Field | Meaning |
|---|---|
| `scene` | a place of `sets`. Without one: a plain room, colours from `"room": {"wall","floor","stripe"}` |
| `frame` | `wide` (whole body), `medium` (head and chest), `close` (face) |
| `mood` | `day`, `proud` (warm tint), `cold` (blue tint), `night`, `dark`. Or `{"base":"night","amb":0.6,"vig":0.9,"dim":0.1,"tint":["#5577BB",0.4]}` |
| `light` | the pool: `{"x":0.5,"y":0.44,"r":0.62,"power":0.72}`; by default it follows the first person |
| `cam`, `camTo` | `{"zoom":1,"x":0,"y":0}` at the start and at the end of the shot; `camEase`: linear, in, out, inOut |
| `shake` | `{"at":0.1,"amount":0.016}` for a hit |
| `people` | list, drawn in this order, see below |
| `items` | things: `{"prop":"box","x":0.6,"y":0.05,"size":0.12,"at":0,"until":2,"pop":true,"front":true,"angle":0,"move":{"at":0.1,"until":0.9,"x":0.8,"y":0,"arc":0.4,"spin":360,"ease":"out"}}`. y = height above the floor in S |
| `hands` | a big arm from the edge, for close pictures of things: `{"who":"id","from":[1.15,0.78],"to":[0.74,0.62],"at":"end-1","until":"end","angle":-76,"kind":"open|fist|point","hold":"prop"}`; angle 0 points up, -90 to the left, 90 to the right |
| `card` | title card of the hook: `{"chip":"...","head":"...","sub":"..."}`; one person beside it is placed and sized automatically. Head at most about 24 characters |
| `badge` | number: `{"text":"-500 บาท","color":"gold|mint","at":"end-1","pulseAt":1,"x":0.7,"y":0.38,"size":0.074}` |
| `narrow` | fields that replace those of the shot when the picture is not wider than high (9:16, 4:5, 1:1). A person can have its own `narrow` |

### A person in a shot
| Field | Meaning |
|---|---|
| `id` | from `cast` |
| `x`, `y` | feet, x 0-1; `y` moves up (minus) or down in S |
| `pose` | stand proud wave cheer hush think sneak light recoil hug arms reach point give hold eat facepalm wai shrug slump scrub sit loom |
| `face` | calm happy proud sly worried terrified surprised dazzled angry deadpan sad awkward sweet |
| `look` | direction of the eyes `[-1..1, -1..1]` |
| `turn` | head and body turned, -1..1; `flip`: mirrored |
| `move` | walks to `{"x":0.6,"at":0,"until":"end","gait":"walk|tiptoe|run"}`; feet stay on the floor. Keep the distance small: tiptoe 0.1, walk 0.15, run 0.3 of the width per second |
| `hold`, `holdLeft` | a prop in the hand |
| `aim`, `aimTo`, `beam` | with a torch: the spot it lights, as fractions of the picture, where the light goes during the shot, and how wide it is (0.32) |
| `then` | changes during the shot: `[{"at":"start+0.5","pose":"hug","face":"terrified","hold":null}]` |
| `frame`, `size`, `dim`, `tremble`, `wink` | own framing; scale; 0-1 how much this person disappears in the dark; shaking; `false` = no blink at the start |

A pose may be written out: `{"base":"stand","R":[50,-90],"rh":"open","rz":2,"lean":-4,"tilt":5}`. Units: standing height 290, hip 0,0, shoulder -75, mouth about -104; reach of an arm 69. `L`/`R` = left/right side of the picture, `lz`/`rz` 0 behind the body, 1 in front, 2 in front of the face; hands `fist open point up palm`.
A face too: `{"base":"calm","eye":"shock","brow":[-12,4],"mouth":"wavy","sweat":1}`; eyes normal big shock happy closed star half, mouths smile flat frown wavy smirk o grin gasp, extras blush sweat tears ticks sparkle gloom vein shake.

Props: phone torch spoon mug plate book money bag broom box basin ball bang. Everything else is drawn in a place file (section 5).
In `close` the hands hang below the picture: use it for faces, `hush`, `facepalm`, `think`, `wai`; use `medium` or `wide` for things in the hands.

## 4. Design of a person (cast)
| Field | Values |
|---|---|
| `skin` | colour |
| `face` | round square egg long |
| `build` | 0.8 thin - 1.3 heavy; `height` 0.75 child - 1.1 tall |
| `hair` | `{"style":"crop quiff bob long curly topknot buns ponytail buzz bald","color":"#...","streak":"#..."}` (one style) |
| `top` | `{"type":"tee shirt pyjama hoodie dress gown","color","sleeve":"long|short","trim","pattern":"stripes dots check","patternColor","badge"}` |
| `bottom` | `{"type":"trousers shorts skirt","color","trim"}` |
| `shoes` | `{"type":"sneakers slippers bare","color","trim"}` |
| extras | `glasses` (true or colour), `beard`, `moustache`, `earrings`, `scarf`, `apron` (colours), `freckles`, `wrinkles`, `lashes`, `mask` (true: cosmetic sheet mask), `"brows":"thick"`, `hat`: cap beanie headband towel sleepmask with `hatColor` |

All colours are six-digit hex. Give people different outlines: hair, face shape, build and height, not only another colour.

## 5. Painting a place
`places/NAME.js` calls `place({...})` once. `paint(g, shot, T, u, t, V)`: g = canvas context, T = seconds in the shot, u = 0..1, t = seconds in the clip. Paint in normal, bright colours; `mood` makes it night.

V: `W`, `H` picture; `S` unit for all sizes; `floor` y where wall meets floor; `feet` y where people stand; `x(f)` = f x width; `lw` outline; `narrow` true for 9:16, 4:5, 1:1; `t`, `T`.
Put things at `V.x(...)`, size them with `V.S`, stand them on `V.floor`. In a narrow picture leave the side things out. Paint at least 0.3 S beyond every edge, the camera moves.

Helpers: `room(g,V,{wall,floor,stripe})`, `windowAt(g,V,x,y,w,h,{sky,low,frame,view})`, `doorAt(g,V,x,w,h,{color,trim,open})`, `pictureAt(g,V,x,y,w,h,{frame,back,view})`, `clockAt(g,V,x,y,r,hour,minute)`, `plantAt(g,V,x,y,size,{pot})`, `box(g,x,y,w,h,r,fill,lw)`, `disc(g,x,y,r,fill,lw,ry)`, `poly(g,points,fill,lw)`, `stroke(g,points,lw,colour)`, `shape(g,fill,lw,()=>{path})`, `cloud`, `star`, `down(g,y0,y1,top,bottom)` (gradient), `darker(c,p)`, `lighter(c,p)`, `rad(degrees)`.
Optional parts: `front(...)` paints things nearer than the people; `lights(shot,T,V)` returns lamps `[{x,y,r,power,glow:"#FFE9B055"}]` or `[{poly:[[x,y],...],power,glow}]`; `props: {name(g, lw, T) {}}` adds things to hold, about 40 units, the hand at 0,0.
Own fields of the shot are free: a place can read `shot.fridge.openAt`. Movement comes only from T or t. No Date, Math.random or timers.

```js
place({
  lights: (s, T, V) => [{ x: V.x(.7), y: V.floor - V.S * .42, r: V.S * .4, power: .8, glow: '#FFE0A050' }],
  props: { ticket(g, lw) { box(g, -14, -26, 28, 18, 2, '#D9D2BC', lw) } },
  paint(g, s, T, u, t, V) {
    const { S, floor, lw } = V
    room(g, V, { wall: '#587A80', floor: '#2A364A' })
    windowAt(g, V, V.x(.25), floor - S * .55, S * .3, S * .3, { sky: '#2C4668', low: '#5D7C97' })
    box(g, V.x(.6), floor - S * .22, S * .4, S * .24, S * .01, '#3E5664', lw)          // counter: the anchor
    disc(g, V.x(.7), floor - S * .42 + Math.sin(t * 2) * S * .004, S * .05, '#F5C674', lw)  // lamp that sways
  },
})
```

## 6. Subtitles
One full sentence in one row, white with a navy outline, the word being spoken in yellow, over a dark fade at the bottom. In narrow pictures a long sentence takes two or three rows, ended where a phrase ends. The user's subtitle settings are followed. Keep faces, numbers and things that matter above 86 % of the height (72 % in 9:16).
