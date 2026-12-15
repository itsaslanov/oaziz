// Showcase engine: turns a desktop + phone screenshot into a 3D portfolio
// cover. Browser-only (canvas + WebGL). The React studio drives it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const BASE_W = 1600;
export const BASE_H = 1000;

/* ---------------------------------------------------------------- looks */

export const LOOKS = {
  grid: {
    name: 'Grid',
    description: 'Perspective floor grid · like MySpeak',
    cam: { rx: -20, ry: -26, rz: -7, zoom: 1, sx: -20, sy: 30, lens: 2600, phone: 1, desk: 1 },
    slots: {
      d1: { x: -10, y: -80, z: 0, w: 980, ry: 0 },
      d2: { x: 170, y: 150, z: -260, w: 780, ry: 0, op: 0.92 },
      p1: { x: 592, y: -194, z: 220, w: 244, ry: -4 },
      p2: { x: 430, y: -150, z: 120, w: 226, ry: -4 },
    },
  },
  glow: {
    name: 'Glow',
    description: 'Soft colour glow and rings · like Kiwi',
    cam: { rx: -10, ry: 18, rz: 4, zoom: 1, sx: 30, sy: 40, lens: 2400, phone: 1, desk: 1 },
    slots: {
      d1: { x: -180, y: 22, z: -120, w: 1000, ry: 0 },
      d2: { x: -330, y: 170, z: -300, w: 820, ry: 0, op: 0.9 },
      p1: { x: 445, y: -64, z: 240, w: 290, ry: -10 },
      p2: { x: 265, y: 8, z: 80, w: 270, ry: -10 },
    },
  },
  table: {
    name: 'Table',
    description: 'Standing on a lit table · like Oaziz Menu',
    cam: { rx: 0, ry: 0, rz: 0, zoom: 1, sx: 0, sy: 0, lens: 2200, phone: 1, desk: 1 },
    slots: {
      d1: { x: -250, y: 30, z: -60, w: 860, ry: 14 },
      d2: { x: -380, y: 130, z: -260, w: 700, ry: 14, op: 0.9 },
      p1: { x: 450, y: -25, z: 120, w: 290, ry: -16 },
      p2: { x: 300, y: 60, z: -80, w: 270, ry: -16 },
    },
  },
};

export const SLOTS = [
  { key: 'd1', label: 'Desktop', kind: 'desk' },
  { key: 'p1', label: 'Phone', kind: 'phone' },
  { key: 'd2', label: 'Second desktop', kind: 'desk' },
  { key: 'p2', label: 'Second phone', kind: 'phone' },
];

export const CAMERA_CONTROLS = [
  { key: 'rx', label: 'Tilt', min: -40, max: 40, step: 1, unit: '°' },
  { key: 'ry', label: 'Turn', min: -45, max: 45, step: 1, unit: '°' },
  { key: 'rz', label: 'Roll', min: -20, max: 20, step: 0.5, unit: '°' },
  { key: 'zoom', label: 'Zoom', min: 0.6, max: 1.5, step: 0.01, unit: '×' },
  { key: 'sx', label: 'Move ←→', min: -400, max: 400, step: 1, unit: '' },
  { key: 'sy', label: 'Move ↑↓', min: -300, max: 300, step: 1, unit: '' },
  { key: 'lens', label: 'Depth', min: 1200, max: 5000, step: 50, unit: '' },
  { key: 'phone', label: 'Phone size', min: 0.6, max: 1.5, step: 0.01, unit: '×' },
  { key: 'desk', label: 'Desktop size', min: 0.6, max: 1.4, step: 0.01, unit: '×' },
];

/* ---------------------------------------------------------------- fonts */

export const FONTS = [
  { family: 'Inter', serif: false },
  { family: 'Plus Jakarta Sans', serif: false },
  { family: 'Space Grotesk', serif: false },
  { family: 'Manrope', serif: false },
  { family: 'Sora', serif: false },
  { family: 'DM Serif Display', serif: true, fixedWeight: 400 },
  { family: 'Playfair Display', serif: true },
  { family: 'Instrument Serif', serif: true, fixedWeight: 400 },
];

export const FONT_STYLESHEET =
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;700&family=Plus+Jakarta+Sans:wght@300;500;700&family=Space+Grotesk:wght@300;500;700&family=Manrope:wght@300;500;700&family=Sora:wght@300;500;700&family=DM+Serif+Display&family=Playfair+Display:wght@400;600;700&family=Instrument+Serif&display=swap';

const WEIGHTS = { light: 300, regular: 500, bold: 700 };

