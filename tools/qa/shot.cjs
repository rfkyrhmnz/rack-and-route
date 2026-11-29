// Usage: node shot.cjs <dir-to-serve> <out.png> [waitMs]
const { chromium } = require('../lib/pw.cjs');
const http = require('http'), fs = require('fs'), path = require('path');
const [dir, out, waitMs = '4000'] = process.argv.slice(2);
const types = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.png':'image/png', '.ttf':'font/ttf', '.css':'text/css', '.wasm':'application/wasm', '.mp3':'audio/mpeg', '.ogg':'audio/ogg', '.glb':'model/gltf-binary' };
const srv = http.createServer((req, res) => {
  let p = path.join(dir, decodeURIComponent(req.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
}).listen(0, async () => {
  const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const logs = [];
  page.on('console', m => logs.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', e => logs.push(`[pageerror] ${e.message}`));
  await page.goto(`http://localhost:${port}/index.html${process.env.RR_QUERY||''}`);
  await page.waitForTimeout(Number(waitMs));
  await page.screenshot({ path: out });
  console.log(logs.slice(0, 30).join('\n') || '(no console output)');
  await browser.close(); srv.close();
});
