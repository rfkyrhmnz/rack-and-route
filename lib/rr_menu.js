/* Rack & Route — Menu scene: animated 3D data-center backdrop, title, mission select, how-to, settings, about. */
(function (g) {
  'use strict';
  const RR = g.RR, U = RR.ui, W = RR.world, pal = RR.pal, u = RR.u;
  const M = { page: 'home', home: null, missions: null };

  RR.scenes.Menu = {
    init(scene) {
      // developer / QA shortcut: index.html?chapter=3 opens a chapter directly (runs inside the frame so the scene change is honoured)
      const jump = /[?&]chapter=([1-4])/.exec((typeof location !== 'undefined' && location.search) || '');
      if (jump && !RR._jumpedOnce) { RR._jumpedOnce = true; M.jumped = true; RR.state.chapter = +jump[1]; RR.go('Game'); return; } // only on first load
      M.jumped = false;
      U.reset(scene); W.reset(scene); W.labelsOn = false;
      W.buildRoom(11, 6, { rackGap: [] });
      // showcase devices + cables so the backdrop feels alive
      const isp = W.addDevice('isp', 1, 3, { name: 'ISP', noAnim: true, label: false });
      const r1 = W.addDevice('router', 3, 3, { name: 'R1', noAnim: true, label: false });
      const sw = W.addDevice('switch', 5, 3, { name: 'SW1', noAnim: true, label: false });
      const pcs = [[7, 1, 'lab'], [8, 3, 'admin'], [7, 5, 'tamu'], [9, 2, 'lab'], [9, 4, 'admin']].map(([c, r, dept], i) => W.addDevice('pc', c, r, { name: 'PC-' + (i + 1), dept, noAnim: true, label: false }));
      const srv = W.addDevice('server', 5, 1, { name: 'SRV', noAnim: true, label: false });
      const cb = [W.addCable(isp, r1), W.addCable(r1, sw), W.addCable(sw, srv), ...pcs.map((p) => W.addCable(sw, p))];
      cb.forEach((c, i) => c.setColor(i % 2 ? pal.accent2 : pal.accent));
      [isp, r1, sw, srv, ...pcs].forEach((d) => d.setStatus('ok'));
      M.devs = [isp, r1, sw, srv, ...pcs]; M.cables = cb; M.t = 0;
      W.cam.auto = 0; W.cam.gpitch = 47; W.cam.pitch = 47; W.cam.gdist = 1560; W.cam.dist = 1560; W.cam.gtx = W.cam.tx = 430; W.cam.gty = W.cam.ty = 340; W.cam.lock = true;
      W.setQuality(RR.store.data.settings.quality);

      U.vignette();
      buildHome();
      U.intro();
    },
    update(scene, dt) {
      if (M.jumped) return;
      M.t += dt;
      W.cam.gyaw = 15 * Math.sin(M.t * 0.17); W.cam.gpitch = 47 + 2.5 * Math.sin(M.t * 0.11);
      W.update(dt, null);
      U.update(dt);
      // ambient traffic
      if (M.cables && Math.floor(M.t * 1.3) !== M._last) {
        M._last = Math.floor(M.t * 1.3);
        const cbl = M.cables[Math.floor(Math.random() * M.cables.length)];
        const fwd = Math.random() > 0.5; W.sendAlong(fwd ? cbl.pts : cbl.pts.slice().reverse(), { color: Math.random() > 0.5 ? '#C9F7FF' : '#B8FFE8', speed: 260 + Math.random() * 160 });
      }
      if (RR.in.keyHit(RR.K.ESC) && M.page !== 'home' && !U.topScope()) showHome();
    },
  };

  // ------------------------------------------------------------------ home ----
  function clearPage() { if (M.home) { M.home.destroy(); M.home = null; } if (M.missions) { M.missions.destroy(); M.missions = null; } }
  function showHome() { clearPage(); M.page = 'home'; buildHome(); }

  function buildHome() {
    M.page = 'home';
    const root = new U.Group('HUD'); M.home = root; U.track(root);
    const X = 78, Y = 118;
    root.add(U.rect({ kind: 'gradh', x: 0, y: 0, w: 800, h: 720, color: '#03070D', opacity: 240, layer: 'HUD', z: -40 }));
    root.add(U.rect({ kind: 'solid', x: 40, y: 56, w: 2, h: 440, color: pal.accent, opacity: 60, layer: 'HUD' }));
    root.add(U.rect({ kind: 'solid', x: 39, y: 56, w: 4, h: 70, color: pal.accent, opacity: 255, layer: 'HUD' }));
    const live = root.add(U.rect({ kind: 'dot', x: 1000, y: 22, w: 9, h: 9, color: pal.good, layer: 'HUD' })); live.tick = () => live.op(live.main, Math.round(130 + 125 * Math.sin(U.clock * 4)));
    root.add(U.text({ x: 1016, y: 16, text: 'SYSTEM ONLINE', size: 12, font: 'monoB', color: pal.good, layer: 'HUD' }));
    // brand
    root.add(U.rect({ kind: 'logo', x: X, y: Y - 78, w: 60, h: 60, layer: 'HUD' }));
    root.add(U.text({ x: X + 76, y: Y - 74, text: 'MEDIA PEMBELAJARAN · JARINGAN KOMPUTER', size: 14, font: 'bodyB', color: pal.accent, layer: 'HUD' }));
    root.add(U.text({ x: X + 76, y: Y - 52, text: 'Simulasi 3D untuk Teknik Informatika', size: 14, font: 'body', color: pal.muted, layer: 'HUD' }));
    // title
    root.add(U.text({ x: X - 2, y: Y + 8, text: 'RACK', size: 92, font: 'disp', color: pal.text, layer: 'HUD' }));
    root.add(U.text({ x: X - 2, y: Y + 92, text: '&', size: 100, font: 'head', color: pal.accent2, layer: 'HUD' }));
    root.add(U.text({ x: X + 82, y: Y + 98, text: 'ROUTE', size: 92, font: 'disp', color: pal.accent, layer: 'HUD' }));
    root.add(U.text({ x: X, y: Y + 214, text: 'Jadilah arsitek data center: bangun topologi, rancang alamat IP, amankan VLAN, dan pecahkan insiden jaringan.', size: 18, font: 'body', color: pal.muted, w: 460, layer: 'HUD' }));
    // buttons
    const bx = X, by = Y + 300, bw = 300, bh = 54, gap = 14;
    root.add(U.button({ x: bx, y: by, w: bw, h: bh, label: 'MULAI MISI', icon: 'play', kind: 'primary', size: 24, onClick: showMissions, hotkey: RR.K.ENTER, tip: 'Pilih bab misi' }));
    root.add(U.button({ x: bx, y: by + bh + gap, w: 146, h: 44, label: 'Cara Main', icon: 'book', kind: 'secondary', size: 18, onClick: openHowTo }));
    root.add(U.button({ x: bx + 154, y: by + bh + gap, w: 146, h: 44, label: 'Tentang', icon: 'info', kind: 'secondary', size: 18, onClick: openAbout }));
    root.add(U.button({ x: bx, y: by + bh + gap + 54, w: 146, h: 44, label: 'Pengaturan', icon: 'gear', kind: 'secondary', size: 17, onClick: openSettings }));
    root.add(U.button({ x: bx + 154, y: by + bh + gap + 54, w: 146, h: 44, label: 'Ekspor Log', icon: 'download', kind: 'subtle', size: 17, tip: 'Unduh log aktivitas (JSON) untuk analisis belajar', onClick: () => { RR.tel.download() ? U.toast('Log aktivitas diunduh', 'good') : U.toast('Gagal mengunduh log', 'bad'); } }));
    // progress summary
    const done = Object.keys(RR.store.data.chapters).length, stars = Object.values(RR.store.data.chapters).reduce((a, c) => a + c.stars, 0);
    const chip = U.chip({ x: X, y: 676, text: `Progres: ${done}/4 bab · ${stars}/12 ★`, color: pal.fillDark, fg: pal.text, h: 28, size: 14, icon: 'star' });
    root.add(chip);
    root.add(U.text({ x: RR.W - 24, y: 686, text: 'v' + RR.VERSION + '  ·  GDevelop 3D', size: 13, font: 'mono', color: pal.dim, anchor: 'r', layer: 'HUD' }));
    root.setAlpha(0); RR.tw.run({ dur: 700, ease: 'outCubic', update: (k) => root.setAlpha(k) });
  }

  // ------------------------------------------------------------------ missions ----
  function showMissions() {
    clearPage(); M.page = 'missions';
    const root = new U.Group('HUD'); M.missions = root; U.track(root);
    root.add(U.rect({ kind: 'solid', x: 0, y: 0, w: RR.W, h: RR.H, color: '#02060B', opacity: 170, layer: 'HUD', z: -40 }));
    root.add(U.text({ x: 70, y: 48, text: 'PILIH MISI', size: 44, font: 'disp', color: pal.text, layer: 'HUD' }));
    root.add(U.text({ x: 72, y: 104, text: 'Selesaikan bab berurutan — tiap bab membuka bab berikutnya. Raih ★ untuk reputasi tertinggi.', size: 17, font: 'body', color: pal.muted, layer: 'HUD' }));
    root.add(U.button({ x: RR.W - 190, y: 50, w: 120, h: 42, label: 'Kembali', icon: 'left', kind: 'secondary', onClick: showHome, hotkey: RR.K.ESC }));
    const unlocked = RR.store.data.unlocked, cw = 270, ch = 440, gap = 24, x0 = (RR.W - (4 * cw + 3 * gap)) / 2, y0 = 160;
    RR.data.chapters.forEach((c, i) => {
      const x = x0 + i * (cw + gap), locked = c.id > unlocked, rec = RR.store.chapter(c.id);
      const card = U.panel({ x, y: y0, w: cw, h: ch, layer: 'HUD' }); root.add(card);
      root.add(U.rect({ kind: 'solid', x: x + 14, y: y0 + 14, w: cw - 28, h: 5, color: locked ? '#2A4560' : c.color, layer: 'HUD' }));
      root.add(U.text({ x: x + 22, y: y0 + 30, text: c.num, size: 54, font: 'disp', color: locked ? pal.dim : c.color, layer: 'HUD' }));
      root.add(U.icon({ name: locked ? 'lock' : c.icon, x: x + cw - 64, y: y0 + 36, size: 40, color: locked ? pal.dim : c.color, layer: 'HUD' }));
      root.add(U.text({ x: x + 22, y: y0 + 108, text: c.title, size: 30, font: 'head', color: locked ? pal.muted : pal.text, layer: 'HUD' }));
      root.add(U.text({ x: x + 22, y: y0 + 142, text: c.topic, size: 16, font: 'bodyB', color: locked ? pal.dim : c.color, w: cw - 44, layer: 'HUD' }));
      root.add(U.text({ x: x + 22, y: y0 + 190, text: c.story.length > 128 ? c.story.slice(0, 125).replace(/\s+\S*$/, '') + '…' : c.story, size: 13, font: 'body', color: pal.muted, w: cw - 44, layer: 'HUD' }));
      // difficulty pips
      for (let k = 0; k < 4; k++) root.add(U.rect({ kind: 'dot', x: x + 22 + k * 16, y: y0 + ch - 120, w: 10, h: 10, color: k < c.difficulty ? (locked ? pal.dim : c.color) : '#26344F', layer: 'HUD' }));
      root.add(U.text({ x: x + 22 + 4 * 16 + 4, y: y0 + ch - 126, text: 'Tingkat · ' + c.est, size: 13, font: 'body', color: pal.dim, layer: 'HUD' }));
      // stars
      for (let k = 0; k < 3; k++) root.add(U.icon({ name: 'star', x: x + 20 + k * 34, y: y0 + ch - 92, size: 28, color: k < rec.stars ? pal.warn : '#1E3550', layer: 'HUD' }));
      root.add(U.button({ x: x + 18, y: y0 + ch - 54, w: cw - 36, h: 40, label: locked ? 'Terkunci' : rec.plays ? 'Main Lagi' : 'Mulai', icon: locked ? 'lock' : 'play', kind: locked ? 'subtle' : 'primary', disabled: locked, tip: locked ? 'Selesaikan bab sebelumnya' : c.est, onClick: () => { RR.state.chapter = c.id; RR.tel.log('chapter_start', { id: c.id }); RR.go('Game'); } }));
      card.appear('up', i * 70, 24, 380);
    });
    root.add(U.text({ x: RR.W / 2, y: 648, text: 'Tip: gunakan klik-kanan + geser untuk memutar kamera 3D di dalam misi.', size: 14, font: 'body', color: pal.dim, anchor: 'c', layer: 'HUD' }));
  }

  // ------------------------------------------------------------------ modals ----
  function openHowTo() {
    const m = U.modal({ w: 760, h: 520, title: 'Cara Bermain', icon: 'book' });
    let y = m.bodyY + 4;
    RR.data.howto.forEach((h, i) => {
      m.add(U.icon({ name: h.icon, x: m.x0 + 30, y: y + 6, size: 30, color: pal.accent, layer: 'Modal', z: 102 }));
      m.add(U.text({ x: m.x0 + 76, y, text: h.t, size: 21, font: 'head', color: pal.text, layer: 'Modal', z: 102 }));
      const t = m.add(U.text({ x: m.x0 + 76, y: y + 25, text: h.b, size: 15, font: 'body', color: pal.muted, w: 640, layer: 'Modal', z: 102 }));
      y += 25 + Math.max(24, t.h) + 16;
    });
    m.add(U.button({ x: m.x0 + m.mw - 190, y: m.y0 + m.mh - 62, w: 160, h: 42, label: 'Mengerti', icon: 'check', kind: 'primary', layer: 'Modal', z: 102, onClick: () => m.close() }));
  }
  function openAbout() {
    const m = U.modal({ w: 820, h: 540, title: 'Tentang & Tujuan Pembelajaran', icon: 'info' });
    let y = m.bodyY;
    const A = RR.data.about;
    const p = m.add(U.text({ x: m.x0 + 32, y, text: A.purpose, size: 16, font: 'body', color: pal.text, w: 756, layer: 'Modal', z: 102 })); y += p.h + 18;
    m.add(U.text({ x: m.x0 + 32, y, text: 'Capaian pembelajaran', size: 20, font: 'head', color: pal.accent, layer: 'Modal', z: 102 })); y += 32;
    A.outcomes.forEach((o, i) => { m.add(U.icon({ name: 'check', x: m.x0 + 34, y: y + 1, size: 20, color: pal.good, layer: 'Modal', z: 102 })); const t = m.add(U.text({ x: m.x0 + 64, y, text: o, size: 15, font: 'body', color: pal.text, w: 720, layer: 'Modal', z: 102 })); y += t.h + 10; });
    y += 8; m.add(U.text({ x: m.x0 + 32, y, text: A.credit, size: 13, font: 'body', color: pal.dim, w: 756, layer: 'Modal', z: 102 }));
    m.add(U.button({ x: m.x0 + m.mw - 190, y: m.y0 + m.mh - 62, w: 160, h: 42, label: 'Tutup', kind: 'primary', layer: 'Modal', z: 102, onClick: () => m.close() }));
  }
  function openSettings() {
    const S = RR.store.data.settings;
    const m = U.modal({ w: 640, h: 540, title: 'Pengaturan', icon: 'gear' });
    let y = m.bodyY + 10; const lx = m.x0 + 34, rx = m.x0 + m.mw - 34;
    const row = (label, sub) => { m.add(U.text({ x: lx, y, text: label, size: 20, font: 'head', color: pal.text, layer: 'Modal', z: 102 })); m.add(U.text({ x: lx, y: y + 26, text: sub, size: 13, font: 'body', color: pal.muted, layer: 'Modal', z: 102 })); };
    row('Suara', 'Efek suara & dengung ruang server'); m.add(U.toggle({ x: rx - 46, y: y + 6, value: S.sound, layer: 'Modal', z: 102, onChange: (v) => { S.sound = v; RR.audio.setOn(v); RR.store.save(); } })); y += 64;
    row('Volume', 'Volume keseluruhan'); m.add(U.stepper({ x: rx - 160, y: y + 4, w: 160, h: 32, value: Math.round(S.volume * 10), min: 0, max: 10, fmt: (v) => v * 10 + '%', layer: 'Modal', z: 102, onChange: (v) => { S.volume = v / 10; RR.audio.setVolume(S.volume); RR.store.save(); RR.audio.play('click'); } })); y += 64;
    row('Efek visual penuh', 'Bloom, bayangan, lampu LED. Matikan bila komputer terasa berat.'); m.add(U.toggle({ x: rx - 46, y: y + 6, value: S.quality !== 'low', layer: 'Modal', z: 102, onChange: (v) => { S.quality = v ? 'high' : 'low'; W.setQuality(S.quality); RR.store.save(); } })); y += 64;
    row('Resolusi tajam (Full HD)', 'Render 1920×1080. Matikan di komputer lama (1280×720). Halaman dimuat ulang.'); m.add(U.toggle({ x: rx - 46, y: y + 6, value: RR.res === 'hd', layer: 'Modal', z: 102, onChange: (v) => { S.res = v ? 'hd' : 'sd'; RR.store.save(); try { location.reload(); } catch (e) { /* ignore */ } } })); y += 64;
    row('Data permainan', 'Hapus progres bab & bintang'); m.add(U.button({ x: rx - 150, y: y + 2, w: 150, h: 38, label: 'Reset Progres', icon: 'trash', kind: 'danger', layer: 'Modal', z: 102, onClick: () => { RR.store.reset(); U.toast('Progres direset', 'warn'); m.close(); showHome(); } }));
    m.add(U.button({ x: m.x0 + m.mw - 190, y: m.y0 + m.mh - 62, w: 160, h: 42, label: 'Selesai', icon: 'check', kind: 'primary', layer: 'Modal', z: 102, onClick: () => m.close() }));
  }
})(typeof window !== 'undefined' ? window : globalThis);
