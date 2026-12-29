// GitFilm core: git log parsing + animation timeline.
// Input is the output of:
//   git log --reverse --date=short --pretty=format:"%ad|%an|%s" --numstat
// No dependencies. The browser player inlines this exact file.

export const PALETTE = [
  "#e4572e", "#2e86ab", "#f2b134", "#4caf7d", "#8e5ea2", "#e56399",
  "#3d5a80", "#98c1d9", "#ee6c4d", "#6a994e", "#bc4749", "#577590",
];

export function parseLog(text) {
  const commits = [];
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    const numstat = line.match(/^(-|\d+)\t(-|\d+)\t(.+)$/);
    if (numstat && current) {
      current.files.push({
        added: numstat[1] === "-" ? 0 : Number(numstat[1]),
        deleted: numstat[2] === "-" ? 0 : Number(numstat[2]),
        path: normalizePath(numstat[3]),
      });
      continue;
    }
    const parts = line.split("|");
    if (parts.length >= 3 && /^\d{4}-\d{2}-\d{2}/.test(parts[0].trim())) {
      current = {
        date: parts[0].trim(),
        author: parts[1].trim(),
        subject: parts.slice(2).join("|").trim(),
        files: [],
      };
      commits.push(current);
    }
  }
  if (commits.length === 0)
    throw new Error('No commits found. Generate input with: git log --reverse --date=short --pretty=format:"%ad|%an|%s" --numstat');
  return commits;
}

// Rename entries look like "src/{old.js => new.js}" or "old.js => new.js".
function normalizePath(p) {
  const brace = p.match(/^(.*)\{.* => (.*)\}(.*)$/);
  if (brace) return (brace[1] + brace[2] + brace[3]).replace(/\/{2,}/g, "/");
  const arrow = p.split(" => ");
  return arrow[arrow.length - 1];
}

export function buildModel(commits) {
  const files = new Map();
  const authors = new Map();
  let totalAdded = 0, totalDeleted = 0;
  commits.forEach((c, ci) => {
    if (!authors.has(c.author)) authors.set(c.author, { name: c.author, commits: 0, color: PALETTE[authors.size % PALETTE.length] });
    authors.get(c.author).commits++;
    for (const f of c.files) {
      totalAdded += f.added; totalDeleted += f.deleted;
      if (!files.has(f.path)) files.set(f.path, { path: f.path, dir: topDir(f.path), added: 0, deleted: 0, touches: 0, firstCommit: ci, history: [] });
      const rec = files.get(f.path);
      rec.added += f.added; rec.deleted += f.deleted; rec.touches++;
      rec.history.push({ commit: ci, added: f.added, deleted: f.deleted });
    }
  });
  const dirs = [...new Set([...files.values()].map((f) => f.dir))];
  const dirColor = new Map(dirs.map((d, i) => [d, PALETTE[i % PALETTE.length]]));
  const fileList = [...files.values()]
    .map((f) => ({ ...f, color: dirColor.get(f.dir), weight: f.added + f.deleted }))
    .sort((a, b) => b.weight - a.weight);
  return {
    commits, files: fileList, authors: [...authors.values()],
    totalAdded, totalDeleted,
    from: commits[0].date, to: commits[commits.length - 1].date,
  };
}

const topDir = (p) => (p.includes("/") ? p.split("/")[0] : "(root)");

// Deterministic frame at t seconds of a durationSec film. Commits are spread
// evenly; each commit "lands" with a short pulse window for its files.
export function frameAt(model, tSec, durationSec = 10) {
  const n = model.commits.length;
  const t = Math.min(Math.max(tSec, 0), durationSec);
  const progress = durationSec ? t / durationSec : 1;
  const landed = Math.min(n, Math.floor(progress * n) + (progress > 0 ? 1 : 0));
  const current = model.commits[Math.max(0, landed - 1)];
  const pulse = new Set();
  let added = 0, deleted = 0;
  const fileState = new Map();
  for (let i = 0; i < landed; i++) {
    for (const f of model.commits[i].files) {
      added += f.added; deleted += f.deleted;
      const s = fileState.get(f.path) ?? { weight: 0 };
      s.weight += f.added + f.deleted;
      fileState.set(f.path, s);
      if (i >= landed - 2) pulse.add(f.path);
    }
  }
  return {
    t, durationSec, progress, landed,
    date: current.date, author: current.author, subject: current.subject,
    added, deleted, fileState, pulse,
    filesSeen: fileState.size,
    done: progress >= 1,
  };
}

export const SAMPLES = {
  nebula: {
    title: "nebula — repo history",
    log: `2024-01-08|Ayu|Initial commit: project skeleton
120	0	README.md
45	0	package.json
2024-01-15|Ayu|Add config loader
210	0	src/config.js
60	0	test/config.test.js
2024-02-02|Bimo|First renderer pass
480	0	src/render.js
90	0	src/canvas.js
2024-02-20|Ayu|Fix config edge cases
35	18	src/config.js
22	4	test/config.test.js
2024-03-05|Citra|Docs: getting started guide
160	0	docs/guide.md
12	6	README.md
2024-03-18|Bimo|Renderer: layer support
390	120	src/render.js
140	0	src/layers.js
2024-04-01|Ayu|CLI entry point
180	0	src/cli.js
30	10	package.json
2024-04-22|Citra|Plugin API draft
260	0	src/plugins.js
80	0	docs/plugins.md
2024-05-10|Bimo|Performance: dirty-region redraw
150	95	src/render.js
70	30	src/canvas.js
2024-06-03|Ayu|Release 0.2.0
25	25	package.json
90	40	README.md
2024-07-14|Citra|Examples gallery
300	0	examples/demo.js
120	0	examples/gallery.html
2024-08-29|Bimo|Renderer rewrite: scene graph
620	540	src/render.js
280	60	src/layers.js
2024-09-16|Ayu|Type definitions
340	0	src/index.d.ts
45	20	src/cli.js
2024-10-07|Citra|Plugin marketplace index
190	30	src/plugins.js
110	25	docs/plugins.md
2024-11-19|Bimo|Fix memory leak in layers
55	40	src/layers.js
30	12	test/config.test.js
2024-12-12|Ayu|Release 1.0.0
40	40	package.json
150	80	README.md
60	20	docs/guide.md`,
  },
  tiny: {
    title: "tiny-cli — repo history",
    log: `2025-02-01|Rani|init
80	0	README.md
30	0	main.py
2025-02-09|Rani|arg parsing
120	25	main.py
2025-03-02|Dimas|add --json output
95	10	main.py
60	0	test_main.py
2025-03-21|Rani|fix windows paths
28	14	main.py
18	6	test_main.py
2025-04-11|Dimas|docs and examples
140	20	README.md
2025-05-01|Rani|v1.0
15	15	README.md`,
  },
};
