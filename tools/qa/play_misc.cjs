const { launch } = require('./lib.cjs');
const SH = require('path').join(require('os').tmpdir(), 'rr-qa', 'qa_misc');
(async () => {
  const q = await launch(require('path').join(__dirname, '..', '..', 'build'), { shots: SH, lowfx: true, query: '?chapter=1' });
  try {
    await q.page.waitForFunction(() => RR.sceneName === 'Game' && RR.game.st, null, { timeout: 240000, polling: 400 }); await q.frames(8);
    await q.clickBtn('MULAI'); await q.frames(12);
    const top = () => q.ev(() => { const m = RR.ui.topScope(); return m ? m.card.title.raw : null; });
    console.log('== pause / hint / briefing');
    await q.key('Escape'); await q.frames(10); q.check(/Jeda/i.test(await top()), 'Esc opens pause'); await q.shot('01_pause');
    await q.clickBtn('Lanjutkan'); await q.frames(12); q.check((await top()) === null, 'resume closes pause');
    await q.clickBtn('Petunjuk'); await q.frames(12); q.check(/Petunjuk/i.test(await top()), 'hint modal opens'); await q.shot('02_hint'); await q.clickBtn('Oke'); await q.frames(10);
    q.check((await q.ev(() => RR.game.st.hints)) === 1, 'hint counted (penalty)');
    await q.clickBtn('Misi'); await q.frames(12); q.check(/Briefing/i.test(await top()), 'mission briefing can be reopened'); await q.clickBtn('Tutup'); await q.frames(10);
    console.log('== tools, hotkeys, errors');
    await q.key('1'); await q.frames(4); q.check((await q.ev(() => RR.game.st.tool)) === 'place:hub', 'hotkey 1 arms Hub placement');
    await q.key('Escape'); await q.frames(6); q.check((await q.ev(() => RR.game.st.tool)) === 'select', 'Esc cancels tool (no pause)'); q.check((await top()) === null, 'no modal after cancelling tool');
    const place = async (id, c, r) => { const p = await q.ev((i) => __qa.tool(i), id); await q.click(p.x, p.y); await q.clickCell(c, r); await q.frames(4); };
    await place('place:router', 2, 2); await place('place:router', 2, 3); // 700 spent
    await place('place:switch', 4, 2);                                    // 850 spent
    const before = await q.ev(() => __qa.obj().errors);
    await place('place:router', 4, 3);                                    // 1200 > 900 => budget error
    q.check((await q.ev(() => __qa.obj().errors)) === before + 1, 'over-budget placement rejected and counted'); await q.shot('03_budget');
    await place('place:hub', 2, 2); q.check((await q.ev(() => RR.world.devices.length)) === 8, 'cannot place onto an occupied cell (still 8 devices)');
    console.log('== camera');
    const yaw0 = await q.ev(() => RR.world.cam.gyaw); await q.rclickDrag(640, 330, 140, 0); const yaw1 = await q.ev(() => RR.world.cam.gyaw); q.check(Math.abs(yaw1 - yaw0) > 10, `right-drag rotates camera (${yaw0.toFixed(0)}° -> ${yaw1.toFixed(0)}°)`);
    await q.page.mouse.move(640, 330); await q.page.mouse.wheel(0, -300); await q.frames(8); const d1 = await q.ev(() => RR.world.cam.gdist); q.check(d1 < 1376, `mouse wheel zooms in (dist ${d1.toFixed(0)})`);
    await q.key('r'); await q.frames(30); const d2 = await q.ev(() => RR.world.cam.gdist); q.check(Math.abs(d2 - 1376) < 2, 'R resets the camera'); await q.shot('04_camera_reset');
    console.log('== telemetry export / restart / quit');
    const exp = await q.ev(() => { try { const j = JSON.parse(RR.tel.export()); return { n: j.events.length, session: !!j.session, kinds: [...new Set(j.events.map((e) => e.type))] }; } catch (e) { return { err: String(e) }; } });
    console.log('   telemetry:', JSON.stringify(exp)); q.check(exp.n > 5 && exp.kinds.includes('place') && exp.kinds.includes('error'), 'telemetry export is valid JSON with place/error events');
    await q.key('Escape'); await q.frames(8); if (!(await top())) { await q.key('Escape'); await q.frames(8); } await q.clickBtn('Ulangi Bab'); await q.page.waitForFunction(() => RR.game.st && RR.game.st.devicesCount === undefined && RR.world.devices.length === 5 && RR.game.st.phase === 'brief', null, { timeout: 240000, polling: 500 });
    q.check(true, 'Ulangi Bab restarts the chapter (5 fixed devices, briefing shown)');
    await q.clickBtn('MULAI'); await q.frames(10); await q.key('Escape'); await q.frames(8); await q.clickBtn('Menu Utama');
    await q.page.waitForFunction(() => RR.sceneName === 'Menu', null, { timeout: 240000, polling: 500 }); q.check(true, 'Menu Utama returns to the menu');
  } catch (e) { console.log('FAILED:', e.message); q.errors.push('[exception] ' + e.message); await q.shot('99_failure').catch(() => {}); }
  const rrErr = await q.ev(() => RR.errors).catch(() => []); console.log('\nRR.errors:', rrErr.length ? rrErr : 'none', '\npage errors:', q.errors.length ? q.errors : 'none');
  await q.close(); process.exit(q.errors.length || rrErr.length ? 1 : 0);
})();
