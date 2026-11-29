// Usage: node probe.cjs <dir> <waitMs> '<js expression run in page>'
// Prints the JSON-serialised result of the expression (can be async).
const { chromium } = require('../lib/pw.cjs');
const http = require('http'), fs = require('fs'), path = require('path');
const [dir, waitMs = '3000', expr = 'document.title'] = process.argv.slice(2);
const types = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.png':'image/png', '.ttf':'font/ttf', '.wasm':'application/wasm', '.mp3':'audio/mpeg', '.ogg':'audio/ogg', '.wav':'audio/wav', '.webmanifest':'application/json' };
const srv = http.createServer((req, res) => {
  let p = path.join(dir, decodeURIComponent(req.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
}).listen(0, async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => { if (!/Invalid or unexpected token/.test(e.message)) console.log('[pageerror]', e.message); });
  await page.goto(`http://localhost:${srv.address().port}/index.html${process.env.RR_QUERY||""}`);
  await page.waitForTimeout(Number(waitMs));
  try { console.log(JSON.stringify(await page.evaluate(expr), null, 1)); } catch (e) { console.log('[eval error]', e.message); }
  await browser.close(); srv.close();
});
