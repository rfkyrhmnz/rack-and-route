/* Rack & Route — Game scene: shared HUD (top bar, contract, log), briefing / pause / quiz / result flow, scoring,
 * and chapter-1 "build" mode. Chapters 2–4 live in rr_modes.js and register into RR.game.modes. */
(function (g) {
  'use strict';
  const RR = g.RR, U = RR.ui, W = RR.world, S = RR.sim, D = RR.data, pal = RR.pal, u = RR.u;
  const G = (RR.game = { modes: {}, st: null });
  const ZH = 0; // default z for HUD widgets (creation order decides stacking)

  // ------------------------------------------------------------------ scene ----
  RR.scenes.Game = {
    init(scene) {
      const ch = D.chapters[(RR.state.chapter || 1) - 1];
      U.reset(scene); W.reset(scene);
      const st = (G.st = { ch, phase: 'brief', tool: 'select', obj: {}, objDetail: {}, errors: 0, hints: 0, steps: 0, t0: Date.now(), quizCorrect: 0, quizTotal: 0, ents: new Map(), logLines: [], ui: {}, counters: {}, finished: false, completed: false });
      W.buildRoom(ch.grid.cols, ch.grid.rows);
      W.setQuality(RR.store.data.settings.quality);
      U.vignette();
      buildTopBar(st); buildContract(st); buildLog(st); buildCamControls(st);
      st.mode = G.modes[ch.mode];
      if (!st.mode) throw new Error('mode not registered: ' + ch.mode);
      st.mode.init(st);
      G.refreshChips(st);
      bootIn(st);
      G.showBriefing(st);
      RR.tel.log('chapter_init', { id: ch.id });
    },
    update(scene, dt) {
      const st = G.st; if (!st) return;
      U.update(dt);
      const modal = !!U.topScope();
      if (RR.in.rpressed) G.camDrag = !U.overUI && !modal;
      if (RR.in.rreleased) G.camDrag = false;
      if (RR.in.pressed) G.panDrag = !U.overUI && !modal && RR.in.key(16);
      if (RR.in.mdown && !G.panDrag) G.panDrag = !U.overUI && !modal;
      if (!RR.in.down && !RR.in.mdown) G.panDrag = false;
      const camIn = modal ? null : { rdown: G.camDrag && RR.in.rdown, pan: G.panDrag, wheel: U.overUI ? 0 : RR.in.wheel };
      W.update(dt, camIn);
      if (!modal && RR.in.keyHit(RR.K.R)) W.resetCamera();
      if (st.phase === 'play' && st.mode.update) st.mode.update(st, dt);
      if (RR.in.keyHit(RR.K.ESC) && !modal && st.phase === 'play') { if (st.tool !== 'select' && st.mode.cancelTool) st.mode.cancelTool(st); else G.pause(st); }
      if (st.mode.always) st.mode.always(st, dt);
    },
  };

  /** HUD boot sequence: panels slide in one after another while a scan line wipes the screen. */
  function bootIn(st) {
    const A = (grp, dir, delay, dist) => { if (grp && grp.appear) grp.appear(dir, delay, dist || 44, 460); };
    const ui = st.ui;
    A(ui.top, 'down', 0, 30); A(ui.cam, 'down', 160, 24);
    A(ui.contract && ui.contract.card, 'left', 120, 54); A(ui.log && ui.log.card, 'left', 260, 54);
    A(ui.insp && ui.insp.card, 'right', 160, 54); A(ui.cfg && ui.cfg.card, 'right', 160, 54); A(ui.ticket && ui.ticket.card, 'right', 160, 54); A(ui.term && ui.term.card, 'right', 280, 54);
    A(ui.toolbar, 'up', 300, 44); A(ui.testbar, 'up', 300, 44); A(ui.diagbar, 'up', 300, 44); A(ui.planner && ui.planner.card, 'up', 220, 44);
    U.intro();
  }

  // ------------------------------------------------------------------ helpers ----
  G.log = function (st, text, tone) {
    const L = st.ui.log; if (!L) return;
    st.logLines.push({ text, tone: tone || 'info' }); if (st.logLines.length > L.rows.length) st.logLines.shift();
    const col = { info: pal.muted, ok: pal.good, bad: pal.bad, warn: pal.warn, hi: pal.accent };
    L.rows.forEach((r, i) => { const line = st.logLines[i - (L.rows.length - st.logLines.length)]; if (line) { r.set(line.text.length > 31 ? line.text.slice(0, 30) + '…' : line.text); r.color(col[line.tone]); } else r.set(''); });
  };
  G.refreshChips = function (st) {
    const c = st.ui.chips; if (!c) return;
    if (c.err) c.err.set(`Salah: ${st.errors}`, st.errors ? pal.fillBad : pal.fillDark, st.errors ? pal.bad : pal.muted);
    if (c.hint) c.hint.set(`Petunjuk: ${st.hints}`, pal.fillDark, pal.muted);
    if (c.money) c.money.set(u.money(G.budgetLeft ? G.budgetLeft(st) : 0), pal.fillWarn, pal.warn);
  };
  G.addError = function (st, why) { st.errors++; G.refreshChips(st); RR.tel.log('error', { why }); };

  // ------------------------------------------------------------------ top bar (thin HUD strip) ----
  function buildTopBar(st) {
    const ch = st.ch, root = new U.Group('HUD'); U.track(root);
    root.add(U.rect({ kind: 'gradvd', x: 0, y: 0, w: RR.W, h: 78, color: '#02060C', opacity: 235, layer: 'HUD' }));
    root.add(U.rect({ kind: 'solid', x: 14, y: 60, w: RR.W - 28, h: 1, color: pal.accent, opacity: 60, layer: 'HUD' }));
    root.add(U.rect({ kind: 'solid', x: 14, y: 59, w: 120, h: 3, color: pal.accent, opacity: 255, layer: 'HUD' }));
    root.add(U.rect({ kind: 'solid', x: RR.W - 134, y: 59, w: 120, h: 3, color: pal.accent, opacity: 255, layer: 'HUD' }));
    const blk = new U.Group('HUD'); blk.x = 0; blk.y = 0; blk.w = RR.W; blk.h = 64; U.blockers.push(blk); root.add(blk);
    root.add(U.button({ x: 18, y: 12, w: 40, h: 38, icon: 'home', kind: 'subtle', tip: 'Jeda / menu (Esc)', onClick: () => G.pause(st) }));
    root.add(U.chip({ x: 70, y: 20, text: 'BAB ' + ch.num, color: ch.color, h: 26, size: 14, font: 'monoB' }));
    const tt = root.add(U.text({ x: 168, y: 20, text: ch.title.toUpperCase(), size: 20, font: 'tech', color: pal.text, layer: 'HUD' }));
    root.add(U.text({ x: 168 + tt.w + 16, y: 24, text: '// ' + ch.name + '  ·  ' + ch.topic, size: 15, font: 'bodyB', color: pal.muted, layer: 'HUD' }));
    st.ui.chips = {};
    root.add(U.button({ x: 1222, y: 12, w: 40, h: 38, icon: 'pause', kind: 'subtle', tip: 'Jeda (Esc)', onClick: () => G.pause(st) }));
    let x = 1210;
    st.ui.chips.hint = root.add(U.chip({ x: x - 128, y: 20, text: 'PETUNJUK 0', color: pal.fillDark, fg: pal.muted, h: 26, size: 13, minW: 128, icon: 'info', font: 'monoB' })); x -= 138;
    st.ui.chips.err = root.add(U.chip({ x: x - 112, y: 20, text: 'SALAH 0', color: pal.fillDark, fg: pal.muted, h: 26, size: 13, minW: 112, icon: 'warn', font: 'monoB' })); x -= 122;
    if (ch.budget > 0) st.ui.chips.money = root.add(U.chip({ x: x - 140, y: 20, text: u.money(ch.budget), color: pal.fillWarn, fg: pal.warn, h: 26, size: 15, minW: 140, icon: 'coin', font: 'monoB' }));
    st.ui.top = root;
  }

  // ------------------------------------------------------------------ on-screen camera controls (trackpad / touch friendly) ----
  function buildCamControls(st) {
    const x = 296, y = 70, bw = 38, gap = 4, n = 5, w = n * bw + (n - 1) * gap + 16;
    const bar = U.panel({ x, y, w, h: 44, flat: true, layer: 'HUD' }); U.track(bar);
    const act = [
      ['left', 'Putar kamera ke kiri (Q)', () => { W.cam.gyaw -= 30; }], ['right', 'Putar kamera ke kanan (E)', () => { W.cam.gyaw += 30; }],
      ['plus', 'Perbesar (roda mouse)', () => { W.cam.gdist = u.clamp(W.cam.gdist * 0.84, W.cam.minD, W.cam.maxD); }], ['minus', 'Perkecil (roda mouse)', () => { W.cam.gdist = u.clamp(W.cam.gdist / 0.84, W.cam.minD, W.cam.maxD); }],
      ['rotate', 'Reset kamera (R)', () => W.resetCamera()],
    ];
    act.forEach(([ic, tip, fn], i) => bar.add(U.button({ x: x + 8 + i * (bw + gap), y: y + 6, w: bw, h: 32, icon: ic, kind: 'subtle', tip, sound: 'hover', onClick: fn })));
    st.ui.cam = bar;
  }

  // ------------------------------------------------------------------ contract panel ----
  function buildContract(st) {
    const ch = st.ch, x = 14, y = 74, w = 270;
    const card = U.card({ x, y, w, h: 100, title: 'Kontrak', icon: 'flag', layer: 'HUD' }); U.track(card);
    const rows = {}; let cy = card.bodyY - 6;
    const cl = card.add(U.text({ x: x + 20, y: cy, text: `${ch.client.name} · ${ch.client.owner}`, size: 13, font: 'bodyB', color: pal.accent, w: w - 36, layer: 'HUD' })); cy += cl.h + 8;
    // segmented progress (one segment per objective)
    const n = ch.objectives.length, gap = 4, sw = (w - 40 - gap * (n - 1)) / n, segs = [];
    ch.objectives.forEach((o, i) => segs.push(card.add(U.rect({ kind: 'solid', x: x + 20 + i * (sw + gap), y: cy, w: sw, h: 4, color: o.req ? '#1B3550' : '#3A3216', layer: 'HUD' })))); cy += 16;
    ch.objectives.forEach((o) => {
      const ic = card.add(U.icon({ name: o.req ? 'minus' : 'star', x: x + 18, y: cy + 1, size: 22, color: o.req ? pal.dim : '#8F6F1D', layer: 'HUD' }));
      const lb = card.add(U.text({ x: x + 48, y: cy, text: o.label, size: 14, font: 'bodyB', color: pal.text, w: w - 64, layer: 'HUD' }));
      const det = card.add(U.text({ x: x + 48, y: cy + lb.h + 1, text: '', size: 12, font: 'body', color: pal.muted, layer: 'HUD' }));
      const rh = lb.h + 16 + 10;
      card.add(U.hit({ x: x + 10, y: cy - 4, w: w - 20, h: rh, tip: () => (o.req ? '' : '★ BONUS — ') + o.tip + (st.objDetail[o.id] ? '\n→ ' + st.objDetail[o.id] : ''), layer: 'HUD' }));
      rows[o.id] = { ic, lb, det, y: cy, o, seg: segs[ch.objectives.indexOf(o)] };
      cy += rh;
    });
    cy += 4;
    const fin = card.add(U.button({ x: x + 18, y: cy, w: w - 36, h: 44, label: 'Selesaikan Kontrak', icon: 'check', kind: 'good', size: 18, disabled: true, tip: 'Penuhi semua syarat wajib terlebih dahulu', onClick: () => G.finish(st) })); cy += 52;
    card.add(U.button({ x: x + 18, y: cy, w: (w - 44) / 2, h: 34, label: 'Petunjuk', icon: 'info', kind: 'secondary', size: 15, tip: 'Dapatkan petunjuk (mengurangi skor)', onClick: () => G.hint(st) }));
    card.add(U.button({ x: x + 26 + (w - 44) / 2, y: cy, w: (w - 44) / 2, h: 34, label: 'Misi', icon: 'book', kind: 'secondary', size: 15, tip: 'Lihat ulang briefing misi', onClick: () => G.showBriefing(st, true) })); cy += 34 + 18;
    card.resize(w, cy - y);
    st.ui.contract = { card, rows, fin };
  }

  /** res: {id:bool}, detail:{id:string} */
  G.setObjectives = function (st, res, detail) {
    const C = st.ui.contract; if (!C) return;
    st.obj = Object.assign(st.obj, res); st.objDetail = Object.assign(st.objDetail, detail || {});
    let reqOk = true;
    for (const id in C.rows) {
      const r = C.rows[id], ok = !!st.obj[id];
      if (r.o.req && !ok) reqOk = false;
      const was = r.state; r.state = ok ? 'ok' : 'no';
      if (was !== r.state) {
        r.ic.set(ok ? 'check' : (r.o.req ? 'minus' : 'star')); r.ic.color(ok ? pal.good : (r.o.req ? pal.dim : '#8F6F1D')); r.lb.color(ok ? pal.text : pal.muted); r.seg.setColor(ok ? (r.o.req ? pal.good : pal.warn) : (r.o.req ? '#1B3550' : '#3A3216'));
        if (was && ok) { RR.audio.play('ok'); RR.tw.run({ dur: 400, ease: 'outBack', update: (k) => { r.ic.resize(22 * (0.5 + 0.5 * k + (1 - k) * 0.4)); } }); }
      }
      const d = detail && detail[id]; if (d !== undefined) { r.det.set(d); r.det.color(ok ? pal.good : (/belum|kurang|salah|rendah|masih|bukan|tidak/i.test(d) ? pal.warn : pal.muted)); }
    }
    st.reqOk = reqOk;
    const gate = st.mode && st.mode.canFinish ? st.mode.canFinish(st) : true;
    C.fin.setEnabled(reqOk && gate && !st.finished);
    C.fin.tip = !reqOk ? 'Penuhi semua syarat wajib terlebih dahulu' : !gate ? (st.mode.gateTip || 'Selesaikan langkah verifikasi dulu') : 'Kirim hasil kerjamu ke klien';
  };

  // ------------------------------------------------------------------ activity log ----
  function buildLog(st) {
    const x = 14, y = 584, w = 270, h = 88;
    const card = U.panel({ x, y, w, h, flat: false, layer: 'HUD' }); U.track(card);
    card.add(U.text({ x: x + 20, y: y + 8, text: 'AKTIVITAS', size: 11, font: 'monoB', color: pal.dim, layer: 'HUD' }));
    const rows = []; for (let i = 0; i < 4; i++) rows.push(card.add(U.text({ x: x + 20, y: y + 23 + i * 14.5, text: '', size: 12, font: 'mono', color: pal.muted, layer: 'HUD' })));
    st.ui.log = { card, rows };
  }

  // ------------------------------------------------------------------ hints / pause / briefing ----
  G.hint = function (st) {
    if (st.phase !== 'play') return;
    const ch = st.ch; const next = ch.objectives.filter((o) => !st.obj[o.id]).sort((a, b) => (b.req ? 1 : 0) - (a.req ? 1 : 0))[0];
    st.hints++; G.refreshChips(st); RR.tel.log('hint', { obj: next ? next.id : null });
    const extra = st.mode.hintFor ? st.mode.hintFor(st, next) : null;
    const txt = (next ? next.tip : 'Semua syarat sudah terpenuhi — tekan "Selesaikan Kontrak".') + (extra ? ' ' + extra : '');
    const m = U.modal({ w: 640, h: 300, title: 'Petunjuk', icon: 'info' });
    m.add(U.text({ x: m.x0 + 30, y: m.bodyY + 4, text: next ? next.label : 'Selesai!', size: 22, font: 'head', color: pal.accent, w: 580, layer: 'Modal', z: 102 }));
    m.add(U.text({ x: m.x0 + 30, y: m.bodyY + 40, text: txt, size: 17, font: 'body', color: pal.text, w: 580, layer: 'Modal', z: 102 }));
    m.add(U.text({ x: m.x0 + 30, y: m.y0 + m.mh - 70, text: 'Setiap petunjuk mengurangi 40 poin skor.', size: 13, font: 'body', color: pal.dim, layer: 'Modal', z: 102 }));
    m.add(U.button({ x: m.x0 + m.mw - 170, y: m.y0 + m.mh - 62, w: 140, h: 42, label: 'Oke', kind: 'primary', layer: 'Modal', z: 102, onClick: () => m.close() }));
  };

  G.pause = function (st) {
    if (U.topScope()) return;
    const m = U.modal({ w: 420, h: 440, title: 'Jeda', icon: 'pause' });
    let y = m.bodyY + 6; const bx = m.x0 + 30, bw = m.mw - 60;
    const btn = (label, icon, kind, fn) => { m.add(U.button({ x: bx, y, w: bw, h: 46, label, icon, kind, size: 19, layer: 'Modal', z: 102, onClick: fn })); y += 56; };
    btn('Lanjutkan', 'play', 'primary', () => m.close());
    btn('Ulangi Bab', 'rotate', 'secondary', () => { m.close(); RR.tel.log('restart', {}); RR.go('Game'); });
    btn('Cara Bermain', 'book', 'secondary', () => { const h = U.modal({ w: 700, h: 470, title: 'Cara Bermain', icon: 'book' }); let hy = h.bodyY + 2; D.howto.forEach((e) => { h.add(U.icon({ name: e.icon, x: h.x0 + 26, y: hy + 4, size: 26, color: pal.accent, layer: 'Modal', z: 102 })); h.add(U.text({ x: h.x0 + 64, y: hy, text: e.t, size: 19, font: 'head', color: pal.text, layer: 'Modal', z: 102 })); const t = h.add(U.text({ x: h.x0 + 64, y: hy + 22, text: e.b, size: 14, font: 'body', color: pal.muted, w: 610, layer: 'Modal', z: 102 })); hy += 22 + Math.max(20, t.h) + 12; }); });
    btn('Menu Utama', 'home', 'danger', () => { m.close(); RR.tel.log('quit', {}); RR.go('Menu'); });
    const S0 = RR.store.data.settings;
    m.add(U.text({ x: bx, y: y + 6, text: 'Suara', size: 17, font: 'headS', color: pal.muted, layer: 'Modal', z: 102 }));
    m.add(U.toggle({ x: bx + bw - 46, y: y + 4, value: S0.sound, layer: 'Modal', z: 102, onChange: (v) => { S0.sound = v; RR.audio.setOn(v); RR.store.save(); } }));
  };

  G.showBriefing = function (st, reopen) {
    const ch = st.ch;
    const m = U.modal({ w: 940, h: 560, title: `Briefing · ${ch.title}`, icon: 'flag', closeable: !!reopen, onClose: () => { if (st.phase === 'brief') G.start(st); } });
    const X = m.x0 + 30, Y = m.bodyY + 2;
    m.add(U.chip({ x: X, y: Y, text: 'BAB ' + ch.num, color: ch.color, h: 26, size: 14, font: 'monoB', layer: 'Modal', z: 102 }));
    m.add(U.text({ x: X + 90, y: Y + 2, text: ch.topic, size: 18, font: 'bodyB', color: ch.color, layer: 'Modal', z: 102 }));
    m.add(U.text({ x: X, y: Y + 40, text: `${ch.client.name}`, size: 34, font: 'head', color: pal.text, layer: 'Modal', z: 102 }));
    m.add(U.text({ x: X, y: Y + 78, text: `Klien: ${ch.client.owner}`, size: 14, font: 'bodyB', color: pal.muted, layer: 'Modal', z: 102 }));
    const story = m.add(U.text({ x: X, y: Y + 108, text: ch.story, size: 16, font: 'body', color: pal.text, w: 440, layer: 'Modal', z: 102 }));
    let gy = Y + 108 + story.h + 22;
    m.add(U.text({ x: X, y: gy, text: 'Tujuan pembelajaran', size: 18, font: 'head', color: pal.accent, layer: 'Modal', z: 102 })); gy += 30;
    ch.goals.forEach((t) => { m.add(U.icon({ name: 'check', x: X, y: gy + 1, size: 18, color: pal.good, layer: 'Modal', z: 102 })); const tt = m.add(U.text({ x: X + 28, y: gy, text: t, size: 14, font: 'body', color: pal.muted, w: 410, layer: 'Modal', z: 102 })); gy += tt.h + 6; });
    // right: objectives
    const RX = m.x0 + 520;
    m.add(U.rect({ kind: 'solid', x: RX - 22, y: Y, w: 1, h: m.mh - 150, color: pal.accent, opacity: 40, layer: 'Modal', z: 102 }));
    m.add(U.text({ x: RX, y: Y, text: 'Syarat kontrak', size: 20, font: 'head', color: pal.text, layer: 'Modal', z: 102 }));
    let oy = Y + 34;
    ch.objectives.forEach((o) => {
      m.add(U.icon({ name: o.req ? 'flag' : 'star', x: RX, y: oy + 1, size: 20, color: o.req ? pal.accent : pal.warn, layer: 'Modal', z: 102 }));
      const l = m.add(U.text({ x: RX + 30, y: oy, text: o.label, size: 15, font: 'bodyB', color: pal.text, w: 360, layer: 'Modal', z: 102 }));
      const t = m.add(U.text({ x: RX + 30, y: oy + l.h + 1, text: (o.req ? 'WAJIB · ' : 'BONUS · ') + o.tip, size: 12, font: 'body', color: pal.muted, w: 360, layer: 'Modal', z: 102 }));
      oy += l.h + t.h + 14;
    });
    if (ch.budget > 0) { m.add(U.chip({ x: RX, y: oy + 4, text: 'Anggaran ' + u.money(ch.budget), color: pal.fillWarn, fg: pal.warn, h: 28, size: 14, icon: 'coin', font: 'monoB', layer: 'Modal', z: 102 })); }
    m.add(U.button({ x: m.x0 + m.mw - 230, y: m.y0 + m.mh - 64, w: 200, h: 46, label: reopen ? 'Tutup' : 'MULAI', icon: 'play', kind: 'primary', size: 21, layer: 'Modal', z: 102, onClick: () => m.close() }));
  };
  G.start = function (st) { if (st.phase !== 'brief') return; st.phase = 'play'; st.t0 = Date.now(); RR.tel.log('chapter_play', { id: st.ch.id }); if (st.mode.onStart) st.mode.onStart(st); };

  // ------------------------------------------------------------------ finish: quiz -> result ----
  G.finish = function (st) {
    if (st.finished || !st.reqOk) return;
    st.finished = true; st.phase = 'result'; st.ui.contract.fin.setEnabled(false);
    if (st.mode.beforeFinish) st.mode.beforeFinish(st);
    RR.audio.play('success'); RR.tel.log('finish_request', { obj: st.obj, errors: st.errors, hints: st.hints });
    G.openQuiz(st, () => G.openResult(st));
  };

  G.openQuiz = function (st, done) {
    const qs = st.ch.quiz; let i = 0;
    const show = () => {
      const q = qs[i];
      const m = U.modal({ w: 820, h: 540, title: `Kuis Cepat · ${i + 1}/${qs.length}`, icon: 'help', closeable: false });
      const X = m.x0 + 32, Y = m.bodyY + 4;
      const qt = m.add(U.text({ x: X, y: Y, text: q.q, size: 21, font: 'head', color: pal.text, w: 756, layer: 'Modal', z: 102 }));
      let oy = Y + qt.h + 18; const btns = [];
      let answered = false;
      const why = m.add(U.text({ x: X, y: m.y0 + m.mh - 150, text: '', size: 14, font: 'body', color: pal.text, w: 756, layer: 'Modal', z: 102 }));
      const next = m.add(U.button({ x: m.x0 + m.mw - 220, y: m.y0 + m.mh - 64, w: 190, h: 44, label: i === qs.length - 1 ? 'Lihat Hasil' : 'Soal Berikut', icon: 'right', kind: 'primary', layer: 'Modal', z: 102, disabled: true, onClick: () => { m.close(); if (i < qs.length - 1) { i++; setTimeout(() => RR.try('quiz', show), 180); } else done(); } }));
      q.opts.forEach((o, k) => {
        const b = m.add(U.button({ x: X, y: oy, w: 756, h: 50, label: String.fromCharCode(65 + k) + '.  ' + o, kind: 'secondary', align: 'l', size: 17, layer: 'Modal', z: 102, onClick: () => {
          if (answered) return; answered = true; st.quizTotal++;
          const ok = k === q.ans; if (ok) st.quizCorrect++;
          btns.forEach((bb, kk) => { bb.st = Object.assign({}, bb.st, kk === q.ans ? { bg: '#1F7A59', fg: '#FFFFFF', hover: '#25936B' } : kk === k ? { bg: '#8A2F3A', fg: '#FFFFFF', hover: '#A33A47' } : { bg: pal.fillDark, fg: pal.dim, hover: pal.fillDark }); });
          why.set((ok ? 'Benar! ' : 'Belum tepat. ') + q.why); why.color(ok ? pal.good : pal.warn);
          RR.audio.play(ok ? 'ok' : 'warn'); RR.tel.log('quiz', { q: i, pick: k, ok }); next.setEnabled(true);
        } }));
        btns.push(b); oy += 58;
      });
    };
    show();
  };

  function scoreOf(st) {
    const ch = st.ch; if (st.mode.beforeScore) st.mode.beforeScore(st);
    const rows = []; let pts = 0;
    ch.objectives.forEach((o) => { const ok = !!st.obj[o.id]; const p = o.req ? 200 : 120; if (ok) pts += p; rows.push({ label: o.label, ok, pts: ok ? p : 0, req: o.req }); });
    const quiz = st.quizCorrect * 40; pts += quiz;
    let eff = 0; if (ch.budget > 0 && G.budgetLeft) eff = Math.max(0, Math.round(G.budgetLeft(st) * 0.3)); pts += eff;
    const pen = st.errors * 15 + st.hints * 40;
    const total = Math.max(0, pts - pen);
    const allReq = ch.objectives.filter((o) => o.req).every((o) => st.obj[o.id]), allBonus = ch.objectives.filter((o) => !o.req).every((o) => st.obj[o.id]);
    const flawless = st.errors <= 2 && st.hints === 0;
    const stars = allReq ? 1 + (allBonus ? 1 : 0) + (flawless ? 1 : 0) : 0;
    return { rows, quiz, eff, pen, total, stars, allBonus, flawless, time: Math.round((Date.now() - st.t0) / 1000) };
  }

  G.openResult = function (st) {
    const ch = st.ch, r = scoreOf(st);
    RR.store.recordChapter(ch.id, r.stars, r.total); RR.tel.log('result', { stars: r.stars, score: r.total, errors: st.errors, hints: st.hints, time: r.time, quiz: [st.quizCorrect, st.quizTotal], obj: st.obj });
    const m = U.modal({ w: 980, h: 620, title: 'Kontrak Selesai!', icon: 'trophy', closeable: false });
    const X = m.x0 + 34, Y = m.bodyY;
    m.add(U.text({ x: X, y: Y, text: `${ch.title} · ${ch.name}`, size: 28, font: 'head', color: pal.text, layer: 'Modal', z: 102 }));
    // stars
    const stars = []; for (let k = 0; k < 3; k++) stars.push(m.add(U.icon({ name: 'star', x: X + k * 62, y: Y + 40, size: 54, color: '#1E3550', layer: 'Modal', z: 102 })));
    for (let k = 0; k < r.stars; k++) RR.tw.run({ delay: 450 + k * 420, dur: 380, ease: 'outBack', update: (t) => { const sz = 54 + 16 * Math.sin(t * Math.PI); stars[k].resize(sz); stars[k].color(pal.warn); }, done: () => RR.audio.play('star', k) });
    const sc = m.add(U.text({ x: X + 200, y: Y + 42, text: '0', size: 56, font: 'disp', color: pal.accent, layer: 'Modal', z: 102 }));
    m.add(U.text({ x: X + 202, y: Y + 108, text: 'SKOR', size: 13, font: 'monoB', color: pal.dim, layer: 'Modal', z: 102 }));
    const cnt = { v: 0 }; RR.tw.run({ dur: 1100, delay: 200, ease: 'outCubic', update: (t) => sc.set(String(Math.round(r.total * t))) });
    // breakdown
    let by = Y + 142;
    m.add(U.text({ x: X, y: by, text: 'Rincian', size: 18, font: 'head', color: pal.accent, layer: 'Modal', z: 102 })); by += 28;
    r.rows.forEach((row) => { m.add(U.icon({ name: row.ok ? 'check' : 'cross', x: X, y: by + 1, size: 18, color: row.ok ? pal.good : pal.bad, layer: 'Modal', z: 102 })); const t = m.add(U.text({ x: X + 28, y: by, text: row.label, size: 14, font: 'body', color: row.ok ? pal.text : pal.muted, w: 330, layer: 'Modal', z: 102 })); m.add(U.text({ x: X + 400, y: by, text: row.ok ? '+' + row.pts : '0', size: 14, font: 'monoB', color: row.ok ? pal.good : pal.dim, anchor: 'r', layer: 'Modal', z: 102 })); by += Math.max(22, t.h + 4); });
    const line = (lab, val, col) => { m.add(U.text({ x: X + 28, y: by, text: lab, size: 14, font: 'body', color: pal.muted, layer: 'Modal', z: 102 })); m.add(U.text({ x: X + 400, y: by, text: val, size: 14, font: 'monoB', color: col, anchor: 'r', layer: 'Modal', z: 102 })); by += 22; };
    by += 4; line(`Kuis (${st.quizCorrect}/${st.quizTotal} benar)`, '+' + r.quiz, pal.good); if (ch.budget > 0) line('Efisiensi anggaran', '+' + r.eff, pal.good);
    line(`Kesalahan ×${st.errors} · petunjuk ×${st.hints}`, '−' + r.pen, r.pen ? pal.bad : pal.dim);
    m.add(U.chip({ x: X, y: by + 8, text: `Waktu ${Math.floor(r.time / 60)}m ${r.time % 60}d`, color: pal.fillDark, fg: pal.muted, h: 24, size: 13, icon: 'clock', layer: 'Modal', z: 102 }));
    m.add(U.chip({ x: X + 150, y: by + 8, text: r.stars === 3 ? 'Sempurna!' : r.stars === 2 ? 'Bonus lengkap' : 'Kontrak lulus', color: r.stars === 3 ? pal.fillGood : pal.fillDark, fg: r.stars === 3 ? pal.good : pal.muted, h: 24, size: 13, layer: 'Modal', z: 102 }));
    // learning notes (right)
    const RX = m.x0 + 500;
    m.add(U.rect({ kind: 'solid', x: RX - 24, y: Y + 4, w: 1, h: m.mh - 140, color: pal.accent, opacity: 40, layer: 'Modal', z: 102 }));
    m.add(U.text({ x: RX, y: Y, text: 'Catatan belajar', size: 20, font: 'head', color: pal.text, layer: 'Modal', z: 102 }));
    let ny = Y + 34;
    ch.notes.forEach((n) => { const p = m.add(U.panel({ x: RX, y: ny, w: 446, h: 100, flat: true, block: false, layer: 'Modal', z: 102 })); m.add(U.text({ x: RX + 14, y: ny + 8, text: n.t, size: 16, font: 'head', color: ch.color, layer: 'Modal', z: 103 })); const t = m.add(U.text({ x: RX + 14, y: ny + 30, text: n.b, size: 13, font: 'body', color: pal.muted, w: 418, layer: 'Modal', z: 103 })); p.resize(446, Math.max(60, t.h + 42)); ny += Math.max(60, t.h + 42) + 10; });
    // actions
    const by2 = m.y0 + m.mh - 66; const hasNext = ch.id < D.chapters.length;
    m.add(U.button({ x: m.x0 + 30, y: by2, w: 170, h: 46, label: 'Ulangi', icon: 'rotate', kind: 'secondary', size: 19, layer: 'Modal', z: 102, onClick: () => RR.go('Game') }));
    m.add(U.button({ x: m.x0 + 214, y: by2, w: 170, h: 46, label: 'Menu', icon: 'home', kind: 'secondary', size: 19, layer: 'Modal', z: 102, onClick: () => RR.go('Menu') }));
    m.add(U.button({ x: m.x0 + m.mw - 290, y: by2, w: 260, h: 46, label: hasNext ? 'Bab Berikutnya' : 'Selesai', icon: hasNext ? 'right' : 'trophy', kind: 'primary', size: 20, layer: 'Modal', z: 102, onClick: () => { if (hasNext) { RR.state.chapter = ch.id + 1; RR.go('Game'); } else RR.go('Menu'); } }));
  };

  // ================================================================== mode: build (chapter 1) ==
  const B = (G.modes.build = {});
  const cost = D.price;
  G.budgetLeft = (st) => (st.ch.budget > 0 && st.analysis ? st.analysis.remaining : st.ch.budget);

  function calcSpent(st) { return [...st.net.devs.values()].reduce((a, d) => a + (cost[d.kind] || 0), 0) + st.net.links.length * cost.cable; }

  B.init = function (st) {
    st.net = new S.Net(); st.links = new Map();
    for (const f of st.ch.fixed) B.addDevice(st, f.kind, f.c, f.r, { name: f.name, fixed: true, dept: f.dept });
    buildToolbar(st); buildInspector(st); B.recompute(st);
    G.log(st, 'Selamat datang! Susun jaringan Warnet Kilat.', 'hi');
  };
  B.addDevice = function (st, kind, c, r, o) {
    const e = W.addDevice(kind, c, r, o); st.net.add(e.id, kind, e.name); st.ents.set(e.id, e); return e;
  };
  B.cancelTool = function (st) { B.setTool(st, 'select'); };
  B.onStart = function () { RR.tw.run({ dur: 1, delay: 300, update() {}, done: () => W.resetCamera() }); };

  // ---- toolbar ----
  function buildToolbar(st) {
    const tools = [{ id: 'select', icon: 'cursor', label: 'Pilih', key: RR.K.V, tip: 'Pilih & lihat perangkat (V)' }];
    st.ch.palette.forEach((k, i) => tools.push({ id: 'place:' + k, kind: k, icon: D.devInfo[k].icon, label: D.devInfo[k].name, price: cost[k], key: RR.K.N1 + i, tip: `${D.devInfo[k].name} — ${u.money(cost[k])} (${i + 1})\n${D.devInfo[k].desc}` }));
    tools.push({ id: 'cable', icon: 'cable', label: 'Kabel', price: cost.cable, key: RR.K.C, tip: `Hubungkan dua perangkat — ${u.money(cost.cable)}/kabel (C)` });
    tools.push({ id: 'delete', icon: 'trash', label: 'Hapus', key: RR.K.X, tip: 'Hapus perangkat / kabel (X). Biaya dikembalikan penuh.' });
    const bw = 84, gap = 8, w = tools.length * bw + (tools.length - 1) * gap + 28, x0 = Math.round(RR.W / 2 - w / 2), y0 = 570;
    const bar = U.panel({ x: x0, y: y0, w, h: 72, layer: 'HUD' }); U.track(bar);
    st.ui.tools = {};
    tools.forEach((t, i) => {
      const bx = x0 + 14 + i * (bw + gap);
      const b = bar.add(U.button({ x: bx, y: y0 + 8, w: bw, h: 56, kind: 'tab', hotkey: t.key, tip: t.tip, onClick: () => B.setTool(st, t.id) }));
      b.add(U.icon({ name: t.icon, x: bx + bw / 2 - 12, y: y0 + 12, size: 24, color: pal.muted, layer: 'HUD' }));
      const lab = b.add(U.text({ x: bx + bw / 2, y: y0 + 41, text: t.label, size: 14, font: 'headS', color: pal.muted, anchor: 'c', layer: 'HUD' }));
      if (t.price) b.add(U.text({ x: bx + bw - 6, y: y0 + 11, text: '$' + t.price, size: 11, font: 'monoB', color: pal.warn, anchor: 'r', layer: 'HUD' }));
      b.t = t; b.lab = lab; b.icn = b.kids[0];
      st.ui.tools[t.id] = b;
    });
    st.ui.toolbar = bar; B.setTool(st, 'select');
  }
  B.setTool = function (st, id) {
    st.tool = id; st.cablePending = null; if (st.cablePendingEnt) { st.cablePendingEnt.setStatus && B.refreshStatus(st); st.cablePendingEnt = null; }
    for (const k in st.ui.tools) { const b = st.ui.tools[k], act = k === id; b.setActive(act); b.lab && b.lab.color(act ? '#FFFFFF' : pal.muted); b.icn && b.icn.color(act ? '#FFFFFF' : pal.muted); }
    W.showCell(null);
    if (st.ui.ghost) { st.ui.ghost.destroy(); st.ui.ghost = null; }
    const msg = { select: 'Mode pilih', cable: 'Klik perangkat pertama untuk kabel', delete: 'Klik objek yang ingin dihapus' }[id] || ('Letakkan ' + id.replace('place:', ''));
    st.hintText && st.hintText.set(msg);
    G.setHintBar(st, id === 'select' ? '' : id === 'cable' ? 'Kabel: klik perangkat pertama, lalu perangkat kedua · Esc batal' : id === 'delete' ? 'Hapus: klik perangkat atau kabel · Esc batal' : 'Klik sel lantai kosong untuk meletakkan · Esc batal');
  };
  G.setHintBar = function (st, text) {
    if (!st.ui.hintbar) { const t = U.text({ x: RR.W / 2, y: 546, text: '', size: 15, font: 'bodyB', color: pal.accent, anchor: 'c', layer: 'HUD' }); st.ui.hintbar = t; U.track(t); }
    st.ui.hintbar.set(text); st.ui.hintbar.setVisible(!!text);
  };

  // ---- inspector ----
  function buildInspector(st) {
    const x = 1016, y = 72, w = 250, h = 330;
    const card = U.card({ x, y, w, h, title: 'Inspektur', icon: 'search', layer: 'HUD' }); U.track(card);
    st.ui.insp = { card, x, y, w, h, body: null };
    B.inspect(st, null);
  }
  B.inspect = function (st, target) {
    const I = st.ui.insp; if (I.body) { I.body.destroy(); I.body = null; }
    const body = new U.Group('HUD'); U.track(body); I.body = body; const x = I.x + 18; let y = I.card.bodyY - 4;
    const T = (txt, size, font, col, w) => { const t = U.text({ x, y, text: txt, size, font, color: col, w: w || I.w - 36, layer: 'HUD' }); body.add(t); y += t.h + 6; return t; };
    if (!target) {
      T('Klik perangkat atau kabel untuk melihat detailnya.', 14, 'body', pal.muted);
      y += 8; T('Kamera', 13, 'monoB', pal.dim);
      T('Klik-kanan + geser: putar\nRoda mouse: zoom\nKlik-tengah / Shift+geser / WASD: geser\nQ / E: putar · R: reset', 13, 'body', pal.muted);
      y += 6; const a = st.analysis; if (a) { T('Ringkasan', 13, 'monoB', pal.dim); T(`PC online: ${a.per.filter((p) => p.reach).length}/${a.per.length}\nBandwidth terendah: ${Math.round(a.worstBw)} Mbps\nBiaya terpakai: ${u.money(a.spent)}`, 14, 'body', pal.text); }
    } else if (target.kind) { // device
      const e = target, inf = D.devInfo[e.kind], deg = st.net.degree(e.id), max = S.PORTS[e.kind];
      body.add(U.icon({ name: inf.icon, x: I.x + I.w - 18 - 34, y: y - 4, size: 34, color: e.accent, layer: 'HUD' }));
      T(e.name, 26, 'head', pal.text); T(inf.name + ' · ' + inf.layer, 13, 'bodyB', e.accent);
      y += 4; T(inf.desc, 13, 'body', pal.muted);
      y += 4; body.add(U.text({ x, y, text: `Port terpakai ${deg}/${max}`, size: 13, font: 'monoB', color: pal.text, layer: 'HUD' })); y += 20;
      body.add(U.bar({ x, y, w: I.w - 36, h: 8, value: deg / max, color: deg >= max ? pal.warn : pal.accent, layer: 'HUD' })); y += 18;
      const nb = st.net.neighbors(e.id).map((id) => st.net.devs.get(id).name);
      T('Terhubung ke: ' + (nb.length ? nb.join(', ') : '—'), 13, 'body', pal.muted);
      if (e.kind === 'pc' && st.analysis) { const p = st.analysis.per.find((q) => q.id === e.id); if (p) { y += 2; T(p.reach ? `Internet: ✓  ·  ${Math.round(p.bw)} Mbps` : 'Internet: ✗ belum terhubung', 14, 'bodyB', p.reach ? (p.bw >= 50 ? pal.good : pal.warn) : pal.bad); } }
      if (!e.fixed) { y += 6; body.add(U.button({ x, y, w: I.w - 36, h: 36, label: 'Hapus perangkat', icon: 'trash', kind: 'danger', size: 15, layer: 'HUD', onClick: () => B.removeEntity(st, e) })); }
    } else { // cable
      const lk = st.net.links.find((l) => l.id === target.data.linkId); if (!lk) return;
      const A = st.net.devs.get(lk.a), Bd = st.net.devs.get(lk.b);
      T('Kabel UTP', 26, 'head', pal.text); T(`${A.name}  ↔  ${Bd.name}`, 15, 'bodyB', pal.accent);
      y += 4; body.add(U.chip({ x, y, text: lk.cable === 'straight' ? 'STRAIGHT-THROUGH' : 'CROSSOVER', color: lk.ok ? pal.fillGood : pal.fillBad, fg: lk.ok ? pal.good : pal.bad, h: 24, size: 12, font: 'monoB' })); y += 34;
      T(lk.ok ? 'Jenis kabel sudah tepat: link aktif.' : `Jenis kabel salah! ${A.name} (${D.devInfo[A.kind].name}) ↔ ${Bd.name} (${D.devInfo[Bd.kind].name}) seharusnya memakai ${lk.need === 'straight' ? 'STRAIGHT-THROUGH' : 'CROSSOVER'}. Link tidak aktif.`, 13, 'body', lk.ok ? pal.muted : pal.warn);
      y += 6; body.add(U.button({ x, y, w: I.w - 36, h: 36, label: 'Hapus kabel', icon: 'trash', kind: 'danger', size: 15, layer: 'HUD', onClick: () => B.removeEntity(st, target) }));
    }
    st.inspTarget = target;
  };

  // ---- placement / linking / removal ----
  const NAMEPFX = { router: 'R', switch: 'SW', hub: 'HUB' };
  B.place = function (st, kind, cell) {
    if (W.deviceAt(cell.c, cell.r)) { U.toast('Sel itu sudah terisi.', 'warn'); RR.audio.play('error'); return; }
    const price = cost[kind];
    if (calcSpent(st) + price > st.ch.budget) { U.toast(`Anggaran tidak cukup (butuh ${u.money(price)}).`, 'bad'); RR.audio.play('error'); G.addError(st, 'budget'); return; }
    st.counters[kind] = (st.counters[kind] || 0) + 1;
    const e = B.addDevice(st, kind, cell.c, cell.r, { name: NAMEPFX[kind] + st.counters[kind] });
    st.steps++; RR.audio.play('place'); G.log(st, `+ ${e.name} (${D.devInfo[kind].name}) −${u.money(price)}`, 'info'); RR.tel.log('place', { kind, c: cell.c, r: cell.r });
    B.recompute(st); W.select(e); B.inspect(st, e); B.setTool(st, 'select');
  };
  B.removeEntity = function (st, target) {
    RR.audio.play('remove');
    if (target.kind) { if (target.fixed) { U.toast('Perangkat milik klien tidak bisa dihapus.', 'warn'); return; } const nm = target.name; st.net.remove(target.id); st.ents.delete(target.id); W.removeDevice(target); G.log(st, `− ${nm} dihapus (refund)`, 'warn'); RR.tel.log('remove', { name: nm }); }
    else { st.net.unlink(target.data.linkId); st.links.delete(target.data.linkId); W.removeCable(target); G.log(st, '− Kabel dihapus (refund)', 'warn'); RR.tel.log('remove_cable', {}); }
    st.links.forEach((c, id) => { if (!W.cables.includes(c)) st.links.delete(id); });
    W.select(null); B.inspect(st, null); B.recompute(st);
  };
  B.tryCable = function (st, a, b) {
    const chk = st.net.canLink(a.id, b.id);
    if (!chk.ok) { U.toast(chk.reason, 'warn'); RR.audio.play('error'); G.addError(st, 'link:' + chk.reason); return; }
    if (calcSpent(st) + cost.cable > st.ch.budget) { U.toast('Anggaran tidak cukup untuk kabel.', 'bad'); RR.audio.play('error'); return; }
    openCableChooser(st, a, b, (type) => {
      const res = st.net.link(a.id, b.id, type); if (!res.ok) return;
      const cb = W.addCable(a, b, { data: { linkId: res.link.id } }); st.links.set(res.link.id, cb);
      st.steps++; RR.tel.log('cable', { a: a.name, b: b.name, type, correct: res.link.ok });
      if (res.link.ok) { RR.audio.play('connect'); G.log(st, `Kabel ${a.name}↔${b.name}: ${type} ✓`, 'ok'); W.sendChain([a, b], { color: '#B8FFE8', speed: 420 }); }
      else { RR.audio.play('error'); G.addError(st, 'cable_type'); G.log(st, `Kabel ${a.name}↔${b.name} SALAH jenis!`, 'bad'); U.toast('Jenis kabel salah — link tidak aktif. Periksa tabel aturan kabel.', 'bad'); }
      B.recompute(st);
    });
  };

  function openCableChooser(st, a, b, onPick) {
    const m = U.modal({ w: 700, h: 470, title: 'Pilih Jenis Kabel', icon: 'cable', onClose: () => { st.cablePending = null; B.refreshStatus(st); } });
    const X = m.x0 + 30, Y = m.bodyY;
    m.add(U.text({ x: X, y: Y, text: `${a.name}  ↔  ${b.name}`, size: 26, font: 'head', color: pal.text, layer: 'Modal', z: 102 }));
    m.add(U.text({ x: X, y: Y + 34, text: `${D.devInfo[a.kind].name} ke ${D.devInfo[b.kind].name} — kabel UTP mana yang tepat?`, size: 15, font: 'body', color: pal.muted, w: 630, layer: 'Modal', z: 102 }));
    const opts = [{ id: 'straight', t: 'Straight-through', d: 'Urutan pin sama di kedua ujung (T568B–T568B). Untuk perangkat BERBEDA jenis.' }, { id: 'cross', t: 'Crossover', d: 'Pin kirim/terima disilang (T568A–T568B). Untuk perangkat SEJENIS.' }];
    opts.forEach((o, i) => {
      const bx = X + i * 326;
      m.add(U.panel({ x: bx, y: Y + 76, w: 308, h: 150, flat: true, block: false, layer: 'Modal', z: 102 }));
      m.add(U.text({ x: bx + 16, y: Y + 88, text: o.t, size: 22, font: 'head', color: pal.accent, layer: 'Modal', z: 103 }));
      m.add(U.text({ x: bx + 16, y: Y + 120, text: o.d, size: 13, font: 'body', color: pal.muted, w: 276, layer: 'Modal', z: 103 }));
      m.add(U.button({ x: bx + 16, y: Y + 176, w: 276, h: 40, label: 'Pakai ' + o.t, icon: 'plug', kind: 'primary', size: 16, layer: 'Modal', z: 103, onClick: () => { m.close(); onPick(o.id); } }));
    });
    m.add(U.text({ x: X, y: Y + 244, text: 'Tabel aturan (kabel klasik):', size: 14, font: 'bodyB', color: pal.text, layer: 'Modal', z: 102 }));
    D.cableRules.forEach((r, i) => { m.add(U.text({ x: X + 6, y: Y + 270 + i * 24, text: '•  ' + r[0], size: 14, font: 'body', color: pal.muted, layer: 'Modal', z: 102 })); m.add(U.text({ x: X + 620, y: Y + 270 + i * 24, text: r[1], size: 14, font: 'bodyB', color: r[1] === 'Crossover' ? pal.warn : pal.good, anchor: 'r', layer: 'Modal', z: 102 })); });
  }

  // ---- analysis -> visuals ----
  B.refreshStatus = function (st) {
    const a = st.analysis; if (!a) return;
    for (const e of st.ents.values()) {
      let s = 'dim', sub = '';
      if (e.kind === 'pc') { const p = a.per.find((q) => q.id === e.id); s = p && p.reach ? (p.bw >= 50 ? 'ok' : 'warn') : st.net.degree(e.id) ? 'bad' : 'dim'; sub = p && p.reach ? `${Math.round(p.bw)} Mbps` : ''; }
      else if (e.kind === 'isp') s = st.net.degree(e.id) ? 'ok' : 'dim';
      else s = st.net.degree(e.id) >= 2 ? 'ok' : st.net.degree(e.id) ? 'warn' : 'dim';
      e.setStatus(s); if (e.kind === 'pc') e.setSub(sub, s === 'ok' ? pal.good : pal.warn); else if (!e.fixed || e.kind !== 'isp') e.setSub(e.kind === 'pc' ? '' : `${st.net.degree(e.id)}/${S.PORTS[e.kind]} port`, pal.muted);
    }
    st.links.forEach((cb, id) => { const lk = st.net.links.find((l) => l.id === id); if (!lk) return; const hubby = [lk.a, lk.b].some((n) => st.net.devs.get(n).kind === 'hub'); cb.setColor(!lk.ok ? pal.bad : hubby ? pal.warn : pal.good); });
  };
  B.recompute = function (st) {
    const a = (st.analysis = S.analyzeBuild(st.net, cost, st.ch.budget));
    const wrong = st.net.links.filter((l) => !l.ok).length;
    const per = a.per;
    const detail = {
      inet: `${per.filter((p) => p.reach).length}/${per.length} PC online`,
      bw: per.every((p) => p.reach) ? `Terendah ${Math.round(a.worstBw)} Mbps${a.worstBw < 50 ? ' (kurang)' : ''}` : 'Hubungkan semua PC dulu',
      cable: wrong ? `${wrong} kabel salah jenis` : st.net.links.length ? 'Semua kabel tepat' : 'Belum ada kabel',
      star: a.centre ? `Pusat: ${a.centre.name}` : 'Belum ada pusat tunggal',
      budget: `Sisa ${u.money(a.remaining)}`,
    };
    G.setObjectives(st, a.objective, detail);
    B.refreshStatus(st); G.refreshChips(st);
    if (st.ui.insp && (!st.inspTarget || st.inspTarget.kind || st.net.links.find((l) => st.inspTarget.data && l.id === st.inspTarget.data.linkId))) B.inspect(st, st.inspTarget || null);
    st.traffic = a.per.filter((p) => p.reach && p.path).map((p) => p.path.map((id) => st.ents.get(id)).filter(Boolean));
  };

  // ---- per-frame interaction ----
  B.update = function (st, dt) {
    const mx = RR.in.x, my = RR.in.y;
    const over = U.overUI;
    const pk = over ? { dev: null, cable: null, cell: null } : W.pick(mx, my);
    W.setHover(st.tool === 'place:' + (pk.dev && pk.dev.kind) ? null : pk.dev);
    U.cursorOverride = pk.dev || pk.cable ? 'pointer' : 'default';
    // placement preview
    if (st.tool.startsWith('place:')) {
      const cell = pk.cell; const free = cell && !W.deviceAt(cell.c, cell.r);
      W.showCell(over ? null : cell, free ? pal.good : pal.bad);
      if (!over && RR.in.pressed && cell) B.place(st, st.tool.slice(6), cell);
    } else if (st.tool === 'select') {
      W.showCell(null);
      if (!over && RR.in.pressed) {
        if (pk.dev) { W.select(pk.dev); B.inspect(st, pk.dev); RR.audio.play('hover'); }
        else if (pk.cable) { W.select(null); B.inspect(st, pk.cable); st.inspTarget = pk.cable; RR.audio.play('hover'); }
        else { W.select(null); B.inspect(st, null); }
      }
    } else if (st.tool === 'cable') {
      if (!over && RR.in.pressed && pk.dev) {
        if (!st.cablePending) { st.cablePending = pk.dev; pk.dev.setStatus('info'); W.select(pk.dev); RR.audio.play('click'); G.setHintBar(st, `Kabel dari ${pk.dev.name}: klik perangkat tujuan · Esc batal`); }
        else if (st.cablePending === pk.dev) { st.cablePending = null; W.select(null); G.setHintBar(st, 'Kabel: klik perangkat pertama, lalu perangkat kedua · Esc batal'); }
        else { const a = st.cablePending; st.cablePending = null; W.select(null); B.refreshStatus(st); G.setHintBar(st, 'Kabel: klik perangkat pertama, lalu perangkat kedua · Esc batal'); B.tryCable(st, a, pk.dev); }
      }
    } else if (st.tool === 'delete') {
      if (!over && RR.in.pressed) { if (pk.dev) B.removeEntity(st, pk.dev); else if (pk.cable) B.removeEntity(st, pk.cable); }
    }
    // ambient traffic along working paths
    st.tAcc = (st.tAcc || 0) + dt;
    if (st.tAcc > 0.8 && st.traffic && st.traffic.length) { st.tAcc = 0; const path = st.traffic[Math.floor(Math.random() * st.traffic.length)]; W.sendChain(path, { color: '#C9F7FF', speed: 300 }); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
