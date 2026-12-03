#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const API_BASE = "https://gen.pollinations.ai";
const TEXT_MODEL = "openai/gpt-5.4-nano";
const IMAGE_MODEL = "tongyi-mai/z-image-turbo";
const TTS_MODEL = "openai/tts-1";

export const STYLE_PRESETS = {
    risograph: {
        label: "Risograph Print",
        paper: "#fbf6ec",
        card: "#fffdf8",
        ink: "#1c1917",
        accent: "#ea580c",
        secondary: "#1d4ed8",
        artPrompt: "two-color risograph screenprint, subtle halftone grain, bold editorial editorial illustration, cream paper background, no text"
    },
    monograph: {
        label: "Swiss Monograph",
        paper: "#f4f4f5",
        card: "#ffffff",
        ink: "#09090b",
        accent: "#dc2626",
        secondary: "#3f3f46",
        artPrompt: "high contrast editorial linocut print, minimal swiss modernist composition, crisp black ink on white, single vermilion accent, no text"
    },
    "retro-scifi": {
        label: "Retro Telemetry",
        paper: "#0b1021",
        card: "#111833",
        ink: "#e2e8f0",
        accent: "#f59e0b",
        secondary: "#22d3ee",
        artPrompt: "1970s technical blueprint diagram art, clean isometric schematic, dark indigo paper, amber and cyan linework, no text"
    },
    botanical: {
        label: "Botanical Field Guide",
        paper: "#f3f6ef",
        card: "#fcfdf9",
        ink: "#1f2937",
        accent: "#2f5d3a",
        secondary: "#b45309",
        artPrompt: "vintage botanical field guide engraving, fine stipple ink illustration, warm sage parchment tint, natural pigments, no text"
    }
};

export function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

/**
 * Standard single-sheet 8-panel zine imposition (2 rows x 4 columns).
 * Top row panels are rotated 180deg so folding & cutting the center slit puts pages 1..8 in reading order.
 */
export function buildImpositionOrder(panels) {
    if (!Array.isArray(panels) || panels.length !== 8) {
        throw new Error(`Expected exactly 8 panels, received ${panels?.length ?? 0}`);
    }
    const order = [
        { page: 5, rotated: true },
        { page: 4, rotated: true },
        { page: 3, rotated: true },
        { page: 2, rotated: true },
        { page: 6, rotated: false },
        { page: 7, rotated: false },
        { page: 8, rotated: false },
        { page: 1, rotated: false }
    ];
    return order.map((slot) => ({
        ...slot,
        panel: panels[slot.page - 1]
    }));
}

export function parseArgs(argv) {
    const args = {
        topic: "How Optical Fibers Carry Light Across Oceans",
        style: "risograph",
        out: "./zine-output",
        audio: false,
        demo: false
    };
    for (let i = 0; i < argv.length; i++) {
        const token = argv[i];
        if (token === "--topic" && argv[i + 1]) args.topic = argv[++i];
        else if (token === "--style" && argv[i + 1]) args.style = argv[++i];
        else if (token === "--out" && argv[i + 1]) args.out = argv[++i];
        else if (token === "--audio") args.audio = true;
        else if (token === "--demo") args.demo = true;
    }
    if (!STYLE_PRESETS[args.style]) {
        args.style = "risograph";
    }
    return args;
}

