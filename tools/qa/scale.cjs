// Does the game scale correctly (letterbox) and do clicks map correctly in other window sizes? Also: does file:// work?
const { chromium } = require('../lib/pw.cjs');
const { launch } = require('./lib.cjs');
const SH = require('path').join(require('os').tmpdir(), 'rr-qa', 'qa_scale');
(async () => {
  for (const vp of [{ width: 1920, height: 1080 }, { width: 1000, height: 700 }, { width: 700, height: 900 }]) {
    const q = await launch(require('path').join(__dirname, '..', '..', 'build'), { shots: SH, viewport: vp });
    await q.frames(10);
    const info = await q.ev(() => { const c = document.querySelector('canvas'); const r = c.getBoundingClientRect(); return { cw: c.width, ch: c.height, x: r.x, y: r.y, w: r.width, h: r.height }; });
    // click "MULAI MISI" using its game-space position mapped to the real canvas rect
    const p = await q.ev(() => __qa.btn('MULAI MISI')); const sx = info.x + p.x * (info.w / 1280), sy = info.y + p.y * (info.h / 720);
    await q.page.mouse.move(sx, sy); await q.frames(4); await q.page.mouse.down(); await q.frames(2); await q.page.mouse.up(); await q.frames(8);
    const page = await q.ev(() => document.title + ' | missions? ' + (RR.ui.interactives.some((w) => w.lb && /Terkunci|Mulai$/.test(w.lb.t.getString()))));
    console.log(`${vp.width}x${vp.height}: canvas=${info.cw}x${info.ch} css=${Math.round(info.w)}x${Math.round(info.h)} @(${Math.round(info.x)},${Math.round(info.y)}) -> ${page}`);
    await q.shot(`s_${vp.width}x${vp.height}`); await q.close();
  }
  // file:// 
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); const errs = [];
  page.on('pageerror', (e) => { if (!/Invalid or unexpected token/.test(e.message)) errs.push(e.message); }); page.on('console', (m) => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await page.goto('file://' + require('path').join(__dirname, '..', '..', 'build', 'index.html')); await page.waitForTimeout(25000);
  console.log('file:// scene =', await page.evaluate(() => window.RR && RR.sceneName), 'errors:', JSON.stringify(errs.slice(0, 3)));
  await browser.close();
})();
