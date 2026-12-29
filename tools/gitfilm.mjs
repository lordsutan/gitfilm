#!/usr/bin/env node
// GitFilm CLI — validate a git log export, inspect stats, render frames.
// Generate input inside any repo:
//   git log --reverse --date=short --pretty=format:"%ad|%an|%s" --numstat > history.txt
// Usage:
//   node tools/gitfilm.mjs validate history.txt
//   node tools/gitfilm.mjs stats history.txt
//   node tools/gitfilm.mjs frame history.txt --at 5 --duration 10 --out frame.svg [--title "my repo"]
import { readFileSync, writeFileSync } from "node:fs";
import { parseLog, buildModel, frameAt } from "./gitfilm-core.mjs";
import { layout, toSVG } from "./frame.mjs";

const [cmd, file, ...rest] = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = rest.indexOf("--" + name);
  return i >= 0 ? rest[i + 1] : fallback;
};
if (!cmd || !file) {
  console.error("Usage: gitfilm <validate|stats|frame> history.txt [--at 5 --out frame.svg]");
  process.exit(1);
}
let model;
try {
  model = buildModel(parseLog(readFileSync(file, "utf8")));
} catch (e) {
  console.error("✗ " + e.message);
  process.exit(1);
}

if (cmd === "validate") {
  console.log(`✓ ${model.commits.length} commits · ${model.files.length} files · ${model.authors.length} authors (${model.from} → ${model.to})`);
  console.log(`  +${model.totalAdded.toLocaleString("en-US")} −${model.totalDeleted.toLocaleString("en-US")} lines`);
} else if (cmd === "stats") {
  console.log(JSON.stringify({
    commits: model.commits.length,
    files: model.files.length,
    from: model.from, to: model.to,
    totalAdded: model.totalAdded, totalDeleted: model.totalDeleted,
    authors: model.authors.map((a) => ({ name: a.name, commits: a.commits })),
    topFiles: model.files.slice(0, 10).map((f) => ({ path: f.path, weight: f.weight, touches: f.touches })),
  }, null, 2));
} else if (cmd === "frame") {
  const duration = Number(arg("duration", 10));
  const at = Number(arg("at", duration));
  const out = arg("out", "frame.svg");
  const frame = frameAt(model, at, duration);
  const L = layout(model, frame, {
    title: arg("title", ""),
    theme: arg("theme", "paper"),
    width: Number(arg("width", 1280)),
    height: Number(arg("height", 720)),
  });
  writeFileSync(out, toSVG(L));
  console.log(`✓ ${out} — ${frame.date}, commit ${frame.landed}/${model.commits.length}: ${frame.subject}`);
} else {
  console.error(`Unknown command "${cmd}". Use validate, stats, or frame.`);
  process.exit(1);
}
