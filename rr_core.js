/* Rack & Route — core runtime (namespace, utilities, tween, storage, telemetry, audio, input, scene dispatch).
 * Loaded by GDevelop as a JavaScript resource (see extension "RackRoute"). No build step: edit & reload.
 * Every per-frame entry point is wrapped in try/catch because an exception inside a GDevelop events function
 * would otherwise stop the whole game loop. */
(function (g) {
  'use strict';
  const RR = (g.RR = g.RR || {});
  RR.VERSION = '1.0.0';
  RR.W = 1280; // LOGICAL layout size (all layout code uses these coordinates)
  RR.H = 720;
  // Render scale: 1.5 = native 1920x1080 (sharp on Full HD screens), 1 = 1280x720 (lighter on weak GPUs).
  // Chosen from the saved setting ('hd' | 'sd'), else automatically from the screen size. Changing it reloads the page.
  RR.res = 'hd';
  try {
    const saved = JSON.parse((g.localStorage && g.localStorage.getItem('rackroute.v1')) || '{}');
    const pick = saved.settings && saved.settings.res;
    RR.res = pick === 'hd' || pick === 'sd' ? pick : ((g.screen ? g.screen.width * (g.devicePixelRatio || 1) : 1920) >= 1700 ? 'hd' : 'sd');
  } catch (e) { /* storage blocked: stay on HD */ }
  RR.S = RR.res === 'sd' ? 1 : 1.5;

  // ------------------------------------------------------------------ palette ----
  RR.pal = {
    bg0: '#04070D', bg1: '#08111F', panel: '#0B1A2E', panel2: '#10253F', line: '#17314F',
    accent: '#19E3FF', accent2: '#7C5CFF', good: '#3DFFB8', warn: '#FFC247', bad: '#FF4D6D', info: '#5AA9FF',
    violet: '#A78BFA', pink: '#FF5CCB', text: '#E8F4FF', muted: '#8AA3BF', dim: '#4F657F', white: '#FFFFFF', black: '#000000',
    // dark fills used behind status text (chips, readouts)
    fillDark: '#0A1B2E', fillWarn: '#2A2008', fillGood: '#06281E', fillBad: '#2E0B16',
  };
  RR.dept = {
    admin: { key: 'admin', name: 'Administrasi', short: 'ADM', vlan: 10, color: '#4DA3FF' },
    lab: { key: 'lab', name: 'Lab Komputer', short: 'LAB', vlan: 20, color: '#3DFFB8' },
    tamu: { key: 'tamu', name: 'Wi-Fi Tamu', short: 'TMU', vlan: 30, color: '#FF5CCB' },
  };
  const _rgbCache = {};
  /** '#RRGGBB' -> 'r;g;b' (GDevelop colour string) */
  RR.rgb = function (hex) {
    if (_rgbCache[hex]) return _rgbCache[hex];
    const n = parseInt(hex.slice(1), 16);
    return (_rgbCache[hex] = `${n >> 16};${(n >> 8) & 255};${n & 255}`);
  };
  RR.mix = function (a, b, t) {
    const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    const c = (s) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
    return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1).toUpperCase();
  };

  // ------------------------------------------------------------------ utils ----
  const u = (RR.u = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    damp: (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt)),
    sign: (v) => (v < 0 ? -1 : v > 0 ? 1 : 0),
    ease: {
      linear: (t) => t,
      outQuad: (t) => 1 - (1 - t) * (1 - t),
      inQuad: (t) => t * t,
      outCubic: (t) => 1 - Math.pow(1 - t, 3),
      inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
      inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
      outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
      outElastic: (t) => (t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
    },
    money: (n) => '$' + Math.round(n).toLocaleString('id-ID'),
    pad2: (n) => (n < 10 ? '0' : '') + n,
    rand: (seed) => { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; },
    clone: (o) => JSON.parse(JSON.stringify(o)),
    pct: (n) => Math.round(n * 100) + '%',
    lum: (hex) => { const n = parseInt(hex.slice(1), 16); return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; },
  });

  // ------------------------------------------------------------------ logging / guard ----
  const seenErrors = {};
  RR.errors = [];
  RR.err = function (label, e) {
    const msg = label + ': ' + (e && e.stack ? e.stack : e);
    if (!seenErrors[msg]) {
      seenErrors[msg] = 1;
      RR.errors.push(msg);
      try { console.error('[RR]', msg); } catch (_) { /* ignore */ }
    }
  };
  /** Run fn, never throw. */
  RR.try = function (label, fn) { try { return fn(); } catch (e) { RR.err(label, e); return undefined; } };

  // ------------------------------------------------------------------ tween ----
  const tw = (RR.tw = {
    list: [],
    clear() { this.list.length = 0; },
    /** run({dur, ease, delay, update(k), done}) -> handle {cancel()} */
    run(o) {
      const t = { t: -(o.delay || 0), dur: Math.max(1, o.dur || 300), ease: u.ease[o.ease || 'outCubic'] || u.ease.outCubic, update: o.update, done: o.done, dead: false, cancel() { this.dead = true; } };
      this.list.push(t);
      return t;
    },
    /** to(target, {prop: value}, ms, ease, delay) — interpolates numeric fields of a plain object */
    to(target, props, dur, ease, delay) {
      const from = {};
      let started = false;
      return this.run({
        dur, ease, delay,
        update: (k) => {
          if (!started) { started = true; for (const p in props) from[p] = target[p]; }
          for (const p in props) target[p] = from[p] + (props[p] - from[p]) * k;
        },
      });
    },
    update(dtMs) {
      const L = this.list;
      for (let i = L.length - 1; i >= 0; i--) {
        const t = L[i];
        if (t.dead) { L.splice(i, 1); continue; }
        t.t += dtMs;
        if (t.t < 0) continue;
        const k = Math.min(1, t.t / t.dur);
        if (t.update) RR.try('tween.update', () => t.update(t.ease(k)));
        if (k >= 1) { t.dead = true; L.splice(i, 1); if (t.done) RR.try('tween.done', t.done); }
      }
    },
  });

  // ------------------------------------------------------------------ storage ----
  const KEY = 'rackroute.v1';
  const defaults = () => ({ v: 1, unlocked: 1, chapters: {}, settings: { quality: 'high', sound: true, volume: 0.6, res: 'auto' }, tutorialSeen: false });
  RR.store = {
    data: defaults(),
    load() {
      try { const raw = g.localStorage && g.localStorage.getItem(KEY); if (raw) { const d = JSON.parse(raw); this.data = Object.assign(defaults(), d, { settings: Object.assign(defaults().settings, d.settings || {}) }); } } catch (e) { /* private mode */ }
      return this.data;
    },
    save() { try { g.localStorage && g.localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* ignore */ } },
    reset() { this.data = defaults(); this.save(); },
    chapter(id) { return this.data.chapters[id] || { stars: 0, score: 0, plays: 0 }; },
    recordChapter(id, stars, score) {
      const c = this.chapter(id);
      c.stars = Math.max(c.stars, stars); c.score = Math.max(c.score, score); c.plays = (c.plays || 0) + 1;
      this.data.chapters[id] = c;
      if (stars >= 1) this.data.unlocked = Math.max(this.data.unlocked, id + 1);
      this.save();
    },
  };

  // ------------------------------------------------------------------ telemetry (learning analytics) ----
  const t0 = Date.now();
  RR.tel = {
    events: [],
    session: Math.random().toString(36).slice(2, 10),
    log(type, data) {
      const e = { t: Date.now() - t0, s: RR.sceneName || '', ch: RR.state && RR.state.chapter ? RR.state.chapter : null, type, data: data === undefined ? null : data };
      this.events.push(e);
      if (this.events.length > 1500) this.events.shift();
    },
    export() { return JSON.stringify({ game: 'Rack & Route', version: RR.VERSION, session: this.session, exportedAt: new Date().toISOString(), progress: RR.store.data, events: this.events }, null, 2); },
    download() {
      try {
        const blob = new Blob([this.export()], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = `rackroute-log-${this.session}.json`;
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        return true;
      } catch (e) { RR.err('tel.download', e); return false; }
    },
  };

  // ------------------------------------------------------------------ audio (WebAudio synth — no asset files) ----
  const A = (RR.audio = {
    ctx: null, master: null, humGain: null, on: true, vol: 0.6, _humStarted: false,
    unlock() {
      try {
        if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
        const AC = g.AudioContext || g.webkitAudioContext; if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain(); this.master.gain.value = this.on ? this.vol : 0; this.master.connect(this.ctx.destination);
        this.startHum();
      } catch (e) { /* audio unavailable */ }
    },
    setOn(on) { this.on = on; if (this.master) this.master.gain.value = on ? this.vol : 0; },
    setVolume(v) { this.vol = v; if (this.master && this.on) this.master.gain.value = v; },
    tone(f, d, o = {}) {
      if (!this.on || !this.ctx) return;
      const c = this.ctx, t = c.currentTime + (o.delay || 0);
      const osc = c.createOscillator(), gain = c.createGain();
      osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
      if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f * o.slide), t + d);
      gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(o.vol || 0.18, t + 0.008); gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
      osc.connect(gain); gain.connect(this.master); osc.start(t); osc.stop(t + d + 0.03);
    },
    noise(d, o = {}) {
      if (!this.on || !this.ctx) return;
      const c = this.ctx, t = c.currentTime + (o.delay || 0), n = Math.max(1, Math.floor(c.sampleRate * d));
      const buf = c.createBuffer(1, n, c.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = o.filter || 'lowpass'; f.frequency.value = o.freq || 900;
      const gain = c.createGain(); gain.gain.value = o.vol || 0.2;
      src.connect(f); f.connect(gain); gain.connect(this.master); src.start(t);
    },
    startHum() {
      if (this._humStarted || !this.ctx) return; this._humStarted = true;
      const c = this.ctx; this.humGain = c.createGain(); this.humGain.gain.value = 0.05;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160;
      [55, 55.7, 110.4].forEach((fr, i) => { const o = c.createOscillator(); o.type = i === 2 ? 'sine' : 'sawtooth'; o.frequency.value = fr; const gg = c.createGain(); gg.gain.value = i === 2 ? 0.35 : 0.5; o.connect(gg); gg.connect(f); o.start(); });
      f.connect(this.humGain); this.humGain.connect(this.master);
    },
    sfx: {
      click() { A.tone(620, 0.07, { type: 'triangle', vol: 0.13, slide: 1.5 }); },
      hover() { A.tone(1100, 0.025, { type: 'sine', vol: 0.035 }); },
      open() { A.tone(420, 0.09, { type: 'triangle', vol: 0.11, slide: 1.6 }); A.tone(640, 0.1, { type: 'triangle', vol: 0.09, delay: 0.05 }); },
      close() { A.tone(560, 0.08, { type: 'triangle', vol: 0.1, slide: 0.65 }); },
      place() { A.noise(0.12, { freq: 420, vol: 0.28 }); A.tone(130, 0.14, { type: 'sine', vol: 0.3, slide: 0.55 }); },
      connect() { A.tone(520, 0.08, { type: 'triangle', vol: 0.12 }); A.tone(780, 0.14, { type: 'triangle', vol: 0.12, delay: 0.07 }); },
      remove() { A.noise(0.15, { freq: 1500, vol: 0.14, filter: 'highpass' }); A.tone(300, 0.12, { type: 'triangle', vol: 0.09, slide: 0.5 }); },
      error() { A.tone(190, 0.24, { type: 'sawtooth', vol: 0.13, slide: 0.6 }); A.tone(150, 0.2, { type: 'sawtooth', vol: 0.1, delay: 0.1, slide: 0.7 }); },
      warn() { A.tone(330, 0.09, { type: 'square', vol: 0.06 }); A.tone(330, 0.09, { type: 'square', vol: 0.06, delay: 0.13 }); },
      ping() { A.tone(1250, 0.045, { type: 'sine', vol: 0.07 }); },
      coin() { A.tone(988, 0.06, { type: 'square', vol: 0.06 }); A.tone(1319, 0.16, { type: 'square', vol: 0.06, delay: 0.06 }); },
      ok() { A.tone(740, 0.08, { type: 'triangle', vol: 0.1 }); A.tone(988, 0.12, { type: 'triangle', vol: 0.1, delay: 0.07 }); },
      star(i) { A.tone(520 + (i || 0) * 170, 0.28, { type: 'triangle', vol: 0.14 }); A.tone(1040 + (i || 0) * 340, 0.2, { type: 'sine', vol: 0.05, delay: 0.04 }); },
      success() { [523, 659, 784, 1047].forEach((f, i) => A.tone(f, 0.22, { type: 'triangle', vol: 0.13, delay: i * 0.1 })); },
      fail() { [392, 330, 262].forEach((f, i) => A.tone(f, 0.26, { type: 'sawtooth', vol: 0.09, delay: i * 0.14, slide: 0.9 })); },
    },
    play(name, arg) { RR.try('sfx.' + name, () => { const f = this.sfx[name]; if (f) f(arg); }); },
  });

  // ------------------------------------------------------------------ input ----
  const inp = (RR.in = {
    x: -999, y: -999, dx: 0, dy: 0, down: false, pressed: false, released: false,
    rdown: false, rpressed: false, rreleased: false, mdown: false, wheel: 0, idle: 0,
    _kd: {}, _kprev: {}, _prev: false, _rprev: false, _inited: false,
    update(scene) {
      const im = scene.getGame().getInputManager();
      // getCursorX/Y follow both mouse AND touch (touch only updates the cursor, not getMouseX/Y)
      let x = im.getCursorX() / RR.S, y = im.getCursorY() / RR.S; // physical -> logical
      if (typeof x !== 'number' || isNaN(x)) x = this.x;
      if (typeof y !== 'number' || isNaN(y)) y = this.y;
      this.dx = x - this.x; this.dy = y - this.y; this.x = x; this.y = y;
      const L = im.isMouseButtonPressed(0), R = im.isMouseButtonPressed(1);
      // a very fast click can press+release inside one frame: GDevelop still flags the release, so treat it as press+release
      const Lrel = im.isMouseButtonReleased(0) && !L, Rrel = im.isMouseButtonReleased(1) && !R;
      this.pressed = (L && !this._prev) || (Lrel && !this._prev); this.released = (!L && this._prev) || Lrel; this.down = L; this._prev = L;
      this.rpressed = (R && !this._rprev) || (Rrel && !this._rprev); this.rreleased = (!R && this._rprev) || Rrel; this.rdown = R; this._rprev = R;
      this.mdown = im.isMouseButtonPressed(2);
      this.wheel = im.getMouseWheelDelta ? im.getMouseWheelDelta() : 0;
      this.idle = this.pressed || this.rpressed || this.dx || this.dy || this.wheel ? 0 : this.idle + 1;
      this._im = im;
      if (this.pressed || this.rpressed || im.anyKeyPressed()) RR.audio.unlock();
    },
    key(code) { return !!this._im && this._im.isKeyPressed(code); },
    keyHit(code) { return !!this._im && this._im.wasKeyJustPressed(code); },
  });
  RR.K = { ESC: 27, SPACE: 32, ENTER: 13, DEL: 46, BACK: 8, LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, A: 65, D: 68, W: 87, S: 83, Q: 81, E: 69, C: 67, R: 82, H: 72, X: 88, T: 84, V: 86, N1: 49, N2: 50, N3: 51, N4: 52, N5: 53 };

  // ------------------------------------------------------------------ scene dispatch ----
  RR.scenes = RR.scenes || {};
  RR.state = RR.state || { chapter: 1 };
  RR.frame = 0;
  RR.sceneInit = function (scene) {
    RR.try('sceneInit', () => {
      RR.sceneName = scene.getName();
      RR.scene = scene;
      { const gm = scene.getGame(), pw = Math.round(RR.W * RR.S), ph = Math.round(RR.H * RR.S); if (gm.getGameResolutionWidth() !== pw) gm.setGameResolutionSize(pw, ph); }
      RR.frame = 0;
      RR.tw.clear();
      RR.store.load();
      RR.audio.on = RR.store.data.settings.sound; RR.audio.vol = RR.store.data.settings.volume;
      try { document.addEventListener('contextmenu', (e) => e.preventDefault()); } catch (_) { /* ignore */ }
      const S = RR.scenes[RR.sceneName];
      if (!S) throw new Error('no controller for scene ' + RR.sceneName);
      S.init(scene);
      RR.tel.log('scene_init', { scene: RR.sceneName });
    });
  };
  RR.sceneUpdate = function (scene) {
    try {
      const dt = Math.min(64, scene.getElapsedTime() / 1000 * 1000); // ms, clamped (tab switches)
      RR.dt = dt / 1000; RR.frame++;
      RR.in.update(scene);
      RR.tw.update(dt);
      const S = RR.scenes[RR.sceneName];
      if (S && S.update) S.update(scene, RR.dt);
    } catch (e) { RR.err('sceneUpdate', e); }
  };
  RR.go = function (sceneName) {
    RR.audio.play('click');
    const E = gdjs.SceneChangeRequest; // enum lives on the gdjs namespace (not on RuntimeScene)
    if (!E || E.REPLACE_SCENE === undefined) throw new Error('gdjs.SceneChangeRequest.REPLACE_SCENE unavailable');
    RR.tel.log('go', { to: sceneName });
    RR.scene.requestChange(E.REPLACE_SCENE, sceneName);
  };
})(typeof window !== 'undefined' ? window : globalThis);