function resolveApiKey() {
    if (process.env.POLLINATIONS_API_KEY) return process.env.POLLINATIONS_API_KEY.trim();
    try {
        const raw = execFileSync("polli", ["auth", "token"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
        if (raw) return raw;
    } catch {
        // Fallback: Polli CLI may not be installed or signed in.
    }
    return "";
}

function makeDemoSvgDataUri(title, accent, secondary, variant) {
    const shapes = [
        `<circle cx="150" cy="120" r="68" fill="${accent}" opacity="0.22"/><path d="M20 175 Q150 45 280 155" fill="none" stroke="${secondary}" stroke-width="5"/><circle cx="205" cy="95" r="18" fill="${accent}"/>`,
        `<rect x="42" y="45" width="216" height="125" rx="12" fill="none" stroke="${secondary}" stroke-width="4" stroke-dasharray="8 6"/><path d="M42 135 L115 78 L178 122 L258 62" fill="none" stroke="${accent}" stroke-width="5"/>`,
        `<polygon points="150,28 248,185 52,185" fill="none" stroke="${accent}" stroke-width="4"/><circle cx="150" cy="130" r="34" fill="${secondary}" opacity="0.28"/>`
    ];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 220"><rect width="300" height="220" fill="none"/>${shapes[variant % shapes.length]}<text x="16" y="206" font-family="monospace" font-size="11" fill="${secondary}">${escapeHtml(title.slice(0, 34))}</text></svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function buildDemoZine(topic, styleKey) {
    const preset = STYLE_PRESETS[styleKey];
    const panels = [
        { number: 1, kicker: "POCKET ZINE ISSUE 01", title: topic, body: "A single-sheet 8-panel fold-out guide designed to print, cut once, and share anywhere.", imagePrompt: topic },
        { number: 2, kicker: "02 · THE SPARK", title: "Why It Matters", body: "Complex systems become intuitive when compressed into crisp visual diagrams and plain-spoken field notes.", imagePrompt: "light pulses prism diagram" },
        { number: 3, kicker: "03 · CORE MECHANIC", title: "Total Internal Reflection", body: "A glass core surrounded by lower-index cladding traps photons at shallow angles so signals bounce with minimal loss.", imagePrompt: "optical waveguide reflection" },
        { number: 4, kicker: "04 · SCALE", title: "Subsea Repeaters", body: "Every 60 to 80 kilometers along the ocean floor, erbium-doped optical amplifiers boost faint light directly without turning it back into electricity.", imagePrompt: "undersea optical repeater cable" },
        { number: 5, kicker: "05 · MULTIPLEXING", title: "Rainbows of Data", body: "Wavelength-division multiplexing sends over a hundred distinct laser colors through one hair-thin strand simultaneously.", imagePrompt: "laser spectrum prism lines" },
        { number: 6, kicker: "06 · RESILIENCE", title: "Armored Against Sharks", body: "Near coastlines, cables wear polyethylene insulation, copper power conductors, and galvanized steel armor.", imagePrompt: "cable cross section layers" },
        { number: 7, kicker: "07 · FIELD CHECK", title: "Try It Yourself", body: "Shine a laser pointer into a clear stream of water pouring from a bottle — watch the beam curve inside the arc.", imagePrompt: "water stream light guide experiment" },
        { number: 8, kicker: "08 · COLOPHON", title: "Fold & Share", body: `Printed in ${preset.label} style via ZinePress Skill · Powered by Pollinations.ai free models.`, imagePrompt: "folded zine booklet" }
    ];
    return panels.map((p, idx) => ({
        ...p,
        imageDataUri: makeDemoSvgDataUri(p.title, preset.accent, preset.secondary, idx)
    }));
}

async function generateLiveZine(topic, styleKey, apiKey) {
    const preset = STYLE_PRESETS[styleKey];
    const prompt = `Create an 8-panel pocket fold-zine about: "${topic}".
Return valid JSON with key "panels" containing an array of exactly 8 objects in order 1..8:
- Panel 1 is the Front Cover (short punchy title <= 6 words, subtitle <= 20 words).
- Panels 2-7 are rich, concrete mini-chapters (each kicker <= 4 words, title <= 5 words, body 30-45 words of crisp educational prose).
- Panel 8 is the Back Cover / Colophon & key takeaway (<= 30 words).
Each item must have keys: number (1..8), kicker, title, body, imagePrompt (short visual scene prompt without text).`;

    const res = await fetch(`${API_BASE}/v1/chat/completions`, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model: TEXT_MODEL,
            response_format: { type: "json_object" },
            messages: [
                { role: "system", content: "You are an editorial zine designer. Output concise, accurate, engaging JSON only." },
                { role: "user", content: prompt }
            ]
        })
    });
    if (!res.ok) {
        throw new Error(`Pollinations text generation failed (${res.status}): ${await res.text()}`);
    }
    const json = await res.json();
    const parsed = JSON.parse(json.choices?.[0]?.message?.content || "{}");
    const panels = Array.isArray(parsed.panels) ? parsed.panels.slice(0, 8) : [];
    if (panels.length !== 8) {
        throw new Error(`Model returned ${panels.length} panels instead of 8.`);
    }

    // Illustrate key panels (Cover + spreads 2, 4, 6) with free z-image-turbo, use crisp SVG diagrams for text-heavy spreads.
    const illustratedIndices = new Set([0, 1, 3, 5]);
    const enriched = [];
    for (let i = 0; i < panels.length; i++) {
        const p = panels[i];
        let imageDataUri = makeDemoSvgDataUri(p.title || topic, preset.accent, preset.secondary, i);
        if (illustratedIndices.has(i) && p.imagePrompt) {
            const fullPrompt = `${p.imagePrompt}, ${preset.artPrompt}`;
            const imgUrl = `${API_BASE}/image/${encodeURIComponent(fullPrompt)}?model=${encodeURIComponent(IMAGE_MODEL)}&width=768&height=1024&nologo=true`;
            try {
                const imgRes = await fetch(imgUrl, {
                    headers: { "Authorization": `Bearer ${apiKey}` }
                });
                if (imgRes.ok) {
                    const mime = imgRes.headers.get("content-type") || "image/jpeg";
                    const buf = Buffer.from(await imgRes.arrayBuffer());
                    imageDataUri = `data:${mime};base64,${buf.toString("base64")}`;
                }
            } catch {
                // Keep vector graphic fallback if an image request times out.
            }
        }
        enriched.push({
            number: i + 1,
            kicker: p.kicker || `PANEL 0${i + 1}`,
            title: p.title || topic,
            body: p.body || "",
            imagePrompt: p.imagePrompt || "",
            imageDataUri
        });
    }
    return enriched;
}

