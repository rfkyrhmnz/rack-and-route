const { launch } = require('./lib.cjs');
const SH = require('path').join(require('os').tmpdir(), 'rr-qa', 'qa3');
(async () => {
  const q = await launch(require('path').join(__dirname, '..', '..', 'build'), { shots: SH, query: '?chapter=3' });
  try {
    await q.page.waitForFunction(() => RR.sceneName === 'Game' && RR.game.st, null, { timeout: 240000, polling: 400 }); await q.frames(8);
    await q.clickBtn('MULAI'); await q.frames(12);
    const click = async (p) => q.click(p.x, p.y);
    const vlan = async (port, n) => { for (let i = 0; i < n; i++) await click(await q.ev(([p]) => __qa.portBtn(p, 'right'), [port])); };
    let o = await q.ev(() => __qa.obj()); q.check(!o.obj.vlan && !o.obj.trunk && !o.obj.route, 'start: nothing configured'); await q.shot('01_start');
    console.log('== test before configuring (must be rejected as incomplete)');
    q.check((await q.ev(() => RR.game.st.ui.contract.fin.enabled)) === false, 'finish disabled at start');
    console.log('== configure VLANs by department (Lab=20, Tamu=30, Admin=10)');
    // ports: 1 Lab-1, 2 Tamu-1, 3 Admin-1, 4 Lab-2, 5 Admin-2, 6 Tamu-2
    await vlan(1, 2); await vlan(2, 3); await vlan(3, 1); await vlan(4, 2); await vlan(5, 1); await vlan(6, 3); await q.frames(4);
    o = await q.ev(() => __qa.obj()); q.check(o.obj.vlan === true, 'all 6 PC ports in the right VLAN'); await q.shot('02_vlans');
    await click(await q.ev(() => __qa.modeBtn('trunk'))); await q.frames(6);
    o = await q.ev(() => __qa.obj()); q.check(o.obj.trunk === true, 'uplink is trunk');
    await click(await q.ev(() => __qa.cfgTab(1))); await q.frames(6); await q.shot('03_router_tab');
    await click(await q.ev(() => __qa.toggle(0))); await q.frames(5);
    o = await q.ev(() => __qa.obj()); q.check(o.obj.route === true, 'inter-VLAN routing enabled');
    console.log('== run tests WITHOUT ACL: guests must leak into Admin/Lab');
    await q.clickBtn('Uji Konektivitas'); await q.page.waitForFunction(() => { const m = RR.ui.topScope(); return m && m.card && /Hasil Uji/.test(m.card.title.t.getString()); }, null, { timeout: 240000, polling: 400 }); await q.frames(8); await q.shot('04_results_noacl');
    const t1 = await q.ev(() => RR.game.st.ev.tests.filter((t) => !t.pass).map((t) => t.test.id)); console.log('   failing tests:', JSON.stringify(t1));
    q.check(t1.includes(5) && t1.includes(6), 'tests 5 & 6 (guest -> admin/lab) FAIL without ACL');
    await q.clickBtn('Tutup'); await q.frames(10);
    console.log('== enable ACL and re-run');
    await click(await q.ev(() => __qa.toggle(1))); await q.frames(5);
    q.check((await q.ev(() => RR.game.st.ui.contract.fin.enabled)) === false, 'finish disabled until re-tested after a change');
    await q.clickBtn('Uji'); await q.page.waitForFunction(() => { const m = RR.ui.topScope(); return m && m.card && /Hasil Uji/.test(m.card.title.t.getString()); }, null, { timeout: 240000, polling: 400 }); await q.frames(8); await q.shot('05_results_ok');
    const pass = await q.ev(() => RR.game.st.ev.tests.filter((t) => t.pass).length); q.check(pass === 8, 'all 8 tests pass (8/8)');
    await q.clickBtn('Tutup'); await q.frames(10);
    o = await q.ev(() => __qa.obj()); console.log('   objectives', JSON.stringify(o.obj)); q.check(o.obj.acl && o.obj.all && o.reqOk, 'all objectives incl. bonus met');
    q.check((await q.ev(() => RR.game.st.ui.contract.fin.enabled)) === true, 'finish enabled'); await q.shot('06_ready');
    await q.clickBtn('Selesaikan Kontrak'); await q.frames(14); await q.clickBtn('A.  '); await q.frames(5); await q.clickBtn('Soal Berikut'); await q.frames(16); await q.clickBtn('B.  '); await q.frames(5); await q.clickBtn('Lihat Hasil'); await q.frames(30); await q.wait(1800);
    await q.shot('07_result'); const rec = await q.ev(() => RR.store.chapter(3)); console.log('   stored', JSON.stringify(rec)); q.check(rec.stars >= 2, 'chapter 3 saved with >=2 stars');
  } catch (e) { console.log('FAILED:', e.message); q.errors.push('[exception] ' + e.message); await q.shot('99_failure').catch(() => {}); }
  const rrErr = await q.ev(() => RR.errors).catch(() => []); console.log('\nRR.errors:', rrErr.length ? rrErr : 'none', '\npage errors:', q.errors.length ? q.errors : 'none');
  await q.close(); process.exit(q.errors.length || rrErr.length ? 1 : 0);
})();
