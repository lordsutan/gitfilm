#!/usr/bin/env node
// Builds the standalone index.html by inlining tools/gitfilm-core.mjs + tools/frame.mjs
// into index.template.html. Run after editing either core file.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const strip = (src) => src
  .replace(/^import .*$/gm, "")
  .replace(/^export /gm, "");
const core = strip(readFileSync(join(root, "tools/gitfilm-core.mjs"), "utf8"))
  + "\n" + strip(readFileSync(join(root, "tools/frame.mjs"), "utf8"));
const template = readFileSync(join(root, "index.template.html"), "utf8");
if (!template.includes("/*__CORE__*/")) throw new Error("template is missing /*__CORE__*/");
writeFileSync(join(root, "index.html"), template.replace("/*__CORE__*/", () => core));
console.log("index.html built");
