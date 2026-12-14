---
name: ruki-3d-shorts
description: Makes a vertical (1080x1920) 3D cartoon story-explainer short in the bright outdoor game-engine style of "The Instinct That Makes You Crash". Flat white-head stick characters with toon pear bodies and hats; a sunny glossy three.js world (endless road, fields, tall waving grass, fences, barns, cars, in-world signs); continuous drone/chase/grass-level camera moves; cartoon VFX (pop-in, crashes, dust, debris, rage eyes, lightning, money rain); 1-3 word white Montserrat ExtraBold captions with black outline; a VO-first workflow with synthesized SFX. Use when the user runs /ruki-3d-shorts or asks for this style ("same style as the target fixation / crash tree video").
---

# Ruki 3D Shorts

A frame-exact three.js engine (real Chrome on the GPU, about 0.3 s per 1080p frame) plus Python audio tools. Every shot is a pure function of time, anchored to the words of the voice-over, so any frame can be rendered alone. Brand: **Ruki Clips**.

- Skill dir: `~/.claude/skills/ruki-3d-shorts/`
- Engine: `engine/` (index.html, lib/core.js, chars.js, world.js, fx.js, render.cjs). Needs three 0.170 + puppeteer-core (`engine/package.json`). If `engine/node_modules` is missing, run `npm install` in `engine/` first. Also needs Google Chrome, ffmpeg on PATH, and Python with `faster-whisper` + `numpy` (`pip install faster-whisper numpy`).
- Reference analysis: `references/style-analysis.md` (read it once per reel).
- Working template: `templates/film/story.js` ("The Giant Stop Sign", 14 s). It shows every system working together; copy its patterns.

## Workflow (VO first, always)

1. **Story + script.** Use the formula in `references/style-analysis.md` §Story:
   - Hook: an absurd premise in the very first second.
   - An escalation ladder of 3–5 beats, each worse and funnier.
   - The turn: "So how does this keep happening? Well, it's called ___".
   - A 2–3 sentence explanation of the real concept.
   - A callback punchline that hard-ends on the last word.

   Target 55–60 s at about 3.7 words/s (200–220 words), short spoken sentences, numbers written as words. Save it to `<reel>/script.txt`. Show the user the plain script and **let them record the VO**.
2. **Scratch VO, only if the user has none yet:**

   ```
   powershell -File tools/tts_sapi.ps1 -Text script.txt -Out audio/vo.wav -Rate 2
   ```
3. **Word timings:**

   ```
   python -I tools/words.py audio/vo.wav film/words.json --script script.txt
   ```

   This uses faster-whisper. Words carry the script's own spelling when the word counts match.
4. **Shots.** Write `<reel>/film/story.js` (below). One shot per beat, and cut on the word (`E.at('phrase')`).
   - Rhythm of the reference: **no cuts for the first ~20 s**. The hook and setup are carried by long continuous camera moves.
   - After that, cut every 1.5–4 s.
5. **QA stills:**

   ```
   node render.cjs <reel> sheet <reel>/out/sheet.jpg shots:0.5
   ```

   Check the sheet against the style bible, then fix and repeat (see the QA list).
6. **Render:**

   ```
   node render.cjs <reel> video <reel>/out/video_silent.mp4
   ```

   Run it in the background. It takes about 2–4 min per 10 s.
7. **SFX:** write `film/sfx.json`, then run

   ```
   python -I tools/sfx.py film/sfx.json film/words.json audio/sfx.wav <dur>
   ```
8. **Mix:**

   ```
   bash tools/mix.sh out/video_silent.mp4 audio/vo.wav audio/sfx.wav out/final.mp4 [music.mp3]
   ```

   This gives -14 LUFS with the music ducked under the VO.

Run `render.cjs` from `engine/` (`cd ~/.claude/skills/ruki-3d-shorts/engine`). The reel dir needs `film/story.js`, and `film/words.json` if there are captions. `CAP=0` renders without captions.

## story.js contract

```js
export async function setup(E) {
  const { V, lerp, ease, eio, eOut, seg, back, look, path, shake, at, world: W, fx, M } = E;
  // build the set ONCE here (ground, road, grass, props, characters, cars)
  return { dur, shots: [[t0, (u, lt, t) => { /* pose everything for absolute time t */ }, 'name'], ...], always?: (t) => {} };
}
```

- Each shot fn gets `u` (0–1 through the shot), `lt` (seconds into the shot) and `t` (absolute).
  - It must **set every property it relies on**: visibility, positions, sign scale. Frames render out of order.
  - A `hideAll()` reset at the top of each shot is the pattern to use.
- Anchors:
  - `at('word or phrase', occurrence, fallbackSeconds)` gives the start time.
  - `atEnd(...)` gives the end time.
  - `E.WORDS` is the word list. Make `dur = lastWord.e + 0.9` so the video hard-ends on the last word, as the reference does.

### Engine API (E)
- **Camera:**
  - `look(pos, target, fov, roll)`
  - `path(k, [p0,p1,p2..], [tg0,tg1..], fov0, fov1)`: Catmull-Rom moves. Ease `k` with `eio(u)`.
  - `shake(t, t0, amp, decay, freq)`
- **Overlays:**
  - `E.flash(a)`: a white hit-frame.
  - `E.speed(a, x, y)`: radial speed lines.
  - `E.rays(k, worldPos)`: god rays.
  - `E.grade.uniforms`: uSat, uCon, uMul, uLift, uVig, uFade.
