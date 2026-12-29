---
name: gitfilm
description: Turn a git repository's history into an animated film with GitFilm. Use when the user wants a repo history video, a README/launch animation showing a project growing, or an SVG preview frame of repository growth at a point in the timeline. Runs git log, validates, and previews before export.
---

# GitFilm

GitFilm animates a repository's growth in one HTML file (`index.html`, no
build, no upload) with WebM export, plus a zero-dependency Node CLI for
validation and SVG preview frames.

## Workflow

1. **Export the history** from inside the repo:
   ```bash
   git log --reverse --date=short --pretty=format:"%ad|%an|%s" --numstat > history.txt
   ```
   For a huge repo, limit range first (e.g. `--since=2024-01-01` or
   `HEAD~500..HEAD`) — 50–1,000 commits films best.
2. **Privacy check (private repos):** commit subjects and author names appear
   in the film. Scan `history.txt` for anything sensitive (client names,
   secrets in subjects, personal emails in author names) and warn the user
   before they share the video.
3. **Validate and inspect:**
   ```bash
   node tools/gitfilm.mjs validate history.txt
   node tools/gitfilm.mjs stats history.txt
   ```
4. **Preview frames** at the start, middle, and end:
   ```bash
   node tools/gitfilm.mjs frame history.txt --at 5 --duration 10 --out frame.svg --title "repo name"
   ```
   The SVG layout matches the player exactly.
5. **Hand off for video:** give the user `history.txt` plus title/theme/
   format/duration to paste into `index.html`, or open the player for them.
   Export records WebM in real time; 9:16 suits Shorts/Reels/TikTok.

## Pacing guide

- Under 50 commits: 6–8 seconds. 50–300: 10–15s. 300–1,000: 20–30s.
- Commits spread evenly regardless of real time gaps, so dormant periods
  don't stall the film — mention this if the user expects true chronology.
- At most 110 file bubbles draw (largest first); totals count everything.

## Notes

- Bubble size = added + deleted lines over the file's life; color = top-level
  folder. Renames are followed to the new path; binary files count as touches
  with zero lines.
- Never fabricate history. If the user has no repo handy, the built-in sample
  histories are labeled as samples.
