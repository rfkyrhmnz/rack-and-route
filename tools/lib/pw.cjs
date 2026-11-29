// Resolve Playwright from the project's own node_modules first, then fall back to a global install.
module.exports = (() => { try { return require('playwright'); } catch (e) { return require('/opt/node-tools/node_modules/playwright'); } })();
