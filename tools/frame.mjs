// GitFilm layout: model + frame -> bubble map geometry.
// Bubble positions are computed from FINAL file sizes so nothing jumps;
// each bubble scales up as its file accumulates history.
export const THEMES = {
  paper: { bg: "#f6f1e7", ink: "#23201b", muted: "#8a8172", grid: "#ddd3bf", card: "#fffdf7" },
  midnight: { bg: "#141a26", ink: "#eef1f6", muted: "#8d99ae", grid: "#2a3448", card: "#1b2436" },
};

const MAX_BUBBLES = 110;

export function layout(model, frame, opts = {}) {
  const W = opts.width ?? 1280, H = opts.height ?? 720;
  const theme = THEMES[opts.theme] ?? THEMES.paper;
  const title = opts.title ?? "";
  const padX = Math.round(W * 0.045);
  const top = Math.round(H * 0.17);
  const bottom = H - Math.round(H * 0.16);
  const plotW = W - padX * 2, plotH = bottom - top;

  const shown = model.files.slice(0, MAX_BUBBLES);
  const maxWeight = Math.max(...shown.map((f) => f.weight), 1);
  // Radius from final weight; shelf-pack largest first.
  const bubbles = shown.map((f) => ({ file: f, rFinal: 10 + 46 * Math.sqrt(f.weight / maxWeight) }));
  let x = padX, y = top, rowH = 0;
  for (const b of bubbles) {
    const d = b.rFinal * 2 + 8;
    if (x + d > padX + plotW && x > padX) { x = padX; y += rowH; rowH = 0; }
    b.cx = x + d / 2; b.cy = y + d / 2;
    x += d; rowH = Math.max(rowH, d);
  }
  // Scale the whole packing to fit the plot height if needed.
  const packedH = y + rowH - top;
  const fit = packedH > plotH ? plotH / packedH : 1;
  for (const b of bubbles) {
    b.cx = padX + (b.cx - padX) * fit;
    b.cy = top + (b.cy - top) * fit;
    b.rFinal *= fit;
    const state = frame.fileState.get(b.file.path);
    const frac = state ? Math.sqrt(state.weight / Math.max(b.file.weight, 1)) : 0;
    b.r = Math.max(0, b.rFinal * Math.min(1, 0.25 + 0.75 * frac));
    b.visible = Boolean(state);
    b.pulse = frame.pulse.has(b.file.path);
    b.label = b.rFinal >= 30 ? baseName(b.file.path) : null;
  }

  return {
    W, H, theme, title,
    titleX: padX, titleY: Math.round(H * 0.075),
    titleSize: Math.round(Math.min(42, W * 0.033)),
    dateText: frame.date,
    dateX: W - padX, dateY: Math.round(H * 0.075),
    dateSize: Math.round(Math.min(34, W * 0.027)),
    bubbles: bubbles.filter((b) => b.visible),
    hiddenFiles: model.files.length - shown.length,
    subject: frame.subject,
    author: frame.author,
    authorColor: model.authors.find((a) => a.name === frame.author)?.color ?? theme.muted,
    subjectX: padX, subjectY: H - Math.round(H * 0.085),
    subjectSize: Math.round(Math.min(32, W * 0.025)),
    statsText: `${frame.landed}/${model.commits.length} commits · ${frame.filesSeen} files · +${fmt(frame.added)} −${fmt(frame.deleted)} lines`,
    statsY: H - Math.round(H * 0.038),
    statsSize: Math.max(13, Math.round(W * 0.014)),
    progress: frame.progress,
    barY: H - Math.round(H * 0.018), barH: Math.max(4, Math.round(H * 0.008)),
    padX,
    legend: model.authors.slice(0, 6).map((a) => ({ name: a.name, color: a.color })),
    legendY: Math.round(H * 0.125),
    legendSize: Math.max(12, Math.round(W * 0.013)),
  };
}

const baseName = (p) => p.split("/").pop();
const fmt = (n) => n.toLocaleString("en-US");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function toSVG(L) {
  const t = L.theme;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.W} ${L.H}" width="${L.W}" height="${L.H}" font-family="system-ui, sans-serif">`,
    `<rect width="${L.W}" height="${L.H}" fill="${t.bg}"/>`,
    `<text x="${L.titleX}" y="${L.titleY}" font-size="${L.titleSize}" font-weight="700" fill="${t.ink}">${esc(L.title)}</text>`,
    `<text x="${L.dateX}" y="${L.dateY}" font-size="${L.dateSize}" font-weight="700" fill="${t.muted}" text-anchor="end">${esc(L.dateText)}</text>`,
  ];
  let lx = L.padX;
  for (const a of L.legend) {
    parts.push(`<circle cx="${lx + 6}" cy="${L.legendY - 4}" r="6" fill="${a.color}"/>`);
    parts.push(`<text x="${lx + 17}" y="${L.legendY}" font-size="${L.legendSize}" fill="${t.muted}">${esc(a.name)}</text>`);
    lx += 24 + a.name.length * L.legendSize * 0.62;
  }
  for (const b of L.bubbles) {
    parts.push(`<circle cx="${b.cx.toFixed(1)}" cy="${b.cy.toFixed(1)}" r="${b.r.toFixed(1)}" fill="${b.file.color}" opacity="${b.pulse ? 1 : 0.78}"${b.pulse ? ` stroke="${t.ink}" stroke-width="2.5"` : ""}/>`);
    if (b.label && b.r > 16)
      parts.push(`<text x="${b.cx.toFixed(1)}" y="${b.cy.toFixed(1)}" font-size="${Math.max(10, Math.min(15, b.r * 0.34))}" font-weight="600" fill="#fff" text-anchor="middle" dominant-baseline="middle">${esc(b.label)}</text>`);
  }
  parts.push(`<circle cx="${L.subjectX + 8}" cy="${L.subjectY - L.subjectSize * 0.32}" r="8" fill="${L.authorColor}"/>`);
  parts.push(`<text x="${L.subjectX + 26}" y="${L.subjectY}" font-size="${L.subjectSize}" font-weight="600" fill="${t.ink}">${esc(truncate(L.subject, 64))}</text>`);
  parts.push(`<text x="${L.subjectX}" y="${L.statsY}" font-size="${L.statsSize}" fill="${t.muted}">${esc(L.statsText)}</text>`);
  parts.push(`<rect x="0" y="${L.barY}" width="${L.W}" height="${L.barH}" fill="${t.grid}"/>`);
  parts.push(`<rect x="0" y="${L.barY}" width="${(L.W * L.progress).toFixed(1)}" height="${L.barH}" fill="${L.authorColor}"/>`);
  parts.push("</svg>");
  return parts.join("\n");
}

export const truncate = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
