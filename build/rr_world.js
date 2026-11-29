/* Rack & Route — 3D world: data-center room, device entities, cables, packets, orbit camera, picking, floating labels.
 * Coordinates: GDevelop scene space. X right, Y down (south), Z up. Grid cell (c,r) centre = (c*CELL+CELL/2, r*CELL+CELL/2).
 * Cube3D face semantics: up=+Z, south=+Y, north=-Y, west=-X, east=+X. Objects are positioned by their top-left corner. */
(function (g) {
  'use strict';
  const RR = g.RR;
  const W = (RR.world = {});
  const pal = RR.pal, u = RR.u;
  const CELL = (W.CELL = 120);
  const KIND = {
    router: { obj: 'DevRouter', h: 26, color: '#3B82F6', label: 'Router', w: 92, d: 92 },
    switch: { obj: 'DevSwitch', h: 22, color: '#14B8A6', label: 'Switch', w: 104, d: 84 },
    hub: { obj: 'DevHub', h: 22, color: '#F59E0B', label: 'Hub', w: 84, d: 84 },
    isp: { obj: 'DevIsp', h: 52, color: '#A78BFA', label: 'ISP', w: 100, d: 100 },
    server: { obj: 'DevServer', h: 44, color: '#64748B', label: 'Server', w: 80, d: 90 },
    pc: { obj: null, h: 52, color: '#94A3B8', label: 'PC', w: 72, d: 72 },
  };
  W.KIND = KIND;

  // ------------------------------------------------------------------ helpers ----
  function mk(name, cx, cy, z, w, h, d, tint) {
    const o = W.scene.createObject(name);
    if (!o) throw new Error('3D object missing: ' + name);
    if (w != null) o.setWidth(w); if (h != null) o.setHeight(h); if (d != null) o.setDepth(d);
    o.setPosition(cx - o.getWidth() / 2, cy - o.getHeight() / 2); o.setZ(z);
    if (tint) o.setColor(RR.rgb(tint));
    o.__w = o.getWidth(); o.__h = o.getHeight();
    if (W.quality === 'low') { const m = o.get3DRendererObject(); if (m) { m.castShadow = false; m.receiveShadow = false; } }
    return o;
  }
  const cellX = (c) => c * CELL + CELL / 2, cellY = (r) => r * CELL + CELL / 2;
  W.cellX = cellX; W.cellY = cellY;
  const kill = (o) => { try { o.deleteFromScene(); } catch (e) { /* gone */ } };

  // ------------------------------------------------------------------ lifecycle ----
  W.reset = function (scene) {
    W.scene = scene; W.layer = scene.getLayer('');
    W.cols = 0; W.rows = 0; W.devices = []; W.cables = []; W.packets = []; W.zones = []; W.decor = [];
    W.hoverCell = null; W.selected = null; W.labelLayer = scene.hasLayer('Labels') ? 'Labels' : 'HUD'; W.t = 0;
    W.cam = { tx: 0, ty: 0, yaw: 0, pitch: 54, dist: 1250, gyaw: 0, gpitch: 54, gdist: 1250, gtx: 0, gty: 0, auto: 0, lock: false, minD: 650, maxD: 2300 };
    W._rc = null; W._camDirty = true; W.labelsOn = true; W.cellObj = null;
  };

  // ------------------------------------------------------------------ room ----
  /** Builds floor + walls + racks for a cols x rows grid. opts: {racks:true} */
  W.buildRoom = function (cols, rows, opts = {}) {
    W.cols = cols; W.rows = rows;
    // floor (incl. the rack aisle row r = -1) + north/west walls: one slab each, textures repeat per cell
    const fw = cols * CELL, fh = (rows + 1) * CELL;
    W.decor.push(mk('FloorSlab', fw / 2, fh / 2 - CELL, -16, fw, fh));
    W.decor.push(mk('FloorGlow', fw / 2, fh / 2 - CELL, 0.12, fw, fh)); // unlit neon grid lines (Bloom makes them glow)
    const nw = (cols + 1) * CELL + 20; W.decor.push(mk('WallLong', (fw - CELL - 20) / 2, -CELL - 10, 0, nw, 20));
    const y0 = -CELL - 20, y1 = rows * CELL; W.decor.push(mk('WallLongW', -10, (y0 + y1) / 2, 0, 20, y1 - y0));
    // wall light strips
    for (let c = 0; c < cols; c += 2) { const b = mk('Beam', cellX(c) + CELL / 2, -CELL + 1, 212, 220, 5, 4, pal.accent); W.decor.push(b); }
    if (opts.racks !== false) {
      for (let c = 0; c < cols; c += 1) {
        if ((opts.rackGap || []).includes(c)) continue;
        const rk = mk((c % 3 === 1) ? 'RackBody2' : 'RackBody', cellX(c), -CELL / 2 - 4, 0);
        W.decor.push(rk);
        // blinking LED bits
        for (let k = 0; k < 3; k++) { const led = mk('LedBit', cellX(c) - 26 + k * 24, -CELL / 2 - 4 + 37, 40 + ((c * 37 + k * 53) % 120), null, null, null, k === 1 ? pal.good : pal.accent); led.__ph = (c * 1.7 + k) % 6; W.decor.push(led); }
      }
    }
    // camera framing for the grid
    const gx = (cols * CELL) / 2, gy = (rows * CELL) / 2 - 20;
    W.cam.tx = W.cam.gtx = gx; W.cam.ty = W.cam.gty = gy;
    W.cam.gdist = W.cam.dist = Math.max(1000, cols * 172); W.cam.pitch = W.cam.gpitch = 56;
    W.homeCam = { tx: gx, ty: gy, yaw: 0, pitch: 56, dist: W.cam.gdist };
    W.applyCamera(true);
  };

  // ------------------------------------------------------------------ camera ----
  W.applyCamera = function (force) {
    const c = W.cam, L = W.layer;
    const yaw = (c.yaw * Math.PI) / 180, p = (c.pitch * Math.PI) / 180;
    L.setCameraRotation(c.yaw);
    L.setCameraRotationX(90 - c.pitch);
    L.setCameraX(c.tx - c.dist * Math.cos(p) * Math.sin(yaw));
    L.setCameraY(c.ty + c.dist * Math.cos(p) * Math.cos(yaw));
    L.setCameraZ(c.dist * Math.sin(p), null);
    W._camDirty = true;
  };
  W.resetCamera = function () { const h = W.homeCam; if (!h) return; Object.assign(W.cam, { gtx: h.tx, gty: h.ty, gyaw: h.yaw, gpitch: h.pitch, gdist: h.dist }); };
  W.updateCamera = function (dt, input) {
    const c = W.cam;
    if (input && !c.lock) {
      if (input.rdown) { c.gyaw += RR.in.dx * 0.28; c.gpitch = u.clamp(c.gpitch - RR.in.dy * 0.22, 24, 78); }
      if (input.pan) {
        // screen-right = (cos yaw, sin yaw); screen-forward = (sin yaw, -cos yaw). Dragging moves the world with the cursor.
        const yaw = (c.yaw * Math.PI) / 180, k = c.dist * 0.0012, dx = RR.in.dx, dy = RR.in.dy;
        c.gtx += (-Math.cos(yaw) * dx + Math.sin(yaw) * dy) * k;
        c.gty += (-Math.sin(yaw) * dx - Math.cos(yaw) * dy) * k;
      }
      if (input.wheel) c.gdist = u.clamp(c.gdist * (1 - Math.sign(input.wheel) * 0.09), c.minD, c.maxD);
      const kx = (RR.in.key(RR.K.D) || RR.in.key(RR.K.RIGHT) ? 1 : 0) - (RR.in.key(RR.K.A) || RR.in.key(RR.K.LEFT) ? 1 : 0);
      const ky = (RR.in.key(RR.K.S) || RR.in.key(RR.K.DOWN) ? 1 : 0) - (RR.in.key(RR.K.W) || RR.in.key(RR.K.UP) ? 1 : 0);
      if (kx || ky) { const yaw = (c.yaw * Math.PI) / 180, s = dt * c.dist * 0.7; c.gtx += (Math.cos(yaw) * kx - Math.sin(yaw) * ky) * s; c.gty += (Math.sin(yaw) * kx + Math.cos(yaw) * ky) * s; }
      const kr = (RR.in.key(RR.K.E) ? 1 : 0) - (RR.in.key(RR.K.Q) ? 1 : 0);
      if (kr) c.gyaw += kr * dt * 70;
    }
    if (c.auto) c.gyaw += c.auto * dt;
    // keep the target inside the room
    c.gtx = u.clamp(c.gtx, 0, W.cols * CELL); c.gty = u.clamp(c.gty, -60, W.rows * CELL);
    const k = 9;
    const ox = c.tx, oy = c.ty, oyw = c.yaw, op = c.pitch, od = c.dist;
    c.tx = u.damp(c.tx, c.gtx, k, dt); c.ty = u.damp(c.ty, c.gty, k, dt); c.yaw = u.damp(c.yaw, c.gyaw, k, dt); c.pitch = u.damp(c.pitch, c.gpitch, k, dt); c.dist = u.damp(c.dist, c.gdist, k, dt);
    if (Math.abs(ox - c.tx) + Math.abs(oy - c.ty) + Math.abs(oyw - c.yaw) + Math.abs(op - c.pitch) + Math.abs(od - c.dist) > 0.0005 || W._camDirty || c.auto) { W.applyCamera(); }
  };

  // ------------------------------------------------------------------ projection / picking ----
  W.threeCam = () => W.layer.getRenderer().getThreeCamera();
  W.project = function (x, y, z) {
    const cam = W.threeCam(); if (!cam) return { x: -999, y: -999, behind: true };
    if (W._camDirty) { cam.updateMatrixWorld(true); }
    const v = new THREE.Vector3(x, -y, z).project(cam);
    return { x: ((v.x + 1) / 2) * RR.W, y: ((1 - v.y) / 2) * RR.H, behind: v.z > 1 };
  };
  function ray(sx, sy) {
    const cam = W.threeCam(); cam.updateMatrixWorld(true);
    if (!W._rc) W._rc = new THREE.Raycaster();
    W._rc.setFromCamera(new THREE.Vector2((sx / RR.W) * 2 - 1, -(sy / RR.H) * 2 + 1), cam);
    return W._rc;
  }
  /** Ground (z) intersection -> scene x,y */
  W.ground = function (sx, sy, z0) {
    const rc = ray(sx, sy), p = new THREE.Vector3();
    return rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -(z0 || 0)), p) ? { x: p.x, y: -p.y } : null;
  };
  W.cellAt = function (sx, sy) {
    const gp = W.ground(sx, sy, 0); if (!gp) return null;
    const c = Math.floor(gp.x / CELL), r = Math.floor(gp.y / CELL);
    return c >= 0 && r >= 0 && c < W.cols && r < W.rows ? { c, r, x: cellX(c), y: cellY(r) } : null;
  };
  /** Raycast against devices + cables. Returns {dev, cable, cell, dist}. */
  W.pick = function (sx, sy) {
    const rc = ray(sx, sy), list = [];
    for (const d of W.devices) for (const m of d.pickMeshes()) { m.userData.__dev = d; m.updateMatrixWorld(true); list.push(m); }
    for (const cb of W.cables) for (const m of cb.pickMeshes()) { m.userData.__cable = cb; m.updateMatrixWorld(true); list.push(m); }
    const hits = rc.intersectObjects(list, false);
    let dev = null, cable = null;
    if (hits.length) { const o = hits[0].object; dev = o.userData.__dev || null; cable = o.userData.__cable || null; }
    return { dev, cable, cell: W.cellAt(sx, sy) };
  };

  // ------------------------------------------------------------------ devices ----
  const LED = { ok: pal.good, warn: pal.warn, bad: pal.bad, dim: pal.dim, info: pal.accent };
  W.addDevice = function (kind, c, r, o = {}) {
    const K = KIND[kind], cx = cellX(c), cy = cellY(r);
    const d = { id: o.id || kind + '_' + (W.devices.length + 1) + '_' + Math.floor(Math.random() * 1e4), kind, c, r, x: cx, y: cy, name: o.name || K.label, parts: [], status: 'dim', selected: false, hover: false, data: o.data || {}, dept: o.dept || null, fixed: !!o.fixed, top: K.h, bob: 0, born: W.t };
    const accent = o.dept ? RR.dept[o.dept].color : K.color;
    d.accent = accent;
    d.pad = mk('Pad', cx, cy, 0.7); d.pad.setColor(RR.rgb(accent)); d.parts.push(d.pad);
    if (kind === 'pc') {
      const scr = { admin: 'PcScreenAdmin', lab: 'PcScreenLab', tamu: 'PcScreenTamu' }[o.dept] || 'PcScreen';
      d.base = mk('PcBase', cx, cy + 20, 0.7); d.shell = mk('PcShell', cx, cy - 12, 3); d.screen = mk(scr, cx, cy - 6.6, 10);
      d.body = d.shell; d.parts.push(d.base, d.shell, d.screen); d.top = 52;
    } else {
      d.body = mk(K.obj, cx, cy, 3); d.parts.push(d.body);
      if (kind === 'isp') d.top = 58;
    }
    // drop-in animation
    d.dz = o.noAnim ? 0 : 90; if (d.dz) for (const p of d.parts) if (p !== d.pad) p.setZ(p.getZ() + d.dz);
    d._z0 = new Map(d.parts.map((p) => [p, p.getZ() - d.dz]));
    if (d.dz) RR.tw.to(d, { dz: 0 }, 520, 'outBack');
    d.pickMeshes = function () { return this.parts.map((p) => p.get3DRendererObject()); };
    d.setStatus = function (s) { this.status = s; this._ledDirty = true; this.refresh(); };
    d.refresh = function () {
      const col = this.selected ? '#FFFFFF' : this.hover ? RR.mix(this.accent, '#FFFFFF', 0.45) : this.status === 'bad' ? pal.bad : this.status === 'warn' ? pal.warn : this.accent;
      this.pad.setColor(RR.rgb(this.selected ? pal.accent : col));
    };
    d.setName = function (s) { this.name = s; if (this.lbl) this.lbl.name.set(s); };
    d.setSub = function (s, color) { this.sub = s; this.subColor = color; if (this.lbl) { this.lbl.sub.set(s || ''); this.lbl.sub.color(color || pal.muted); } };
    d.destroy = function () { for (const p of this.parts) kill(p); this.parts.length = 0; if (this.lbl) { this.lbl.destroy(); this.lbl = null; } const i = W.devices.indexOf(this); if (i >= 0) W.devices.splice(i, 1); };
    // floating label (name + led + optional sub line)
    if (W.labelsOn && o.label !== false) {
      const L = new RR.ui.Group(W.labelLayer);
      L.bg = RR.ui.rect({ kind: 'tag', x: 0, y: 0, w: 70, h: 24, color: pal.fillDark, opacity: 215, layer: W.labelLayer });
      L.dot = RR.ui.rect({ kind: 'dot', x: 0, y: 0, w: 9, h: 9, color: LED.dim, layer: W.labelLayer });
      L.name = RR.ui.text({ x: 0, y: 0, text: d.name, size: 15, font: 'headS', color: pal.text, layer: W.labelLayer });
      L.sub = RR.ui.text({ x: 0, y: 0, text: '', size: 12, font: 'mono', color: pal.muted, layer: W.labelLayer });
      L.add(L.bg); L.add(L.dot); L.add(L.name); L.add(L.sub);
      L.destroy = ((base) => function () { base.call(this); })(L.destroy);
      d.lbl = L;
    }
    W.devices.push(d); d.refresh();
    return d;
  };
  W.removeDevice = function (d) { if (W.selected === d) W.selected = null; for (const cb of W.cables.slice()) if (cb.a === d || cb.b === d) W.removeCable(cb); d.destroy(); };
  W.deviceAt = (c, r) => W.devices.find((d) => d.c === c && d.r === r) || null;
  W.select = function (d) { if (W.selected && W.selected !== d) { W.selected.selected = false; W.selected.refresh(); } W.selected = d; if (d) { d.selected = true; d.refresh(); } };
  W.setHover = function (d) { if (W._hov === d) return; if (W._hov) { W._hov.hover = false; W._hov.refresh(); } W._hov = d; if (d) { d.hover = true; d.refresh(); } };

  // ------------------------------------------------------------------ cables ----
  let cableSeq = 0;
  /** Dog-leg Manhattan route between two devices. lane = perpendicular offset to avoid overlapping bundles. */
  function route(a, b, lane) {
    const ax = a.x, ay = a.y, bx = b.x, by = b.y;
    if (Math.abs(bx - ax) >= Math.abs(by - ay)) { const xm = (ax + bx) / 2 + lane; return [{ x: ax, y: ay }, { x: xm, y: ay }, { x: xm, y: by }, { x: bx, y: by }]; }
    const ym = (ay + by) / 2 + lane; return [{ x: ax, y: ay }, { x: ax, y: ym }, { x: bx, y: ym }, { x: bx, y: by }];
  }
  W.addCable = function (a, b, o = {}) {
    const id = ++cableSeq, n = W.cables.filter((x) => x.a === a || x.b === a || x.a === b || x.b === b).length;
    const lane = o.lane != null ? o.lane : ((n % 5) - 2) * 14;
    const cb = { id, a, b, pts: route(a, b, lane), segs: [], color: o.color || pal.accent, width: 1, state: 'ok', data: o.data || {}, born: W.t, len: 0 };
    const th = 7;
    for (let i = 0; i < cb.pts.length - 1; i++) {
      const p = cb.pts[i], q = cb.pts[i + 1]; const len = Math.abs(q.x - p.x) + Math.abs(q.y - p.y); if (len < 1) continue;
      cb.len += len;
      const horiz = Math.abs(q.x - p.x) >= Math.abs(q.y - p.y);
      const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
      const s = mk('Cable', mx, my, 6, horiz ? len + th : th, horiz ? th : len + th, 6, cb.color);
      cb.segs.push(s);
    }
    cb.pickMeshes = function () { return this.segs.map((s) => s.get3DRendererObject()); };
    cb.setColor = function (hexc) { this.color = hexc; for (const s of this.segs) s.setColor(RR.rgb(hexc)); };
    cb.setThick = function (k) { this.width = k; for (const s of this.segs) { s.setDepth(6 * k); } };
    cb.destroy = function () { for (const s of this.segs) kill(s); this.segs.length = 0; };
    cb.other = function (d) { return d === this.a ? this.b : this.a; };
    // build-in animation: grow
    cb.setThick(0.1); RR.tw.to(cb, { width: 1 }, 380, 'outCubic'); cb._grow = true;
    W.cables.push(cb);
    return cb;
  };
  W.removeCable = function (cb) { const i = W.cables.indexOf(cb); if (i >= 0) W.cables.splice(i, 1); cb.destroy(); };
  W.cableBetween = (a, b) => W.cables.find((cb) => (cb.a === a && cb.b === b) || (cb.a === b && cb.b === a)) || null;

  // ------------------------------------------------------------------ packets ----
  /** Send a packet along polyline pts [{x,y}...] (scene coords). o:{color,speed,size,onDone,z} */
  W.sendAlong = function (pts, o = {}) {
    if (!pts || pts.length < 2) { o.onDone && o.onDone(); return null; }
    let total = 0; const segLen = []; for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y); segLen.push(l); total += l; }
    const sz = o.size || 15, obj = mk('Packet', pts[0].x, pts[0].y, o.z || 15, sz, sz, sz, o.color || '#C9F7FF');
    const p = { obj, pts, segLen, total, d: 0, speed: o.speed || 330, onDone: o.onDone, sz, dead: false };
    W.packets.push(p); return p;
  };
  /** Send along cables between a chain of devices [d0,d1,...]. */
  W.sendChain = function (chain, o = {}) {
    const pts = [];
    for (let i = 0; i < chain.length - 1; i++) {
      const cb = W.cableBetween(chain[i], chain[i + 1]); if (!cb) continue;
      const forward = cb.a === chain[i]; const seq = forward ? cb.pts : cb.pts.slice().reverse();
      for (const q of seq) if (!pts.length || Math.hypot(pts[pts.length - 1].x - q.x, pts[pts.length - 1].y - q.y) > 0.5) pts.push(q);
    }
    return W.sendAlong(pts, o);
  };
  function stepPackets(dt) {
    for (let i = W.packets.length - 1; i >= 0; i--) {
      const p = W.packets[i]; p.d += p.speed * dt;
      let d = Math.min(p.d, p.total), k = 0; while (k < p.segLen.length - 1 && d > p.segLen[k]) { d -= p.segLen[k]; k++; }
      const f = p.segLen[k] > 0 ? d / p.segLen[k] : 1, a = p.pts[k], b = p.pts[k + 1];
      const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f; p.obj.setPosition(x - p.sz / 2, y - p.sz / 2);
      const pulse = 1 + Math.sin(W.t * 18 + i) * 0.12; p.obj.setWidth(p.sz * pulse); p.obj.setHeight(p.sz * pulse);
      if (p.d >= p.total) { kill(p.obj); W.packets.splice(i, 1); p.onDone && RR.try('packet.done', p.onDone); }
    }
  }

  // ------------------------------------------------------------------ zones & cell highlight ----
  W.addZone = function (c0, r0, c1, r1, color) {
    const parts = [];
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const z = mk('Zone', cellX(c), cellY(r), 0.35); z.setColor(RR.rgb(color)); parts.push(z); }
    const zn = { c0, r0, c1, r1, color, parts, destroy() { parts.forEach(kill); parts.length = 0; } };
    W.zones.push(zn); return zn;
  };
  W.showCell = function (cell, color) {
    if (!cell) { if (W.cellObj) W.cellObj.hide(true); return; }
    if (!W.cellObj) W.cellObj = mk('Cell', cell.x, cell.y, 1.4);
    W.cellObj.hide(false); W.cellObj.setPosition(cell.x - W.cellObj.getWidth() / 2, cell.y - W.cellObj.getHeight() / 2); W.cellObj.setColor(RR.rgb(color || '#FFFFFF'));
  };

  // ------------------------------------------------------------------ per-frame ----
  W.update = function (dt, camInput) {
    W.t += dt;
    W.updateCamera(dt, camInput);
    // drop-in + bobbing of selected
    for (const d of W.devices) {
      const sel = d.selected ? 4 + Math.sin(W.t * 4) * 2 : 0;
      for (const p of d.parts) { if (p === d.pad) continue; const z0 = d._z0.get(p); if (z0 != null) p.setZ(z0 + d.dz + sel * 0.5); }
      if (d.selected) d.pad.setColor(RR.rgb(RR.mix(pal.accent, '#FFFFFF', 0.35 + 0.25 * Math.sin(W.t * 5))));
    }
    for (const cb of W.cables) if (cb.width < 1 || cb._grow) { for (const s of cb.segs) s.setDepth(6 * Math.max(0.1, cb.width)); if (cb.width >= 0.999) cb._grow = false; }
    stepPackets(dt);
    // rack LED blinking
    if (W.quality !== 'low') for (const o of W.decor) if (o.__ph != null) { const on = Math.sin(W.t * 3 + o.__ph * 2.3) > -0.2; o.hide(!on); }
    // labels follow devices
    if (W.labelsOn) for (const d of W.devices) {
      const L = d.lbl; if (!L) continue;
      const sp = W.project(d.x, d.y, d.top + 20 + d.dz);
      const nameW = L.name.w || 40, subW = d.sub ? (L.sub.w || 0) : 0, h = 24, w = 32 + nameW + (subW ? subW + 12 : 0);
      const adj = W.devices.some((o) => o !== d && o.r === d.r && o.c === d.c - 1); // stagger labels of side-by-side devices
      const x = Math.round(sp.x - w / 2), y = Math.round(sp.y - h - 4 - (adj ? 17 : 0));
      L.bg.moveTo(x, y); L.bg.setSize(w, h); L.dot.moveTo(x + 9, y + 7.5); L.dot.setColor(LED[d.status] || LED.dim);
      L.name.at(x + 24, y + 2); L.sub.at(x + 24 + nameW + 8, y + 6);
      const vis = !sp.behind && sp.x > -50 && sp.x < RR.W + 50;
      if (L.visible !== vis) L.setVisible(vis);
      d._lastSub = d.sub;
    }
    W._camDirty = false;
  };
  /** 'high' | 'low'. Low = no Bloom, no shadows, no rack LEDs / wall light strips (fewer draw calls for old school PCs). */
  W.setQuality = function (q) {
    W.quality = q; const low = q === 'low';
    try { W.layer.enableEffect('Bloom', !low); } catch (_) { /* no effect */ }
    for (const o of W.scene.getAdhocListOfAllInstances()) {
      if (!o.get3DRendererObject) continue; const m = o.get3DRendererObject(); if (!m || !('castShadow' in m)) continue;
      m.castShadow = !low && !!o._isCastingShadow; m.receiveShadow = !low && !!o._isReceivingShadow;
    }
    for (const o of W.decor) { const n = o.getName(); if (n === 'Beam') o.hide(low); else if (o.__ph != null) o.hide(low); }
  };
  W.clearAll = function () { W.devices.slice().forEach((d) => W.removeDevice(d)); W.zones.forEach((z) => z.destroy()); W.zones.length = 0; };
})(typeof window !== 'undefined' ? window : globalThis);