export function fontWeightFor(family, weight) {
  const font = FONTS.find((f) => f.family === family) || FONTS[0];
  if (font.fixedWeight) return font.fixedWeight;
  if (family === 'Playfair Display') return { light: 400, regular: 600, bold: 700 }[weight] || 400;
  return WEIGHTS[weight] || 300;
}

/* --------------------------------------------------------------- colour */

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgbToHex = (r, g, b) =>
  `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}

const hsl = (h, s, l, a = 1) =>
  `hsla(${h.toFixed(1)},${(s * 100).toFixed(1)}%,${(l * 100).toFixed(1)}%,${a})`;
const withAlpha = (col, a) => {
  if (col.startsWith('#')) {
    const [r, g, b] = hexToRgb(col);
    return `rgba(${r},${g},${b},${a})`;
  }
  return col.replace(/,\s*[\d.]+\)$/, `,${a})`);
};

function analyzeOne(img, scratch) {
  const w = 120;
  const h = Math.max(1, Math.min(400, Math.round((120 * img.height) / img.width)));
  scratch.width = w;
  scratch.height = h;
  const g = scratch.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const n = w * h;
  let lum = 0;
  let sat = 0;
  const hist = new Float64Array(36);
  const acc = Array.from({ length: 36 }, () => [0, 0, 0, 0]);

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const gg = d[i + 1];
    const b = d[i + 2];
    lum += (0.2126 * r + 0.7152 * gg + 0.0722 * b) / 255;
    const mx = Math.max(r, gg, b);
    const mn = Math.min(r, gg, b);
    const v = mx / 255;
    const s = mx ? (mx - mn) / mx : 0;
    if (s > 0.35 && v > 0.28) {
      sat += 1;
      const dd = mx - mn;
      let hh = mx === r ? ((gg - b) / dd) % 6 : mx === gg ? (b - r) / dd + 2 : (r - gg) / dd + 4;
      hh = (hh * 60 + 360) % 360;
      const bin = Math.floor(hh / 10) % 36;
      // Flat UI fills (buttons, badges, brand bars) count more than noisy photo pixels.
      const j = i + 4 < d.length ? i + 4 : i - 4;
      const flat = Math.abs(d[j] - r) + Math.abs(d[j + 1] - gg) + Math.abs(d[j + 2] - b) < 18;
      const weight = s * s * s * v * (flat ? 4 : 1);
      hist[bin] += weight;
      acc[bin][0] += r * weight;
      acc[bin][1] += gg * weight;
      acc[bin][2] += b * weight;
      acc[bin][3] += weight;
    }
  }
  return { n, lum: lum / n, sat: sat / n, hist, acc };
}

const SLOT_WEIGHT = { d1: 2, p1: 1.2, d2: 0.8, p2: 0.6 };

/** Reads brightness and brand colour from the screenshots. */
export function analyzeScreens(screens) {
  const scratch = document.createElement('canvas');
  const parts = Object.entries(screens)
    .filter(([, img]) => img)
    .map(([key, img]) => [analyzeOne(img, scratch), SLOT_WEIGHT[key] || 1]);

  if (!parts.length) return { lum: 0.1, sat: 0, accent: null, empty: true };

  let total = 0;
  let lum = 0;
  let sat = 0;
  const hist = new Float64Array(36);
  const acc = Array.from({ length: 36 }, () => [0, 0, 0, 0]);
  for (const [a, w] of parts) {
    total += w;
    lum += a.lum * w;
    sat += a.sat * w;
    for (let i = 0; i < 36; i += 1) {
      hist[i] += (a.hist[i] * w) / a.n;
      for (let j = 0; j < 4; j += 1) acc[i][j] += (a.acc[i][j] * w) / a.n;
    }
  }
  lum /= total;
  sat /= total;

  let best = -1;
  let bestBin = 0;
  for (let i = 0; i < 36; i += 1) {
    const v = hist[(i + 35) % 36] + hist[i] + hist[(i + 1) % 36];
    if (v > best) { best = v; bestBin = i; }
  }

  let accent = null;
  if (sat > 0.012) {
    let r = 0; let g = 0; let b = 0; let c = 0;
    for (const j of [(bestBin + 35) % 36, bestBin, (bestBin + 1) % 36]) {
      r += acc[j][0]; g += acc[j][1]; b += acc[j][2]; c += acc[j][3];
    }
    if (c) accent = rgbToHex(r / c, g / c, b / c);
  }
  return { lum, sat, accent, empty: false };
}

/**
 * colors: { theme: 'auto'|'dark'|'light', tint: 'auto'|'neutral'|'color', accent: '#hex' | null (null = auto) }
 */
export function resolvePalette(analysis, colors) {
  const mode = colors.theme === 'auto' ? (analysis.lum > 0.55 ? 'light' : 'dark') : colors.theme;
  const accent = colors.accent || analysis.accent;
  const tint = !!accent && (colors.tint === 'auto' ? analysis.sat > 0.22 : colors.tint === 'color');
  const dark = mode === 'dark';
  let h = 0; let s = 0; let l = 0.5;
  if (accent) [h, s, l] = rgbToHsl(...hexToRgb(accent));

  const glow = accent
    ? hsl(h, Math.max(s, 0.5), dark ? Math.min(Math.max(l, 0.45), 0.62) : Math.min(Math.max(l, 0.5), 0.65))
    : dark ? '#ffffff' : '#7d7d85';

  return {
    mode,
    dark,
    accent,
    tint,
    glow,
    ink: dark ? '255,255,255' : '0,0,0',
    top: dark ? (tint ? hsl(h, Math.min(s, 0.55), 0.13) : '#151517') : (tint ? hsl(h, Math.min(s, 0.6), 0.95) : '#f8f8f6'),
    bot: dark ? (tint ? hsl(h, Math.min(s, 0.5), 0.05) : '#09090a') : (tint ? hsl(h, Math.min(s, 0.45), 0.86) : '#e4e4e0'),
    tableTop: dark ? (accent ? hsl(h, Math.min(s, 0.3) * 0.8, 0.14) : '#222224') : (accent ? hsl(h, Math.min(s, 0.35) * 0.7, 0.84) : '#dedcd8'),
    tableBot: dark ? (accent ? hsl(h, Math.min(s, 0.25) * 0.6, 0.06) : '#0e0e0f') : (accent ? hsl(h, Math.min(s, 0.3) * 0.6, 0.74) : '#c9c6c1'),
  };
}

/* ------------------------------------------------------------- drawing */

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// Fill the box like CSS object-fit: cover, keeping the top of the screenshot.
function drawCover(g, img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.drawImage(img, x + (w - dw) / 2, y, dw, dh);
  g.restore();
}

function sampleDesktop() {
  const c = document.createElement('canvas');
  c.width = 1440; c.height = 900;
  const g = c.getContext('2d');
  g.fillStyle = '#0f1012'; g.fillRect(0, 0, 1440, 900);
  g.fillStyle = '#16171a'; g.fillRect(0, 0, 1440, 72);
  g.fillStyle = '#e8e8ea'; g.beginPath(); g.arc(260, 36, 13, 0, 7); g.fill();
  g.fillStyle = '#d6d6da'; g.fillRect(284, 28, 90, 16);
  g.fillStyle = '#232428'; roundRect(g, 440, 22, 520, 28, 14); g.fill();
  g.fillStyle = '#e8e8ea'; roundRect(g, 1080, 20, 100, 32, 16); g.fill();
  g.fillStyle = '#f2f2f3'; g.fillRect(260, 130, 520, 40);
  g.fillStyle = '#55565c'; g.fillRect(260, 186, 380, 14);
  for (let i = 0; i < 6; i += 1) {
    const x = 260 + (i % 3) * 310;
    const y = 240 + Math.floor(i / 3) * 300;
    g.fillStyle = '#17181b'; roundRect(g, x, y, 290, 280, 16); g.fill();
    g.fillStyle = ['#2a2b30', '#303136', '#26272b'][i % 3]; roundRect(g, x + 16, y + 16, 258, 150, 10); g.fill();
    g.fillStyle = '#d9d9dc'; g.fillRect(x + 16, y + 186, 150, 14);
    g.fillStyle = '#6a6b70'; g.fillRect(x + 16, y + 210, 100, 10);
    g.fillStyle = '#e8e8ea'; roundRect(g, x + 16, y + 232, 258, 32, 10); g.fill();
  }
  return c;
}

function samplePhone() {
  const c = document.createElement('canvas');
  c.width = 750; c.height = 1624;
  const g = c.getContext('2d');
  g.fillStyle = '#0f1012'; g.fillRect(0, 0, 750, 1624);
  g.fillStyle = '#f2f2f3'; g.fillRect(40, 80, 420, 44);
  g.fillStyle = '#55565c'; g.fillRect(40, 144, 300, 18);
  g.fillStyle = '#1c1d21'; roundRect(g, 40, 200, 670, 84, 42); g.fill();
  for (let i = 0; i < 5; i += 1) {
    const y = 330 + i * 230;
    g.fillStyle = '#17181b'; roundRect(g, 40, y, 670, 206, 22); g.fill();
    g.fillStyle = ['#2a2b30', '#303136'][i % 2]; roundRect(g, 60, y + 20, 166, 166, 16); g.fill();
    g.fillStyle = '#d9d9dc'; g.fillRect(250, y + 40, 260, 22);
    g.fillStyle = '#6a6b70'; g.fillRect(250, y + 78, 200, 16);
    g.fillStyle = '#e8e8ea'; g.fillRect(250, y + 140, 120, 26);
  }
  g.fillStyle = '#16171a'; g.fillRect(0, 1480, 750, 144);
  return c;
}

function desktopTexture(img, url, palette) {
  const TW = 2400;
  const bar = Math.round(TW * 0.034);
  const CH = Math.round(TW * 0.625);
  const TH = bar + CH;
  const c = document.createElement('canvas');
  c.width = TW; c.height = TH;
  const g = c.getContext('2d');
  const R = TW * 0.016;
  const dark = palette.dark;

  g.save();
  roundRect(g, 0, 0, TW, TH, R); g.clip();
  g.fillStyle = dark ? '#151518' : '#ececee'; g.fillRect(0, 0, TW, bar);
  g.fillStyle = dark ? '#3a3a40' : '#c6c6cc';
  for (let i = 0; i < 3; i += 1) { g.beginPath(); g.arc(bar * 0.55 + i * bar * 0.42, bar / 2, bar * 0.15, 0, 7); g.fill(); }
  const pillW = TW * 0.22;
  const pillX = bar * 1.9;
  g.fillStyle = dark ? '#0c0c0e' : '#ffffff'; roundRect(g, pillX, bar * 0.2, pillW, bar * 0.6, bar * 0.18); g.fill();
  g.fillStyle = dark ? '#8b8b93' : '#6b6b72';
  g.font = `500 ${Math.round(bar * 0.34)}px Inter,system-ui,sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(url || '', pillX + pillW / 2, bar / 2 + 1);
  g.fillStyle = dark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.08)'; g.fillRect(0, bar - 2, TW, 2);
  drawCover(g, img, 0, bar, TW, CH);
  const shine = g.createLinearGradient(0, 0, TW * 0.45, TH * 0.55);
  shine.addColorStop(0, 'rgba(255,255,255,.08)'); shine.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = shine; g.fillRect(0, 0, TW, TH);
  g.restore();
  g.strokeStyle = dark ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.14)'; g.lineWidth = 3;
  roundRect(g, 1.5, 1.5, TW - 3, TH - 3, R); g.stroke();
  return c;
}

