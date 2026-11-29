// Drawing library executed INSIDE headless Chromium (browser context) to procedurally generate every texture / UI sprite / icon.
// Each generator is `D.name(ctx, w, h, args)`; helpers are plain functions. Colours are shared with lib/rr_core.js (palette).

const PAL = {
  bg0: '#04070D', bg1: '#08111F', panel: '#0B1A2E', panel2: '#10253F', line: '#17314F',
  accent: '#19E3FF', accent2: '#7C5CFF', good: '#3DFFB8', warn: '#FFC247', bad: '#FF4D6D', info: '#5AA9FF',
  violet: '#A78BFA', pink: '#FF5CCB', text: '#E8F4FF', muted: '#8AA3BF', dim: '#4F657F',
};
const THEME = { router: '#3B82F6', switch: '#14B8A6', hub: '#F59E0B', pc: '#94A3B8', isp: '#A78BFA', server: '#64748B' };

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function lg(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function rg(ctx, x, y, r0, r1, stops) { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function hex(c, a) { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function shade(c, f) { const n = parseInt(c.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = Math.max(0, Math.min(255, r * f)); g = Math.max(0, Math.min(255, g * f)); b = Math.max(0, Math.min(255, b * f)); return `rgb(${r | 0},${g | 0},${b | 0})`; }
function noise(ctx, w, h, amt, seed) { const R = rng(seed || 7); const id = ctx.getImageData(0, 0, w, h); const d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (R() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; } ctx.putImageData(id, 0, 0); }
function txt(ctx, s, x, y, font, color, align, spacing) { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle'; if (spacing && 'letterSpacing' in ctx) ctx.letterSpacing = spacing + 'px'; ctx.fillText(s, x, y); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; }
function led(ctx, x, y, r, c) { ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = r * 3; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.35, 0, 7); ctx.fill(); }
function rj45(ctx, x, y, w, h, active) {
  ctx.fillStyle = '#05080f'; rr(ctx, x, y, w, h, 2); ctx.fill();
  ctx.strokeStyle = active ? '#3a4a6b' : '#1c2740'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = active ? '#caa24a' : '#4b3f22'; for (let i = 0; i < 6; i++) ctx.fillRect(x + 3 + i * ((w - 6) / 6), y + h - 6, 1.6, 4);
  ctx.fillStyle = '#0d1424'; ctx.fillRect(x + w * 0.3, y + 1.5, w * 0.4, 3);
}

// ---------------------------------------------------------------- UI textures (HOLO style, drawn at 1.5x) ----
const D = {};
/** Closed path with independently cut corners: cTL, cTR, cBR, cBL (0 = square). */
function cut(ctx, x, y, w, h, tl, tr, br, bl) {
  ctx.beginPath(); ctx.moveTo(x + tl, y); ctx.lineTo(x + w - tr, y); ctx.lineTo(x + w, y + tr); ctx.lineTo(x + w, y + h - br);
  ctx.lineTo(x + w - br, y + h); ctx.lineTo(x + bl, y + h); ctx.lineTo(x, y + h - bl); ctx.lineTo(x, y + tl); ctx.closePath();
}
/** Stroke only the diagonal cuts (brighter than the straight edges). */
function diagonals(ctx, x, y, w, h, tl, tr, br, bl) {
  ctx.beginPath();
  if (tl) { ctx.moveTo(x, y + tl); ctx.lineTo(x + tl, y); }
  if (tr) { ctx.moveTo(x + w - tr, y); ctx.lineTo(x + w, y + tr); }
  if (br) { ctx.moveTo(x + w, y + h - br); ctx.lineTo(x + w - br, y + h); }
  if (bl) { ctx.moveTo(x + bl, y + h); ctx.lineTo(x, y + h - bl); }
  ctx.stroke();
}
D.panel = (ctx, w, h) => {
  const m = 7, c = 24, t = 6;
  cut(ctx, m, m, w - 2 * m, h - 2 * m, c, t, c, t);
  ctx.fillStyle = lg(ctx, 0, 0, 0, h, [[0, 'rgba(8,24,43,0.84)'], [1, 'rgba(3,10,20,0.92)']]); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = rg(ctx, w * 0.1, 0, 0, w * 0.95, [[0, 'rgba(25,227,255,0.11)'], [1, 'rgba(25,227,255,0)']]); ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(120,225,255,0.035)'; for (let y = m; y < h - m; y += 6) ctx.fillRect(0, y, w, 1.5);
  ctx.restore();
  ctx.save(); ctx.shadowColor = 'rgba(25,227,255,0.6)'; ctx.shadowBlur = 9;
  cut(ctx, m, m, w - 2 * m, h - 2 * m, c, t, c, t); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(25,227,255,0.42)'; ctx.stroke();
  ctx.lineWidth = 3.2; ctx.strokeStyle = '#19E3FF'; diagonals(ctx, m, m, w - 2 * m, h - 2 * m, c, 0, c, 0);
  ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(m + c, m); ctx.lineTo(m + c + 13, m); ctx.moveTo(m, m + c); ctx.lineTo(m, m + c + 13);
  ctx.moveTo(w - m - c, h - m); ctx.lineTo(w - m - c - 13, h - m); ctx.moveTo(w - m, h - m - c); ctx.lineTo(w - m, h - m - c - 13); ctx.stroke();
  ctx.restore();
};
D.panelFlat = (ctx, w, h) => {
  const m = 3, c = 11;
  cut(ctx, m, m, w - 2 * m, h - 2 * m, c, 0, c, 0); ctx.fillStyle = 'rgba(3,10,20,0.78)'; ctx.fill();
  ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(120,215,255,0.26)'; ctx.stroke();
  ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(25,227,255,0.8)'; diagonals(ctx, m, m, w - 2 * m, h - 2 * m, c, 0, c, 0);
};
D.btnFill = (ctx, w, h) => { const m = 3, c = 13; cut(ctx, m, m, w - 2 * m, h - 2 * m, c, 0, c, 0); ctx.fillStyle = lg(ctx, 0, 0, 0, h, [[0, '#ffffff'], [1, '#dbe9f4']]); ctx.fill(); };
D.btnEdge = (ctx, w, h) => {
  const m = 4, c = 13; ctx.save(); ctx.shadowColor = 'rgba(255,255,255,0.75)'; ctx.shadowBlur = 7;
  cut(ctx, m, m, w - 2 * m, h - 2 * m, c, 0, c, 0); ctx.lineWidth = 2.2; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.lineWidth = 3.4; diagonals(ctx, m, m, w - 2 * m, h - 2 * m, c, 0, c, 0); ctx.restore();
};
D.tagFill = (ctx, w, h) => { const m = 2, c = 9; cut(ctx, m, m, w - 2 * m, h - 2 * m, c, 0, c, 0); ctx.fillStyle = '#fff'; ctx.fill(); };
D.tagEdge = (ctx, w, h) => { const m = 3, c = 9; ctx.save(); ctx.shadowColor = 'rgba(255,255,255,0.6)'; ctx.shadowBlur = 5; cut(ctx, m, m, w - 2 * m, h - 2 * m, c, 0, c, 0); ctx.lineWidth = 1.8; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore(); };
D.glow = (ctx, w, h) => { ctx.fillStyle = rg(ctx, w / 2, h / 2, 0, w / 2, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(0, 0, w, h); };
D.dot = (ctx, w, h) => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - 1, 0, 7); ctx.fill(); };
D.ring = (ctx, w, h) => { ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - 5, 0, 7); ctx.stroke(); };
D.solid = (ctx, w, h) => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); };
D.vignette = (ctx, w, h) => { ctx.fillStyle = rg(ctx, w / 2, h / 2, h * 0.34, h * 1.0, [[0, 'rgba(2,5,10,0)'], [1, 'rgba(2,5,10,0.86)']]); ctx.fillRect(0, 0, w, h); };
D.gradV = (ctx, w, h) => { ctx.fillStyle = lg(ctx, 0, 0, 0, h, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,1)']]); ctx.fillRect(0, 0, w, h); };
D.gradVd = (ctx, w, h) => { ctx.fillStyle = lg(ctx, 0, 0, 0, h, [[0, 'rgba(255,255,255,1)'], [0.6, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(0, 0, w, h); };
D.gradH = (ctx, w, h) => { ctx.fillStyle = lg(ctx, 0, 0, w, 0, [[0, 'rgba(255,255,255,1)'], [0.55, 'rgba(255,255,255,0.7)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(0, 0, w, h); };
D.scan = (ctx, w, h) => { // horizontal sweep line: bright core, soft halo, faded ends
  const g1 = lg(ctx, 0, 0, 0, h, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]); ctx.fillStyle = g1; ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = lg(ctx, 0, 0, w, 0, [[0, 'rgba(0,0,0,0)'], [0.18, 'rgba(0,0,0,1)'], [0.82, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over';
};
D.logo = (ctx, w, h) => { // mark: chamfered tile + rack bars + route arrow
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  cut(ctx, 6, 6, w - 12, h - 12, 26, 0, 26, 0); ctx.fillStyle = lg(ctx, 0, 0, w, h, [[0, '#19E3FF'], [1, '#7C5CFF']]); ctx.fill();
  ctx.strokeStyle = 'rgba(3,10,22,0.92)'; ctx.lineWidth = w * 0.065; const u = w / 64;
  ctx.beginPath(); ctx.moveTo(18 * u, 22 * u); ctx.lineTo(46 * u, 22 * u); ctx.moveTo(18 * u, 32 * u); ctx.lineTo(46 * u, 32 * u); ctx.moveTo(18 * u, 42 * u); ctx.lineTo(34 * u, 42 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(40 * u, 42 * u); ctx.lineTo(49 * u, 42 * u); ctx.lineTo(45 * u, 38 * u); ctx.moveTo(49 * u, 42 * u); ctx.lineTo(45 * u, 46 * u); ctx.stroke();
};

/** App icon / favicon: dark tile with a soft neon glow and the logo mark centred (safe zone for maskable icons). */
D.appIcon = (ctx, w, h) => {
  ctx.fillStyle = '#05101C'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = rg(ctx, w / 2, h / 2, 0, w * 0.62, [[0, 'rgba(25,227,255,0.30)'], [0.55, 'rgba(124,92,255,0.12)'], [1, 'rgba(5,16,28,0)']]); ctx.fillRect(0, 0, w, h);
  const s = w * 0.6, o = (w - s) / 2; ctx.save(); ctx.translate(o, o); D.logo(ctx, s, s); ctx.restore();
};

/** Draw a generator at 1.5x and downscale into the target canvas (used for the 1x texture variants). */
async function __draw(fn, ctx, w, h, args) {
  if (!args || !args.__down) return D[fn](ctx, w, h, args);
  const k = args.__down, big = document.createElement('canvas'); big.width = Math.round(w * k); big.height = Math.round(h * k);
  D[fn](big.getContext('2d'), big.width, big.height, args); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(big, 0, 0, w, h);
}

// ---------------------------------------------------------------- icons (white strokes, 24-unit grid) ----
const ICONS = {
  router: ['M4 14h16a1.5 1.5 0 0 1 1.5 1.5v2A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.500-1.500v-2A1.5 1.5 0 0 1 4 14z', 'M7 14V8M17 14V8', 'M5 8a2 2 0 1 0 4 0M15 8a2 2 0 1 0 4 0', 'M7 16.500h.01M11 16.500h.01'],
  switch: ['M3 7h18a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z', 'M6 11v3M10 11v3M14 11v3M18 11v3', 'M6 10h.01M10 10h.01M14 10h.01M18 10h.01'],
  hub: ['M12 12m-2.500 0a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0', 'M12 9.500V5M12 14.500V19M9.500 12H5M14.500 12H19', 'M12 3.500m-1.500 0a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0-3 0M12 20.500m-1.500 0a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0-3 0M3.500 12m-1.500 0a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0-3 0M20.500 12m-1.500 0a1.500 1.500 0 1 0 3 0a1.500 1.500 0 1 0-3 0'],
  pc: ['M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M12 16v4M8 20h8'],
  server: ['M4 3.500h16a1 1 0 0 1 1 1V10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4.500a1 1 0 0 1 1-1z', 'M4 13h16a1 1 0 0 1 1 1v5.500a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V14a1 1 0 0 1 1-1z', 'M7 7.200h.01M7 16.800h.01'],
  isp: ['M7 19a4.500 4.500 0 0 1-.5-9 6 6 0 0 1 11.300 1.500A3.800 3.800 0 0 1 17.500 19z'],
  plug: ['M9 3v5M15 3v5', 'M6 8h12v3a6 6 0 0 1-12 0z', 'M12 17v4'],
  trash: ['M4 7h16', 'M9 7V4.500h6V7', 'M6 7l1 13h10l1-13', 'M10 11v6M14 11v6'],
  cursor: ['M5 3l13 7-5.500 1.800L10.500 18z'],
  play: ['M7 4.500l12 7.500-12 7.500z'],
  check: ['M4 12.500l5 5L20 6.500'],
  cross: ['M6 6l12 12M18 6L6 18'],
  warn: ['M12 3.500L2.500 20h19z', 'M12 10v4.500', 'M12 17.500h.01'],
  info: ['M12 12m-9.500 0a9.500 9.500 0 1 0 19 0a9.500 9.500 0 1 0-19 0', 'M12 11v6', 'M12 7.500h.01'],
  help: ['M12 12m-9.500 0a9.500 9.500 0 1 0 19 0a9.500 9.500 0 1 0-19 0', 'M9.200 9.300a3 3 0 0 1 5.600 1c0 2-3 2.500-3 4.200', 'M12 17.500h.01'],
  coin: ['M12 12m-9.500 0a9.500 9.500 0 1 0 19 0a9.500 9.500 0 1 0-19 0', 'M14.800 9.200c-.5-1.100-1.600-1.700-2.900-1.700-1.600 0-2.800.9-2.800 2.100 0 3 5.800 1.400 5.800 4.500 0 1.200-1.300 2.100-3 2.100-1.400 0-2.600-.7-3-1.800', 'M12 6v1.500M12 16.500V18'],
  star: ['M12 3l2.700 5.700 6.200.8-4.600 4.300 1.200 6.200L12 17l-5.500 3 1.200-6.200L3.100 9.500l6.200-.8z'],
  lock: ['M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z', 'M8 11V7.500a4 4 0 0 1 8 0V11'],
  left: ['M15 5l-7 7 7 7'], right: ['M9 5l7 7-7 7'], up: ['M5 15l7-7 7 7'], down: ['M5 9l7 7 7-7'],
  plus: ['M12 5v14M5 12h14'], minus: ['M5 12h14'],
  book: ['M3 5.500c3-1.200 6-1.200 9 .8v13c-3-2-6-2-9-.8z', 'M21 5.500c-3-1.200-6-1.200-9 .8v13c3-2 6-2 9-.8z'],
  home: ['M3 11l9-7.500 9 7.500', 'M5.500 9.500V20h13V9.500', 'M10 20v-5.500h4V20'],
  pause: ['M7 4.500v15M17 4.500v15'],
  shield: ['M12 3l8 3v6c0 4.800-3.400 8-8 9-4.600-1-8-4.200-8-9V6z', 'M8.500 12l2.500 2.500 4.500-5'],
  vlan: ['M12 3.500l9 5-9 5-9-5z', 'M3 12.500l9 5 9-5', 'M3 16.500l9 5 9-5'],
  subnet: ['M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'],
  clock: ['M12 12m-9.500 0a9.500 9.500 0 1 0 19 0a9.500 9.500 0 1 0-19 0', 'M12 6.500V12l3.500 2'],
  bolt: ['M13 2.500L4.500 14H11l-1 7.500L19.500 10H13z'],
  terminal: ['M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M6.500 9.500l3 2.500-3 2.500', 'M12 15h5'],
  search: ['M10.500 10.500m-6.500 0a6.500 6.500 0 1 0 13 0a6.500 6.500 0 1 0-13 0', 'M15.500 15.500L21 21'],
  pulse: ['M2 12h4.500l3-8 5 16 3-8H22'],
  topo: ['M12 5m-2.500 0a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0', 'M5 19m-2.500 0a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0', 'M19 19m-2.500 0a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0', 'M11 7.200L6.200 16.800M13 7.200l4.800 9.600M7.500 19h9'],
  rotate: ['M21 12a9 9 0 1 1-3-6.700', 'M21 3.500V9h-5.500'],
  menu: ['M4 6.500h16M4 12h16M4 17.500h16'],
  flag: ['M5 21V4', 'M5 4h12l-2 4 2 4H5'],
  trophy: ['M8 21h8M12 17v4', 'M7 4h10v5a5 5 0 0 1-10 0z', 'M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3'],
  mail: ['M4 5.500h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z', 'M3 7l9 6.500L21 7'],
  gear: ['M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0', 'M19.400 15a1.700 1.700 0 0 0 .3 1.800l.1.100a2 2 0 1 1-2.800 2.800l-.1-.1a1.700 1.700 0 0 0-1.800-.3 1.700 1.700 0 0 0-1 1.500V21a2 2 0 1 1-4 0v-.1a1.700 1.700 0 0 0-1.100-1.500 1.700 1.700 0 0 0-1.800.3l-.1.100a2 2 0 1 1-2.800-2.800l.1-.1a1.700 1.700 0 0 0 .3-1.800 1.700 1.700 0 0 0-1.500-1H3a2 2 0 1 1 0-4h.1a1.700 1.700 0 0 0 1.500-1.100 1.700 1.700 0 0 0-.3-1.800l-.1-.1a2 2 0 1 1 2.800-2.800l.1.100a1.700 1.700 0 0 0 1.800.3H9a1.700 1.700 0 0 0 1-1.500V3a2 2 0 1 1 4 0v.1a1.700 1.700 0 0 0 1 1.500 1.700 1.700 0 0 0 1.800-.3l.1-.1a2 2 0 1 1 2.800 2.800l-.1.100a1.700 1.700 0 0 0-.3 1.800V9a1.700 1.700 0 0 0 1.500 1H21a2 2 0 1 1 0 4h-.1a1.700 1.700 0 0 0-1.500 1z'],
  download: ['M12 4v11M7 11l5 5 5-5', 'M4 20h16'],
  eye: ['M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12z', 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0'],
  wrench: ['M14.700 6.300a1 1 0 0 0 0 1.400l1.600 1.600a1 1 0 0 0 1.400 0l3.770-3.770a6 6 0 0 1-7.940 7.940l-6.910 6.910a2.120 2.120 0 0 1-3-3l6.910-6.910a6 6 0 0 1 7.940-7.940l-3.760 3.760z'],
  cable: ['M4 18c0-6 8-2 8-8s8-2 8-8', 'M3 19.500l2-2M19 4.500l2-2'],
};
function drawIcon(ctx, w, h, name, a = {}) {
  const defs = ICONS[name]; if (!defs) return;
  const pad = a.pad == null ? 3 : a.pad, s = (Math.min(w, h) - pad * 2) / 24;
  ctx.save(); ctx.translate((w - 24 * s) / 2, (h - 24 * s) / 2); ctx.scale(s, s);
  ctx.strokeStyle = a.color || '#fff'; ctx.fillStyle = a.color || '#fff'; ctx.lineWidth = a.lw || 1.9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  defs.forEach((d) => { const p = new Path2D(d); if (d.endsWith('.01')) { ctx.stroke(p); ctx.lineWidth = (a.lw || 1.9) + 0.6; ctx.stroke(p); ctx.lineWidth = a.lw || 1.9; } else ctx.stroke(p); if (a.fill && (name === 'star' || name === 'play' || name === 'bolt' || name === 'flag')) ctx.fill(p); });
  ctx.restore();
}
D.icon = (ctx, w, h, a) => drawIcon(ctx, w, h, a.name, a);
D.iconSheet = (ctx, w, h, a) => { // QA contact sheet (not shipped)
  ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, w, h); const names = Object.keys(ICONS); const cols = 10;
  names.forEach((n, i) => { const x = (i % cols) * 64, y = Math.floor(i / cols) * 64; ctx.save(); ctx.translate(x, y); drawIcon(ctx, 64, 64, n, { color: '#7dd3fc' }); ctx.restore(); });
};

// ---------------------------------------------------------------- 3D textures ----
D.floor = (ctx, w, h) => {
  ctx.fillStyle = lg(ctx, 0, 0, w, h, [[0, '#18223a'], [1, '#101827']]); ctx.fillRect(0, 0, w, h);
  noise(ctx, w, h, 9, 3);
  ctx.strokeStyle = 'rgba(120,160,230,0.22)'; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; ctx.strokeRect(5, 5, w - 10, h - 10);
  const R = rng(11); ctx.fillStyle = 'rgba(0,0,0,0.38)';
  const n = 8, g = (w - 36) / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { ctx.beginPath(); ctx.arc(18 + g / 2 + i * g, 18 + g / 2 + j * g, 3.2, 0, 7); ctx.fill(); }
  ctx.strokeStyle = hex(PAL.accent, 0.45); ctx.lineWidth = 3; [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]].forEach(([x, y, sx, sy]) => { ctx.beginPath(); ctx.moveTo(x + sx * 4, y + sy * 24); ctx.lineTo(x + sx * 4, y + sy * 4); ctx.lineTo(x + sx * 24, y + sy * 4); ctx.stroke(); });
};
D.floorGlow = (ctx, w, h) => { // 3x3 cells of glowing grid lines (transparent background), repeated over the floor
  const cell = w / 3; ctx.clearRect(0, 0, w, h);
  ctx.save(); ctx.shadowColor = '#19E3FF'; ctx.shadowBlur = 6;
  for (let i = 0; i < 3; i++) { const major = i === 0; ctx.strokeStyle = major ? 'rgba(80,235,255,0.46)' : 'rgba(25,227,255,0.20)'; ctx.lineWidth = major ? 4 : 3;
    ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(w, i * cell); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = 'rgba(190,250,255,0.85)'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { ctx.fillRect(i * cell - 5, j * cell - 1.5, 10, 3); ctx.fillRect(i * cell - 1.5, j * cell - 5, 3, 10); }
};
D.floorAlt = (ctx, w, h) => { D.floor(ctx, w, h); ctx.fillStyle = 'rgba(56,189,248,0.05)'; ctx.fillRect(0, 0, w, h); };
// 2x2 checker atlas: one repeated floor texture replaces dozens of tile objects (1 texel = 1 world unit, cell = 120 units)
D.floorGrid = (ctx, w, h) => {
  const cell = w / 2, mk = (fn) => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); fn(x, 256, 256); return c; };
  const a = mk(D.floor), b = mk(D.floorAlt);
  [[0, 0, a], [1, 0, b], [0, 1, b], [1, 1, a]].forEach(([i, j, src]) => { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(src, i * cell, j * cell, cell, cell); });
};
D.wall = (ctx, w, h) => {
  ctx.fillStyle = lg(ctx, 0, 0, 0, h, [[0, '#0d1526'], [1, '#141f37']]); ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 7, 5);
  ctx.strokeStyle = 'rgba(120,160,230,0.14)'; ctx.lineWidth = 2; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(i * w / 4, 0); ctx.lineTo(i * w / 4, h); ctx.stroke(); }
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) ctx.fillRect(14 + k * w / 4, 30 + i * 10, w / 4 - 28, 3);
  ctx.fillStyle = hex(PAL.accent, 0.55); ctx.fillRect(0, h - 10, w, 4); ctx.fillStyle = hex(PAL.accent, 0.18); ctx.fillRect(0, h - 24, w, 14);
};
D.metal = (ctx, w, h) => { ctx.fillStyle = lg(ctx, 0, 0, w, 0, [[0, '#1b2438'], [0.5, '#232f48'], [1, '#161e30']]); ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 8, 21); };
D.rackFront = (ctx, w, h, a = {}) => {
  const R = rng(a.seed || 5); ctx.fillStyle = '#080c16'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#2a3752'; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
  const units = 12, uh = (h - 16) / units;
  for (let i = 0; i < units; i++) {
    const y = 8 + i * uh;
    ctx.fillStyle = lg(ctx, 0, y, 0, y + uh, [[0, '#1c2740'], [1, '#121b2e']]); rr(ctx, 8, y + 1.5, w - 16, uh - 3, 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; for (let k = 0; k < 9; k++) ctx.fillRect(w * 0.42 + k * (w * 0.5 / 9), y + uh * 0.3, 2, uh * 0.4);
    const cols = [PAL.good, PAL.accent, PAL.warn]; const n = 1 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) led(ctx, 16 + k * 9, y + uh / 2, 2.4, cols[Math.floor(R() * (R() > 0.82 ? 3 : 2))]);
  }
};
D.rackSide = (ctx, w, h) => { ctx.fillStyle = '#0a0f1c'; ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 6, 9); ctx.fillStyle = 'rgba(0,0,0,0.55)'; for (let i = 0; i < 18; i++) ctx.fillRect(w * 0.25, 12 + i * ((h - 24) / 18), w * 0.5, 4); ctx.strokeStyle = '#26324d'; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, w - 3, h - 3); };
D.rackTop = (ctx, w, h) => { ctx.fillStyle = '#0c1220'; ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 6, 12); ctx.strokeStyle = '#2a3752'; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, w - 3, h - 3); ctx.fillStyle = '#05070d'; rr(ctx, w * 0.3, h * 0.35, w * 0.4, h * 0.3, 6); ctx.fill(); };
D.pad = (ctx, w, h, a = {}) => { // device mounting pad: bracket corners + faint fill (tinted at runtime)
  ctx.fillStyle = 'rgba(255,255,255,0.10)'; rr(ctx, 8, 8, w - 16, h - 16, 10); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineCap = 'round'; const L = w * 0.22, m = 10;
  [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(([x, y, sx, sy]) => { ctx.beginPath(); ctx.moveTo(x, y + sy * L); ctx.lineTo(x, y); ctx.lineTo(x + sx * L, y); ctx.stroke(); });
};
D.cell = (ctx, w, h) => { ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; rr(ctx, 6, 6, w - 12, h - 12, 12); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill(); };

function devTop(ctx, w, h, kind, label) {
  const c = THEME[kind];
  ctx.fillStyle = lg(ctx, 0, 0, 0, h, [[0, '#17233c'], [1, '#0d1628']]); ctx.fillRect(0, 0, w, h);
  noise(ctx, w, h, 6, 31);
  ctx.strokeStyle = c; ctx.lineWidth = 6; rr(ctx, 7, 7, w - 14, h - 14, 22); ctx.stroke();
  ctx.fillStyle = hex(c, 0.12); rr(ctx, 7, 7, w - 14, h - 14, 22); ctx.fill();
  ctx.save(); ctx.translate(w / 2, h * 0.42); drawIcon(ctx, 130, 130, kind === 'isp' ? 'isp' : kind, { color: c, lw: 1.5, pad: 0, fill: false }); ctx.restore();
  txt(ctx, label, w / 2, h * 0.84, `700 ${Math.floor(h * 0.15)}px Rajdhani`, '#E6EDF7', 'center', 3);
}
function devTopIcon(ctx, w, h, kind, label) { // helper variant that centres icon properly
  const c = THEME[kind];
  ctx.fillStyle = lg(ctx, 0, 0, 0, h, [[0, '#17233c'], [1, '#0d1628']]); ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 6, 31);
  ctx.fillStyle = hex(c, 0.14); rr(ctx, 7, 7, w - 14, h - 14, 22); ctx.fill();
  ctx.strokeStyle = c; ctx.lineWidth = 6; rr(ctx, 7, 7, w - 14, h - 14, 22); ctx.stroke();
  const s = h * 0.5; ctx.save(); ctx.translate((w - s) / 2, h * 0.12); drawIcon(ctx, s, s, kind, { color: c, lw: 1.6, pad: 0 }); ctx.restore();
  txt(ctx, label, w / 2, h * 0.84, `700 ${Math.floor(h * 0.16)}px Rajdhani`, '#E6EDF7', 'center', 4);
}
function devFront(ctx, w, h, kind, ports, a = {}) {
  const c = THEME[kind];
  ctx.fillStyle = lg(ctx, 0, 0, 0, h, [[0, '#1e2a45'], [1, '#101a2e']]); ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 6, 41);
  ctx.fillStyle = c; ctx.fillRect(0, 0, w, h * 0.12);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, h * 0.12, w, 3);
  const R = rng(a.seed || 3); const pw = Math.min(30, (w - 40) / ports - 6), ph = h * 0.34, gap = (w - 24 - ports * pw) / Math.max(1, ports - 1);
  for (let i = 0; i < ports; i++) { const x = 12 + i * (pw + gap), y = h * 0.5; rj45(ctx, x, y, pw, ph, R() > 0.35); led(ctx, x + pw / 2 - 5, y - 9, 2.6, R() > 0.3 ? PAL.good : '#1f6f50'); led(ctx, x + pw / 2 + 5, y - 9, 2.6, R() > 0.55 ? PAL.warn : '#6b5518'); }
  txt(ctx, a.model || kind.toUpperCase(), 12, h * 0.31, `700 ${Math.floor(h * 0.15)}px Rajdhani`, 'rgba(255,255,255,0.8)', 'left', 2);
}
D.routerTop = (ctx, w, h) => devTopIcon(ctx, w, h, 'router', 'ROUTER');
D.switchTop = (ctx, w, h) => devTopIcon(ctx, w, h, 'switch', 'SWITCH');
D.hubTop = (ctx, w, h) => devTopIcon(ctx, w, h, 'hub', 'HUB');
D.ispTop = (ctx, w, h) => devTopIcon(ctx, w, h, 'isp', 'ISP');
D.serverTop = (ctx, w, h) => devTopIcon(ctx, w, h, 'server', 'SERVER');
D.routerFront = (ctx, w, h) => devFront(ctx, w, h, 'router', 4, { model: 'RT-3000', seed: 1 });
D.switchFront = (ctx, w, h) => devFront(ctx, w, h, 'switch', 8, { model: 'SW-8G', seed: 2 });
D.hubFront = (ctx, w, h) => devFront(ctx, w, h, 'hub', 5, { model: 'HUB-5', seed: 3 });
D.ispFront = (ctx, w, h) => devFront(ctx, w, h, 'isp', 2, { model: 'ISP-GW', seed: 4 });
D.serverFront = (ctx, w, h) => { devFront(ctx, w, h, 'server', 0, { model: 'SRV-1U' }); const R = rng(8); for (let i = 0; i < 6; i++) { ctx.fillStyle = '#0a1020'; rr(ctx, 12 + i * (w - 24) / 6, h * 0.5, (w - 24) / 6 - 6, h * 0.34, 3); ctx.fill(); led(ctx, 22 + i * (w - 24) / 6, h * 0.67, 2.4, R() > 0.4 ? PAL.good : PAL.accent); } };
D.pcScreen = (ctx, w, h, a = {}) => { // monitor screen, optional department accent
  const c = a.color || PAL.accent;
  ctx.fillStyle = lg(ctx, 0, 0, w, h, [[0, '#0b1a3a'], [1, '#143a73']]); ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = rg(ctx, w * 0.7, h * 0.3, 0, w * 0.7, [[0, hex(c, 0.45)], [1, hex(c, 0)]]); ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(8,14,28,0.82)'; rr(ctx, w * 0.12, h * 0.16, w * 0.52, h * 0.46, 6); ctx.fill();
  ctx.fillStyle = hex(c, 0.95); ctx.fillRect(w * 0.12, h * 0.16, w * 0.52, h * 0.09);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 4; i++) ctx.fillRect(w * 0.16, h * 0.31 + i * h * 0.075, w * (0.4 - i * 0.06), h * 0.028);
  ctx.fillStyle = 'rgba(5,9,20,0.9)'; ctx.fillRect(0, h * 0.9, w, h * 0.1); ctx.fillStyle = hex(c, 1); ctx.fillRect(w * 0.02, h * 0.925, w * 0.05, h * 0.05);
};
D.pcBody = (ctx, w, h) => { ctx.fillStyle = lg(ctx, 0, 0, w, 0, [[0, '#1a2338'], [1, '#0f1626']]); ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 6, 51); ctx.strokeStyle = '#2b3856'; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, w - 3, h - 3); };
D.pcBase = (ctx, w, h) => { ctx.fillStyle = '#121a2c'; ctx.fillRect(0, 0, w, h); noise(ctx, w, h, 6, 61); ctx.fillStyle = '#0a101e'; const R = rng(2); for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) { rr(ctx, 10 + c * ((w - 20) / 12), 14 + r * ((h - 28) / 4), (w - 20) / 12 - 3, (h - 28) / 4 - 3, 2); ctx.fill(); } ctx.strokeStyle = '#2b3856'; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, w - 3, h - 3); };
D.zone = (ctx, w, h) => { ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.setLineDash([22, 14]); ctx.strokeRect(6, 6, w - 12, h - 12); };
