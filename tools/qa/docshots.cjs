// Regenerates docs/screenshots/*.png at Full HD (device scale 1.5 => HD render mode, full effects).
// State is set through the in-page game API (fast) instead of clicking every control. Usage: node qa/docshots.cjs
const path = require('path');
const { launch } = require('./lib.cjs');
const BUILD = path.join(__dirname, '..', '..', 'build');
const OUT = process.env.RR_SHOTS || path.join(__dirname, '..', '..', 'docs', 'screenshots');
const run = async (query, fn) => {
  const q = await launch(BUILD, { shots: OUT, dpr: 1.5, query });
  try {
    if (query) await q.page.waitForFunction(() => RR.sceneName === 'Game' && RR.game.st, null, { timeout: 600000, polling: 500 });
    await fn(q);
  } finally { const e = await q.ev(() => RR.errors).catch(() => []); if (e.length || q.errors.length) console.log('ERRORS', e, q.errors); await q.close(); }
};
const settle = async (q, n = 8, ms = 2600) => { await q.frames(n); await q.wait(ms); };

(async () => {
  console.log('menu + missions');
  await run('', async (q) => { await settle(q, 20, 2500); await q.shot('01-menu'); await q.clickBtn('MULAI MISI'); await settle(q, 20, 2500); await q.shot('02-pilih-misi'); });

  console.log('chapter 1');
  await run('?chapter=1', async (q) => {
    await settle(q, 10, 3000); await q.shot('03-briefing'); await q.clickBtn('MULAI'); await settle(q, 10, 2500);
    await q.ev(() => {
      const st = RR.game.st, B = RR.game.modes.build, W = RR.world;
      B.place(st, 'router', { c: 2, r: 2 }); B.place(st, 'switch', { c: 4, r: 2 });
      const dev = (n) => W.devices.find((d) => d.name === n);
      const link = (a, b) => { const A = dev(a), C = dev(b), res = st.net.link(A.id, C.id, 'straight'); st.links.set(res.link.id, W.addCable(A, C, { data: { linkId: res.link.id } })); };
      link('ISP', 'R1'); link('R1', 'SW1'); ['PC-1', 'PC-2', 'PC-3', 'PC-4'].forEach((n) => link(n, 'SW1'));
      B.recompute(st); W.select(null); B.inspect(st, null);
    });
    await settle(q, 14, 3500); await q.shot('04-bab1-membangun-topologi');
    await q.ev(() => { const st = RR.game.st; st.quizCorrect = 2; st.quizTotal = 2; st.finished = true; st.phase = 'result'; RR.game.openResult(st); });
    await settle(q, 12, 4500); await q.shot('05-bab1-hasil');
  });

  console.log('chapter 2');
  await run('?chapter=2', async (q) => {
    await settle(q, 10, 2000); await q.clickBtn('MULAI'); await settle(q, 10, 2500);
    await q.ev(() => { const st = RR.game.st; st.prefixes = { lab: 26, tamu: 27, admin: 28, link: 30 }; Object.entries(st.prefixes).forEach(([k, v]) => st.ui.rows[k].step.set(v)); RR.game.modes.plan.recompute(st); });
    await settle(q, 14, 3500); await q.shot('06-bab2-perencana-vlsm');
  });

  console.log('chapter 3');
  await run('?chapter=3', async (q) => {
    await settle(q, 10, 2000); await q.clickBtn('MULAI'); await settle(q, 10, 2500);
    const waitResults = () => q.page.waitForFunction(() => { const m = RR.ui.topScope(); return m && m.card && /Hasil Uji/i.test(m.card.title.raw); }, null, { timeout: 900000, polling: 800 });
    await q.ev(() => { const st = RR.game.st, C = RR.game.modes.configure; st.pcs.forEach((p) => (st.cfg.ports[p.port].vlan = RR.sim.DEPT_VLAN[p.dept])); st.cfg.ports[st.cfg.uplink].mode = 'trunk'; st.cfg.routing = true; st.cfg.aclBlockGuest = false; st.dirty = true; st.tested = false; C.refresh(st); C.buildTab(st); C.runTests(st); });
    await waitResults(); await settle(q, 8, 2500); await q.shot('07-bab3-hasil-uji-konektivitas');
    await q.clickBtn('Tutup'); await q.frames(8);
    await q.ev(() => { const st = RR.game.st, C = RR.game.modes.configure; st.cfg.aclBlockGuest = true; st.dirty = true; st.tested = false; st.tab = 1; C.refresh(st); C.buildTab(st); C.runTests(st); });
    await waitResults(); await q.frames(8); await q.clickBtn('Tutup'); await settle(q, 12, 3000); await q.shot('08-bab3-vlan-trunk-acl');
  });

  console.log('chapter 4');
  await run('?chapter=4', async (q) => {
    await settle(q, 10, 2000); await q.clickBtn('MULAI'); await settle(q, 14, 3000);
    await q.ev(() => { const st = RR.game.st, T = RR.game.modes.diagnose; T.useTool(st, 'link'); T.useTool(st, 'ipconfig'); });
    await settle(q, 12, 3500); await q.shot('09-bab4-diagnosa-tiket');
    await q.ev(() => RR.game.modes.diagnose.openDiagnosis(RR.game.st)); await settle(q, 10, 2000);
    await q.clickBtn('ACL memblokir'); await settle(q, 10, 2500); await q.shot('10-bab4-diagnosis');
    await q.key('Escape'); await q.frames(12);
    if (await q.ev(() => !!RR.ui.topScope())) { const p = await q.ev(() => { const m = RR.ui.topScope(); return { x: m.x + m.w - 31, y: m.y + 25 }; }); await q.click(p.x, p.y); await q.frames(12); }
    await q.key('Escape'); await settle(q, 12, 2500); await q.shot('11-jeda');
  });
  console.log('done ->', OUT);
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
