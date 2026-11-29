// Resolve Playwright: prefer a pre-installed copy that matches the pre-installed browsers (cloud sandbox),
// otherwise use the project's own devDependency (`npm install` + `npx playwright install chromium`).
module.exports = (() => { try { return require('/opt/node-tools/node_modules/playwright'); } catch (e) { return require('playwright'); } })();
