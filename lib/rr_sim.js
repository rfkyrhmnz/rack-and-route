/* Rack & Route — network simulation (PURE logic, no GDevelop dependency, unit-tested in Node).
 * - IPv4 / subnet math + VLSM allocator
 * - Chapter 1: device graph (hub/switch/router/ISP/PC), cable rules, reachability, bandwidth, star topology, budget
 * - Chapter 3: VLAN / trunk / inter-VLAN routing / ACL reachability + the 8 connectivity tests
 * - Chapter 4: incident tickets -> simulated diagnostic tool output, cause/fix evaluation */
(function (g) {
  'use strict';
  const RR = (g.RR = g.RR || {});
  const S = (RR.sim = {});

  // ================================================================== IPv4 ==
  const ip = (S.ip = {
    toInt(str) { const p = str.split('.').map(Number); return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0; },
    toStr(n) { return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'); },
    size(prefix) { return Math.pow(2, 32 - prefix); },
    hosts(prefix) { return prefix >= 31 ? 0 : Math.pow(2, 32 - prefix) - 2; },
    maskInt(prefix) { return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0; },
    maskStr(prefix) { return ip.toStr(ip.maskInt(prefix)); },
    /** smallest prefix whose usable host count >= n */
    prefixForHosts(n) { let p = 30; while (p > 0 && ip.hosts(p) < n) p--; return p; },
  });

  /** Sequential, aligned VLSM allocation inside `block` {base:'a.b.c.d', prefix}. rows: [{id, hosts, prefix}] in placement order. */
  S.vlsm = function (block, rows) {
    const base = ip.toInt(block.base), total = ip.size(block.prefix), end = base + total;
    let cursor = base, used = 0;
    const out = rows.map((r) => {
      const size = ip.size(r.prefix);
      const start = Math.ceil((cursor - base) / size) * size + base; // align to multiples of size
      const placed = start + size <= end;
      const row = { id: r.id, hosts: r.hosts, prefix: r.prefix, size, capacity: ip.hosts(r.prefix), fits: ip.hosts(r.prefix) >= r.hosts, placed, net: placed ? start : null };
      if (placed) {
        row.cidr = ip.toStr(start) + '/' + r.prefix; row.network = ip.toStr(start); row.broadcast = ip.toStr(start + size - 1);
        row.first = ip.toStr(start + 1); row.last = ip.toStr(start + size - 2); row.mask = ip.maskStr(r.prefix);
        row.offset = start - base; cursor = start + size; used += size;
      }
      return row;
    });
    const needs = rows.reduce((a, r) => a + r.hosts, 0);
    const alloc = out.filter((r) => r.placed).reduce((a, r) => a + r.capacity, 0);
    const sat = out.filter((r) => r.placed).reduce((a, r) => a + Math.min(r.hosts, r.capacity), 0); // hosts actually served
    return { rows: out, total, used, free: total - used, efficiency: alloc > 0 ? sat / alloc : 0, allFit: out.every((r) => r.fits), allPlaced: out.every((r) => r.placed) };
  };
  S.evalVlsm = function (chapter, prefixes) {
    const rows = chapter.requests.map((q) => ({ id: q.id, hosts: q.hosts, prefix: prefixes[q.id] }));
    const r = S.vlsm(chapter.block, rows);
    return { plan: r, obj: { fit: r.allFit, space: r.allPlaced && r.allFit, eff: r.allFit && r.allPlaced && r.efficiency >= 0.8 }, detail: { efficiency: r.efficiency, free: r.free } };
  };

  // ================================================================== Chapter 1: device graph ==
  const DTE = new Set(['pc', 'router', 'server']); // end-device style interfaces (MDI)
  S.needCable = (ka, kb) => (DTE.has(ka) === DTE.has(kb) ? 'cross' : 'straight');
  S.PORTS = { hub: 5, switch: 8, router: 3, isp: 1, pc: 1, server: 1 };
  S.LINK_MBPS = 100;

  class Net {
    constructor() { this.devs = new Map(); this.links = []; this._id = 0; }
    add(id, kind, name, extra) { this.devs.set(id, Object.assign({ id, kind, name, ports: S.PORTS[kind] }, extra || {})); }
    remove(id) { this.devs.delete(id); this.links = this.links.filter((l) => l.a !== id && l.b !== id); }
    degree(id) { return this.links.filter((l) => l.a === id || l.b === id).length; }
    find(a, b) { return this.links.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a)); }
    canLink(a, b) {
      if (a === b) return { ok: false, reason: 'Tidak bisa menghubungkan perangkat ke dirinya sendiri.' };
      const A = this.devs.get(a), B = this.devs.get(b); if (!A || !B) return { ok: false, reason: 'Perangkat tidak ditemukan.' };
      if (this.find(a, b)) return { ok: false, reason: 'Kedua perangkat sudah terhubung.' };
      if (this.degree(a) >= A.ports) return { ok: false, reason: `Port ${A.name} sudah penuh (${A.ports}/${A.ports}).` };
      if (this.degree(b) >= B.ports) return { ok: false, reason: `Port ${B.name} sudah penuh (${B.ports}/${B.ports}).` };
      if (A.kind === 'pc' && B.kind === 'pc') return { ok: false, reason: 'PC ke PC langsung bukan topologi star.' };
      return { ok: true };
    }
    link(a, b, cable) {
      const chk = this.canLink(a, b); if (!chk.ok) return Object.assign({ link: null }, chk);
      const need = S.needCable(this.devs.get(a).kind, this.devs.get(b).kind);
      const l = { id: ++this._id, a, b, cable, need, ok: cable === need };
      this.links.push(l); return { ok: true, link: l, correct: l.ok };
    }
    unlink(linkId) { this.links = this.links.filter((l) => l.id !== linkId); }
    neighbors(id, onlyValid) { return this.links.filter((l) => (l.a === id || l.b === id) && (!onlyValid || l.ok)).map((l) => (l.a === id ? l.b : l.a)); }
  }
  S.Net = Net;

  /** Path PC -> (hub|switch)* -> router -> ISP through VALID links. Returns array of device ids or null. */
  S.pathToIsp = function (net, pcId) {
    const prev = new Map([[pcId, null]]), q = [pcId];
    while (q.length) {
      const cur = q.shift(), C = net.devs.get(cur);
      if (C.kind === 'isp') { const path = []; for (let n = cur; n != null; n = prev.get(n)) path.unshift(n); return path; }
      for (const n of net.neighbors(cur, true)) {
        if (prev.has(n)) continue; const N = net.devs.get(n);
        if (C.kind === 'pc' && cur !== pcId) continue;           // never traverse through another PC
        if (N.kind === 'pc') continue;
        if (N.kind === 'isp' && C.kind !== 'router') continue;   // ISP is only reachable through a router
        prev.set(n, cur); q.push(n);
      }
    }
    return null;
  };
  /** Number of devices sharing the access collision domain of device `hubId` (counts valid links; chained hubs merge). */
  function hubDomain(net, hubId) {
    const seen = new Set([hubId]), q = [hubId]; let count = 0;
    while (q.length) { const cur = q.shift(); for (const n of net.neighbors(cur, true)) { const N = net.devs.get(n); count++; if (N.kind === 'hub' && !seen.has(n)) { seen.add(n); q.push(n); } } }
    // chained hub-hub links are counted twice (once per side) -> normalise
    return Math.max(2, count - (seen.size - 1));
  }
  S.accessBandwidth = function (net, pcId) {
    const nb = net.neighbors(pcId, true); if (!nb.length) return 0;
    const first = net.devs.get(nb[0]);
    if (first.kind === 'hub') return S.LINK_MBPS / hubDomain(net, first.id);
    if (first.kind === 'switch') return S.LINK_MBPS;
    if (first.kind === 'router') return S.LINK_MBPS;
    return S.LINK_MBPS;
  };
  /** Analyse chapter-1 build. cost = {hub,switch,router,cable}; budget number. */
  S.analyzeBuild = function (net, cost, budget) {
    const pcs = [...net.devs.values()].filter((d) => d.kind === 'pc');
    const per = pcs.map((pc) => {
      const path = S.pathToIsp(net, pc.id);
      const hasRouter = !!path && path.some((id) => net.devs.get(id).kind === 'router');
      return { id: pc.id, name: pc.name, path, reach: !!path && hasRouter, bw: S.accessBandwidth(net, pc.id), via: (net.neighbors(pc.id, true)[0]) || null };
    });
    const spent = [...net.devs.values()].reduce((a, d) => a + (cost[d.kind] || 0), 0) + net.links.length * cost.cable;
    const remaining = budget - spent;
    const centres = new Set(per.map((p) => p.via)); const centre = per.length && per.every((p) => p.via) && centres.size === 1 ? net.devs.get([...centres][0]) : null;
    const objective = {
      inet: per.length > 0 && per.every((p) => p.reach),
      bw: per.length > 0 && per.every((p) => p.reach && p.bw >= 50),
      cable: net.links.length > 0 && net.links.every((l) => l.ok),
      star: !!centre && (centre.kind === 'switch' || centre.kind === 'hub'),
      budget: remaining >= 250,
    };
    const worst = per.length ? Math.min(...per.map((p) => p.bw)) : 0;
    return { objective, per, spent, remaining, worstBw: worst, centre };
  };

  // ================================================================== Chapter 3: VLAN ==
  S.DEPT_VLAN = { admin: 10, lab: 20, tamu: 30 };
  S.defaultVlanCfg = function (chapter) {
    const ports = {}; for (let i = 1; i <= 8; i++) ports[i] = { vlan: 1, mode: 'access' };
    return { ports, uplink: chapter.uplinkPort, routing: false, aclBlockGuest: false };
  };
  /** Can `src` reach `dst` ('internet' or another pc)? pcs: [{name, dept, port}] */
  S.vlanReach = function (cfg, src, dst) {
    const sp = cfg.ports[src.port], trunk = cfg.ports[cfg.uplink].mode === 'trunk';
    if (dst === 'internet') {
      if (sp.vlan === 1) return { ok: false, why: 'VLAN 1 (default) tidak memiliki gateway/subnet.' };
      if (!trunk) return { ok: false, why: 'Port uplink bukan trunk: frame VLAN tidak sampai ke router.' };
      if (!cfg.routing) return { ok: false, why: 'Inter-VLAN routing belum aktif di router.' };
      return { ok: true, why: 'Dirutekan R1 → ISP.', routed: true };
    }
    const dp = cfg.ports[dst.port];
    if (sp.vlan === dp.vlan) return { ok: true, why: `Satu VLAN (${sp.vlan}) — di-switch (Layer 2).`, routed: false };
    if (!trunk) return { ok: false, why: 'Beda VLAN dan uplink bukan trunk.' };
    if (!cfg.routing) return { ok: false, why: 'Beda VLAN: butuh inter-VLAN routing di router.' };
    if (cfg.aclBlockGuest && sp.vlan === 30 && (dp.vlan === 10 || dp.vlan === 20)) return { ok: false, why: 'ACL: VLAN 30 (Tamu) → VLAN 10/20 diblokir.', acl: true };
    return { ok: true, why: `Dirutekan antar-VLAN (${sp.vlan} → ${dp.vlan}).`, routed: true };
  };
  /** The 8 policy tests. Each: {id, from, to ('pc name'|'internet'), expect:true|false} */
  S.vlanTests = [
    { id: 1, from: 'Admin-1', to: 'Admin-2', expect: true }, { id: 2, from: 'Lab-1', to: 'Lab-2', expect: true },
    { id: 3, from: 'Admin-1', to: 'Lab-1', expect: true }, { id: 4, from: 'Tamu-1', to: 'Tamu-2', expect: true },
    { id: 5, from: 'Tamu-1', to: 'Admin-1', expect: false }, { id: 6, from: 'Tamu-2', to: 'Lab-2', expect: false },
    { id: 7, from: 'Tamu-1', to: 'internet', expect: true }, { id: 8, from: 'Lab-1', to: 'internet', expect: true },
  ];
  S.runVlanTests = function (cfg, pcs) {
    const by = (n) => pcs.find((p) => p.name === n);
    return S.vlanTests.map((t) => { const r = S.vlanReach(cfg, by(t.from), t.to === 'internet' ? 'internet' : by(t.to)); return { test: t, result: r, pass: r.ok === t.expect }; });
  };
  S.evalVlan = function (cfg, pcs) {
    const tests = S.runVlanTests(cfg, pcs);
    const vlan = pcs.every((p) => cfg.ports[p.port].vlan === S.DEPT_VLAN[p.dept]);
    const trunk = cfg.ports[cfg.uplink].mode === 'trunk';
    const route = !!cfg.routing;
    const t = (id) => tests.find((x) => x.test.id === id).pass;
    const acl = t(5) && t(6) && t(7);
    const all = tests.every((x) => x.pass);
    return { obj: { vlan, trunk, route, acl, all }, tests };
  };

  // ================================================================== Chapter 4: tickets ==
  S.IPPLAN = {
    lab: { net: '192.168.10.0', prefix: 26, gw: '192.168.10.1', hosts: { 'Lab-1': '192.168.10.10', 'Lab-2': '192.168.10.11' } },
    tamu: { net: '192.168.10.64', prefix: 27, gw: '192.168.10.65', hosts: { 'Tamu-1': '192.168.10.70', 'Tamu-2': '192.168.10.71' } },
    admin: { net: '192.168.10.96', prefix: 28, gw: '192.168.10.97', hosts: { 'Admin-1': '192.168.10.100', 'Admin-2': '192.168.10.101' } },
  };
  const DEPT_OF = (name) => name.split('-')[0].toLowerCase();
  S.PORT_OF = { 'Lab-1': 1, 'Tamu-1': 2, 'Admin-1': 3, 'Lab-2': 4, 'Admin-2': 5, 'Tamu-2': 6 };
  S.DNS_OK = '8.8.8.8';
  /** Environment for a ticket (what each diagnostic tool will show). */
  S.ticketEnv = function (t) {
    const dept = DEPT_OF(t.pc), plan = S.IPPLAN[dept], port = S.PORT_OF[t.pc], vlanOk = S.DEPT_VLAN[dept];
    const f = t.fault;
    return {
      pc: t.pc, dept, port, fault: f,
      ip: f === 'cable' ? '169.254.' + (17 + port) + '.' + (140 + port) : plan.hosts[t.pc],
      mask: f === 'cable' ? '255.255.0.0' : ip.maskStr(plan.prefix),
      gw: f === 'gateway' ? '192.168.10.1' : f === 'cable' ? '' : plan.gw,
      realGw: plan.gw,
      dns: f === 'dns' ? '192.168.10.99' : S.DNS_OK,
      linkUp: f !== 'cable',
      vlan: f === 'vlan' ? 1 : vlanOk, vlanOk,
    };
  };
  const pingLines = (target, ok, kind) => {
    const gw = kind === 'gw', ttl = gw ? 64 : 57;
    if (ok) return [`Ping ${target}:`, `Reply ${target}: ${gw ? 1 : 14}ms TTL=${ttl}`, `Reply ${target}: ${gw ? 1 : 12}ms TTL=${ttl}`, `Reply ${target}: ${gw ? 2 : 13}ms TTL=${ttl}`, 'Terkirim 3, diterima 3 (0% hilang)'];
    return [`Ping ${target}:`, 'Request timed out.', 'Request timed out.', 'Request timed out.', 'Terkirim 3, diterima 0 (100% hilang)'];
  };
  /** Run a diagnostic tool -> {lines:[...], tone:'ok'|'bad'|'warn'} */
  S.runTool = function (env, tool) {
    const f = env.fault;
    switch (tool) {
      case 'link': return env.linkUp ? { tone: 'ok', lines: ['LED link: HIJAU (100 Mbps full)', 'Kabel terdeteksi normal.'] } : { tone: 'bad', lines: ['LED link: MATI (tanpa sinyal)', 'Kabel putus / tidak tercolok.'] };
      case 'vlan': return env.vlan === env.vlanOk ? { tone: 'ok', lines: [`Fa0/${env.port}: VLAN ${env.vlan} (access)`, `Sesuai dept ${S.DEPT_NAME[env.dept]}.`] } : { tone: 'bad', lines: [`Fa0/${env.port}: VLAN ${env.vlan} (default)`, `Seharusnya VLAN ${env.vlanOk}.`] };
      case 'ipconfig': {
        const L = ['Ethernet adapter:', ` IPv4 . . : ${env.ip}`, ` Mask . . : ${env.mask}`, ` Gateway  : ${env.gw || '(kosong)'}`, ` DNS . . .: ${env.dns}`];
        if (f === 'cable') L.push('', 'Alamat 169.254.x.x = APIPA:', 'IP tidak diperoleh.');
        return { tone: f === 'cable' ? 'warn' : 'ok', lines: L };
      }
      case 'ping_gw': { const ok = f === 'dns'; const tgt = env.gw || '0.0.0.0'; return { tone: ok ? 'ok' : 'bad', lines: f === 'cable' ? [`Ping ${tgt}:`, 'General failure: tak ada link.'] : pingLines(tgt, ok, 'gw') }; }
      case 'ping_ip': { const ok = f === 'dns'; return { tone: ok ? 'ok' : 'bad', lines: f === 'cable' ? ['Ping 8.8.8.8:', 'General failure: tak ada link.'] : pingLines('8.8.8.8', ok, 'net') }; }
      case 'ping_name': return { tone: 'bad', lines: ['Ping: host google.com tidak', 'ditemukan. Periksa nama host.'].concat(f === 'dns' ? ['(DNS ' + env.dns + ' tak merespons)'] : []) };
      default: return { tone: 'warn', lines: ['Alat tidak dikenal.'] };
    }
  };
  S.DEPT_NAME = { admin: 'Administrasi', lab: 'Lab Komputer', tamu: 'Wi-Fi Tamu' };
  S.refute = function (env, cause) {
    const f = env.fault;
    const tx = {
      cable: 'LED link hijau — secara fisik kabelnya normal. Periksa lapisan di atasnya.',
      vlan: `Port sudah berada di VLAN ${env.vlanOk} sesuai departemen, jadi bukan masalah VLAN.`,
      gateway: 'Gateway yang terkonfigurasi sesuai subnet dan bisa dijangkau — bukan masalah gateway.',
      dns: f === 'dns' ? '' : 'Ping ke alamat IP pun gagal, jadi masalahnya bukan (hanya) DNS. Mulai dari lapisan yang lebih rendah.',
      acl: 'Tidak ada aturan ACL yang berlaku pada PC ini; PC lain di VLAN yang sama normal.',
    };
    return tx[cause] || 'Bukti belum mendukung akar masalah ini.';
  };
  S.fixFor = { cable: 'replace_cable', vlan: 'set_vlan', gateway: 'set_gateway', dns: 'set_dns', acl: 'edit_acl' };
})(typeof window !== 'undefined' ? window : globalThis);
