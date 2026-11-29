/* Rack & Route — UI toolkit built on GDevelop objects (PanelSprite / Text / Sprite). Visual language: "HOLO HUD".
 * - Layout code works in LOGICAL 1280x720 coordinates; this toolkit multiplies every geometry by RR.S (=1.5) so the
 *   game renders natively at 1920x1080 (sharp text/lines on Full HD). Mouse input is converted back in RR.in.
 * - Retained-mode widgets with hover / press feedback, modal scopes, tooltips and toasts.
 * - Widgets are `Group`s: they own GDevelop objects + child groups and can move / fade / destroy as one. */
(function (g) {
  'use strict';
  const RR = g.RR;
  const U = (RR.ui = {});
  const pal = RR.pal, u = RR.u;
  const K = RR.S;
  const FONT_OBJ = { head: 'TxtHead', headS: 'TxtHeadS', body: 'TxtBody', bodyB: 'TxtBodyB', mono: 'TxtMono', monoB: 'TxtMonoB', disp: 'TxtDisp', dispM: 'TxtDispM', tech: 'TxtTech' };

  // ------------------------------------------------------------------ lifecycle ----
  U.reset = function (scene) {
    U.scene = scene;
    U.hot = null; U.pressed = null; U.scope = []; U.interactives = []; U.blockers = []; U.toasts = []; U.tipText = null; U.groups = [];
    U.overUI = false; U.cursor = ''; U.clock = 0;
    U._tip = null;
  };

  function mk(name, layer, z) {
    const o = U.scene.createObject(name);
    if (!o) throw new Error('UI: object not found: ' + name);
    o.setLayer(layer || 'HUD');
    if (z) o.setZOrder(z);
    return o;
  }

  // ------------------------------------------------------------------ Group base ----
  class Group {
    constructor(layer) { this.objs = []; this.kids = []; this.layer = layer || 'HUD'; this.alpha = 1; this.visible = true; this.x = 0; this.y = 0; this.w = 0; this.h = 0; this.dead = false; this.parent = null; }
    own(o, baseOpacity) { o.__ba = baseOpacity == null ? 255 : baseOpacity; this.objs.push(o); return o; }
    add(kid) { kid.parent = this; this.kids.push(kid); return kid; }
    /** set an owned object's own opacity (0..255) while honouring the group's fade alpha */
    op(o, v) { o.__ba = v; o.setOpacity(Math.round(v * this.alpha)); }
    move(dx, dy) {
      this.x += dx; this.y += dy;
      for (const o of this.objs) o.setPosition(o.getX() + dx * K, o.getY() + dy * K);
      for (const k of this.kids) k.move(dx, dy);
      this.onMoved && this.onMoved(dx, dy);
    }
    moveTo(x, y) { this.move(x - this.x, y - this.y); }
    setAlpha(a) {
      this.alpha = a;
      for (const o of this.objs) o.setOpacity(Math.round(o.__ba * a));
      for (const k of this.kids) k.setAlpha(a * (k._selfAlpha == null ? 1 : k._selfAlpha));
    }
    setVisible(v) { this.visible = v; for (const o of this.objs) o.hide(!v); for (const k of this.kids) k.setVisible(v); }
    rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
    destroy() {
      if (this.dead) return; this.dead = true;
      for (const k of this.kids.slice()) k.destroy(); // copy: each child splices itself out of this.kids
      for (const o of this.objs.slice()) { try { o.deleteFromScene(); } catch (e) { /* already gone */ } }
      this.objs.length = 0; this.kids.length = 0;
      U.unregister(this);
      if (this.parent) { const i = this.parent.kids.indexOf(this); if (i >= 0) this.parent.kids.splice(i, 1); }
    }
    /** Slide + fade in. dir: 'up'|'down'|'left'|'right'|'none' */
    appear(dir, delay, dist, dur) {
      const d = dist == null ? 26 : dist; const dx = dir === 'left' ? -d : dir === 'right' ? d : 0, dy = dir === 'up' ? -d : dir === 'down' ? d : 0;
      this.setAlpha(0); this.move(dx, dy); let lx = dx, ly = dy;
      RR.tw.run({ dur: dur || 380, delay: delay || 0, ease: 'outCubic', update: (k) => { if (this.dead) return; this.setAlpha(k); const nx = dx * (1 - k), ny = dy * (1 - k); this.move(nx - lx, ny - ly); lx = nx; ly = ny; } });
      return this;
    }
    fadeOutAndDestroy(ms) { RR.tw.run({ dur: ms || 180, ease: 'inQuad', update: (k) => !this.dead && this.setAlpha(1 - k), done: () => this.destroy() }); }
    tick(dt) { /* widgets override */ }
  }
  U.Group = Group;

  // registry for interactive widgets + blockers
  U.register = function (w) { U.interactives.push(w); };
  U.unregister = function (w) {
    let i = U.interactives.indexOf(w); if (i >= 0) U.interactives.splice(i, 1);
    i = U.blockers.indexOf(w); if (i >= 0) U.blockers.splice(i, 1);
    i = U.groups.indexOf(w); if (i >= 0) U.groups.splice(i, 1);
    if (U.hot === w) U.hot = null; if (U.pressed === w) U.pressed = null;
  };
  U.track = function (w) { U.groups.push(w); return w; };

  // ------------------------------------------------------------------ primitives ----
  /** Raw tinted PanelSprite. kind: 'glass'|'flat'|'btnfill'|'btnedge'|'tag'|'tagedge'|'solid'|'dot'|'ring'|'glow'|'vignette'|'gradv'|'gradh'|'scan'|'logo' */
  const V = K === 1 ? '1x' : ''; // 9-slice textures with 1x margins when rendering at 1280x720
  const PANEL_OBJ = { glass: 'UiPanel' + V, flat: 'UiPanelFlat' + V, btnfill: 'UiBtnFill' + V, btnedge: 'UiBtnEdge' + V, tag: 'UiTagFill' + V, tagedge: 'UiTagEdge' + V, solid: 'UiSolid', dot: 'UiDot', ring: 'UiRing', glow: 'UiGlow', vignette: 'UiVignette', gradv: 'UiGradV', gradvd: 'UiGradVd', gradh: 'UiGradH', scan: 'UiScan', logo: 'UiLogo' };
  U.rect = function (o) {
    const grp = new Group(o.layer);
    const p = mk(PANEL_OBJ[o.kind || 'solid'], grp.layer, o.z);
    p.setSize(o.w * K, o.h * K); p.setPosition(o.x * K, o.y * K);
    if (o.color) p.setColor(RR.rgb(o.color));
    grp.own(p, o.opacity == null ? 255 : o.opacity); if (o.opacity != null) p.setOpacity(o.opacity);
    grp.x = o.x; grp.y = o.y; grp.w = o.w; grp.h = o.h; grp.main = p;
    grp.setColor = (c) => p.setColor(RR.rgb(c));
    grp.setSize = (w, h) => { grp.w = w; grp.h = h; p.setSize(w * K, h * K); };
    return U.track(grp);
  };

  /** Text. o: {x,y,text,size,color,font,anchor:'l'|'c'|'r',va:'t'|'m'|'b',w(wrap width),align:'l'|'c'|'r',layer,z,opacity} */
  U.text = function (o) {
    const grp = new Group(o.layer);
    const t = mk(FONT_OBJ[o.font || 'body'], grp.layer, o.z);
    grp.own(t, o.opacity == null ? 255 : o.opacity);
    grp.t = t; grp.anchor = o.anchor || 'l'; grp.va = o.va || 't'; grp.ax = o.x; grp.ay = o.y; grp.ww = o.w || 0;
    t.setCharacterSize((o.size || 16) * K);
    t.setColor(RR.rgb(o.color || pal.text));
    if (o.w) { t.setWrapping(true); t.setWrappingWidth(o.w * K); t.setTextAlignment({ l: 'left', c: 'center', r: 'right' }[o.align || 'l']); }
    if (o.opacity != null) t.setOpacity(o.opacity);
    grp._place = function () {
      const w = this.ww || t.getWidth() / K, h = t.getHeight() / K;
      const x = this.anchor === 'c' ? this.ax - w / 2 : this.anchor === 'r' ? this.ax - w : this.ax;
      const y = this.va === 'm' ? this.ay - h / 2 : this.va === 'b' ? this.ay - h : this.ay;
      t.setPosition(x * K, y * K); this.x = x; this.y = y; this.w = w; this.h = h;
    };
    grp.set = function (s) { s = String(s); if (this.raw === s) return this; this.raw = s; t.setString(s); this._place(); return this; };
    grp.color = function (c) { t.setColor(RR.rgb(c)); return this; };
    grp.size = function (s) { t.setCharacterSize(s * K); this._place(); return this; };
    grp.at = function (x, y) { this.ax = x; this.ay = y; this._place(); return this; };
    grp.onMoved = function (dx, dy) { this.ax += dx; this.ay += dy; };
    grp.raw = String(o.text == null ? '' : o.text); t.setString(grp.raw); grp._place();
    return U.track(grp);
  };

  /** Sprite icon (white glyph, tinted). o: {name,x,y,size,color} — x,y = top-left */
  U.icon = function (o) {
    const grp = new Group(o.layer);
    const s = mk('UiIcon', grp.layer, o.z); const sz = o.size || 24;
    s.setAnimationName(o.name); s.setWidth(sz * K); s.setHeight(sz * K); s.setPosition(o.x * K, o.y * K);
    if (o.color) s.setColor(RR.rgb(o.color));
    grp.own(s, 255); grp.x = o.x; grp.y = o.y; grp.w = grp.h = sz; grp.s = s;
    grp.set = (name) => s.setAnimationName(name);
    grp.color = (c) => s.setColor(RR.rgb(c));
    grp.resize = (px) => { s.setWidth(px * K); s.setHeight(px * K); };
    return U.track(grp);
  };

  // ------------------------------------------------------------------ panel / card ----
  /** HUD panel (cut corners + neon brackets). o: {x,y,w,h,layer,z,flat(bool),block(bool)} */
  U.panel = function (o) {
    const grp = new Group(o.layer);
    const p = mk(o.flat ? PANEL_OBJ.flat : PANEL_OBJ.glass, grp.layer, o.z);
    p.setSize(o.w * K, o.h * K); p.setPosition(o.x * K, o.y * K); if (o.tint) p.setColor(RR.rgb(o.tint)); if (o.opacity != null) p.setOpacity(o.opacity);
    grp.own(p, o.opacity == null ? 255 : o.opacity);
    grp.x = o.x; grp.y = o.y; grp.w = o.w; grp.h = o.h; grp.main = p;
    if (o.block !== false) U.blockers.push(grp);
    grp.resize = (w, h) => { grp.w = w; grp.h = h; p.setSize(w * K, h * K); };
    return U.track(grp);
  };

  /** Thin bright line that sweeps down a panel every few seconds (holographic scan). */
  U.sweep = function (panel, period, color) {
    const sw = U.rect({ kind: 'scan', x: panel.x + 6, y: panel.y, w: panel.w - 12, h: 10, color: color || pal.accent, opacity: 0, layer: panel.layer, z: 1 });
    panel.add(sw); sw.t0 = Math.random() * 3;
    sw.tick = (dt) => {
      sw.t0 += dt; const k = (sw.t0 % (period || 5.5)) / (period || 5.5), travel = k < 0.55 ? k / 0.55 : 1;
      const fade = k < 0.55 ? Math.sin(travel * Math.PI) : 0;
      sw.op(sw.main, Math.round(150 * fade)); sw.main.setY((panel.y + 4 + travel * (panel.h - 18)) * K);
    };
    return sw;
  };

  /** Panel with a header (icon + tech-font title + neon divider). `grp.bodyY` is where content starts. */
  U.card = function (o) {
    const grp = U.panel(o);
    let tx = o.x + 22;
    if (o.icon) { grp.add(U.icon({ name: o.icon, x: o.x + 20, y: o.y + 15, size: 20, color: o.iconColor || pal.accent, layer: grp.layer, z: o.z })); tx = o.x + 48; }
    grp.title = grp.add(U.text({ x: tx, y: o.y + 17, text: String(o.title || '').toUpperCase(), size: 15, font: 'tech', color: pal.text, layer: grp.layer, z: o.z }));
    grp.add(U.rect({ kind: 'solid', x: o.x + 20, y: o.y + 46, w: o.w - 40, h: 1, color: pal.accent, opacity: 55, layer: grp.layer, z: o.z }));
    grp.add(U.rect({ kind: 'solid', x: o.x + 20, y: o.y + 45, w: 38, h: 3, color: pal.accent, opacity: 255, layer: grp.layer, z: o.z }));
    grp.bodyY = o.y + 60;
    if (o.sweep !== false) U.sweep(grp, 6.5);
    return grp;
  };

  // ------------------------------------------------------------------ button ----
  /** mode 'solid' = bright neon plate with dark text, 'line' = outlined plate that fills on hover, 'tab' = flat until hover/active */
  const KIND = {
    primary: { c: pal.accent, mode: 'solid', fg: '#02131C' },
    good: { c: pal.good, mode: 'solid', fg: '#021A12' },
    danger: { c: pal.bad, mode: 'solid', fg: '#2B0610' },
    warn: { c: pal.warn, mode: 'solid', fg: '#241800' },
    secondary: { c: pal.accent, mode: 'line', fg: pal.text },
    subtle: { c: '#7E9BB8', mode: 'line', fg: pal.muted },
    ghost: { c: pal.accent, mode: 'line', fg: pal.accent },
    tab: { c: pal.accent, mode: 'tab', fg: pal.muted, activeFg: '#FFFFFF' },
  };
  /** o: {x,y,w,h,label,icon,kind,onClick,tip,hotkey,size,layer,z,disabled,align:'c'|'l',sound} */
  U.button = function (o) {
    const grp = new Group(o.layer);
    const st = KIND[o.kind || 'secondary'];
    const fill = mk(PANEL_OBJ.btnfill, grp.layer, o.z), edge = mk(PANEL_OBJ.btnedge, grp.layer, o.z);
    fill.setSize(o.w * K, o.h * K); fill.setPosition(o.x * K, o.y * K); edge.setSize(o.w * K, o.h * K); edge.setPosition(o.x * K, o.y * K);
    grp.own(fill, 255); grp.own(edge, 255);
    grp.x = o.x; grp.y = o.y; grp.w = o.w; grp.h = o.h; grp.fill = fill; grp.edge = edge; grp.st = st; grp.hv = 0; grp.pv = 0; grp.enabled = !o.disabled; grp.onClick = o.onClick; grp.tip = o.tip; grp.hotkey = o.hotkey; grp.sound = o.sound || 'click'; grp.active = false;
    const size = o.size || Math.round(o.h * 0.46);
    const isz = Math.round(o.h * 0.5);
    if (o.icon && o.label) grp.ic = grp.add(U.icon({ name: o.icon, x: o.x + 14, y: o.y + (o.h - isz) / 2, size: isz, color: st.fg, layer: grp.layer, z: o.z }));
    else if (o.icon) grp.ic = grp.add(U.icon({ name: o.icon, x: o.x + (o.w - isz) / 2, y: o.y + (o.h - isz) / 2, size: isz, color: st.fg, layer: grp.layer, z: o.z }));
    if (o.label) {
      const off = o.icon ? (isz + 12) / 2 : 0;
      grp.lb = grp.add(U.text({ x: o.align === 'l' ? o.x + (o.icon ? isz + 24 : 18) : o.x + o.w / 2 + off, y: o.y + o.h / 2 - 1, text: o.label, size, font: 'headS', color: st.fg, anchor: o.align === 'l' ? 'l' : 'c', va: 'm', layer: grp.layer, z: o.z }));
    }
    grp._look = () => {
      const h = grp.hv, p = grp.pv, a = grp.active;
      let fc, fa, ec, ea, fg;
      if (st.mode === 'solid') { fc = RR.mix(RR.mix(st.c, '#FFFFFF', 0.28 * h), '#000000', 0.25 * p); fa = 218 + 37 * h; ec = RR.mix(st.c, '#FFFFFF', 0.6); ea = 255; fg = st.fg; }
      else if (st.mode === 'line') { fc = st.c; fa = 20 + 62 * h + 70 * p; ec = RR.mix(st.c, '#FFFFFF', 0.3 * h); ea = 115 + 140 * h; fg = RR.mix(st.fg, '#FFFFFF', 0.65 * h); }
      else { fc = st.c; fa = a ? 78 : 0 + 46 * h; ec = RR.mix(st.c, '#FFFFFF', 0.25 * h); ea = a ? 255 : 150 * h; fg = a ? st.activeFg : RR.mix(st.fg, '#FFFFFF', 0.7 * h); }
      grp.fill.setColor(RR.rgb(fc)); grp.edge.setColor(RR.rgb(ec)); grp.op(grp.fill, Math.round(fa)); grp.op(grp.edge, Math.round(ea));
      if (grp.lb) grp.lb.color(fg); if (grp.ic) grp.ic.color(fg);
    };
    grp.tick = (dt) => {
      const tgt = grp.hot && grp.enabled ? 1 : 0; grp.hv = u.damp(grp.hv, tgt, 16, dt);
      const ptgt = grp.hot && U.pressed === grp && grp.enabled ? 1 : 0; grp.pv = u.damp(grp.pv, ptgt, 30, dt);
      grp._look();
    };
    grp.setEnabled = (e) => { grp.enabled = e; grp._selfAlpha = e ? 1 : 0.38; grp.setAlpha((grp.parent ? grp.parent.alpha : 1) * grp._selfAlpha); };
    grp.setLabel = (s) => grp.lb && grp.lb.set(s);
    grp.setActive = (a) => { grp.active = a; };
    grp.click = () => { if (grp.enabled && grp.onClick) RR.try('btn:' + (o.label || o.icon), () => grp.onClick(grp)); };
    grp._look();
    if (o.disabled) { grp._selfAlpha = 0.38; grp.setAlpha(0.38); }
    U.register(grp);
    return U.track(grp);
  };

  /** Invisible interactive area. o: {x,y,w,h,tip,onClick,layer,hover:false} */
  U.hit = function (o) {
    const grp = new Group(o.layer);
    grp.x = o.x; grp.y = o.y; grp.w = o.w; grp.h = o.h; grp.enabled = true; grp.tip = o.tip; grp.onClick = o.onClick; grp.hover = o.hover === true; grp.sound = o.sound || 'click';
    grp.click = () => { if (grp.onClick) RR.try('hit', () => grp.onClick(grp)); };
    U.register(grp);
    return U.track(grp);
  };

  // ------------------------------------------------------------------ stepper / toggle / bar / chip ----
  /** [-] value [+] ; o: {x,y,w,h,value,min,max,step,fmt,onChange,invert,minusTip,plusTip} */
  U.stepper = function (o) {
    const grp = new Group(o.layer); const h = o.h || 32, bw = h;
    grp.value = o.value; grp.x = o.x; grp.y = o.y; grp.w = o.w; grp.h = h;
    grp.add(U.rect({ kind: 'flat', x: o.x + bw + 4, y: o.y, w: o.w - 2 * bw - 8, h, layer: grp.layer, z: o.z }));
    grp.val = grp.add(U.text({ x: o.x + o.w / 2, y: o.y + h / 2, text: (o.fmt || String)(o.value), size: o.size || 18, font: 'monoB', color: pal.text, anchor: 'c', va: 'm', layer: grp.layer, z: o.z }));
    const change = (d) => { const nv = u.clamp(grp.value + d * (o.invert ? -1 : 1) * (o.step || 1), o.min, o.max); if (nv === grp.value) { RR.audio.play('error'); return; } grp.value = nv; grp.val.set((o.fmt || String)(nv)); o.onChange && o.onChange(nv, grp); };
    grp.minus = grp.add(U.button({ x: o.x, y: o.y, w: bw, h, icon: 'minus', kind: 'secondary', layer: grp.layer, z: o.z, sound: 'hover', tip: o.minusTip, onClick: () => change(-1) }));
    grp.plus = grp.add(U.button({ x: o.x + o.w - bw, y: o.y, w: bw, h, icon: 'plus', kind: 'secondary', layer: grp.layer, z: o.z, sound: 'hover', tip: o.plusTip, onClick: () => change(1) }));
    grp.set = (v) => { grp.value = v; grp.val.set((o.fmt || String)(v)); };
    return U.track(grp);
  };

  /** Switch with angular track and square knob. o: {x,y,value,onChange,w?,h?} */
  U.toggle = function (o) {
    const grp = new Group(o.layer); const w = o.w || 46, h = o.h || 24, pad = 5, ks = h - 2 * pad;
    grp.value = !!o.value; grp.x = o.x; grp.y = o.y; grp.w = w; grp.h = h; grp.k = grp.value ? 1 : 0; grp.enabled = true;
    const fill = mk(PANEL_OBJ.tag, grp.layer, o.z), edge = mk(PANEL_OBJ.tagedge, grp.layer, o.z), knob = mk('UiSolid', grp.layer, o.z);
    fill.setSize(w * K, h * K); fill.setPosition(o.x * K, o.y * K); edge.setSize(w * K, h * K); edge.setPosition(o.x * K, o.y * K); knob.setSize(ks * K, ks * K); knob.setPosition((o.x + pad) * K, (o.y + pad) * K);
    grp.own(fill, 60); grp.own(edge, 255); grp.own(knob, 255);
    grp.tip = o.tip; grp.onClick = () => { grp.value = !grp.value; o.onChange && o.onChange(grp.value); };
    grp.click = () => grp.onClick(); grp.sound = 'click';
    grp.tick = (dt) => {
      grp.k = u.damp(grp.k, grp.value ? 1 : 0, 18, dt); const c = RR.mix('#5C738C', pal.accent, grp.k);
      knob.setX((grp.x + pad + (w - 2 * pad - ks) * grp.k) * K); knob.setColor(RR.rgb(c)); edge.setColor(RR.rgb(c)); fill.setColor(RR.rgb(c)); grp.op(fill, Math.round(40 + 70 * grp.k));
    };
    U.register(grp);
    return U.track(grp);
  };

  /** Thin progress bar. o: {x,y,w,h,value(0..1),color,bg} */
  U.bar = function (o) {
    const grp = new Group(o.layer); const h = Math.max(4, Math.min(o.h || 8, 8));
    const back = mk('UiSolid', grp.layer, o.z); back.setSize(o.w * K, h * K); back.setPosition(o.x * K, o.y * K); back.setColor(RR.rgb(o.bg || '#0E2236')); grp.own(back, 255);
    const fill = mk('UiSolid', grp.layer, o.z); fill.setPosition(o.x * K, o.y * K); fill.setColor(RR.rgb(o.color || pal.accent)); grp.own(fill, 255);
    const cap = mk('UiSolid', grp.layer, o.z); cap.setSize(3 * K, h * K); cap.setColor(RR.rgb('#FFFFFF')); grp.own(cap, 220);
    grp.x = o.x; grp.y = o.y; grp.w = o.w; grp.h = h; grp.v = 0; grp.fill = fill;
    const apply = () => { const w = Math.max(0.01, o.w * grp.v); fill.setSize(w * K, h * K); cap.setPosition((grp.x + w - 3) * K, grp.y * K); cap.hide(grp.v < 0.01); };
    grp.set = (v, instant) => { v = u.clamp(v, 0, 1); if (instant) { grp.v = v; apply(); } else RR.tw.to(grp, { v }, 350, 'outCubic'); grp._apply = true; };
    grp.setColor = (c) => fill.setColor(RR.rgb(c));
    grp.tick = () => { if (grp._apply) apply(); };
    grp.set(o.value || 0, true);
    return U.track(grp);
  };

  /** Angular tag / readout. o: {x,y,h,text,color(fill),fg(text),icon,size,minW,font,solid}. Width follows the text. */
  U.chip = function (o) {
    const grp = new Group(o.layer); const h = o.h || 24; const size = o.size || 14;
    const probe = U.text({ x: 0, y: 0, text: o.text, size, font: o.font || 'bodyB', color: pal.text, layer: grp.layer, z: o.z });
    const iw = o.icon ? h * 0.6 + 6 : 0; const w = Math.max(o.minW || 0, probe.w + 22 + iw); probe.destroy();
    const fillC = o.color || pal.fillDark, fgC = o.fg || (u.lum(fillC) > 0.45 ? '#02131C' : pal.text);
    const bright = u.lum(fillC) > 0.45;
    const fill = mk(PANEL_OBJ.tag, grp.layer, o.z), edge = mk(PANEL_OBJ.tagedge, grp.layer, o.z);
    fill.setSize(w * K, h * K); fill.setPosition(o.x * K, o.y * K); edge.setSize(w * K, h * K); edge.setPosition(o.x * K, o.y * K);
    fill.setColor(RR.rgb(fillC)); edge.setColor(RR.rgb(bright ? RR.mix(fillC, '#FFFFFF', 0.55) : fgC));
    grp.own(fill, o.opacity == null ? (bright ? 255 : 235) : o.opacity); grp.own(edge, bright ? 255 : 150);
    grp.x = o.x; grp.y = o.y; grp.w = w; grp.h = h;
    grp.lab = grp.add(U.text({ x: o.x + 11 + iw, y: o.y + h / 2, text: o.text, size, font: o.font || 'bodyB', color: fgC, va: 'm', layer: grp.layer, z: o.z }));
    if (o.icon) grp.ic = grp.add(U.icon({ name: o.icon, x: o.x + 9, y: o.y + h * 0.2, size: h * 0.6, color: fgC, layer: grp.layer, z: o.z }));
    grp.set = (text, color, fg) => {
      grp.lab.set(text);
      if (color) { fill.setColor(RR.rgb(color)); const b2 = u.lum(color) > 0.45; edge.setColor(RR.rgb(b2 ? RR.mix(color, '#FFFFFF', 0.55) : (fg || fgC))); }
      if (fg) { grp.lab.color(fg); grp.ic && grp.ic.color(fg); if (!color) edge.setColor(RR.rgb(fg)); }
    };
    return U.track(grp);
  };

  // ------------------------------------------------------------------ toasts / tooltip ----
  const TOAST = { info: [pal.info, 'info'], good: [pal.good, 'check'], warn: [pal.warn, 'warn'], bad: [pal.bad, 'cross'], coin: [pal.warn, 'coin'] };
  U.toast = function (text, kind, ms) {
    const [col, ic] = TOAST[kind || 'info'];
    const W = Math.min(540, 120 + text.length * 7.2), H = 46;
    const x = (RR.W - W) / 2, y = 124;
    const grp = new Group('Modal'); grp.dead = false;
    grp.add(U.panel({ x, y, w: W, h: H, flat: true, layer: 'Modal', z: 900, block: false }));
    grp.add(U.rect({ kind: 'solid', x: x + 10, y: y + 9, w: 3, h: H - 18, color: col, layer: 'Modal', z: 900 }));
    grp.add(U.icon({ name: ic, x: x + 22, y: y + 11, size: 24, color: col, layer: 'Modal', z: 900 }));
    grp.add(U.text({ x: x + 56, y: y + H / 2, text, size: 16, font: 'bodyB', color: pal.text, va: 'm', layer: 'Modal', z: 900, w: W - 72 }));
    for (const t of U.toasts) t.moveTo(t.x, t.y + H + 8);
    U.toasts.push(grp);
    grp.appear('up', 0, 18, 260);
    RR.tw.run({ dur: 1, delay: ms || 2600, update: () => {}, done: () => { grp.fadeOutAndDestroy(300); const i = U.toasts.indexOf(grp); if (i >= 0) U.toasts.splice(i, 1); } });
    if (U.toasts.length > 3) { const old = U.toasts.shift(); old.fadeOutAndDestroy(120); }
    return grp;
  };

  U._ensureTip = function () {
    if (U._tip && !U._tip.dead) return U._tip;
    const grp = new Group('Modal');
    grp.bg = mk(PANEL_OBJ.flat, 'Modal', 1000); grp.bg.setSize(100 * K, 30 * K); grp.own(grp.bg, 255);
    grp.tx = mk(FONT_OBJ.body, 'Modal', 1001); grp.tx.setCharacterSize(14 * K); grp.tx.setColor(RR.rgb(pal.text)); grp.tx.setWrapping(true); grp.tx.setWrappingWidth(250 * K); grp.own(grp.tx, 255);
    grp.setVisible(false); grp.cur = '';
    U._tip = grp; return grp;
  };
  U._showTip = function (text, x, y) {
    const t = U._ensureTip();
    if (!text) { if (t.visible) t.setVisible(false); return; }
    if (t.cur !== text) { t.cur = text; t.tx.setString(text); }
    const w = Math.min(250, t.tx.getWidth() / K) + 24, h = t.tx.getHeight() / K + 16;
    let px = x + 16, py = y + 20; if (px + w > RR.W - 8) px = x - w - 10; if (py + h > RR.H - 8) py = y - h - 10;
    t.bg.setSize(w * K, h * K); t.bg.setPosition(px * K, py * K); t.tx.setPosition((px + 12) * K, (py + 8) * K);
    if (!t.visible) t.setVisible(true);
  };

  // ------------------------------------------------------------------ modal ----
  /** o: {w,h,title,icon,onClose,closeable(=true),dim} — returns group with .x0,.y0 (content origin), .bodyY. Input scope is pushed. */
  U.modal = function (o) {
    const grp = new Group('Modal'); grp.dead = false;
    const dim = U.rect({ kind: 'solid', x: 0, y: 0, w: RR.W, h: RR.H, color: '#02050B', opacity: Math.round(255 * (o.dim == null ? 0.74 : o.dim)), layer: 'Modal', z: 100 });
    grp.add(dim); U.blockers.push(dim);
    const x = Math.round((RR.W - o.w) / 2), y = Math.round((RR.H - o.h) / 2);
    const card = U.card({ x, y, w: o.w, h: o.h, title: o.title, icon: o.icon, layer: 'Modal', z: 101 });
    card.add(U.rect({ kind: 'solid', x: x + 11, y: y + 11, w: o.w - 22, h: o.h - 22, color: '#050B16', opacity: 236, layer: 'Modal', z: 100.5 }));
    grp.add(card); grp.card = card; grp.x0 = x; grp.y0 = y; grp.bodyY = card.bodyY; grp.mw = o.w; grp.mh = o.h; grp.x = x; grp.y = y; grp.w = o.w; grp.h = o.h;
    U.scope.push(grp);
    grp.closeable = o.closeable !== false;
    grp.close = () => { if (grp.dead) return; RR.audio.play('close'); const i = U.scope.indexOf(grp); if (i >= 0) U.scope.splice(i, 1); grp.fadeOutAndDestroy(140); o.onClose && o.onClose(); };
    if (grp.closeable) grp.add(U.button({ x: x + o.w - 48, y: y + 9, w: 34, h: 30, icon: 'cross', kind: 'subtle', layer: 'Modal', z: 102, sound: 'close', onClick: () => grp.close() }));
    grp.setAlpha(0); let last = 0;
    RR.tw.run({ dur: 260, ease: 'outCubic', update: (k) => { if (grp.dead) return; grp.setAlpha(k); const s = 14 * (1 - k); card.move(0, s - last); last = s; } });
    const baseDestroy = grp.destroy.bind(grp); grp.destroy = () => { const i = U.scope.indexOf(grp); if (i >= 0) U.scope.splice(i, 1); baseDestroy(); };
    return grp;
  };
  U.topScope = () => U.scope.length ? U.scope[U.scope.length - 1] : null;
  U.inModal = function (m, kid) { kid.scopeOwner = m; m.add(kid); return kid; };

  function inScope(w) {
    const top = U.topScope();
    if (!top) return !ownedByScoped(w);
    let p = w; while (p) { if (p === top) return true; p = p.parent; } return false;
  }
  function ownedByScoped(w) { let p = w; while (p) { if (p.layer === 'Modal' && U.scope.some((s) => s === p || isDesc(s, w))) return true; p = p.parent; } return false; }
  function isDesc(root, w) { let p = w; while (p) { if (p === root) return true; p = p.parent; } return false; }
  function visibleDeep(w) { let p = w; while (p) { if (!p.visible) return false; p = p.parent; } return true; }

  // ------------------------------------------------------------------ per-frame ----
  U.update = function (dt) {
    U.clock += dt;
    const mx = RR.in.x, my = RR.in.y;
    U.overUI = false;
    for (const b of U.blockers) { if (b.dead || !visibleDeep(b)) continue; if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) { U.overUI = true; break; } }
    let hot = null;
    for (let i = U.interactives.length - 1; i >= 0; i--) {
      const w = U.interactives[i];
      if (w.dead || !w.enabled || !visibleDeep(w) || w.alpha < 0.5 || !inScope(w)) continue;
      if (mx >= w.x && mx <= w.x + w.w && my >= w.y && my <= w.y + w.h) { hot = w; break; }
    }
    for (const w of U.interactives) w.hot = false;
    if (hot !== U.hot) { U.hot = hot; if (hot && hot.hover !== false) RR.audio.play('hover'); }
    if (hot) hot.hot = true;
    if (RR.in.pressed) U.pressed = hot;
    if (RR.in.released) { const p = U.pressed; U.pressed = null; if (p && p === hot && !p.dead) { RR.audio.play(p.sound || 'click'); p.click(); } }
    if (!U.topScope()) for (const w of U.interactives) if (w.hotkey && !w.dead && w.enabled && visibleDeep(w) && RR.in.keyHit(w.hotkey)) { RR.audio.play(w.sound || 'click'); w.click(); }
    for (let i = U.groups.length - 1; i >= 0; i--) { const w = U.groups[i]; if (w.tick && !w.dead) w.tick(dt); }
    U._showTip(hot && hot.tip && !RR.in.down ? (typeof hot.tip === 'function' ? hot.tip() : hot.tip) : null, mx, my);
    const cur = hot ? 'pointer' : (U.cursorOverride || 'default');
    if (cur !== U.cursor) { U.cursor = cur; try { U.scene.getGame().getRenderer().getCanvas().style.cursor = cur; } catch (_) { /* no canvas */ } }
  };

  /** Full-screen vignette (behind everything on the HUD layer). */
  U.vignette = function () { return U.rect({ kind: 'vignette', x: 0, y: 0, w: RR.W, h: RR.H, layer: 'HUD', z: -50 }); };

  /** Scene boot-in: black cover fades out while a scan line sweeps down the screen. */
  U.intro = function () {
    const cover = U.rect({ kind: 'solid', x: 0, y: 0, w: RR.W, h: RR.H, color: '#02050B', opacity: 255, layer: 'Modal', z: 5000 });
    const line = U.rect({ kind: 'scan', x: 0, y: -10, w: RR.W, h: 14, color: pal.accent, opacity: 230, layer: 'Modal', z: 5001 });
    RR.tw.run({ dur: 900, ease: 'inOutCubic', update: (k) => { if (cover.dead) return; cover.op(cover.main, Math.round(255 * (1 - u.ease.outQuad(k)))); line.main.setY((-10 + k * (RR.H + 20)) * K); line.op(line.main, Math.round(230 * (1 - k * 0.6))); }, done: () => { cover.destroy(); line.destroy(); } });
  };
})(typeof window !== 'undefined' ? window : globalThis);