- **Easing:** `ease eio eOut eIn back(k, overshoot) seg(t, a, b) lerp clamp rng(seed)`
- **Characters:** `E.char({ body, limb, hat, hatCol, outfit, s, mustache })`.
  - `hat` is one of trucker, campaign, hardhat, visor, beanie.
  - `outfit` is one of hiviz, sheriff, overalls, tie, stripes.
  - Methods:
    - `.at(x, z, yaw, y)`
    - `.pose({ arms:[{f,o,b,t},{…}], legs:[{f,b,o},{…}], bob, drop, lean, twist, roll, nod, turn, tilt, squash })`: angles in radians. `f` is forward, `o` outward, `b` elbow/knee bend.
    - `.face('deadpan|smug|shock|angry|rage|happy|relaxed|scared|hypno|talk|focus', {sweat, open, blink})`
    - `.hold(obj, hand, off, euler)`, `.hand(i)`, `.headPos()`, `.eyePos(i)`, `.hide()`
  - `E.M` motions: `idle(t)`, `walk(t, speed)`, `run(t)`, `sit()`, `armsUp(t, k)`, `point(i, up)`, `jump(t, t0, h, d)` (returns a height; add it to `root.position.y`).
- **World (`E.world`):**
  - Ground and road:
    - `addGround()`
    - `addRoad({len, z0, width})`: the road runs along z at x=0, lanes at x=±1.85.
    - `addGrass({x0, x1, z0, z1, n, h, seed})`: instanced and wind-animated. Keep each patch under ~60k blades.
    - `addFlowers`, `addFence(x, z0, z1)`, `addClouds(n, seed, dist)`
  - Scenery: `tree({x, z, h, spread, seed, scale})`, `bush(x, z, s, seed)`, `barn(x, z, ry, s)`, `shopFront(x, z, ry, {w, h, col, text})`
  - Signs:
    - `textPanel(lines, {w, h, bg, fg, border})` combined with `postSign(x, z, panel, {h, ry, posts})`: readable in-world signs, a core gag device.
    - `marquee(lines, {col})` with `.userData.blink(t, on)`: a flashing arrow board.
  - Cars:
    - `car({kind: 'sedan|suv|police|tow', color, text})` with `.place(x, z, yaw, dist)` and `.lights(t)`. yaw π drives toward −z.
    - `crashCurve(lt, tHit, {speed, flip, spin, back})` returns a crash pose.
  - Light and weather:
    - `setLook('day|golden|storm|night', k, from)`: time passing by relighting.
    - `setRain(on, t)`
- **FX (`E.fx`).** All of them are stateless; pass the age since the event.
  - `puff(pos, age, {n, size, dur, color})`
  - `steam`, `debris`, `sparks`, `glow(pos, size, color, k)`
  - `leaves(center, t)`, `cash(center, t)`: money rain
  - `ring(pos, age)`: shockwave
  - `crack(pos, k, size)`: ground crack
  - `rage(char, t, k)`: red glowing eyes and anger zigzags
  - `bolt(a, b, t)`: lightning
  - `E.rollingTire(tire, p0, dir, age)`

## Style bible (match the reference)
- **World.** A saturated sunny day: deep blue zenith fading to a pale horizon, and big soft white clouds. Fields are green patchwork, the asphalt is dark grey with double-yellow centre lines and white edges, and the grass is tall and bright and waves in the wind.
  - Sun from the front-left, soft shadows, a light ACES look.
  - Luma: day 120–138, dusk ~100, storm 62–78.
- **Characters.**
  - A **flat unlit white sphere head with a thick black outline** and a simple ink face: dot eyes, line mouth, thick brows that carry the emotion.
  - A teal (or outfit-coloured) toon pear torso, black stick limbs, white round hands.
  - A hat defines each role: trucker cap = farmer, campaign hat + aviators + mustache = sheriff, hard hat + hi-vis = worker, visor = cashier.
  - One expression change per beat; reactions are big and readable.
- **Gags live in the world.** Use readable signs (DAYS SINCE LAST CRASH 0, YOUR SPEED 15, CASH ONLY) and escalate props: a bigger sign, a flashing arrow, more cars, more money.
- **Camera grammar.** Something is always moving: push-ins, pull-backs, orbits, drone reveals, chase cams, low cameras inside the grass (blades in the foreground), POV through the windshield, and crash-zooms to an extreme close-up on reactions. Wide 36–52 mm-feel FOVs. Never a static frame for more than about 1 s.
- **Impacts.** A flash frame, then `shake`, `puff` and `debris`, plus `E.speed` lines on fast passes. Pop-ins use `back(seg(..), 2.2)` with a white puff.
- **Captions** (built in, from words.json):
  - Montserrat ExtraBold, white, black outline, soft shadow, 1–3 words per chunk, centred at about 70 % of the frame height.
  - Keep the script's own casing and punctuation.
  - Keep faces out of the caption band (y 64–76 %) when framing close-ups.

## QA checklist (look at the sheet before rendering video)
- Every head shows its full black outline and a readable face (not cut by the frame, not behind the caption).
- Hats sit on the head and do not cover the eyes. The camera never ends up inside a car, the grass or a sign.
- The sky is blue at the top, not white. Bloom only on real light sources: headlights, rage eyes, sparks.
- Each beat's gag object is readable at phone size (STOP, the sign text).
- Captions are on and timed: chunk changes fall on the words.
- The video ends within 1 s of the last word.

## Known limits / tips
- Grass is the heaviest item. Tall foreground grass only near the camera; use `h` of about 0.3 and n ≤ 60k per patch.
- The face decal covers the front of the head: turn characters to face the camera within ±60° for close-ups.
- Keep cars in their lanes (x=±1.85) unless a gag needs a swerve. The lane-change pattern is in the template's chase shot.
- For a Tagalog VO, run `words.py` with `--model small` without `--script` (or fix the spelling in words.json by hand).
