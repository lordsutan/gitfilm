# GitFilm

**Your repository, growing up on film.** One HTML file, no upload — paste
your `git log`, press play, export the video for your README or launch post.

![License: MIT](https://img.shields.io/badge/license-MIT-green)
![No dependencies](https://img.shields.io/badge/dependencies-0-blue)
![Agent skill included](https://img.shields.io/badge/agent-skill%20included-purple)

Ships with an agent skill, so Claude Code / Codex / Cursor can film any repo
they're working in: run the log command, validate, preview frames, hand you
the film settings.

**▶ [Try the live demo](https://lordsutan.github.io/gitfilm/)** — press play on the sample history, or paste your own `git log`.

## Quick start

Run this inside your repo:

```bash
git log --reverse --date=short --pretty=format:"%ad|%an|%s" --numstat > history.txt
```

Open `index.html`, paste the output (or load `history.txt`), set a title and
duration, and **Export WebM**. That's it — nothing leaves your browser.

## What you see

- Every file is a bubble: size = lines added + deleted over its life,
  color = top-level folder
- Bubbles appear when a file is first touched and swell as history accrues;
  files in the latest commits pulse
- Commit subject, author, and date ride along the bottom with running
  totals (commits, files, +/− lines)
- Paper and midnight themes; 16:9 / 9:16 / 1:1; scrub, PNG frame, WebM export

## CLI

Zero-dependency Node (≥ 18) tools:

```bash
node tools/gitfilm.mjs validate history.txt
node tools/gitfilm.mjs stats history.txt
node tools/gitfilm.mjs frame history.txt --at 5 --duration 10 --out frame.svg --title "my repo"
```

`frame` renders an SVG still that matches the player's layout exactly,
because both share `tools/gitfilm-core.mjs` and `tools/frame.mjs` (the player
inlines them via `tools/build-player.mjs`).

## Agent skill

`skills/gitfilm/SKILL.md` teaches an agent the log command, how to validate
and preview, pacing guidance by commit count, and the privacy check to run
before filming a private repo.

## Honest limitations

- Commit subjects and author names appear in the film. For a private repo,
  review the history before sharing the video.
- Commits are spread evenly over the duration (not by real time gaps), so a
  dormant year doesn't stall the film.
- At most 110 file bubbles are drawn (largest first); totals still count
  every file.
- WebM export records in real time (the film plays once while recording).

## License

MIT
