/* Rack & Route — UI toolkit built on GDevelop objects (PanelSprite / Text / Sprite).
 * Retained-mode widgets with hover / press feedback, modal scopes, tooltips and toasts.
 * Widgets are `Group`s: they own GDevelop objects + child groups and can move / fade / destroy as one. */
(function (g) {
  'use strict';
  const RR = g.RR;
  const U = (RR.ui = {});
  const pal = RR.pal, u = RR.u;
  const FONT_OBJ = { head: 'TxtHead', headS: 'TxtHeadS', body: 'TxtBody', bodyB: 'TxtBodyB', mono: 'TxtMono', monoB: 'TxtMonoB', disp: 'TxtDisp', dispM: 'TxtDispM' };

  // ------------------------------------------------------------------ lifecycle ----
  U.reset = function (scene) {
    U.scene = scene;
    U.hot = null; U.pressed = null; U.scope = []; U.interactives = []; U.blockers = []; U.toasts = []; U.tipText = null; U.groups = [];
    U.overUI = false; U.cursor = '';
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
    constructor(layer) { this.objs = []; this.kids = []; this.layer = layer || 'HUD'; this.alpha = 1; this.visible = true; this.x = 0; this.y = 0; this.w = 0; this.h = 0; this.dead = false; this.parent = null; this._anims = []; }
    own(o, baseOpacity) { o.__ba = baseOpacity == null ? 255 : baseOpacity; this.objs.push(o); return o; }
    add(kid) { kid.parent = this; this.kids.push(kid); return kid; }
    move(dx, dy) {
      this.x += dx; this.y += dy;
      for (const o of this.objs) o.setPosition(o.getX() + dx, o.getY() + dy);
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
      RR.tw.run({ dur: dur || 320, delay: delay || 0, ease: 'outCubic', update: (k) => { this.setAlpha(k); const nx = dx * (1 - k), ny = dy * (1 - k); this.move(nx - lx, ny - ly); lx = nx; ly = ny; } });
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
  /** Raw tinted PanelSprite helper. kind: 'btn'|'ghost'|'chip'|'flat'|'glass'|'solid'|'dot'|'ring'|'glow'|'shadow'|'vignette'|'gradv' */
  const PANEL_OBJ = { btn: 'UiBtn', ghost: 'UiBtnGhost', chip: 'UiChip', flat: 'UiPanelFlat', glass: 'UiPanel', solid: 'UiSolid', dot: 'UiDot', ring: 'UiRing', glow: 'UiGlow', shadow: 'UiShadow', vignette: 'UiVignette', gradv: 'UiGradV', gradh: 'UiGradH', logo: 'UiLogo' };
  U.rect = function (o) {
    const grp = new Group(o.layer);
    const p = mk(PANEL_OBJ[o.kind || 'solid'], grp.layer, o.z);
    p.setSize(o.w, o.h); p.setPosition(o.x, o.y);
    if (o.color) p.setColor(RR.rgb(o.color));
    grp.own(p, o.opacity == null ? 255 : o.opacity); if (o.opacity != null) p.setOpacity(o.opacity);
    grp.x = o.x; grp.y = o.y; grp.w = o.w; grp.h = o.h; grp.main = p;
    grp.setColor = (c) => p.setColor(RR.rgb(c));
    grp.setSize = (w, h) => { grp.w = w; grp.h = h; p.setSize(w, h); };
    return U.track(grp);
  };

  /** Text. o: {x,y,text,size,color,font,anchor:'l'|'c'|'r',va:'t'|'m'|'b',w(wrap width),align:'l'|'c'|'r',layer,z,opacity} */
  U.text = function (o) {
    const grp = new Group(o.layer);
    const t = mk(FONT_OBJ[o.font || 'body'], grp.layer, o.z);
    grp.own(t, o.opacity == null ? 255 : o.opacity);
    grp.t = t; grp.anchor = o.anchor || 'l'; grp.va = o.va || 't'; grp.ax = o.x; grp.ay = o.y; grp.ww = o.w || 0;
    t.setCharacterSize(o.size || 16);
    t.setColor(RR.rgb(o.color || pal.text));
    if (o.w) { t.setWrapping(true); t.setWrappingWidth(o.w); t.setTextAlignment({ l: 'left', c: 'center', r: 'right' }[o.align || 'l']); }
    if (o.opacity != null) t.setOpacity(o.opacity);
    grp._place = function () {
      const w = this.ww || t.getWidth(), h = t.getHeight();
      const x = this.anchor === 'c' ? this.ax - w / 2 : this.anchor === 'r' ? this.ax - w : this.ax;
      const y = this.va === 'm' ? this.ay - h / 2 : this.va === 'b' ? this.ay - h : this.ay;
      t.setPosition(x, y); this.x = x; this.y = y; this.w = w; this.h = h;
    };
    grp.set = function (s) { s = String(s); if (t.getString() === s) return this; t.setString(s); this._place(); return this; };
    grp.color = function (c) { t.setColor(RR.rgb(c)); return this; };
    grp.size = function (s) { t.setCharacterSize(s); this._place(); return this; };
    grp.at = function (x, y) { this.ax = x; this.ay = y; this._place(); return this; };
    grp.onMoved = function (dx, dy) { this.ax += dx; this.ay += dy; };
    t.setString(String(o.text == null ? '' : o.text)); grp._place();
    return U.track(grp);
  };

  /** Sprite icon (white glyph, tinted). o: {name,x,y,size,color} — x,y = top-left */
  U.icon = function (o) {
    const grp = new Group(o.layer);
    const s = mk('UiIcon', grp.layer, o.z);
    s.setAnimationName(o.name); s.setWidth(o.size || 24); s.setHeight(o.size || 24); s.setPosition(o.x, o.y);
    if (o.color) s.setColor(RR.rgb(o.color));
    grp.own(s, 255); grp.x = o.x; grp.y = o.y; grp.w = grp.h = o.size || 24; grp.s = s;
    grp.set = (name) => s.setAnimationName(name);
    grp.color = (c) => s.setColor(RR.rgb(c));
    return U.track(grp);
  };

  // ------------------------------------------------------------------ panel ----
  /** Glass panel with soft shadow. o: {x,y,w,h,layer,z,shadow(bool),block(bool)} */
  U.panel = function (o) {
    const grp = new Group(o.layer);
    if (o.shadow !== false) { const sh = mk('UiShadow', grp.layer, o.z); sh.setSize(o.w + 80, o.h + 80); sh.setPosition(o.x - 40, o.y - 32); grp.own(sh, 200); }
    const p = mk(o.flat ? 'UiPanelFlat' : 'UiPanel', grp.layer, o.z);
    p.setSize(o.w, o.h); p.setPosition(o.x, o.y); if (o.tint) p.setColor(RR.rgb(o.tint)); if (o.opacity != null) p.setOpacity(o.opacity);
    grp.own(p, o.opacity == null ? 255 : o.opacity);
    grp.x = o.x; grp.y = o.y; grp.w = o.w; grp.h = o.h; grp.main = p;
    if (o.block !== false) U.blockers.push(grp);
    grp.resize = (w, h) => { grp.w = w; grp.h = h; p.setSize(w, h); const sh = grp.objs[0] !== p ? grp.objs[0] : null; if (sh) sh.setSize(w + 80, h + 80); };
    return U.track(grp);
  };

  /** Panel with a header (icon + title + divider). Returns the group; `grp.bodyY` is where content starts. */
  U.card = function (o) {
    const grp = U.panel(o);
    let tx = o.x + 18;
    if (o.icon) { grp.add(U.icon({ name: o.icon, x: o.x + 16, y: o.y + 13, size: 22, color: o.iconColor || pal.accent, layer: grp.layer, z: o.z })); tx = o.x + 46; }
    grp.title = grp.add(U.text({ x: tx, y: o.y + 11, text: o.title || '', size: 22, font: 'head', color: pal.text, layer: grp.layer, z: o.z }));
    grp.add(U.rect({ kind: 'solid', x: o.x + 14, y: o.y + 46, w: o.w - 28, h: 1, color: '#7FA6E8', opacity: 38, layer: grp.layer, z: o.z }));
    grp.bodyY = o.y + 58;
    return grp;
  };

  // ------------------------------------------------------------------ button ----
  const BTN = {
    primary: { bg: pal.accent, fg: '#04121F', hover: '#8FD8FB' },
    good: { bg: pal.good, fg: '#03150E', hover: '#86EBC4' },
    danger: { bg: pal.bad, fg: '#240707', hover: '#FCA5A5' },
    warn: { bg: pal.warn, fg: '#1F1400', hover: '#FDE08A' },
    secondary: { bg: '#34456A', fg: pal.text, hover: '#4C6396' },
    subtle: { bg: '#1B2944', fg: pal.muted, hover: '#2A3D63' },
    ghost: { bg: pal.accent, fg: pal.accent, hover: '#9BDDFB', ghost: true },
    tab: { bg: '#18243F', fg: pal.muted, hover: '#2A3D63', activeBg: '#1F6FA0', activeFg: '#FFFFFF' },
  };
  /** o: {x,y,w,h,label,icon,kind,onClick,tip,hotkey,size,layer,z,disabled,align:'c'|'l',sound} */
  U.button = function (o) {
    const grp = new Group(o.layer);
    const st = BTN[o.kind || 'secondary'];
    const bg = mk(st.ghost ? 'UiBtnGhost' : 'UiBtn', grp.layer, o.z);
    bg.setSize(o.w, o.h); bg.setPosition(o.x, o.y); bg.setColor(RR.rgb(st.bg));
    grp.own(bg, 255);
    grp.x = o.x; grp.y = o.y; grp.w = o.w; grp.h = o.h; grp.bg = bg; grp.st = st; grp.hv = 0; grp.pv = 0; grp.enabled = !o.disabled; grp.onClick = o.onClick; grp.tip = o.tip; grp.hotkey = o.hotkey; grp.sound = o.sound || 'click'; grp.active = false;
    const size = o.size || Math.round(o.h * 0.48);
    const isz = Math.round(o.h * 0.52);
    let lx = o.x + o.w / 2, ix = null;
    if (o.icon && o.label) { const lw = 0; grp.ic = grp.add(U.icon({ name: o.icon, x: o.x + (o.align === 'l' ? 12 : 12), y: o.y + (o.h - isz) / 2, size: isz, color: st.fg, layer: grp.layer, z: o.z })); }
    else if (o.icon) { grp.ic = grp.add(U.icon({ name: o.icon, x: o.x + (o.w - isz) / 2, y: o.y + (o.h - isz) / 2, size: isz, color: st.fg, layer: grp.layer, z: o.z })); }
    if (o.label) {
      const off = o.icon ? (isz + 12) / 2 : 0;
      grp.lb = grp.add(U.text({ x: o.align === 'l' ? o.x + (o.icon ? isz + 22 : 16) : o.x + o.w / 2 + off, y: o.y + o.h / 2 - 1, text: o.label, size, font: 'headS', color: st.fg, anchor: o.align === 'l' ? 'l' : 'c', va: 'm', layer: grp.layer, z: o.z }));
    }
    grp._color = () => {
      const base = grp.active ? (st.activeBg || st.hover) : st.bg;
      let c = RR.mix(base, st.hover, grp.hv * (grp.active ? 0.35 : 0.9));
      c = RR.mix(c, '#000000', grp.pv * 0.22);
      bg.setColor(RR.rgb(c));
      const fg = grp.active && st.activeFg ? st.activeFg : st.ghost ? RR.mix(st.fg, '#FFFFFF', grp.hv * 0.5) : st.fg; if (grp.lb) grp.lb.color(fg); if (grp.ic) grp.ic.color(fg);
    };
    grp.tick = (dt) => {
      const tgt = grp.hot && grp.enabled ? 1 : 0; grp.hv = u.damp(grp.hv, tgt, 16, dt);
      const ptgt = grp.hot && U.pressed === grp && grp.enabled ? 1 : 0; grp.pv = u.damp(grp.pv, ptgt, 30, dt);
      grp._color();
    };
    grp.setEnabled = (e) => { grp.enabled = e; grp.setAlpha(e ? 1 : 0.38); };
    grp.setLabel = (s) => grp.lb && grp.lb.set(s);
    grp.setActive = (a) => { grp.active = a; };
    grp.click = () => { if (grp.enabled && grp.onClick) RR.try('btn:' + (o.label || o.icon), () => grp.onClick(grp)); };
    if (o.disabled) grp.setAlpha(0.38);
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
  /** [-] value [+] ; o: {x,y,w,h,value,min,max,step,fmt,onChange} */
  U.stepper = function (o) {
    const grp = new Group(o.layer); const h = o.h || 32, bw = h;
    grp.value = o.value; grp.x = o.x; grp.y = o.y; grp.w = o.w; grp.h = h;
    const mid = U.rect({ kind: 'flat', x: o.x + bw + 4, y: o.y, w: o.w - 2 * bw - 8, h, layer: grp.layer, z: o.z }); grp.add(mid);
    grp.val = grp.add(U.text({ x: o.x + o.w / 2, y: o.y + h / 2, text: (o.fmt || String)(o.value), size: o.size || 18, font: 'monoB', color: pal.text, anchor: 'c', va: 'm', layer: grp.layer, z: o.z }));
    const change = (d) => { const nv = u.clamp(grp.value + d * (o.invert ? -1 : 1) * (o.step || 1), o.min, o.max); if (nv === grp.value) { RR.audio.play('error'); return; } grp.value = nv; grp.val.set((o.fmt || String)(nv)); o.onChange && o.onChange(nv, grp); };
    grp.minus = grp.add(U.button({ x: o.x, y: o.y, w: bw, h, icon: 'minus', kind: 'secondary', layer: grp.layer, z: o.z, sound: 'hover', tip: o.minusTip, onClick: () => change(-1) }));
    grp.plus = grp.add(U.button({ x: o.x + o.w - bw, y: o.y, w: bw, h, icon: 'plus', kind: 'secondary', layer: grp.layer, z: o.z, sound: 'hover', tip: o.plusTip, onClick: () => change(1) }));
    grp.set = (v) => { grp.value = v; grp.val.set((o.fmt || String)(v)); };
    return U.track(grp);
  };

  /** Pill toggle. o: {x,y,value,onChange,w?,h?} */
  U.toggle = function (o) {
    const grp = new Group(o.layer); const w = o.w || 46, h = o.h || 24;
    grp.value = !!o.value; grp.x = o.x; grp.y = o.y; grp.w = w; grp.h = h; grp.k = grp.value ? 1 : 0; grp.hv = 0; grp.enabled = true;
    const track = mk('UiChip', grp.layer, o.z); track.setSize(w, h); track.setPosition(o.x, o.y); grp.own(track, 255);
    const knob = mk('UiDot', grp.layer, o.z); knob.setSize(h - 6, h - 6); knob.setPosition(o.x + 3, o.y + 3); grp.own(knob, 255);
    grp.tip = o.tip; grp.onClick = () => { grp.value = !grp.value; o.onChange && o.onChange(grp.value); };
    grp.click = () => grp.onClick();
    grp.sound = 'click';
    grp.tick = (dt) => { grp.k = u.damp(grp.k, grp.value ? 1 : 0, 18, dt); knob.setX(o.x + 3 + (w - h) * grp.k + (grp._dx || 0)); track.setColor(RR.rgb(RR.mix('#3A4A6B', pal.good, grp.k))); knob.setColor(RR.rgb(RR.mix('#C9D4E8', '#FFFFFF', grp.k))); };
    grp._dx = 0; const mv = grp.move.bind(grp); grp.move = (dx, dy) => { mv(dx, dy); o.x += dx; o.y += dy; };
    U.register(grp);
    return U.track(grp);
  };

  /** Horizontal bar. o: {x,y,w,h,value(0..1),color,bg} */
  U.bar = function (o) {
    const grp = new Group(o.layer); const h = o.h || 10;
    const back = mk('UiChip', grp.layer, o.z); back.setSize(o.w, h); back.setPosition(o.x, o.y); back.setColor(RR.rgb(o.bg || '#1B2944')); grp.own(back, 255);
    const fill = mk('UiChip', grp.layer, o.z); fill.setPosition(o.x, o.y); fill.setColor(RR.rgb(o.color || pal.accent)); grp.own(fill, 255);
    grp.x = o.x; grp.y = o.y; grp.w = o.w; grp.h = h; grp.v = 0; grp.fill = fill; grp.min = h;
    grp.set = (v, instant) => { v = u.clamp(v, 0, 1); const w = Math.max(v > 0 ? h : 0.1, o.w * v); if (instant) { grp.v = v; fill.setSize(w, h); } else RR.tw.to(grp, { v }, 350, 'outCubic'); grp._apply = true; };
    grp.setColor = (c) => fill.setColor(RR.rgb(c));
    grp.tick = () => { if (grp._apply) { const w = Math.max(grp.v > 0.001 ? h : 0.1, o.w * grp.v); fill.setSize(w, h); } };
    grp.set(o.value || 0, true);
    return U.track(grp);
  };

  /** Small status chip with text. o: {x,y,h,text,color,fg,icon,size,minW} — width auto from text */
  U.chip = function (o) {
    const grp = new Group(o.layer); const h = o.h || 24; const size = o.size || 14;
    const lab = U.text({ x: 0, y: 0, text: o.text, size, font: o.font || 'bodyB', color: o.fg || '#04121F', layer: grp.layer, z: o.z });
    const iw = o.icon ? h * 0.6 + 6 : 0; const w = Math.max(o.minW || 0, lab.w + 20 + iw);
    const bg = mk('UiChip', grp.layer, o.z); bg.setSize(w, h); bg.setPosition(o.x, o.y); bg.setColor(RR.rgb(o.color || pal.accent)); grp.own(bg, o.opacity == null ? 255 : o.opacity); if (o.opacity != null) bg.setOpacity(o.opacity);
    grp.x = o.x; grp.y = o.y; grp.w = w; grp.h = h; grp.bgObj = bg;
    // re-create label above the bg (creation order == stacking)
    lab.destroy();
    grp.lab = grp.add(U.text({ x: o.x + 10 + iw, y: o.y + h / 2, text: o.text, size, font: o.font || 'bodyB', color: o.fg || '#04121F', va: 'm', layer: grp.layer, z: o.z }));
    if (o.icon) grp.ic = grp.add(U.icon({ name: o.icon, x: o.x + 9, y: o.y + h * 0.2, size: h * 0.6, color: o.fg || '#04121F', layer: grp.layer, z: o.z }));
    grp.set = (text, color, fg) => { grp.lab.set(text); if (color) bg.setColor(RR.rgb(color)); if (fg) { grp.lab.color(fg); grp.ic && grp.ic.color(fg); } };
    return U.track(grp);
  };

  // ------------------------------------------------------------------ toasts / tooltip ----
  const TOAST = { info: [pal.info, 'info'], good: [pal.good, 'check'], warn: [pal.warn, 'warn'], bad: [pal.bad, 'cross'], coin: [pal.warn, 'coin'] };
  U.toast = function (text, kind, ms) {
    const [col, ic] = TOAST[kind || 'info'];
    const W = Math.min(520, 120 + text.length * 7.2), H = 46;
    const x = (RR.W - W) / 2, y = 72;
    const grp = new Group('Modal'); grp.dead = false;
    const sh = U.panel({ x, y, w: W, h: H, flat: true, layer: 'Modal', z: 900, block: false }); grp.add(sh);
    grp.add(U.rect({ kind: 'solid', x: x + 8, y: y + 9, w: 3, h: H - 18, color: col, layer: 'Modal', z: 900 }));
    grp.add(U.icon({ name: ic, x: x + 20, y: y + 11, size: 24, color: col, layer: 'Modal', z: 900 }));
    grp.add(U.text({ x: x + 54, y: y + H / 2, text, size: 16, font: 'bodyB', color: pal.text, va: 'm', layer: 'Modal', z: 900, w: W - 70 }));
    // stack: push existing up/down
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
    grp.bg = mk('UiPanelFlat', 'Modal', 1000); grp.bg.setSize(100, 30); grp.own(grp.bg, 255); grp.bg.setColor(RR.rgb('#0B1220'));
    grp.tx = mk(FONT_OBJ.body, 'Modal', 1001); grp.tx.setCharacterSize(14); grp.tx.setColor(RR.rgb(pal.text)); grp.tx.setWrapping(true); grp.tx.setWrappingWidth(250); grp.own(grp.tx, 255);
    grp.setVisible(false); grp.cur = '';
    U._tip = grp; return grp;
  };
  U._showTip = function (text, x, y) {
    const t = U._ensureTip();
    if (!text) { if (t.visible) t.setVisible(false); return; }
    if (t.cur !== text) { t.cur = text; t.tx.setString(text); }
    const w = Math.min(250, t.tx.getWidth()) + 20, h = t.tx.getHeight() + 14;
    let px = x + 16, py = y + 20; if (px + w > RR.W - 8) px = x - w - 10; if (py + h > RR.H - 8) py = y - h - 10;
    t.bg.setSize(w, h); t.bg.setPosition(px, py); t.tx.setPosition(px + 10, py + 7);
    if (!t.visible) t.setVisible(true);
  };

  // ------------------------------------------------------------------ modal ----
  /** o: {w,h,title,icon,onClose,closeable(=true),dim(=0.62)} — returns group with .x0,.y0 (content origin), .bodyY. Input scope is pushed. */
  U.modal = function (o) {
    const grp = new Group('Modal'); grp.dead = false;
    const dim = U.rect({ kind: 'solid', x: 0, y: 0, w: RR.W, h: RR.H, color: '#02050B', opacity: Math.round(255 * (o.dim == null ? 0.72 : o.dim)), layer: 'Modal', z: 100 });
    grp.add(dim); U.blockers.push(dim);
    const x = Math.round((RR.W - o.w) / 2), y = Math.round((RR.H - o.h) / 2);
    const card = U.card({ x, y, w: o.w, h: o.h, title: o.title, icon: o.icon, layer: 'Modal', z: 101 });
    grp.add(card); grp.card = card; grp.x0 = x; grp.y0 = y; grp.bodyY = card.bodyY; grp.mw = o.w; grp.mh = o.h; grp.x = x; grp.y = y; grp.w = o.w; grp.h = o.h;
    grp.scopeId = {};
    U.scope.push(grp);
    grp.closeable = o.closeable !== false;
    grp.close = () => { if (grp.dead) return; RR.audio.play('close'); const i = U.scope.indexOf(grp); if (i >= 0) U.scope.splice(i, 1); grp.fadeOutAndDestroy(140); o.onClose && o.onClose(); };
    if (grp.closeable) grp.add(U.button({ x: x + o.w - 46, y: y + 8, w: 34, h: 32, icon: 'cross', kind: 'subtle', layer: 'Modal', z: 102, sound: 'close', onClick: () => grp.close() }));
    // entry animation
    grp.setAlpha(0); let last = 0;
    RR.tw.run({ dur: 240, ease: 'outCubic', update: (k) => { grp.setAlpha(k); const s = 14 * (1 - k); card.move(0, s - last); last = s; } });
    const baseDestroy = grp.destroy.bind(grp); grp.destroy = () => { const i = U.scope.indexOf(grp); if (i >= 0) U.scope.splice(i, 1); baseDestroy(); };
    return grp;
  };
  U.topScope = () => U.scope.length ? U.scope[U.scope.length - 1] : null;
  /** Add `kid` to modal `m` (so it is destroyed with it) and mark as belonging to the scope. */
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
    const mx = RR.in.x, my = RR.in.y;
    // blockers (for 3D picking)
    U.overUI = false;
    for (const b of U.blockers) { if (b.dead || !visibleDeep(b)) continue; if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) { U.overUI = true; break; } }
    // hot widget (topmost = last registered under cursor, within scope)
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
    // keyboard hotkeys (only when no modal)
    if (!U.topScope()) for (const w of U.interactives) if (w.hotkey && !w.dead && w.enabled && visibleDeep(w) && RR.in.keyHit(w.hotkey)) { RR.audio.play(w.sound || 'click'); w.click(); }
    // tick animations
    for (let i = U.groups.length - 1; i >= 0; i--) { const w = U.groups[i]; if (w.tick && !w.dead) w.tick(dt); }
    // tooltip + cursor
    U._showTip(hot && hot.tip && !RR.in.down ? (typeof hot.tip === 'function' ? hot.tip() : hot.tip) : null, mx, my);
    const cur = hot ? 'pointer' : (U.cursorOverride || 'default');
    if (cur !== U.cursor) { U.cursor = cur; try { U.scene.getGame().getRenderer().getCanvas().style.cursor = cur; } catch (_) { /* no canvas */ } }
  };

  /** Convenience: full-screen vignette + subtle gradient frame */
  U.vignette = function () { const v = U.rect({ kind: 'vignette', x: 0, y: 0, w: RR.W, h: RR.H, layer: 'HUD', z: -50 }); return v; };
})(typeof window !== 'undefined' ? window : globalThis);
