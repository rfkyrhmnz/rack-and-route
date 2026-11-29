const { launch } = require('./lib.cjs');
const SH = require('path').join(require('os').tmpdir(), 'rr-qa', 'qa4');
(async () => {
  const q = await launch(require('path').join(__dirname, '..', '..', 'build'), { shots: SH, lowfx: true, query: '?chapter=4' });
  try {
    await q.page.waitForFunction(() => RR.sceneName === 'Game' && RR.game.st, null, { timeout: 240000, polling: 400 }); await q.frames(8);
    await q.clickBtn('MULAI'); await q.frames(14);
    const tool = async (id) => { const p = await q.ev((i) => __qa.diagTool(i), id); await q.click(p.x, p.y); await q.frames(3); };
    const term = () => q.ev(() => RR.game.st.ui.term.lines.map((l) => l.t).join(' | '));
    const diagnose = async (causeLabel, fixLabel) => { await q.clickBtn('Diagnosis'); await q.frames(10); await q.clickBtn(causeLabel); await q.frames(8); if (fixLabel) { await q.clickBtn(fixLabel); await q.frames(10); } };
    const ticket = () => q.ev(() => ({ i: RR.game.st.ti, solved: RR.game.st.solved, steps: RR.game.st.tix[RR.game.st.ti].steps, errors: RR.game.st.errors }));

    console.log('== ticket 1: Lab-2 cable fault'); await q.shot('01_ticket1');
    await tool('link'); let t = await term(); q.check(/MATI/.test(t), 'link LED check reveals dead link'); await q.shot('02_link_bad');
    console.log('   (deliberate wrong diagnosis first)');
    await diagnose('ACL memblokir', null); q.check((await ticket()).errors === 1, 'wrong cause counted as an error + refutation shown'); await q.shot('03_wrong_cause');
    await q.clickBtn('Tutup').catch(() => {}); await q.key('Escape'); await q.frames(10);
    if (await q.ev(() => !!RR.ui.topScope())) { const p = await q.ev(() => { const m = RR.ui.topScope(); return { x: m.x + m.w - 30, y: m.y + 24 }; }); await q.click(p.x, p.y); await q.frames(10); }
    await diagnose('Kabel / port rusak', 'Ganti kabel UTP'); await q.frames(20);
    let s = await ticket(); q.check(s.solved === 1, 'ticket 1 solved');

    console.log('== ticket 2: Admin-1 DNS fault'); await q.page.waitForFunction(() => RR.game.st.ti === 1, null, { timeout: 120000, polling: 500 }); await q.frames(10);
    await tool('link'); await tool('ipconfig'); await tool('ping_gw'); await tool('ping_ip'); await tool('ping_name'); t = await term();
    q.check(/192\.168\.10\.99/.test(t) && /tidak/.test(t), 'ipconfig shows wrong DNS 192.168.10.99'); await q.shot('04_dns_evidence');
    await diagnose('Pengaturan DNS', 'Atur DNS'); await q.frames(20); s = await ticket(); q.check(s.solved === 2, 'ticket 2 solved');

    console.log('== ticket 3: Tamu-1 gateway fault'); await q.page.waitForFunction(() => RR.game.st.ti === 2, null, { timeout: 120000, polling: 500 }); await q.frames(10);
    await tool('link'); await tool('ipconfig'); await tool('ping_gw');
    await diagnose('Default gateway', 'Perbaiki default gateway'); await q.frames(20); s = await ticket(); q.check(s.solved === 3, 'ticket 3 solved');

    console.log('== ticket 4: Lab-1 VLAN fault'); await q.page.waitForFunction(() => RR.game.st.ti === 3, null, { timeout: 120000, polling: 500 }); await q.frames(10);
    await tool('link'); await tool('vlan'); t = await term(); q.check(/VLAN 1 \(default\)/.test(t), 'VLAN check shows port in default VLAN 1');
    await diagnose('VLAN yang salah', 'Pindahkan port'); await q.frames(24);
    const o = await q.ev(() => __qa.obj()); console.log('   objectives', JSON.stringify(o.obj), 'errors', o.errors); q.check(o.obj.solve && o.reqOk, 'all tickets solved => contract complete'); q.check(o.obj.lowerr === true && o.obj.fast === true, 'bonus objectives met (<=2 errors, <=5 avg steps)'); await q.shot('05_all_solved');
    await q.clickBtn('Selesaikan Kontrak'); await q.frames(14); await q.clickBtn('B.  '); await q.frames(5); await q.clickBtn('Soal Berikut'); await q.frames(16); await q.clickBtn('C.  '); await q.frames(5); await q.clickBtn('Lihat Hasil'); await q.frames(30); await q.wait(1800);
    await q.shot('06_result'); const rec = await q.ev(() => RR.store.chapter(4)); console.log('   stored', JSON.stringify(rec)); q.check(rec.stars >= 2, 'chapter 4 saved'); q.check((await q.ev(() => RR.store.data.unlocked)) >= 4, 'progress persisted');
  } catch (e) { console.log('FAILED:', e.message); q.errors.push('[exception] ' + e.message); await q.shot('99_failure').catch(() => {}); }
  const rrErr = await q.ev(() => RR.errors).catch(() => []); console.log('\nRR.errors:', rrErr.length ? rrErr : 'none', '\npage errors:', q.errors.length ? q.errors : 'none');
  await q.close(); process.exit(q.errors.length || rrErr.length ? 1 : 0);
})();
