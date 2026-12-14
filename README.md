# Ruki 3D Shorts: a Claude Code skill

Makes vertical (1080×1920) 3D cartoon story-explainer shorts from your own voice-over, entirely in code:

- Flat white-head stick characters with toon pear bodies, hats and big facial expressions.
- A sunny glossy three.js world: an endless road, fields, waving grass, fences, barns, cars and readable in-world signs.
- Camera moves that never stop: drone reveals, chase cams, grass-level shots, crash zooms.
- Cartoon VFX: pop-ins, crashes, dust, debris, rage eyes, lightning, money rain.
- 1–3 word white Montserrat ExtraBold captions with a black outline, timed to your voice.
- Synthesized SFX and a final mix at -14 LUFS.

Made by **Ruki Clips**.

## Install

**1. Requirements:**
- [Claude Code](https://claude.com/claude-code)
- [Node.js](https://nodejs.org) 18+
- Google Chrome
- ffmpeg on PATH (Windows: `winget install ffmpeg`)
- Python 3.10+ with:

  ```
  pip install faster-whisper numpy
  ```

**2. Clone into your Claude skills folder.**

Windows PowerShell:
```powershell
git clone https://github.com/reymarksy/ruki-3d-shorts "$env:USERPROFILE\.claude\skills\ruki-3d-shorts"
cd "$env:USERPROFILE\.claude\skills\ruki-3d-shorts\engine"; npm install
```
macOS / Linux:
```bash
git clone https://github.com/reymarksy/ruki-3d-shorts ~/.claude/skills/ruki-3d-shorts
cd ~/.claude/skills/ruki-3d-shorts/engine && npm install
```
(Or click **Code → Download ZIP** and unzip it so that `SKILL.md` sits directly in `.claude/skills/ruki-3d-shorts/`.)

**3. Restart Claude Code.**

## Use

In Claude Code:
```
/ruki-3d-shorts story about why people always slow down to look at car crashes
```

What happens:
1. Claude writes a 55–60 s script using a fixed formula: hook, escalation, "it's called ___", explanation, callback ending.
2. **You record the voice-over.** For a quick test, Claude can use a computer voice.
3. Claude:
   - gets word timings from your recording
   - builds shots anchored to your words
   - renders a contact sheet so you can check the look
   - renders the video on your GPU (~0.3 s per frame, about 9 min for 60 s)
   - adds sound effects and mixes them with your voice

A working demo, "The Giant Stop Sign", is in `templates/film/`.

## What's inside

| Path | What it is |
|---|---|
| `SKILL.md` | Instructions Claude follows: workflow, engine API, style bible, QA checklist |
| `references/style-analysis.md` | Breakdown of the target style: pacing, camera, VFX, captions, audio |
| `engine/` | The three.js engine (`lib/core.js`, `chars.js`, `world.js`, `fx.js`) and `render.cjs`, a frame-exact renderer that runs headless Chrome on the GPU |
| `tools/` | `words.py` (word timings), `sfx.py` (SFX synth), `mix.sh` (final mix), `tts_sapi.ps1` (scratch VO) |
| `templates/` | The demo story, its SFX cues and its word timings |

## Credits
- Font: Montserrat ExtraBold, © The Montserrat Project Authors ([github.com/JulietaUla/Montserrat](https://github.com/JulietaUla/Montserrat)), [SIL Open Font License 1.1](https://openfontlicense.org).
- Built on [three.js](https://threejs.org) and [puppeteer-core](https://pptr.dev).
