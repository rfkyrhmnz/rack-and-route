// QA driver library: serves ./build, launches Chromium (software WebGL), exposes human-like helpers.
const { chromium } = require('../lib/pw.cjs');
const http = require('http'), fs = require('fs'), path = require('path');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf', '.wasm': 'application/wasm', '.webmanifest': 'application/json' };

async function launch(dir, { shots = require('path').join(require('os').tmpdir(), 'rr-qa'), viewport = { width: 1280, height: 720 }, query = '', dpr = 1, lowfx = false } = {}) {
  fs.mkdirSync(shots, { recursive: true });
  const srv = http.createServer((req, res) => { let p = path.join(dir, decodeURIComponent(req.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); });
  await new Promise((r) => srv.listen(0, r));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport, deviceScaleFactor: dpr });
  if (lowfx) await page.addInitScript(() => { try { localStorage.setItem('rackroute.v1', JSON.stringify({ v: 1, unlocked: 4, chapters: {}, settings: { quality: 'low', sound: false, volume: 0.6 }, tutorialSeen: true })); } catch (e) {} });
  const errors = [];
  page.on('pageerror', (e) => { if (!/Invalid or unexpected token/.test(e.message)) errors.push('[pageerror] ' + e.message); });
  page.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(t)) errors.push('[console.error] ' + t.slice(0, 400)); });
  await page.goto(`http://localhost:${srv.address().port}/index.html${query}`);
  await page.waitForFunction(() => window.RR && RR.sceneName, null, { timeout: 180000, polling: 250 });
  await page.evaluate(() => {
    window.__qa = {
      // screen position of the button / interactive whose label contains `label` (topmost first)
      btn(label) { const L = RR.ui.interactives; for (let i = L.length - 1; i >= 0; i--) { const w = L[i]; if (w.dead || !w.visible || w.alpha < 0.5) continue; const t = w.lb && (w.lb.raw || (w.lb.t && w.lb.t.getString())); if (t && t.indexOf(label) >= 0) return { x: w.x + w.w / 2, y: w.y + w.h / 2, enabled: w.enabled }; } return null; },
      tool(id) { const b = RR.game.st.ui.tools[id]; return b ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : null; },
      dev(name, zk) { const d = RR.world.devices.find((q) => q.name === name); if (!d) return null; return RR.world.project(d.x, d.y, d.top * (zk == null ? 0.6 : zk)); },
      cell(c, r) { return RR.world.project(RR.world.cellX(c), RR.world.cellY(r), 0); },
      cableMid(a, b) { const A = RR.world.devices.find((q) => q.name === a), B = RR.world.devices.find((q) => q.name === b); const cb = RR.world.cableBetween(A, B); if (!cb) return null; const s = cb.segs[Math.floor(cb.segs.length / 2)]; return RR.world.project(s.getCenterXInScene(), s.getCenterYInScene(), 6); },
      obj() { const st = RR.game.st; return { obj: st.obj, errors: st.errors, hints: st.hints, phase: st.phase, reqOk: st.reqOk, tool: st.tool }; },
      planBtn(id, which) { const w = RR.game.st.ui.rows[id].step[which]; return { x: w.x + w.w / 2, y: w.y + w.h / 2 }; },
      cfgTab(i) { const b = RR.game.st.ui.cfg.tabs[i]; return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; },
      portBtn(p, which) { const b = RR.game.st.ui.cfg.portBtns[p][which]; return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; },
      modeBtn(m) { const b = RR.game.st.ui.cfg.modeBtns[m]; return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; },
      toggle(i) { const t = RR.game.st.ui.cfg.toggles[i]; return { x: t.x + t.w / 2, y: t.y + t.h / 2 }; },
      diagTool(id) { const b = RR.game.st.ui.dtools[id]; return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; },
      topModal() { const m = RR.ui.topScope(); return m ? { title: m.card && m.card.title && m.card.title.raw } : null; },
    };
  });
  const api = {
    page, errors,
    wait: (ms) => page.waitForTimeout(ms),
    // wait for n game frames (software WebGL is slow, so time-based waits are unreliable)
    frames: async (n = 2) => { const f0 = await page.evaluate(() => RR.frame); await page.waitForFunction((t) => RR.frame >= t, f0 + n, { timeout: 180000, polling: 30 }); },
    shot: async (name) => { const f = path.join(shots, name + '.png'); await page.screenshot({ path: f }); return f; },
    move: async (x, y) => { await page.mouse.move(x, y, { steps: 2 }); await api.frames(2); },
    click: async (x, y, wait = 2) => { await page.mouse.move(x, y, { steps: 2 }); await api.frames(3); await page.mouse.down(); await api.frames(2); await page.mouse.up(); await api.frames(wait); },
    rclickDrag: async (x, y, dx, dy) => { await page.mouse.move(x, y); await page.mouse.down({ button: 'right' }); await page.waitForTimeout(80); await page.mouse.move(x + dx, y + dy, { steps: 12 }); await page.mouse.up({ button: 'right' }); await page.waitForTimeout(400); },
    ev: (fn, arg) => page.evaluate(fn, arg),
    btnState: async (label) => { const p = await page.evaluate((l) => __qa.btn(l), label); if (!p) throw new Error('button not found: ' + label); return p; },
    clickBtn: async (label, wait) => { const p = await page.evaluate((l) => __qa.btn(l), label); if (!p) throw new Error('button not found: ' + label); await api.click(p.x, p.y, wait); return p; },
    clickDev: async (name, wait) => { const p = await page.evaluate((n) => __qa.dev(n), name); if (!p) throw new Error('device not found: ' + name); await api.click(p.x, p.y, wait); },
    clickCell: async (c, r, wait) => { const p = await page.evaluate(([c, r]) => __qa.cell(c, r), [c, r]); await api.click(p.x, p.y, wait); },
    key: async (k) => { await page.keyboard.press(k); await page.waitForTimeout(160); },
    close: async () => { await browser.close(); srv.close(); },
    check: (cond, msg) => { if (!cond) { api.errors.push('[assert] ' + msg); console.log('  ✗ ' + msg); } else console.log('  ✓ ' + msg); },
  };
  return api;
}
module.exports = { launch };