function phoneTexture(img) {
  const PW = 640;
  const PH = 1386;
  const c = document.createElement('canvas');
  c.width = PW; c.height = PH;
  const g = c.getContext('2d');
  const R = PW * 0.165;
  const pad = PW * 0.036;
  g.fillStyle = '#1a1a1d'; roundRect(g, 0, 0, PW, PH, R); g.fill();
  g.strokeStyle = '#3d3d44'; g.lineWidth = 5; roundRect(g, 3, 3, PW - 6, PH - 6, R - 3); g.stroke();

  const sx = pad; const sy = pad; const sw = PW - 2 * pad; const sh = PH - 2 * pad;
  g.save();
  roundRect(g, sx, sy, sw, sh, R - pad); g.clip();
  g.fillStyle = '#000'; g.fillRect(sx, sy, sw, sh);
  const sb = sw * 0.115;
  drawCover(g, img, sx, sy + sb, sw, sh - sb);

  // Status bar takes the colour of the screenshot's top row.
  let col = '#111';
  let lum = 0;
  try {
    const t = document.createElement('canvas'); t.width = 1; t.height = 1;
    const tg = t.getContext('2d');
    tg.drawImage(img, img.width / 2, 2, 1, 1, 0, 0, 1, 1);
    const d = tg.getImageData(0, 0, 1, 1).data;
    col = `rgb(${d[0]},${d[1]},${d[2]})`;
    lum = d[0] * 0.3 + d[1] * 0.59 + d[2] * 0.11;
  } catch { /* keep defaults */ }
  g.fillStyle = col; g.fillRect(sx, sy, sw, sb);
  g.fillStyle = lum > 140 ? '#111' : '#fff';
  g.font = `600 ${Math.round(sb * 0.36)}px Inter,system-ui,sans-serif`;
  g.textBaseline = 'middle';
  g.fillText('9:41', sx + sw * 0.1, sy + sb * 0.58);
  g.textAlign = 'right'; g.fillText('5G', sx + sw * 0.8, sy + sb * 0.58);
  g.strokeStyle = g.fillStyle; g.lineWidth = 2;
  roundRect(g, sx + sw * 0.83, sy + sb * 0.44, sw * 0.07, sb * 0.28, 4); g.stroke();
  g.fillRect(sx + sw * 0.835, sy + sb * 0.49, sw * 0.05, sb * 0.18);
  g.fillStyle = '#000'; roundRect(g, sx + sw / 2 - sw * 0.15, sy + sb * 0.18, sw * 0.3, sb * 0.62, sb * 0.31); g.fill();
  const glass = g.createLinearGradient(0, 0, PW * 0.5, PH * 0.4);
  glass.addColorStop(0, 'rgba(255,255,255,.10)'); glass.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glass; g.fillRect(sx, sy, sw, sh);
  g.restore();
  return c;
}

