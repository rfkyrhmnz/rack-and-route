const { launch } = require('./lib.cjs');
const SH = require('path').join(require('os').tmpdir(), 'rr-qa', 'qa2');
(async () => {
  const q = await launch(require('path').join(__dirname, '..', '..', 'build'), { shots: SH, lowfx: true, query: '?chapter=2' });
  try {
    await q.page.waitForFunction(() => RR.sceneName === 'Game' && RR.game.st, null, { timeout: 240000, polling: 400 }); await q.frames(8);
    await q.clickBtn('MULAI'); await q.frames(12);
    const prefixes = () => q.ev(() => JSON.parse(JSON.stringify(RR.game.st.prefixes)));
    const step = async (id, which, n) => { for (let i = 0; i < n; i++) { const p = await q.ev(([id, w]) => __qa.planBtn(id, w), [id, which]); await q.click(p.x, p.y); } };
    let o = await q.ev(() => __qa.obj()); q.check(!o.obj.fit && !o.obj.space, 'start: nothing satisfied (fit/space false)'); await q.shot('01_start');
    console.log('== oversize lab (/25) must not fit');
    await step('lab', 'plus', 3); await q.frames(4);
    q.check((await prefixes()).lab === 25, 'lab prefix is /25'); o = await q.ev(() => __qa.obj()); q.check(o.obj.space === false, 'oversized plan does not fit the /25 block'); await q.shot('02_oversize');
    console.log('== correct VLSM plan');
    await step('lab', 'minus', 1); await step('tamu', 'plus', 1); await q.frames(6);
    const pf = await prefixes(); console.log('   prefixes', JSON.stringify(pf));
    q.check(pf.lab === 26 && pf.tamu === 27 && pf.admin === 28 && pf.link === 30, 'prefixes /26 /27 /28 /30');
    o = await q.ev(() => __qa.obj()); console.log('   objectives', JSON.stringify(o.obj));
    q.check(o.obj.fit && o.obj.space && o.obj.eff && o.reqOk, 'all objectives met'); await q.shot('03_solved');
    const eff = await q.ev(() => RR.game.st.ui.stats.t.getString()); console.log('   stats:', eff); q.check(/82%/.test(eff), 'efficiency shows 82% (89/108)');
    await q.clickBtn('Selesaikan Kontrak'); await q.frames(14);
    await q.clickBtn('B.  '); await q.frames(5); await q.clickBtn('Soal Berikut'); await q.frames(16); await q.clickBtn('A.  '); await q.frames(5); await q.clickBtn('Lihat Hasil'); await q.frames(30); await q.wait(1800);
    await q.shot('04_result'); const rec = await q.ev(() => RR.store.chapter(2)); console.log('   stored', JSON.stringify(rec)); q.check(rec.stars >= 2 && rec.score > 0, 'chapter 2 saved with >=2 stars');
  } catch (e) { console.log('FAILED:', e.message); q.errors.push('[exception] ' + e.message); await q.shot('99_failure').catch(() => {}); }
  const rrErr = await q.ev(() => RR.errors).catch(() => []); console.log('\nRR.errors:', rrErr.length ? rrErr : 'none', '\npage errors:', q.errors.length ? q.errors : 'none');
  await q.close(); process.exit(q.errors.length || rrErr.length ? 1 : 0);
})();
