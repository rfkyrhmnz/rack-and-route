// End-to-end playthrough of chapter 1 with assertions + screenshots.  node qa/play_ch1.cjs
const { launch } = require('./lib.cjs');
const BUILD = require('path').join(__dirname, '..', '..', 'build'), SH = require('path').join(require('os').tmpdir(), 'rr-qa', 'qa1');
(async () => {
  const q = await launch(BUILD, { shots: SH });
  const T0 = Date.now(); const t = () => ((Date.now() - T0) / 1000).toFixed(0) + 's';
  try {
    console.log('== menu');
    q.check((await q.ev(() => RR.sceneName)) === 'Menu', 'boots into Menu');
    await q.frames(8); await q.shot('01_menu');
    await q.clickBtn('MULAI MISI'); await q.frames(10); await q.shot('02_missions');
    await q.clickBtn('Mulai'); await q.wait(500);
    await q.page.waitForFunction(() => RR.sceneName === 'Game' && RR.game.st, null, { timeout: 60000 }); await q.frames(10);
    console.log('== game (' + t() + ')');
    q.check((await q.ev(() => __qa.topModal())) !== null, 'briefing modal is open'); await q.shot('03_briefing');
    await q.clickBtn('MULAI'); await q.frames(12);
    q.check((await q.ev(() => __qa.obj().phase)) === 'play', 'phase = play');
    await q.shot('04_play_start');

    const place = async (toolId, c, r) => { const p = await q.ev((id) => __qa.tool(id), toolId); await q.click(p.x, p.y); await q.clickCell(c, r); await q.frames(4); };
    const cable = async (a, b, type) => { const p = await q.ev(() => __qa.tool('cable')); await q.click(p.x, p.y); await q.clickDev(a); await q.clickDev(b); await q.frames(6); await q.clickBtn(type === 'cross' ? 'Pakai Crossover' : 'Pakai Straight'); await q.frames(5); };

    console.log('== wrong path: hub (' + t() + ')');
    await place('place:router', 2, 2); await place('place:hub', 4, 2);
    await q.shot('05_placed');
    await cable('ISP', 'R1', 'straight'); await cable('R1', 'HUB1', 'straight');
    for (const n of ['PC-1', 'PC-2', 'PC-3', 'PC-4']) await cable(n, 'HUB1', 'straight');
    await q.frames(10); await q.shot('06_hub_built');
    let o = await q.ev(() => __qa.obj());
    q.check(o.obj.inet === true, 'hub build: all PCs online'); q.check(o.obj.bw === false, 'hub build: bandwidth objective FAILS (20 Mbps)'); q.check(o.reqOk === false, 'cannot finish yet');

    console.log('== fix: replace hub with switch (' + t() + ')');
    await q.click(...Object.values(await q.ev(() => __qa.tool('select')))); await q.clickDev('HUB1'); await q.frames(4);
    await q.clickBtn('Hapus perangkat'); await q.frames(6);
    q.check((await q.ev(() => RR.world.devices.length)) === 6, 'hub removed with its cables'); 
    await place('place:switch', 4, 2);
    await cable('R1', 'SW1', 'cross');            // deliberate mistake first
    o = await q.ev(() => __qa.obj()); q.check(o.errors >= 1, 'wrong cable type counted as an error'); await q.shot('07_wrong_cable');
    q.check(o.obj.cable === false, 'cable objective fails with wrong type');
    // remove the wrong cable via delete tool
    const del = await q.ev(() => __qa.tool('delete')); await q.click(del.x, del.y); const mid = await q.ev(() => __qa.cableMid('R1', 'SW1')); await q.click(mid.x, mid.y); await q.frames(6);
    await cable('R1', 'SW1', 'straight');
    for (const n of ['PC-1', 'PC-2', 'PC-3', 'PC-4']) await cable(n, 'SW1', 'straight');
    await q.frames(12); await q.shot('08_switch_built');
    o = await q.ev(() => __qa.obj());
    console.log('   objectives:', JSON.stringify(o.obj), 'errors', o.errors);
    q.check(o.obj.inet && o.obj.bw && o.obj.cable && o.obj.star, 'all required objectives met'); q.check(o.obj.budget === true, 'bonus: budget objective met'); q.check(o.reqOk === true, 'finish enabled');

    console.log('== finish: quiz + result (' + t() + ')');
    await q.clickBtn('Selesaikan Kontrak'); await q.frames(14);
    q.check(/Kuis/i.test((await q.ev(() => __qa.topModal())).title), 'quiz opens'); await q.shot('09_quiz');
    await q.clickBtn('A.  '); await q.frames(5); await q.shot('10_quiz_answered'); await q.clickBtn('Soal Berikut'); await q.frames(16);
    await q.clickBtn('C.  '); await q.frames(5); await q.clickBtn('Lihat Hasil'); await q.frames(30);
    await q.wait(1800); await q.shot('11_result');
    q.check(/Kontrak Selesai/i.test((await q.ev(() => __qa.topModal())).title), 'result modal shown');
    const rec = await q.ev(() => RR.store.chapter(1)); console.log('   stored:', JSON.stringify(rec)); q.check(rec.stars >= 1 && rec.score > 0, 'progress saved'); q.check((await q.ev(() => RR.store.data.unlocked)) >= 2, 'chapter 2 unlocked');
  } catch (e) { console.log('FAILED:', e.message); q.errors.push('[exception] ' + e.message); await q.shot('99_failure').catch(() => {}); }
  const rrErr = await q.ev(() => RR.errors).catch(() => []);
  console.log('\nRR.errors:', rrErr.length ? rrErr : 'none'); console.log('page errors:', q.errors.length ? q.errors : 'none');
  await q.close(); process.exit(q.errors.length || rrErr.length ? 1 : 0);
})();