function shadowTexture(aspect) {
  const w = 512;
  const h = Math.round(512 * aspect);
  const c = document.createElement('canvas');
  c.width = w + 200; c.height = h + 200;
  const g = c.getContext('2d');
  g.filter = 'blur(46px)';
  g.fillStyle = 'rgba(0,0,0,.85)';
  roundRect(g, 100, 110, w, h, 40); g.fill();
  return c;
}

function makeGrain() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const d = g.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = Math.random() * 255;
    d.data[i] = v; d.data[i + 1] = v; d.data[i + 2] = v; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}

function gradientColorAt(top, bot, t) {
  const c = document.createElement('canvas');
  c.width = 1; c.height = 100;
  const g = c.getContext('2d', { willReadFrequently: true });
  const l = g.createLinearGradient(0, 0, 0, 100);
  l.addColorStop(0, top); l.addColorStop(1, bot);
  g.fillStyle = l; g.fillRect(0, 0, 1, 100);
  const d = g.getImageData(0, Math.min(99, Math.round(t * 100)), 1, 1).data;
  return rgbToHex(d[0], d[1], d[2]);
}

function drawBackground(g, W, look, P) {
  const s = W / BASE_W;
  const dark = P.dark;
  const ink = P.ink;
  const glowA = dark ? 1 : 0.75;
  g.save();
  g.scale(s, s);
  const linear = () => {
    const l = g.createLinearGradient(0, 0, 0, BASE_H);
    l.addColorStop(0, P.top); l.addColorStop(1, P.bot);
    g.fillStyle = l; g.fillRect(0, 0, BASE_W, BASE_H);
  };
  const radial = (x, y, r, col) => {
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, col); q.addColorStop(1, withAlpha(col, 0));
    g.fillStyle = q; g.fillRect(0, 0, BASE_W, BASE_H);
  };

  linear();
  if (look === 'grid') {
    radial(480, 200, 700, withAlpha(P.glow, (P.accent ? 0.14 : 0.07) * glowA));
    radial(1360, 900, 560, withAlpha(P.glow, (P.accent ? 0.08 : 0.035) * glowA));
    const horizon = 420;
    const vanishX = 800;
    g.lineWidth = 1;
    for (let i = 0; i < 26; i += 1) {
      const t = i / 25;
      const y = horizon + Math.pow(t, 1.9) * (BASE_H - horizon + 260);
      const a = Math.min(1, t * 4) * 0.09 * (1 - t * 0.5) * (dark ? 1 : 0.9);
      g.strokeStyle = `rgba(${ink},${a})`;
      g.beginPath(); g.moveTo(0, y); g.lineTo(BASE_W, y); g.stroke();
    }
    for (let i = -30; i <= 30; i += 1) {
      const xb = vanishX + i * 130;
      g.strokeStyle = `rgba(${ink},${0.07 * (dark ? 1 : 0.9)})`;
      g.beginPath(); g.moveTo(vanishX + (xb - vanishX) * 0.08, horizon); g.lineTo(xb, BASE_H + 200); g.stroke();
    }
    const fadeColor = gradientColorAt(P.top, P.bot, horizon / BASE_H);
    const fade = g.createLinearGradient(0, horizon, 0, horizon + 140);
    fade.addColorStop(0, withAlpha(fadeColor, 1)); fade.addColorStop(1, withAlpha(fadeColor, 0));
    g.fillStyle = fade; g.fillRect(0, horizon - 2, BASE_W, 142);
  } else if (look === 'glow') {
    radial(1080, 520, 760, withAlpha(P.glow, (P.accent ? 0.34 : 0.12) * glowA));
    radial(500, 420, 600, withAlpha(P.glow, (P.accent ? 0.1 : 0.04) * glowA));
    radial(240, 100, 900, `rgba(255,255,255,${dark ? 0.04 : 0.5})`);
    for (let y = 0; y < BASE_H; y += 26) {
      for (let x = 0; x < BASE_W; x += 26) {
        const dist = Math.hypot((x - 960) / 800, (y - 550) / 520);
        const a = Math.max(0, (dark ? 0.1 : 0.09) * (1 - dist / 1.2));
        if (a > 0.004) { g.fillStyle = `rgba(${ink},${a})`; g.fillRect(x, y, 1.6, 1.6); }
      }
    }
    g.strokeStyle = `rgba(${ink},${dark ? 0.06 : 0.07})`; g.lineWidth = 1;
    g.beginPath(); g.arc(1170, 530, 410, 0, 7); g.stroke();
    g.beginPath(); g.arc(1170, 530, 590, 0, 7); g.stroke();
  } else {
    radial(680, 340, 900, withAlpha(P.glow, (P.accent ? 0.18 : 0.06) * glowA));
    radial(1280, 200, 700, dark ? 'rgba(255,240,220,.05)' : 'rgba(255,255,255,.6)');
    const top = 600;
    const t = g.createLinearGradient(0, top, 0, BASE_H);
    t.addColorStop(0, P.tableTop); t.addColorStop(1, P.tableBot);
    g.fillStyle = t; g.fillRect(0, top, BASE_W, BASE_H - top);
    const spot = g.createRadialGradient(720, top + 20, 0, 720, top + 20, 760);
    spot.addColorStop(0, dark ? 'rgba(255,236,214,.12)' : 'rgba(255,255,255,.55)');
    spot.addColorStop(1, dark ? 'rgba(255,236,214,0)' : 'rgba(255,255,255,0)');
    g.fillStyle = spot; g.fillRect(0, top, BASE_W, BASE_H - top);
    g.fillStyle = dark ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.8)';
    g.fillRect(0, top, BASE_W, 1.5);
  }
  g.restore();
}

