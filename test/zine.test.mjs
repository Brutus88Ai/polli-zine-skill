import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { buildImpositionOrder, escapeHtml, parseArgs } from "../scripts/build_zine.mjs";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("SKILL.md contains valid agentskills.io YAML frontmatter", () => {
    const skillMd = fs.readFileSync(path.join(REPO_ROOT, "SKILL.md"), "utf8");
    assert.match(skillMd, /^---\r?\nname:\s*zinepress\r?\ndescription:\s*.+/);
});

test("buildImpositionOrder arranges 8 panels for single-sheet fold-and-slit printing", () => {
    const panels = Array.from({ length: 8 }, (_, i) => ({ number: i + 1, title: `P${i + 1}` }));
    const slots = buildImpositionOrder(panels);
    assert.deepEqual(
        slots.map((s) => [s.page, s.rotated]),
        [
            [5, true], [4, true], [3, true], [2, true],
            [6, false], [7, false], [8, false], [1, false]
        ]
    );
});

test("escapeHtml neutralizes HTML injection", () => {
    const clean = escapeHtml(`<script>alert("xss")</script>`);
    assert.equal(clean, "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;");
});

test("parseArgs validates preset fallback", () => {
    const parsed = parseArgs(["--topic", "Bees", "--style", "unknown", "--demo"]);
    assert.equal(parsed.topic, "Bees");
    assert.equal(parsed.style, "risograph");
    assert.equal(parsed.demo, true);
});

test("CLI --demo generates self-contained 8-panel zine HTML with print imposition", () => {
    const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), "zinepress-test-"));
    try {
        execFileSync(process.execPath, [
            path.join(REPO_ROOT, "scripts/build_zine.mjs"),
            "--demo",
            "--topic", "Subsea Fiber Optics",
            "--style", "retro-scifi",
            "--out", tmpOut
        ]);
        const html = fs.readFileSync(path.join(tmpOut, "zine.html"), "utf8");
        assert.match(html, /Subsea Fiber Optics/);
        assert.match(html, /@media print/);
        assert.match(html, /data-page="8"/);
    } finally {
        fs.rmSync(tmpOut, { recursive: true, force: true });
    }
});
