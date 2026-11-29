const { launch } = require('./lib.cjs');
const SH = require('path').join(require('os').tmpdir(), 'rr-qa', 'qa_ui');
(async () => {
  const q = await launch(require('path').join(__dirname, '..', '..', 'build'), { shots: SH });
  await q.frames(10); await q.shot('01_menu');
  await q.clickBtn('Cara Main'); await q.frames(14); await q.shot('02_howto'); await q.key('Escape'); await q.frames(6);
  if (await q.ev(() => !!RR.ui.topScope())) await q.clickBtn('Mengerti'); await q.frames(10);
  await q.clickBtn('Tentang'); await q.frames(14); await q.shot('03_about'); await q.clickBtn('Tutup'); await q.frames(10);
  await q.clickBtn('Pengaturan'); await q.frames(14); await q.shot('04_settings'); await q.clickBtn('Selesai'); await q.frames(10);
  console.log('errors', JSON.stringify(await q.ev(() => RR.errors)), JSON.stringify(q.errors));
  await q.close();
})();