function wrapLines(g, text, maxWidth) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > maxWidth && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

function drawText(g, W, text, P) {
  const name = text.name?.trim() || '';
  const description = text.description?.trim() || '';
  if (!name && !description) return;
  const font = FONTS.find((f) => f.family === text.font) || FONTS[0];
  const serif = font.serif;
  const family = `"${font.family}",${serif ? 'Georgia,serif' : 'Inter,system-ui,sans-serif'}`;
  const s = W / BASE_W;
  g.save();
  g.scale(s, s);
  g.textBaseline = 'alphabetic';
  g.font = '400 21px Inter,system-ui,sans-serif';
  const lines = wrapLines(g, description, 640);
  const size = serif ? 66 : 58;
  const blockH = size + (lines.length ? 14 + lines.length * 30 : 0);
  const y = text.position === 'bottom' ? BASE_H - 76 - blockH + size * 0.8 : 84 + size * 0.8;

  g.fillStyle = P.dark ? '#f4f4f5' : '#121214';
  g.font = `${fontWeightFor(font.family, text.weight)} ${size}px ${family}`;
  if ('letterSpacing' in g) g.letterSpacing = serif ? '0px' : '-1.5px';
  g.fillText(name, 72, y);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.fillStyle = P.dark ? 'rgba(244,244,245,.62)' : 'rgba(18,18,20,.62)';
  g.font = '400 21px Inter,system-ui,sans-serif';
  lines.forEach((line, i) => g.fillText(line, 74, y + size * 0.2 + 30 + i * 30));
  g.restore();
}

