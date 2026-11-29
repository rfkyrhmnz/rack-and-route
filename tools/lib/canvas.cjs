// Headless-Chromium canvas runner: executes a drawing snippet in a page and returns PNG buffers.
// Usage:
//   const { withCanvas } = require('./canvas.cjs');
//   await withCanvas(async (render) => { const png = await render(w, h, helperSrc, drawSrc, args); }, { fonts: [{ family, file, weight }] });
// `helperSrc` (shared helper functions) and `drawSrc` (the drawing body) are concatenated and run as the
// body of an async function receiving (ctx, w, h, args).
const { chromium } = require('./pw.cjs');
const fs = require('fs');

async function withCanvas(fn, opts = {}) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
  await page.setContent('<!doctype html><html><body style="margin:0"><canvas id="c"></canvas></body></html>');

  for (const f of opts.fonts || []) {
    const b64 = fs.readFileSync(f.file).toString('base64');
    await page.evaluate(async ({ family, b64, weight }) => {
      const face = new FontFace(family, `url(data:font/ttf;base64,${b64})`, { weight: String(weight || 400) });
      await face.load();
      document.fonts.add(face);
    }, { family: f.family, b64, weight: f.weight });
  }

  const render = async (w, h, helperSrc, drawSrc, args = {}) => {
    const dataUrl = await page.evaluate(async ({ w, h, helperSrc, drawSrc, args }) => {
      const c = document.getElementById('c');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
      const run = new AsyncFunction('ctx', 'w', 'h', 'args', `${helperSrc}\n${drawSrc}`);
      await run(ctx, w, h, args);
      return c.toDataURL('image/png');
    }, { w, h, helperSrc, drawSrc, args });
    return Buffer.from(dataUrl.split(',')[1], 'base64');
  };

  try {
    return await fn(render);
  } finally {
    await browser.close();
  }
}

module.exports = { withCanvas };
