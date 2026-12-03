---
name: zinepress
description: Turn any topic, article, or notes into a printable 8-panel illustrated single-sheet fold-zine (interactive HTML booklet + A4/Letter print imposition + optional TTS audio companion) using Pollinations free models via Polli CLI.
---

# ZinePress Skill

Create a physical-ready 8-panel pocket fold-zine on any topic using Pollinations free text (`openai/gpt-5.4-nano`), image (`tongyi-mai/z-image-turbo`), and speech (`openai/tts-1`) models.

## Prerequisites & Authentication (Zero Key Copy-Paste)

1. Check Polli CLI login status without exposing tokens in chat:
   ```bash
   polli auth status
   ```
   If not signed in, ask the user to run `polli auth login` (or set `POLLINATIONS_API_KEY` in the shell environment).
2. Node.js 18+ (built-in `fetch` + `node:test`, zero external npm dependencies).

## Agent Workflow

1. **Generate the zine**:
   ```bash
   node scripts/build_zine.mjs --topic "<user topic>" --style risograph --out ./output
   ```
   - Supported `--style` presets: `risograph` (default), `monograph`, `retro-scifi`, `botanical`.
   - Add `--audio` to also synthesize `companion.mp3` narration using `openai/tts-1` (`paid_only: false`).
   - Add `--demo` to build a deterministic zero-Pollen sample zine for local preview/testing without API calls.
2. **Verify the output**:
   - Confirm `zine.html` exists inside the `--out` directory.
   - Open `zine.html` in any browser to use the interactive flipbook reader (`←`/`→` arrow keys, spread view, Print button).
   - Click **Print Single-Sheet Zine** (or `Ctrl+P` in landscape): top row panels (5, 4, 3, 2) are automatically rotated 180° for standard single-sheet 8-panel fold-and-slit binding; bottom row panels (6, 7, 8/Back, 1/Front) stay upright.
3. **Refer to styling notes** in [references/layout-presets.md](references/layout-presets.md) when customizing prompts or adding visual themes.