/* -------------------------------------------------------------- renderer */

// Rounded rectangle shape centred on the origin (unit space).
function roundedRectShape(w, h, r) {
  const x = -w / 2;
  const y = -h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

// Distance between the screen and the front of the metal body (device widths).
const SCREEN_GAP = 0.008;

// Device body sizes, in units of the device width.
const BODY = {
  phone: { radius: 0.165, depth: 0.06, bevel: 0.014 },
  desk: { radius: 0.016, depth: 0.012, bevel: 0.004 },
};

// Where the devices should sit in the frame (fractions of width/height).
function fitArea(text) {
  if (!text) return { x: 0.05, y: 0.07, w: 0.9, h: 0.86 };
  if (text.position === 'bottom') return { x: 0.05, y: 0.05, w: 0.9, h: 0.6 };
  return { x: 0.05, y: 0.33, w: 0.9, h: 0.62 };
}

/**
 * One WebGL context for the whole studio. `render` draws a full cover on any
 * 2D canvas (preview, thumbnails, export).
 */
export function createShowcaseRenderer() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;

  const scene = new THREE.Scene();
  // Studio-style environment: gives metal edges and glass real reflections.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1.6, 1, 30000);
  const outer = new THREE.Group();
  const inner = new THREE.Group();
  outer.add(inner);
  scene.add(outer);
  const grain = makeGrain();
  const samples = { d1: sampleDesktop(), p1: samplePhone() };
  let meshes = {};
  let builtKey = null;

  const toTexture = (canvas) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  };

  const disposeMeshes = () => {
    for (const key of Object.keys(meshes)) {
      inner.remove(meshes[key].group);
      meshes[key].group.traverse((o) => {
        if (o.material) {
          o.material.map?.dispose();
          o.material.dispose();
          o.geometry.dispose();
        }
      });
    }
    meshes = {};
  };

  const bodyMaterial = (palette, kind) =>
    new THREE.MeshStandardMaterial({
      color: palette.dark ? (kind === 'phone' ? 0x3b3c42 : 0x26262b) : kind === 'phone' ? 0xd5d7dc : 0xe3e4e8,
      metalness: kind === 'phone' ? 0.9 : 0.55,
      roughness: kind === 'phone' ? 0.3 : 0.45,
      envMapIntensity: palette.dark ? 0.9 : 1.1,
    });

  // Rounded metal body behind the screen, so the device has real thickness.
  const makeBody = (kind, aspect, palette) => {
    const spec = BODY[kind];
    const b = spec.bevel;
    const geometry = new THREE.ExtrudeGeometry(roundedRectShape(1 - 2 * b, aspect - 2 * b, spec.radius - b), {
      depth: spec.depth,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 5,
      curveSegments: 28,
    });
    // Keep a clear gap behind the screen plane so they never z-fight.
    geometry.translate(0, 0, -spec.depth - b - SCREEN_GAP);
    const body = new THREE.Mesh(geometry, bodyMaterial(palette, kind));
    const parts = [body];

    if (kind === 'phone') {
      // Side buttons: power on the right, volume on the left.
      const material = bodyMaterial(palette, kind);
      const button = (x, y, h) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.012, h, spec.depth * 0.55), material);
        mesh.position.set(x, y, -spec.depth / 2 - b - SCREEN_GAP);
        return mesh;
      };
      parts.push(button(0.5 + 0.003, aspect * 0.17, aspect * 0.1));
      parts.push(button(-0.5 - 0.003, aspect * 0.22, aspect * 0.06));
      parts.push(button(-0.5 - 0.003, aspect * 0.13, aspect * 0.06));
    }
    return parts;
  };

  const build = (screens, url, palette, version) => {
    const key = `${version}|${url}|${palette.mode}`;
    if (key === builtKey) return;
    builtKey = key;
    disposeMeshes();
    const useSamples = !screens.d1 && !screens.p1;
    for (const slot of SLOTS) {
      const img = screens[slot.key] || (useSamples ? samples[slot.key] : null);
      if (!img) continue;
      const canvas = slot.kind === 'desk' ? desktopTexture(img, url, palette) : phoneTexture(img);
      const aspect = canvas.height / canvas.width;
      const spec = BODY[slot.kind];
      const group = new THREE.Group();

      const sc = shadowTexture(aspect);
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(sc.width / 512, sc.height / 512),
        new THREE.MeshBasicMaterial({
          map: toTexture(sc),
          transparent: true,
          depthWrite: false,
          opacity: palette.dark ? 0.75 : 0.32,
          toneMapped: false,
        }),
      );
      shadow.position.set(0, -0.06, -spec.depth - 2 * spec.bevel - SCREEN_GAP - 0.03);
      shadow.renderOrder = 0;
      group.add(shadow);

      for (const part of makeBody(slot.kind, aspect, palette)) group.add(part);

      // Screen: drawn exactly as captured (no lighting), so colours stay true.
      // The glass highlight is already painted into the texture.
      const front = new THREE.Mesh(
        new THREE.PlaneGeometry(1, aspect),
        new THREE.MeshBasicMaterial({ map: toTexture(canvas), transparent: true, toneMapped: false }),
      );
      front.position.z = 0.0015;
      front.renderOrder = 2;
      group.add(front);
      group.userData = { kind: slot.kind, aspect };
      inner.add(group);
      meshes[slot.key] = { group, front };
    }
  };

  const place = (look, cam) => {
    const L = LOOKS[look];
    for (const key of Object.keys(meshes)) {
      const slot = L.slots[key];
      const { group, front } = meshes[key];
      const w = slot.w * (group.userData.kind === 'phone' ? cam.phone : cam.desk);
      group.scale.set(w, w, w);
      group.position.set(slot.x, slot.y, slot.z);
      group.rotation.set(0, THREE.MathUtils.degToRad(slot.ry || 0), 0);
      front.material.opacity = slot.op || 1;
    }
    inner.position.set(0, 0, 0);
    outer.scale.setScalar(1);
    outer.rotation.set(
      THREE.MathUtils.degToRad(cam.rx),
      THREE.MathUtils.degToRad(cam.ry),
      THREE.MathUtils.degToRad(cam.rz),
      'XYZ',
    );
    camera.fov = (2 * Math.atan(500 / cam.lens) * 180) / Math.PI;
    // A tight near/far range keeps depth precise (a wide one causes stripes).
    camera.near = cam.lens * 0.3;
    camera.far = cam.lens * 3;
    camera.position.set(0, 0, cam.lens);
    camera.lookAt(0, 0, 0);
    scene.updateMatrixWorld(true);
  };

  // Frames the devices: measures where their corners land on screen and
  // crops the camera view (setViewOffset) so they fill the target area.
  // Zoom and Move sliders then nudge that framing.
  const frame = (W, H, cam, text) => {
    camera.clearViewOffset();
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const v = new THREE.Vector3();
    for (const key of Object.keys(meshes)) {
      const { group } = meshes[key];
      const a = group.userData.aspect / 2;
      for (const [x, y] of [[-0.5, -a], [0.5, -a], [-0.5, a], [0.5, a]]) {
        v.set(x, y, 0);
        group.localToWorld(v);
        v.project(camera);
        const px = ((v.x + 1) / 2) * W;
        const py = ((1 - v.y) / 2) * H;
        minX = Math.min(minX, px);
        maxX = Math.max(maxX, px);
        minY = Math.min(minY, py);
        maxY = Math.max(maxY, py);
      }
    }
    if (!Number.isFinite(minX)) return;
    const area = fitArea(text);
    const tw = area.w * W;
    const th = area.h * H;
    const k = Math.min(tw / (maxX - minX), th / (maxY - minY)) * cam.zoom;
    const cropW = W / k;
    const cropH = H / k;
    const s = W / BASE_W;
    const cx = (minX + maxX) / 2 - (cam.sx * s) / k;
    const cy = (minY + maxY) / 2 + (cam.sy * s) / k;
    const targetX = (area.x + area.w / 2) * W;
    const targetY = (area.y + area.h / 2) * H;
    camera.setViewOffset(W, H, cx - targetX / k, cy - targetY / k, cropW, cropH);
    camera.updateProjectionMatrix();
    return k;
  };

  const contactShadows = (g, W, H, P, k) => {
    g.save();
    for (const key of Object.keys(meshes)) {
      const { group } = meshes[key];
      const v = new THREE.Vector3(0, -group.userData.aspect / 2, 0);
      group.localToWorld(v);
      v.project(camera);
      const x = ((v.x + 1) / 2) * W;
      const y = ((1 - v.y) / 2) * H;
      const w = group.scale.x * (W / BASE_W) * k * 1.1;
      const q = g.createRadialGradient(x, y, 0, x, y, w / 2);
      q.addColorStop(0, `rgba(0,0,0,${P.dark ? 0.6 : 0.32})`);
      q.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = q;
      g.setTransform(1, 0, 0, 0.12, 0, y * (1 - 0.12));
      g.fillRect(x - w / 2, y - w / 2, w, w);
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    g.restore();
  };

  /**
   * opts: { screens, screensVersion, url, palette, look, cam, text|null }
   */
  const render = (target, W, H, opts) => {
    const { screens, screensVersion, url, palette, look, cam } = opts;
    const text = opts.text;
    const hasText = text && (text.name?.trim() || text.description?.trim());
    build(screens, url, palette, screensVersion);
    const g = target.getContext('2d');
    g.clearRect(0, 0, W, H);
    drawBackground(g, W, look, palette);
    place(look, cam);
    const k = frame(W, H, cam, hasText ? text : null) || 1;
    renderer.setSize(W, H, false);
    if (look === 'table') contactShadows(g, W, H, palette, k);
    renderer.render(scene, camera);
    g.drawImage(renderer.domElement, 0, 0, W, H);
    g.save();
    g.globalAlpha = palette.dark ? 0.05 : 0.035;
    g.globalCompositeOperation = 'overlay';
    g.fillStyle = g.createPattern(grain, 'repeat');
    g.fillRect(0, 0, W, H);
    g.restore();
    if (hasText) drawText(g, W, text, palette);
  };

  const dispose = () => {
    disposeMeshes();
    environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss?.();
  };

  return { render, dispose, invalidate: () => { builtKey = null; } };
}

/** True when this browser can run the 3D renderer. */
export function canUseWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
