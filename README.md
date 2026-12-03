# ZinePress Skill (`agentskills.io`)

[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

An open [Agent Skills](https://agentskills.io) package for coding agents (Claude Code, Codex, Antigravity) that transforms any topic or note into a **printable 8-panel illustrated pocket fold-zine** + interactive single-page flipbook reader + optional spoken audio companion using Pollinations free models via **Polli CLI**.

![ZinePress 8-Panel Imposition Preview](https://raw.githubusercontent.com/Brutus88Ai/polli-zine-skill/main/docs/screenshot.png)

## Features

- **Agent Skills (`SKILL.md`) Standard**: Drop this repo into `~/.claude/skills/zinepress` or `~/.agents/skills/zinepress`.
- **Single-Sheet Fold-and-Slit Imposition**: Generates `zine.html` with true `@media print` 2×4 layout (top row rotated 180° for physical A4/Letter folding).
- **Interactive Reader**: Flip through pages `1–8` with arrow keys (`←` / `→`) or inspect the full imposition sheet.
- **4 Print Presets**: `risograph`, `monograph`, `retro-scifi`, and `botanical` (`references/layout-presets.md`).
- **Polli CLI Auth**: Uses `polli auth token` or `POLLINATIONS_API_KEY` — zero manual key copy-pasting.

## Free Models Used (`paid_only: false`)

| Capability | Model ID | Endpoint |
| :--- | :--- | :--- |
| Editorial Copy & Prompts | `openai/gpt-5.4-nano` | `POST https://gen.pollinations.ai/v1/chat/completions` |
| Zine Illustrations | `tongyi-mai/z-image-turbo` | `GET https://gen.pollinations.ai/image/{prompt}` |
| Optional Audio Companion | `openai/tts-1` | `POST https://gen.pollinations.ai/v1/audio/speech` |

## Quick Start

```bash
# Sign in once via Polli CLI
npx @pollinations/cli auth login

# Generate a live illustrated 8-panel zine
node scripts/build_zine.mjs --topic "How Optical Fibers Carry Light Across Oceans" --style risograph --out ./out

# Or build an offline zero-Pollen preview sample
node scripts/build_zine.mjs --demo --topic "How Optical Fibers Carry Light Across Oceans" --style risograph --out ./examples
```

Built for [Pollinations Quest #20020](https://github.com/pollinations/pollinations/issues/20020).
