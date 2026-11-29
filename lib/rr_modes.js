/* Rack & Route — chapter modes 2–4: VLSM planner ("plan"), VLAN/trunk/ACL configuration ("configure"), incident diagnosis ("diagnose"). */
(function (g) {
  'use strict';
  const RR = g.RR, U = RR.ui, W = RR.world, S = RR.sim, D = RR.data, G = RR.game, pal = RR.pal, u = RR.u;
  const VCOL = { 1: '#7E9BB8', 10: RR.dept.admin.color, 20: RR.dept.lab.color, 30: RR.dept.tamu.color };
  const VLAN_STEPS = [1, 10, 20, 30];

  // ---- shared: wired network scene for chapters 3 & 4 -------------------------------------------
  function buildWired(st, fixed) {
    st.ents = new Map(); st.byName = {};
    for (const f of fixed) { const e = W.addDevice(f.kind, f.c, f.r, { name: f.name, fixed: true, dept: f.dept, data: { port: f.port } }); st.ents.set(e.name, e); st.byName[f.name] = e; }
    const isp = st.byName.ISP, r1 = st.byName.R1, sw = st.byName.SW1;
    st.cISP = W.addCable(isp, r1); st.cUp = W.addCable(r1, sw); st.cPc = {};
    for (const f of fixed) if (f.kind === 'pc') st.cPc[f.name] = W.addCable(st.byName[f.name], sw);
    st.pcs = fixed.filter((f) => f.kind === 'pc').map((f) => ({ name: f.name, dept: f.dept, port: f.port }));
  }
  const chipTabs = (card, x, y, labels, onPick) => {
    const tabs = []; const w = (card.w - 36 - (labels.length - 1) * 6) / labels.length;
    labels.forEach((l, i) => { const b = card.add(U.button({ x: x + i * (w + 6), y, w, h: 32, label: l, kind: 'tab', size: 16, onClick: () => onPick(i) })); tabs.push(b); });
    return tabs;
  };

  // ================================================================================================
  // Chapter 2 — VLSM planner
  // ================================================================================================
  const P = (G.modes.plan = {});
  P.init = function (st) {
    const ch = st.ch;
    const mk = (kind, name, c, r, dept) => { const e = W.addDevice(kind, c, r, { name, fixed: true, dept, noAnim: false, label: kind === 'pc' ? false : undefined }); st.ents.set(name, e); return e; };
    const isp = mk('isp', 'ISP', 0, 3), r1 = mk('router', 'R1', 2, 3), sw = mk('switch', 'SW1', 4, 3);
    W.addCable(isp, r1); W.addCable(r1, sw);
    st.zones = {};
    ch.layout.zones.forEach((z) => {
      const col = RR.dept[z.dept].color; W.addZone(z.c0, z.r0, z.c1, z.r1, col);
      const a = mk('pc', RR.dept[z.dept].short + '-1', z.c0, z.r0, z.dept), b = mk('pc', RR.dept[z.dept].short + '-2', z.c1, z.r1, z.dept);
      W.addCable(a, sw); W.addCable(b, sw);
      [a, b].forEach((e) => e.setStatus('warn'));
      st.zones[z.dept] = { z, cx: (W.cellX(z.c0) + W.cellX(z.c1)) / 2, cy: (W.cellY(z.r0) + W.cellY(z.r1)) / 2 };
    });
    [isp, r1, sw].forEach((e) => e.setStatus('ok'));
    // zone labels (floating chips over each zone)
    for (const dept in st.zones) {
      const zz = st.zones[dept], grp = new U.Group('Labels'); U.track(grp);
      grp.bg = U.rect({ kind: 'tag', x: 0, y: 0, w: 120, h: 40, color: pal.fillDark, opacity: 225, layer: 'Labels' });
      grp.t1 = U.text({ x: 0, y: 0, text: RR.dept[dept].name, size: 15, font: 'headS', color: RR.dept[dept].color, layer: 'Labels' });
      grp.t2 = U.text({ x: 0, y: 0, text: '', size: 12, font: 'mono', color: pal.muted, layer: 'Labels' });
      grp.add(grp.bg); grp.add(grp.t1); grp.add(grp.t2); zz.lbl = grp;
    }
    st.prefixes = { lab: 28, tamu: 28, admin: 28, link: 30 };
    W.cam.gdist = W.cam.dist = 1540; W.cam.gpitch = W.cam.pitch = 58; W.cam.gty = W.cam.ty = W.cam.ty + 150; W.homeCam.dist = 1540; W.homeCam.pitch = 58; W.homeCam.ty = W.cam.ty;
    buildPlanner(st);
    P.recompute(st);
    G.log(st, 'Atur prefix tiap subnet pada panel di bawah.', 'hi');
  };
  P.onStart = function () { W.resetCamera(); };

  function buildPlanner(st) {
    const ch = st.ch, x = 296, y = 330, w = 970, h = 302;
    const card = U.card({ x, y, w, h, title: 'Perencana Subnet (VLSM)', icon: 'subnet', layer: 'HUD' }); U.track(card);
    const blk = ch.block;
    card.add(U.chip({ x: x + 330, y: y + 12, text: `Blok ISP ${blk.base}/${blk.prefix} · ${S.ip.size(blk.prefix)} alamat`, color: pal.fillDark, fg: pal.text, h: 26, size: 14, font: 'monoB' }));
    st.ui.stats = card.add(U.text({ x: x + w - 18, y: y + 74 + 4 * 40 + 2, text: '', size: 13, font: 'bodyB', color: pal.muted, anchor: 'r', layer: 'HUD' }));
    const cols = { name: 18, need: 170, pfx: 222, usable: 366, cidr: 424, range: 588, bcast: 704, status: 834 };
    const hy = y + 54;
    [['DEPARTEMEN', 'name'], ['HOST', 'need'], ['PREFIX', 'pfx'], ['USABLE', 'usable'], ['ALAMAT JARINGAN', 'cidr'], ['RANGE HOST', 'range'], ['BROADCAST', 'bcast'], ['STATUS', 'status']].forEach(([t, k]) => card.add(U.text({ x: x + cols[k], y: hy, text: t, size: 11, font: 'monoB', color: pal.dim, layer: 'HUD' })));
    st.ui.rows = {};
    ch.requests.forEach((q, i) => {
      const ry = y + 74 + i * 40, col = q.dept ? RR.dept[q.dept].color : pal.accent2;
      card.add(U.panel({ x: x + 10, y: ry, w: w - 20, h: 36, flat: true, block: false, layer: 'HUD' }));
      card.add(U.rect({ kind: 'dot', x: x + cols.name, y: ry + 13, w: 10, h: 10, color: col, layer: 'HUD' }));
      card.add(U.text({ x: x + cols.name + 18, y: ry + 8, text: q.label, size: 15, font: 'bodyB', color: pal.text, layer: 'HUD' }));
      card.add(U.text({ x: x + cols.need, y: ry + 7, text: String(q.hosts), size: 16, font: 'monoB', color: pal.text, layer: 'HUD' }));
      const row = { q, col };
      row.step = card.add(U.stepper({ x: x + cols.pfx, y: ry + 3, w: 130, h: 30, value: st.prefixes[q.id], min: 24, max: 30, invert: true, minusTip: 'Subnet lebih KECIL (prefix membesar)', plusTip: 'Subnet lebih BESAR (prefix mengecil)', fmt: (v) => '/' + v, size: 16, layer: 'HUD', onChange: (v) => { st.prefixes[q.id] = v; st.steps++; RR.tel.log('prefix', { id: q.id, prefix: v }); P.recompute(st); } }));
      row.usable = card.add(U.text({ x: x + cols.usable, y: ry + 8, text: '', size: 15, font: 'monoB', color: pal.text, layer: 'HUD' }));
      row.cidr = card.add(U.text({ x: x + cols.cidr, y: ry + 8, text: '', size: 14, font: 'mono', color: pal.accent, layer: 'HUD' }));
      row.range = card.add(U.text({ x: x + cols.range, y: ry + 8, text: '', size: 14, font: 'mono', color: pal.muted, layer: 'HUD' }));
      row.bcast = card.add(U.text({ x: x + cols.bcast, y: ry + 8, text: '', size: 14, font: 'mono', color: pal.muted, layer: 'HUD' }));
      row.status = card.add(U.chip({ x: x + cols.status, y: ry + 6, text: '—', color: pal.fillDark, fg: pal.muted, h: 24, size: 13, minW: 110 }));
      card.add(U.hit({ x: x + cols.usable - 4, y: ry, w: 70, h: 36, tip: () => `Host usable = 2^(32−${st.prefixes[q.id]}) − 2 = ${S.ip.hosts(st.prefixes[q.id])}\nKebutuhan: ${q.hosts} host`, layer: 'HUD' }));
      st.ui.rows[q.id] = row;
    });
    st.ui.planner = { card, x, y, w, h, bar: null };
  }

  function drawBar(st, plan) {
    const Pn = st.ui.planner; if (Pn.bar) { Pn.bar.destroy(); Pn.bar = null; }
    const bar = new U.Group('HUD'); U.track(bar); Pn.bar = bar;
    const bx = Pn.x + 18, by = Pn.y + 74 + 4 * 40 + 22, bw = Pn.w - 36, bh = 26, total = plan.total;
    bar.add(U.text({ x: bx, y: by - 20, text: `PETA ALAMAT ${st.ch.block.base}/${st.ch.block.prefix}  (tiap kotak = 4 alamat)`, size: 11, font: 'monoB', color: pal.dim, layer: 'HUD' }));
    bar.add(U.rect({ kind: 'tag', x: bx, y: by, w: bw, h: bh, color: '#0E2236', layer: 'HUD' }));
    const px = bw / total;
    plan.rows.forEach((r) => {
      if (!r.placed) return; const q = st.ch.requests.find((z) => z.id === r.id), col = q.dept ? RR.dept[q.dept].color : pal.accent2;
      const seg = U.rect({ kind: 'solid', x: bx + r.offset * px + 1, y: by + 2, w: Math.max(2, r.size * px - 2), h: bh - 4, color: col, opacity: r.fits ? 235 : 120, layer: 'HUD' }); bar.add(seg);
      if (r.size * px > 52) bar.add(U.text({ x: bx + r.offset * px + 6, y: by + 5, text: (q.dept ? RR.dept[q.dept].short : 'LNK') + ' /' + r.prefix, size: 13, font: 'monoB', color: '#02131C', layer: 'HUD' }));
    });
    // ticks every 32 addresses
    for (let a = 0; a <= total; a += 32) bar.add(U.text({ x: bx + a * px, y: by + bh + 3, text: '.' + a, size: 10, font: 'mono', color: pal.dim, anchor: a === 0 ? 'l' : a === total ? 'r' : 'c', layer: 'HUD' }));
    if (plan.free > 0) bar.add(U.text({ x: bx + bw - 6, y: by + 5, text: `bebas ${plan.free}`, size: 12, font: 'mono', color: pal.muted, anchor: 'r', layer: 'HUD' }));
  }

  P.recompute = function (st) {
    const ch = st.ch, ev = S.evalVlsm(ch, st.prefixes), plan = ev.plan;
    ch.requests.forEach((q, i) => {
      const r = plan.rows[i], row = st.ui.rows[q.id];
      row.usable.set(String(r.capacity)); row.usable.color(r.fits ? pal.text : pal.bad);
      if (r.placed) { row.cidr.set(r.cidr); row.range.set(`.${r.first.split('.').pop()} – .${r.last.split('.').pop()}`); row.bcast.set(r.broadcast.split('.').slice(0, 3).join('.') + '.' + r.broadcast.split('.')[3]); }
      else { row.cidr.set('tidak muat'); row.range.set('—'); row.bcast.set('—'); }
      row.cidr.color(r.placed ? pal.accent : pal.bad);
      if (!r.placed) row.status.set('Tidak muat', pal.fillBad, pal.bad); else if (!r.fits) row.status.set('Kurang host', pal.fillBad, pal.bad); else row.status.set('Cukup ✓', pal.fillGood, pal.good);
      const zn = q.dept && st.zones[q.dept];
      if (zn) { zn.cidr = r.placed && r.fits ? r.cidr : null; zn.dirty = true; zn.ok = r.placed && r.fits; }
    });
    drawBar(st, plan);
    const usedAddr = plan.used, eff = plan.efficiency;
    st.ui.stats.set(`Terpakai ${usedAddr}/${plan.total}  ·  Sisa ${plan.free}  ·  Efisiensi ${u.pct(eff)}`);
    st.ui.stats.color(ev.obj.eff ? pal.good : pal.muted);
    G.setObjectives(st, ev.obj, {
      fit: `${plan.rows.filter((r) => r.fits).length}/${plan.rows.length} subnet cukup`,
      space: plan.allPlaced ? `Muat · sisa ${plan.free} alamat` : 'Tidak muat di blok /25',
      eff: `Efisiensi ${u.pct(eff)}`,
    });
    // PC status in 3D follows its zone
    for (const dept in st.zones) { const ok = st.zones[dept].ok; for (const e of st.ents.values()) if (e.kind === 'pc' && e.dept === dept) e.setStatus(ok ? 'ok' : 'warn'); }
  };
  P.always = function (st) {
    for (const dept in st.zones) {
      const zz = st.zones[dept], L = zz.lbl, sp = W.project(zz.cx, zz.cy, 70);
      if (zz.dirty) { zz.dirty = false; L.t2.set(zz.cidr ? zz.cidr : 'belum dialokasikan'); L.t2.color(zz.cidr ? pal.good : pal.warn); }
      L.t1._place(); L.t2._place(); // re-measure every frame (text metrics settle one frame after setString)
      const w = Math.max(L.t1.w, L.t2.w) + 26, h = 42, x = Math.round(sp.x - w / 2), y = Math.round(sp.y - h / 2);
      L.bg.moveTo(x, y); L.bg.setSize(w, h); L.t1.at(x + 13, y + 3); L.t2.at(x + 13, y + 23);
    }
  };
  P.hintFor = function (st, obj) {
    const ch = st.ch; const bad = ch.requests.find((q) => S.ip.hosts(st.prefixes[q.id]) < q.hosts);
    if (bad) return `Subnet ${bad.label} butuh ${bad.hosts} host → pilih prefix terbesar yang masih cukup (/${S.ip.prefixForHosts(bad.hosts)}).`;
    return 'Jika tidak muat, kurangi ukuran subnet yang terlalu besar: pakai prefix terkecil yang cukup.';
  };

  // ================================================================================================
  // Chapter 3 — VLAN / trunk / inter-VLAN routing / ACL
  // ================================================================================================
  const C = (G.modes.configure = {});
  C.gateTip = 'Jalankan "Uji Konektivitas" setelah konfigurasi terakhir.';
  C.canFinish = (st) => !!st.tested && !st.dirty;
  C.init = function (st) {
    buildWired(st, st.ch.fixed);
    st.cfg = S.defaultVlanCfg(st.ch); st.tested = false; st.dirty = true; st.tab = 0; st.lastTests = null;
    buildConfigPanel(st); buildTestBar(st);
    C.refresh(st);
    G.log(st, 'Klik SW1 / R1 untuk mengonfigurasi.', 'hi');
  };
  C.onStart = function () { W.resetCamera(); };

  function buildTestBar(st) {
    const w = 440, x0 = Math.round(640 - w / 2) + 6, y0 = 574;
    const bar = U.panel({ x: x0, y: y0, w, h: 60, layer: 'HUD' }); U.track(bar);
    st.ui.testbar = bar;
    st.ui.testBtn = bar.add(U.button({ x: x0 + 14, y: y0 + 10, w: 250, h: 40, label: 'Uji Konektivitas', icon: 'play', kind: 'primary', size: 18, hotkey: RR.K.T, tip: 'Jalankan 8 skenario uji sesuai kebijakan sekolah (T)', onClick: () => C.runTests(st) }));
    bar.add(U.button({ x: x0 + 274, y: y0 + 10, w: 152, h: 40, label: 'Reset', icon: 'rotate', kind: 'secondary', size: 17, tip: 'Kembalikan konfigurasi ke awal', onClick: () => { st.cfg = S.defaultVlanCfg(st.ch); st.tested = false; st.dirty = true; C.refresh(st); C.buildTab(st); G.log(st, 'Konfigurasi di-reset.', 'warn'); RR.tel.log('reset_cfg', {}); } }));
  }

  function buildConfigPanel(st) {
    const x = 1016, y = 72, w = 250, h = 480;
    const card = U.card({ x, y, w, h, title: 'Konfigurasi', icon: 'gear', layer: 'HUD' }); U.track(card);
    st.ui.cfg = { card, x, y, w, h, body: null, tabs: null };
    st.ui.cfg.tabs = chipTabs(card, x + 18, card.bodyY - 6, ['Switch SW1', 'Router R1'], (i) => { st.tab = i; C.buildTab(st); });
    C.buildTab(st);
  }
  C.buildTab = function (st) {
    const I = st.ui.cfg; if (I.body) { I.body.destroy(); I.body = null; }
    I.tabs.forEach((b, i) => b.setActive(i === st.tab));
    const body = new U.Group('HUD'); U.track(body); I.body = body; const x = I.x + 18; let y = I.card.bodyY + 36;
    I.portBtns = {}; I.toggles = []; I.modeBtns = {};
    if (st.tab === 0) {
      body.add(U.text({ x, y, text: 'Port · perangkat', size: 11, font: 'monoB', color: pal.dim, layer: 'HUD' })); body.add(U.text({ x: I.x + I.w - 18, y, text: 'VLAN', size: 11, font: 'monoB', color: pal.dim, anchor: 'r', layer: 'HUD' })); y += 18;
      for (let p = 1; p <= 8; p++) {
        const pc = st.pcs.find((q) => q.port === p), isUp = p === st.cfg.uplink, ry = y + (p - 1) * 40;
        body.add(U.panel({ x: x - 8, y: ry, w: I.w - 20, h: 36, flat: true, block: false, layer: 'HUD' }));
        body.add(U.text({ x: x, y: ry + 10, text: String(p), size: 13, font: 'monoB', color: pal.dim, layer: 'HUD' }));
        if (pc) {
          body.add(U.rect({ kind: 'dot', x: x + 20, y: ry + 13, w: 10, h: 10, color: RR.dept[pc.dept].color, layer: 'HUD' }));
          body.add(U.text({ x: x + 36, y: ry + 8, text: pc.name, size: 14, font: 'bodyB', color: pal.text, layer: 'HUD' }));
          const cur = st.cfg.ports[p].vlan;
          const lab = body.add(U.text({ x: I.x + I.w - 18 - 67, y: ry + 8, text: 'VLAN ' + cur, size: 13, font: 'monoB', color: VCOL[cur], anchor: 'c', layer: 'HUD' }));
          const step = (d) => { const i = VLAN_STEPS.indexOf(st.cfg.ports[p].vlan); const nv = VLAN_STEPS[(i + d + VLAN_STEPS.length) % VLAN_STEPS.length]; st.cfg.ports[p].vlan = nv; st.dirty = true; st.tested = false; st.steps++; RR.tel.log('set_vlan', { port: p, pc: pc.name, vlan: nv }); lab.set('VLAN ' + nv); lab.color(VCOL[nv]); C.refresh(st); };
          I.portBtns[p] = { left: body.add(U.button({ x: I.x + I.w - 18 - 108, y: ry + 4, w: 26, h: 28, icon: 'left', kind: 'secondary', size: 12, sound: 'hover', tip: 'VLAN sebelumnya', onClick: () => step(-1) })), right: body.add(U.button({ x: I.x + I.w - 18 - 26, y: ry + 4, w: 26, h: 28, icon: 'right', kind: 'secondary', sound: 'hover', tip: 'VLAN berikutnya', onClick: () => step(1) })) };
          body.add(U.hit({ x: x + 30, y: ry, w: 110, h: 36, tip: `${pc.name} — departemen ${RR.dept[pc.dept].name} (VLAN ${RR.dept[pc.dept].vlan})`, layer: 'HUD' }));
        } else if (isUp) {
          body.add(U.icon({ name: 'router', x: x + 18, y: ry + 8, size: 20, color: pal.accent, layer: 'HUD' }));
          body.add(U.text({ x: x + 44, y: ry + 8, text: '→ R1', size: 14, font: 'bodyB', color: pal.text, layer: 'HUD' }));
          const trunk = st.cfg.ports[p].mode === 'trunk';
          const b1 = body.add(U.button({ x: I.x + I.w - 18 - 118, y: ry + 4, w: 56, h: 28, label: 'Access', kind: 'tab', size: 12, onClick: () => setMode('access') }));
          const b2 = body.add(U.button({ x: I.x + I.w - 18 - 56, y: ry + 4, w: 56, h: 28, label: 'Trunk', kind: 'tab', size: 12, onClick: () => setMode('trunk') }));
          b1.setActive(!trunk); b2.setActive(trunk); I.modeBtns = { access: b1, trunk: b2 };
          const setMode = (m) => { st.cfg.ports[p].mode = m; st.dirty = true; st.tested = false; st.steps++; RR.tel.log('set_mode', { port: p, mode: m }); C.refresh(st); C.buildTab(st); };
          body.add(U.hit({ x: x + 14, y: ry, w: 70, h: 36, tip: 'Port ke router. Trunk = membawa banyak VLAN (802.1Q).', layer: 'HUD' }));
        } else {
          body.add(U.text({ x: x + 20, y: ry + 9, text: 'kosong', size: 13, font: 'body', color: pal.dim, layer: 'HUD' }));
        }
      }
      body.add(U.text({ x, y: y + 8 * 40 + 6, text: 'Klik ◀ ▶ untuk mengganti VLAN port.', size: 12, font: 'body', color: pal.muted, w: I.w - 36, layer: 'HUD' }));
    } else {
      const tg = (label, sub, val, on) => {
        body.add(U.text({ x, y, text: label, size: 16, font: 'head', color: pal.text, w: I.w - 90, layer: 'HUD' }));
        const t = body.add(U.text({ x, y: y + 22, text: sub, size: 12, font: 'body', color: pal.muted, w: I.w - 90, layer: 'HUD' }));
        I.toggles.push(body.add(U.toggle({ x: I.x + I.w - 18 - 46, y: y + 4, value: val, onChange: on })));
        y += 28 + t.h + 16;
      };
      tg('Inter-VLAN routing', 'Router-on-a-stick: sub-interface per VLAN di satu kabel trunk.', st.cfg.routing, (v) => { st.cfg.routing = v; st.dirty = true; st.tested = false; st.steps++; RR.tel.log('set_routing', { v }); C.refresh(st); C.buildTab(st); });
      tg('ACL: blokir Tamu', 'deny VLAN 30 → VLAN 10 & 20; permit sisanya (Internet tetap boleh).', st.cfg.aclBlockGuest, (v) => { st.cfg.aclBlockGuest = v; st.dirty = true; st.tested = false; st.steps++; RR.tel.log('set_acl', { v }); C.refresh(st); });
      if (st.cfg.routing) {
        body.add(U.text({ x, y, text: 'Sub-interface aktif', size: 11, font: 'monoB', color: pal.dim, layer: 'HUD' })); y += 18;
        [['.10', 'admin', '192.168.10.97/28'], ['.20', 'lab', '192.168.10.1/26'], ['.30', 'tamu', '192.168.10.65/27']].forEach(([s, d, ipc]) => { body.add(U.rect({ kind: 'dot', x, y: y + 5, w: 9, h: 9, color: RR.dept[d].color, layer: 'HUD' })); body.add(U.text({ x: x + 16, y, text: `Fa0/0${s}  ${ipc}`, size: 12, font: 'mono', color: pal.muted, layer: 'HUD' })); y += 19; });
      } else {
        body.add(U.text({ x, y, text: 'Routing mati: antar-VLAN & Internet tidak bisa dirutekan.', size: 13, font: 'body', color: pal.warn, w: I.w - 36, layer: 'HUD' }));
      }
      y += 10; body.add(U.text({ x, y: y + 4, text: 'Kebijakan: ' + st.ch.policy, size: 13, font: 'body', color: pal.accent, w: I.w - 36, layer: 'HUD' }));
    }
  };
  C.refresh = function (st) {
    const ev = S.evalVlan(st.cfg, st.pcs); st.ev = ev;
    const o = ev.obj, tests = ev.tests;
    const vOk = st.pcs.filter((p) => st.cfg.ports[p.port].vlan === S.DEPT_VLAN[p.dept]).length;
    G.setObjectives(st, { vlan: o.vlan, trunk: o.trunk, route: o.route, acl: o.acl && st.tested, all: o.all && st.tested }, {
      vlan: `${vOk}/${st.pcs.length} port benar`, trunk: o.trunk ? 'Uplink = trunk' : 'Uplink masih access', route: o.route ? 'Routing aktif' : 'Routing mati',
      acl: st.tested ? (o.acl ? 'Tamu terisolasi ✓' : 'Tamu masih tembus') : 'Belum diuji', all: st.tested ? `${tests.filter((t) => t.pass).length}/8 tes lulus` : 'Belum diuji',
    });
    // visuals: pad/cable colour = VLAN; monitor colour = department
    for (const pcn of st.pcs) {
      const e = st.byName[pcn.name], v = st.cfg.ports[pcn.port].vlan, correct = v === S.DEPT_VLAN[pcn.dept];
      e.accent = VCOL[v]; e.refresh(); e.setStatus(correct ? 'ok' : v === 1 ? 'dim' : 'warn');
      e.setSub(`V${v}`, VCOL[v]); st.cPc[pcn.name].setColor(VCOL[v]);
    }
    const trunk = st.cfg.ports[st.cfg.uplink].mode === 'trunk';
    st.cUp.setColor(trunk ? '#E8F4FF' : pal.dim); st.byName.R1.setStatus(st.cfg.routing && trunk ? 'ok' : 'warn'); st.byName.R1.setSub(st.cfg.routing ? 'routing ON' : 'routing OFF', st.cfg.routing ? pal.good : pal.warn);
    st.byName.SW1.setStatus('ok'); st.byName.SW1.setSub(trunk ? 'trunk' : 'access', trunk ? pal.good : pal.warn);
    st.cISP.setColor(pal.good); st.byName.ISP.setStatus('ok');
    G.refreshChips(st);
    st.ui.testBtn && st.ui.testBtn.setLabel(st.tested ? 'Uji Ulang' : 'Uji Konektivitas');
  };
  C.update = function (st, dt) {
    const over = U.overUI; const pk = over ? { dev: null } : W.pick(RR.in.x, RR.in.y);
    W.setHover(pk.dev); U.cursorOverride = pk.dev ? 'pointer' : 'default';
    if (!over && RR.in.pressed && pk.dev) { W.select(pk.dev); if (pk.dev.name === 'SW1' && st.tab !== 0) { st.tab = 0; C.buildTab(st); } else if (pk.dev.name === 'R1' && st.tab !== 1) { st.tab = 1; C.buildTab(st); } RR.audio.play('hover'); }
    else if (!over && RR.in.pressed) W.select(null);
  };
  C.runTests = function (st) {
    if (st.running) return; st.running = true; st.ui.testBtn.setEnabled(false);
    const ev = S.evalVlan(st.cfg, st.pcs), res = ev.tests; RR.audio.play('open'); RR.tel.log('run_tests', { cfg: JSON.parse(JSON.stringify(st.cfg)), pass: res.filter((x) => x.pass).length });
    G.log(st, 'Menjalankan 8 tes konektivitas…', 'hi');
    res.forEach((r, i) => {
      RR.tw.run({ dur: 1, delay: 650 * i, update() {}, done: () => {
        const t = r.test, src = st.byName[t.from], dst = t.to === 'internet' ? null : st.byName[t.to], sw = st.byName.SW1, r1 = st.byName.R1, isp = st.byName.ISP;
        const ok = r.result.ok; const color = ok ? '#B8FFE8' : '#FFB3C0';
        let chain;
        if (t.to === 'internet') chain = r.result.ok ? [src, sw, r1, isp] : [src, sw];
        else if (r.result.routed) chain = r.result.ok ? [src, sw, r1, sw, dst] : [src, sw, r1];
        else chain = r.result.ok ? [src, sw, dst] : [src, sw];
        W.sendChain(chain, { color, speed: 520, size: 18 });
        G.log(st, `${i + 1}. ${t.from}→${t.to === 'internet' ? 'Internet' : t.to}: ${ok ? 'OK' : 'BLOK'}${r.pass ? ' ✓' : ' ✗'}`, r.pass ? 'ok' : 'bad'); RR.audio.play(r.pass ? 'ping' : 'warn');
      } });
    });
    RR.tw.run({ dur: 1, delay: 650 * res.length + 900, update() {}, done: () => { st.running = false; st.ui.testBtn.setEnabled(true); st.tested = true; st.dirty = false; C.refresh(st); openTestResults(st, res); } });
  };
  function openTestResults(st, res) {
    const pass = res.filter((x) => x.pass).length;
    const m = U.modal({ w: 860, h: 560, title: `Hasil Uji Konektivitas · ${pass}/8 lulus`, icon: 'terminal' });
    const X = m.x0 + 24, Y = m.bodyY - 2; const col = [0, 36, 270, 430, 530];
    [['#', 0], ['SKENARIO', 1], ['HARAPAN', 2], ['HASIL', 3], ['', 4]].forEach(([t, k]) => m.add(U.text({ x: X + col[k], y: Y, text: t, size: 11, font: 'monoB', color: pal.dim, layer: 'Modal', z: 102 })));
    m.add(U.text({ x: X + 540, y: Y, text: 'ALASAN', size: 11, font: 'monoB', color: pal.dim, layer: 'Modal', z: 102 }));
    res.forEach((r, i) => {
      const ry = Y + 20 + i * 46;
      m.add(U.panel({ x: X - 8, y: ry, w: m.mw - 32, h: 40, flat: true, block: false, layer: 'Modal', z: 102 }));
      m.add(U.text({ x: X + 2, y: ry + 11, text: String(r.test.id), size: 14, font: 'monoB', color: pal.dim, layer: 'Modal', z: 103 }));
      m.add(U.text({ x: X + 36, y: ry + 10, text: `${r.test.from}  →  ${r.test.to === 'internet' ? 'Internet' : r.test.to}`, size: 15, font: 'bodyB', color: pal.text, layer: 'Modal', z: 103 }));
      m.add(U.chip({ x: X + 270, y: ry + 8, text: r.test.expect ? 'BOLEH' : 'BLOKIR', color: r.test.expect ? pal.fillGood : pal.fillBad, fg: r.test.expect ? pal.good : pal.bad, h: 24, size: 12, font: 'monoB', layer: 'Modal', z: 103 }));
      m.add(U.chip({ x: X + 430, y: ry + 8, text: r.result.ok ? 'TERKIRIM' : 'DITOLAK', color: r.pass ? pal.fillGood : pal.fillBad, fg: r.pass ? pal.good : pal.bad, h: 24, size: 12, font: 'monoB', layer: 'Modal', z: 103 }));
      m.add(U.icon({ name: r.pass ? 'check' : 'cross', x: X + 520, y: ry + 9, size: 22, color: r.pass ? pal.good : pal.bad, layer: 'Modal', z: 103 }));
      m.add(U.text({ x: X + 552, y: ry + 12, text: r.result.why.length > 40 ? r.result.why.slice(0, 39) + '…' : r.result.why, size: 12, font: 'body', color: r.pass ? pal.muted : pal.warn, layer: 'Modal', z: 103 }));
      m.add(U.hit({ x: X - 8, y: ry, w: m.mw - 32, h: 40, tip: r.result.why, layer: 'Modal' }));
    });
    m.add(U.text({ x: X, y: m.y0 + m.mh - 76, text: pass === 8 ? 'Semua skenario sesuai kebijakan. Tekan "Selesaikan Kontrak".' : 'Ada skenario yang menyimpang dari kebijakan. Periksa VLAN port, trunk, routing, dan ACL.', size: 15, font: 'bodyB', color: pass === 8 ? pal.good : pal.warn, w: 560, layer: 'Modal', z: 102 }));
    m.add(U.button({ x: m.x0 + m.mw - 190, y: m.y0 + m.mh - 64, w: 160, h: 44, label: 'Tutup', kind: 'primary', layer: 'Modal', z: 102, onClick: () => m.close() }));
  }
  C.hintFor = function (st, obj) {
    if (!obj) return '';
    if (obj.id === 'vlan') { const bad = st.pcs.find((p) => st.cfg.ports[p.port].vlan !== S.DEPT_VLAN[p.dept]); return bad ? `Contoh: ${bad.name} (${RR.dept[bad.dept].name}) harus di VLAN ${S.DEPT_VLAN[bad.dept]} pada port Fa0/${bad.port}.` : ''; }
    if (obj.id === 'trunk') return 'Buka tab Switch, port Fa0/8 → pilih Trunk.';
    if (obj.id === 'route') return 'Buka tab Router, aktifkan Inter-VLAN routing.';
    if (obj.id === 'acl') return 'Buka tab Router, aktifkan ACL blokir Tamu, lalu tekan Uji Konektivitas.';
    return 'Jalankan Uji Konektivitas untuk memeriksa semua skenario.';
  };

  // ================================================================================================
  // Chapter 4 — incident diagnosis
  // ================================================================================================
  const T = (G.modes.diagnose = {});
  T.init = function (st) {
    buildWired(st, D.chapters[2].fixed);
    st.cfg = S.defaultVlanCfg(D.chapters[2]); st.pcs.forEach((p) => (st.cfg.ports[p.port].vlan = S.DEPT_VLAN[p.dept])); st.cfg.ports[st.cfg.uplink].mode = 'trunk'; st.cfg.routing = true; st.cfg.aclBlockGuest = true;
    for (const p of st.pcs) { const e = st.byName[p.name]; const v = st.cfg.ports[p.port].vlan; e.accent = VCOL[v]; e.refresh(); e.setStatus('ok'); e.setSub(S.IPPLAN[p.dept].hosts[p.name], pal.muted); st.cPc[p.name].setColor(VCOL[v]); }
    st.cUp.setColor('#E8F4FF'); st.cISP.setColor(pal.good); ['ISP', 'R1', 'SW1'].forEach((n) => st.byName[n].setStatus('ok'));
    st.tix = D.tickets.map((t) => ({ t, steps: 0, errors: 0, solved: false, used: new Set() })); st.ti = 0; st.solved = 0; st.termLines = [];
    buildTicketCard(st); buildTerminal(st); buildDiagBar(st);
    T.setObjectives(st);
    G.log(st, 'Jaringan live. Tiket pertama masuk…', 'hi');
  };
  T.onStart = function (st) { T.openTicket(st, 0); };
  T.setObjectives = function (st) {
    const n = st.tix.length, done = st.tix.every((x) => x.solved);
    const avg = st.solved ? st.tix.filter((x) => x.solved).reduce((a, x) => a + x.steps, 0) / st.solved : 0;
    G.setObjectives(st, { solve: done, lowerr: done && st.errors <= 2, fast: done && avg <= 5 }, { solve: `${st.solved}/${n} tiket selesai`, lowerr: `Kesalahan: ${st.errors} (maks 2)`, fast: st.solved ? `Rata-rata ${avg.toFixed(1)} langkah` : 'Belum ada tiket selesai' });
  };

  function buildTicketCard(st) {
    const x = 1016, y = 72, w = 250, h = 262;
    const card = U.card({ x, y, w, h, title: 'Tiket Help Desk', icon: 'mail', layer: 'HUD' }); U.track(card);
    st.ui.ticket = { card, x, y, w, h, body: null };
  }
  function buildTerminal(st) {
    const x = 1016, y = 346, w = 250, h = 290;
    const card = U.panel({ x, y, w, h, layer: 'HUD' }); U.track(card);
    card.add(U.icon({ name: 'terminal', x: x + 14, y: y + 10, size: 18, color: pal.accent2, layer: 'HUD' }));
    card.add(U.text({ x: x + 40, y: y + 9, text: 'KONSOL DIAGNOSA', size: 12, font: 'monoB', color: pal.dim, layer: 'HUD' }));
    card.add(U.rect({ kind: 'solid', x: x + 12, y: y + 34, w: w - 24, h: 1, color: pal.accent, opacity: 38, layer: 'HUD' }));
    const rows = []; for (let i = 0; i < 16; i++) rows.push(card.add(U.text({ x: x + 14, y: y + 42 + i * 15, text: '', size: 11, font: 'mono', color: pal.accent2, layer: 'HUD' })));
    st.ui.term = { card, x, y, w, h, rows, lines: [] };
    T.termWrite(st, ['Pilih alat diagnosa di bawah.', 'Bottom-up: kabel > IP > gateway > DNS.'], pal.muted);
  }
  T.termWrite = function (st, lines, color) {
    const Tm = st.ui.term, maxc = 34;
    lines.forEach((l) => { while (l.length > maxc) { Tm.lines.push({ t: l.slice(0, maxc), c: color }); l = l.slice(maxc); } Tm.lines.push({ t: l, c: color }); });
    while (Tm.lines.length > Tm.rows.length) Tm.lines.shift();
    Tm.rows.forEach((r, i) => { const L = Tm.lines[i - (Tm.rows.length - Tm.lines.length)]; if (L) { r.set(L.t); r.color(L.c || pal.accent2); } else r.set(''); });
  };
  function buildDiagBar(st) {
    const tools = D.diagTools, bw = 80, gap = 6, nTool = tools.length;
    const w = nTool * bw + (nTool - 1) * gap + 28 + 144, x0 = 296, y0 = 570;
    const bar = U.panel({ x: x0, y: y0, w, h: 72, layer: 'HUD' }); U.track(bar);
    st.ui.dtools = {}; st.ui.diagbar = bar;
    tools.forEach((t, i) => {
      const bx = x0 + 14 + i * (bw + gap);
      const b = bar.add(U.button({ x: bx, y: y0 + 8, w: bw, h: 56, kind: 'tab', tip: `${t.label}\n${t.tip}`, hotkey: RR.K.N1 + i, onClick: () => T.useTool(st, t.id) }));
      b.add(U.icon({ name: t.icon, x: bx + bw / 2 - 11, y: y0 + 12, size: 22, color: pal.muted, layer: 'HUD' }));
      b.add(U.text({ x: bx + bw / 2, y: y0 + 38, text: t.label, size: t.label.length > 10 ? 12 : 13, font: 'headS', color: pal.muted, anchor: 'c', layer: 'HUD' }));
      b.add(U.text({ x: bx + 6, y: y0 + 10, text: String(i + 1), size: 10, font: 'monoB', color: pal.dim, layer: 'HUD' }));
      st.ui.dtools[t.id] = b;
    });
    st.ui.diagBtn = bar.add(U.button({ x: x0 + 14 + nTool * (bw + gap) + 4, y: y0 + 8, w: 136, h: 56, label: 'Diagnosis', icon: 'flag', kind: 'warn', size: 18, hotkey: RR.K.ENTER, tip: 'Tetapkan akar masalah & perbaikan (Enter)', onClick: () => T.openDiagnosis(st) }));
  }

  T.cur = (st) => st.tix[st.ti];
  T.openTicket = function (st, i) {
    st.ti = i; const tk = st.tix[i], t = tk.t, env = (tk.env = S.ticketEnv(t)), pc = st.byName[t.pc];
    const I = st.ui.ticket; if (I.body) I.body.destroy(); const body = new U.Group('HUD'); U.track(body); I.body = body;
    const x = I.x + 18; let y = I.card.bodyY - 2;
    body.add(U.chip({ x, y, text: `TIKET ${i + 1}/${st.tix.length}`, color: pal.fillWarn, fg: pal.warn, h: 22, size: 12, font: 'monoB' }));
    body.add(U.chip({ x: x + 108, y, text: t.pc, color: RR.dept[env.dept].color, fg: '#02131C', h: 22, size: 12, font: 'monoB' })); y += 32;
    const tt = body.add(U.text({ x, y, text: t.title, size: 19, font: 'head', color: pal.text, w: I.w - 36, layer: 'HUD' })); y += tt.h + 6;
    const cc = body.add(U.text({ x, y, text: t.complaint, size: 13, font: 'body', color: pal.muted, w: I.w - 36, layer: 'HUD' })); y += cc.h + 10;
    body.add(U.text({ x, y, text: 'Langkah diagnosa: ', size: 12, font: 'monoB', color: pal.dim, layer: 'HUD' }));
    tk.stepText = body.add(U.text({ x: x + 140, y, text: '0', size: 13, font: 'monoB', color: pal.accent, layer: 'HUD' }));
    // fault visuals
    T.applyFault(st, tk, true);
    st.byName[t.pc].setStatus(env.fault === 'cable' || env.fault === 'vlan' ? 'bad' : 'warn'); W.select(pc);
    W.cam.gtx = pc.x * 0.55 + W.homeCam.tx * 0.45; W.cam.gty = pc.y * 0.55 + W.homeCam.ty * 0.45; W.cam.gdist = Math.max(900, W.homeCam.dist * 0.82);
    T.termWrite(st, ['', `> Tiket #${i + 1}: ${t.pc}`], pal.warn); RR.audio.play('warn'); U.toast(`Tiket baru: ${t.title}`, 'warn'); G.log(st, `Tiket ${i + 1}: ${t.pc}`, 'warn'); RR.tel.log('ticket_open', { id: t.id });
  };
  T.applyFault = function (st, tk, on) {
    const t = tk.t, pc = st.byName[t.pc], cb = st.cPc[t.pc], f = t.fault;
    if (on) { if (f === 'cable') { cb.setColor('#7A1A2C'); pc.setSub('tak ada link', pal.bad); } else if (f === 'vlan') { pc.accent = VCOL[1]; pc.refresh(); pc.setSub('VLAN ?', pal.bad); } else pc.setSub('bermasalah', pal.warn); }
    else { const v = S.DEPT_VLAN[tk.env.dept]; cb.setColor(VCOL[v]); pc.accent = VCOL[v]; pc.refresh(); pc.setStatus('ok'); pc.setSub(S.IPPLAN[tk.env.dept].hosts[t.pc], pal.muted); }
  };
  T.useTool = function (st, id) {
    if (st.phase !== 'play') return; const tk = T.cur(st); if (!tk || tk.solved) return;
    const tool = D.diagTools.find((x) => x.id === id), out = S.runTool(tk.env, id);
    tk.steps++; st.steps++; tk.used.add(id); tk.stepText.set(String(tk.steps)); RR.tel.log('diag_tool', { ticket: tk.t.id, tool: id, tone: out.tone });
    const color = { ok: pal.good, bad: pal.bad, warn: pal.warn }[out.tone];
    T.termWrite(st, ['', '> ' + tool.label.toLowerCase()], pal.accent); T.termWrite(st, out.lines, color);
    RR.audio.play(out.tone === 'ok' ? 'ping' : 'warn');
    // visual: packet toward gateway/internet along the PC's cable
    const pc = st.byName[tk.t.pc]; const ok = out.tone === 'ok';
    if (id.startsWith('ping')) W.sendChain(ok ? (id === 'ping_gw' ? [pc, st.byName.SW1, st.byName.R1] : [pc, st.byName.SW1, st.byName.R1, st.byName.ISP]) : [pc, st.byName.SW1], { color: ok ? '#B8FFE8' : '#FFB3C0', speed: 480, size: 17 });
    G.log(st, `${tool.label}: ${out.tone === 'ok' ? 'normal' : out.tone === 'bad' ? 'gagal' : 'peringatan'}`, out.tone === 'ok' ? 'ok' : out.tone === 'bad' ? 'bad' : 'warn');
  };

  T.openDiagnosis = function (st) {
    if (U.topScope() || st.phase !== 'play') return; const tk = T.cur(st); if (!tk || tk.solved) return;
    const m = U.modal({ w: 700, h: 560, title: `Diagnosis · ${tk.t.pc}`, icon: 'flag' });
    const X = m.x0 + 28, Y = m.bodyY; let step = 1, cause = null;
    const head = m.add(U.text({ x: X, y: Y, text: '1. Apa akar masalahnya?', size: 24, font: 'head', color: pal.text, layer: 'Modal', z: 102 }));
    const sub = m.add(U.text({ x: X, y: Y + 32, text: `Kamu sudah memakai ${tk.steps} langkah diagnosa. Pilih berdasarkan bukti, bukan tebakan.`, size: 14, font: 'body', color: pal.muted, w: 640, layer: 'Modal', z: 102 }));
    const fb = m.add(U.text({ x: X, y: m.y0 + m.mh - 120, text: '', size: 14, font: 'body', color: pal.warn, w: 640, layer: 'Modal', z: 102 }));
    let list = [];
    const clearList = () => { list.forEach((b) => b.destroy()); list = []; };
    const showList = (items, onPick) => {
      clearList(); let oy = Y + 70;
      items.forEach((it) => { list.push(m.add(U.button({ x: X, y: oy, w: 644, h: 50, label: it.label, icon: it.icon, kind: 'secondary', align: 'l', size: 17, layer: 'Modal', z: 102, onClick: () => onPick(it) }))); oy += 58; });
    };
    const pickCause = (it) => {
      if (it.id !== tk.t.cause) {
        tk.errors++; G.addError(st, 'cause:' + it.id); RR.audio.play('error'); fb.set('✗ ' + S.refute(tk.env, it.id)); fb.color(pal.warn); T.setObjectives(st); return;
      }
      cause = it; step = 2; fb.set(''); head.set('2. Perbaikan apa yang tepat?'); sub.set(`Akar masalah terkonfirmasi: ${it.label}. Pilih tindakan perbaikannya.`); RR.audio.play('ok');
      showList(D.fixes, pickFix);
    };
    const pickFix = (it) => {
      if (it.id !== tk.t.fix) { tk.errors++; G.addError(st, 'fix:' + it.id); RR.audio.play('error'); fb.set('✗ Tindakan itu tidak menyelesaikan masalah "' + cause.label + '". Coba opsi lain.'); fb.color(pal.warn); T.setObjectives(st); return; }
      m.close(); T.solve(st, tk);
    };
    showList(D.causes, pickCause);
  };
  T.solve = function (st, tk) {
    tk.solved = true; st.solved++; T.applyFault(st, tk, false); RR.audio.play('success');
    const pc = st.byName[tk.t.pc]; W.sendChain([pc, st.byName.SW1, st.byName.R1, st.byName.ISP], { color: '#B8FFE8', speed: 520, size: 18 });
    T.termWrite(st, ['', '✓ Tiket selesai.', `Langkah: ${tk.steps}, salah: ${tk.errors}`], pal.good);
    G.log(st, `✓ Tiket ${st.ti + 1} selesai (${tk.steps} langkah)`, 'ok'); RR.tel.log('ticket_solved', { id: tk.t.id, steps: tk.steps, errors: tk.errors });
    U.toast('Masalah teratasi! Pelanggan puas.', 'good'); T.setObjectives(st);
    if (st.solved < st.tix.length) RR.tw.run({ dur: 1, delay: 1500, update() {}, done: () => T.openTicket(st, st.ti + 1) });
    else { W.select(null); W.resetCamera(); U.toast('Semua tiket selesai — kirim laporan!', 'good', 3500); }
  };
  T.update = function (st, dt) { const over = U.overUI; const pk = over ? { dev: null } : W.pick(RR.in.x, RR.in.y); W.setHover(pk.dev); U.cursorOverride = pk.dev ? 'pointer' : 'default'; };
  T.hintFor = function (st, obj) { const tk = T.cur(st); if (!tk || tk.solved) return ''; return 'Mulai dari Cek Kabel/LED (Layer 1), lalu cek VLAN, ipconfig, dan ping bertahap (gateway → 8.8.8.8 → google.com).'; };
})(typeof window !== 'undefined' ? window : globalThis);
