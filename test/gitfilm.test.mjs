import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseLog, buildModel, frameAt, SAMPLES } from "../tools/gitfilm-core.mjs";
import { layout, toSVG } from "../tools/frame.mjs";

test("parses numstat, binary files, and renames", () => {
  const commits = parseLog(`2024-01-01|Ayu|init
10	0	src/a.js
-	-	logo.png
2024-01-02|Bimo|rename a
2	2	src/{a.js => b.js}`);
  assert.equal(commits.length, 2);
  assert.equal(commits[0].files[1].added, 0);
  assert.equal(commits[1].files[0].path, "src/b.js");
  assert.throws(() => parseLog("hello world"), /No commits found/);
});

test("model aggregates files, authors, totals", () => {
  const m = buildModel(parseLog(SAMPLES.nebula.log));
  assert.equal(m.commits.length, 16);
  assert.equal(m.authors.length, 3);
  assert.equal(m.files[0].path, "src/render.js");
  assert.ok(m.totalAdded > m.totalDeleted);
  assert.equal(m.from, "2024-01-08");
});

test("frame timeline lands commits monotonically", () => {
  const m = buildModel(parseLog(SAMPLES.nebula.log));
  assert.equal(frameAt(m, 0, 10).landed, 0);
  const end = frameAt(m, 10, 10);
  assert.equal(end.landed, 16);
  assert.equal(end.subject, "Release 1.0.0");
  let prev = 0;
  for (let t = 0; t <= 10; t += 0.1) {
    const f = frameAt(m, t, 10);
    assert.ok(f.landed >= prev && f.added >= 0);
    prev = f.landed;
  }
});

test("layout bubbles stay in frame; SVG shows subject and date", () => {
  const m = buildModel(parseLog(SAMPLES.nebula.log));
  const L = layout(m, frameAt(m, 10, 10), { title: "nebula" });
  assert.ok(L.bubbles.length >= 10);
  for (const b of L.bubbles) {
    assert.ok(b.cx - b.r >= -1 && b.cx + b.r <= L.W + 1, b.file.path);
    assert.ok(b.cy + b.r <= L.H, b.file.path);
  }
  const svg = toSVG(L);
  assert.ok(svg.includes("Release 1.0.0"));
  assert.ok(svg.includes("2024-12-12"));
  assert.ok(svg.includes("render.js"));
});

test("player inlines the same samples as the CLI", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const key of Object.keys(SAMPLES)) assert.ok(html.includes(key + ":"), key);
  assert.ok(html.includes("nebula — repo history"));
});