async function generateAudioCompanion(panels, outDir, apiKey) {
    const narration = panels.map((p) => `${p.title}. ${p.body}`).join(" ");
    const res = await fetch(`${API_BASE}/v1/audio/speech`, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model: TTS_MODEL,
            voice: "alloy",
            input: narration.slice(0, 3500)
        })
    });
    if (!res.ok) {
        throw new Error(`TTS generation failed (${res.status}): ${await res.text()}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const audioPath = path.join(outDir, "companion.mp3");
    fs.writeFileSync(audioPath, buf);
    return "companion.mp3";
}

export function renderZineHtml({ topic, styleKey, panels, hasAudio, demoMode }) {
    const preset = STYLE_PRESETS[styleKey] || STYLE_PRESETS.risograph;
    const sheetSlots = buildImpositionOrder(panels);

    const renderPanelCard = (panel, opts = {}) => {
        const cls = opts.rotated ? "zine-panel rotated-180" : "zine-panel";
        const isCover = panel.number === 1;
        return `<article class="${cls} ${isCover ? "cover-panel" : ""}" data-page="${panel.number}">
      <div class="panel-top">
        <span class="panel-kicker">${escapeHtml(panel.kicker)}</span>
        <span class="panel-num">p.${panel.number}/8</span>
      </div>
      <h2 class="panel-title">${escapeHtml(panel.title)}</h2>
      <div class="panel-art">
        <img src="${panel.imageDataUri}" alt="${escapeHtml(panel.title)}" />
      </div>
      <p class="panel-body">${escapeHtml(panel.body)}</p>
    </article>`;
    };

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(topic)} — ZinePress 8-Panel Booklet</title>
  <style>
    :root {
      --paper: ${preset.paper};
      --card: ${preset.card};
      --ink: ${preset.ink};
      --accent: ${preset.accent};
      --secondary: ${preset.secondary};
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Georgia", "Times New Roman", serif;
      background: var(--paper);
      color: var(--ink);
      line-height: 1.45;
    }
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
      padding: 0.9rem 1.5rem;
      border-bottom: 2px solid var(--ink);
      background: var(--card);
    }
    .brand { display: flex; align-items: center; gap: 0.75rem; }
    .brand-mark {
      background: var(--accent);
      color: #fff;
      font-family: ui-monospace, monospace;
      font-weight: 800;
      padding: 0.35rem 0.6rem;
      border: 2px solid var(--ink);
    }
    .controls { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; }
    button {
      font-family: ui-monospace, monospace;
      font-size: 0.82rem;
      padding: 0.45rem 0.85rem;
      border: 2px solid var(--ink);
      background: var(--card);
      color: var(--ink);
      cursor: pointer;
      font-weight: 700;
    }
    button.primary { background: var(--accent); color: #fff; }
    button:hover { transform: translate(-1px, -1px); box-shadow: 2px 2px 0 var(--ink); }
    .workspace { max-width: 1180px; margin: 1.5rem auto; padding: 0 1.25rem; }
    .sheet-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      border: 2px dashed var(--secondary);
      background: var(--card);
      position: relative;
    }
    .zine-panel {
      border: 1px dashed rgba(120,120,120,0.45);
      padding: 0.9rem;
      min-height: 290px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: var(--card);
    }
    .cover-panel {
      border: 2px solid var(--accent);
    }
    .rotated-180.imposition-on {
      transform: rotate(180deg);
    }
    .panel-top {
      display: flex;
      justify-content: space-between;
      font-family: ui-monospace, monospace;
      font-size: 0.72rem;
      color: var(--secondary);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .panel-title {
      margin: 0.35rem 0;
      font-size: 1.05rem;
      line-height: 1.15;
      color: var(--ink);
    }
    .panel-art {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0.4rem 0;
      border: 1px solid rgba(0,0,0,0.12);
      overflow: hidden;
      max-height: 140px;
      background: var(--paper);
    }
    .panel-art img { width: 100%; height: 100%; object-fit: cover; }
    .panel-body { font-size: 0.8rem; margin: 0; }
    .reader-view {
      display: none;
      max-width: 480px;
      margin: 1rem auto;
    }
    .reader-view.active { display: block; }
    .sheet-grid.hidden { display: none; }
    .fold-guide {
      margin-top: 1rem;
      padding: 0.85rem 1rem;
      border: 2px solid var(--ink);
      background: var(--card);
      font-family: ui-monospace, monospace;
      font-size: 0.8rem;
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 0.75rem;
    }
    @media print {
      @page { size: landscape; margin: 6mm; }
      .toolbar, .fold-guide, .reader-view { display: none !important; }
      .sheet-grid { display: grid !important; width: 100%; height: 100vh; }
      .rotated-180 { transform: rotate(180deg) !important; }
    }
  </style>
</head>
<body>
  <header class="toolbar">
    <div class="brand">
      <span class="brand-mark">ZINEPRESS</span>
      <div>
        <strong>${escapeHtml(topic)}</strong>
        <div style="font-size:0.78rem;opacity:0.8;">${escapeHtml(preset.label)} · 8-Panel Single-Sheet Zine${demoMode ? " · Sample Demo" : ""}</div>
      </div>
    </div>
    <div class="controls">
      ${hasAudio ? `<audio controls src="./companion.mp3" style="height:32px;"></audio>` : ""}
      <button id="btn-toggle-imposition" type="button">Flip Top Row (Print Layout)</button>
      <button id="btn-toggle-reader" type="button">Single-Page Reader</button>
      <button id="btn-print" class="primary" type="button">Print Single-Sheet Zine</button>
    </div>
  </header>

  <main class="workspace">
    <section id="sheet-grid" class="sheet-grid">
      ${sheetSlots.map((s) => renderPanelCard(s.panel, { rotated: s.rotated })).join("\n")}
    </section>

    <section id="reader-view" class="reader-view">
      <div id="reader-slot"></div>
      <div style="display:flex;justify-content:space-between;margin-top:0.75rem;">
        <button id="btn-prev" type="button">← Prev Page</button>
        <span id="reader-status" style="font-family:monospace;align-self:center;">Page 1 / 8</span>
        <button id="btn-next" type="button">Next Page →</button>
      </div>
    </section>

    <aside class="fold-guide">
      <span><strong>Cut & Fold Guide:</strong> Print Landscape → Fold lengthwise → Fold into quarters → Cut center slit (between panels 3–4 &amp; 6–7) → Collapse into 8-page booklet.</span>
      <a href="https://pollinations.ai/?ref=badge" target="_blank" rel="noopener">
        <img src="https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg" alt="Made with pollinations.ai" height="24" />
      </a>
    </aside>
  </main>

  <script>
    const readingCards = ${JSON.stringify(panels.map((p) => renderPanelCard(p, { rotated: false })))};
    let pageIdx = 0;
    let impositionOn = true;
    let readerActive = false;

    const sheet = document.getElementById("sheet-grid");
    const reader = document.getElementById("reader-view");
    const slot = document.getElementById("reader-slot");
    const status = document.getElementById("reader-status");

    function applyImposition() {
      document.querySelectorAll(".rotated-180").forEach((el) => {
        el.classList.toggle("imposition-on", impositionOn);
      });
    }
    applyImposition();

    function renderReader() {
      slot.innerHTML = readingCards[pageIdx];
      status.textContent = "Page " + (pageIdx + 1) + " / 8";
    }

    document.getElementById("btn-toggle-imposition").addEventListener("click", () => {
      impositionOn = !impositionOn;
      applyImposition();
    });

    document.getElementById("btn-toggle-reader").addEventListener("click", (e) => {
      readerActive = !readerActive;
      sheet.classList.toggle("hidden", readerActive);
      reader.classList.toggle("active", readerActive);
      e.target.textContent = readerActive ? "Show 8-Panel Sheet" : "Single-Page Reader";
      if (readerActive) renderReader();
    });

    document.getElementById("btn-prev").addEventListener("click", () => {
      pageIdx = (pageIdx + 7) % 8;
      renderReader();
    });

    document.getElementById("btn-next").addEventListener("click", () => {
      pageIdx = (pageIdx + 1) % 8;
      renderReader();
    });

    document.getElementById("btn-print").addEventListener("click", () => window.print());

    window.addEventListener("keydown", (e) => {
      if (!readerActive) return;
      if (e.key === "ArrowRight") { pageIdx = (pageIdx + 1) % 8; renderReader(); }
      if (e.key === "ArrowLeft") { pageIdx = (pageIdx + 7) % 8; renderReader(); }
    });
  </script>
</body>
</html>`;
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    fs.mkdirSync(args.out, { recursive: true });

    let panels;
    let hasAudio = false;

    if (args.demo) {
        panels = buildDemoZine(args.topic, args.style);
    } else {
        const apiKey = resolveApiKey();
        if (!apiKey) {
            console.error("Error: No Pollinations API key found. Run 'polli auth login' or set POLLINATIONS_API_KEY, or pass --demo for offline preview.");
            process.exit(1);
        }
        panels = await generateLiveZine(args.topic, args.style, apiKey);
        if (args.audio) {
            await generateAudioCompanion(panels, args.out, apiKey);
            hasAudio = true;
        }
    }

    const html = renderZineHtml({
        topic: args.topic,
        styleKey: args.style,
        panels,
        hasAudio,
        demoMode: args.demo
    });

    const outHtml = path.join(args.out, "zine.html");
    fs.writeFileSync(outHtml, html, "utf8");
    console.log(`Generated ${outHtml} (${panels.length} panels, style=${args.style}, demo=${args.demo})`);
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isCli) {
    main().catch((err) => {
        console.error(err);
        process.exit(1);
    });
}
