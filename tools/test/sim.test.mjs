// Unit tests for lib/rr_sim.js + lib/rr_data.js. Run: node test/sim.test.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.RR = {};
require("../../lib/rr_data.js");
require("../../lib/rr_sim.js");
const { sim: S, data: D } = globalThis.RR;
let n = 0; const t = (name, fn) => { fn(); n++; console.log("  ok -", name); };

t("ip helpers", () => {
  assert.equal(S.ip.hosts(26), 62); assert.equal(S.ip.hosts(27), 30); assert.equal(S.ip.hosts(30), 2);
  assert.equal(S.ip.prefixForHosts(50), 26); assert.equal(S.ip.prefixForHosts(25), 27); assert.equal(S.ip.prefixForHosts(12), 28); assert.equal(S.ip.prefixForHosts(2), 30);
  assert.equal(S.ip.maskStr(26), "255.255.255.192"); assert.equal(S.ip.toStr(S.ip.toInt("192.168.10.77")), "192.168.10.77");
});

const ch2 = D.chapters[1];
t("vlsm optimal plan places everything aligned", () => {
  const r = S.evalVlsm(ch2, { lab: 26, tamu: 27, admin: 28, link: 30 });
  assert.ok(r.obj.fit && r.obj.space && r.obj.eff);
  const rows = Object.fromEntries(r.plan.rows.map((x) => [x.id, x]));
  assert.equal(rows.lab.cidr, "192.168.10.0/26"); assert.equal(rows.lab.broadcast, "192.168.10.63"); assert.equal(rows.lab.first, "192.168.10.1"); assert.equal(rows.lab.last, "192.168.10.62");
  assert.equal(rows.tamu.cidr, "192.168.10.64/27"); assert.equal(rows.admin.cidr, "192.168.10.96/28"); assert.equal(rows.link.cidr, "192.168.10.112/30");
  assert.equal(r.plan.free, 12); assert.ok(Math.abs(r.detail.efficiency - 89 / 108) < 1e-9);
});
t("vlsm oversize / undersize detected", () => {
  let r = S.evalVlsm(ch2, { lab: 25, tamu: 27, admin: 28, link: 30 }); assert.equal(r.obj.space, false);
  r = S.evalVlsm(ch2, { lab: 27, tamu: 27, admin: 28, link: 30 }); assert.equal(r.obj.fit, false);
  r = S.evalVlsm(ch2, { lab: 26, tamu: 26, admin: 28, link: 30 }); assert.equal(r.obj.space, false);
  r = S.evalVlsm(ch2, { lab: 26, tamu: 27, admin: 27, link: 30 }); assert.equal(r.obj.fit, true); assert.equal(r.obj.space, false); // oversized Admin leaves no room for the /30 link
});

const cost = D.price;
function build(centreKind, { cable = "straight", pcCable = "straight" } = {}) {
  const net = new S.Net();
  net.add("isp", "isp", "ISP"); net.add("r", "router", "R1"); net.add("c", centreKind, "C");
  for (let i = 1; i <= 4; i++) net.add("pc" + i, "pc", "PC-" + i);
  net.link("isp", "r", cable); net.link("r", "c", "straight");
  for (let i = 1; i <= 4; i++) net.link("pc" + i, "c", pcCable);
  return net;
}
t("cable rules", () => {
  assert.equal(S.needCable("pc", "switch"), "straight"); assert.equal(S.needCable("router", "switch"), "straight"); assert.equal(S.needCable("router", "isp"), "straight");
  assert.equal(S.needCable("switch", "switch"), "cross"); assert.equal(S.needCable("pc", "router"), "cross"); assert.equal(S.needCable("hub", "switch"), "cross");
});
t("chapter 1 solution (switch) passes all objectives", () => {
  const a = S.analyzeBuild(build("switch"), cost, 900);
  assert.deepEqual(a.objective, { inet: true, bw: true, cable: true, star: true, budget: true });
  assert.equal(a.spent, 350 + 150 + 6 * 12); assert.equal(a.worstBw, 100);
});
t("hub gives 100/5 = 20 Mbps -> bw objective fails but inet/star ok", () => {
  const a = S.analyzeBuild(build("hub"), cost, 900);
  assert.equal(a.worstBw, 20); assert.equal(a.objective.bw, false); assert.equal(a.objective.inet, true); assert.equal(a.objective.star, true);
});
t("wrong cable breaks link validity", () => {
  const a = S.analyzeBuild(build("switch", { pcCable: "cross" }), cost, 900);
  assert.equal(a.objective.cable, false); assert.equal(a.objective.inet, false);
});
t("no router -> no internet; port limits; duplicate link", () => {
  const net = new S.Net(); net.add("isp", "isp", "ISP"); net.add("sw", "switch", "SW"); net.add("pc", "pc", "PC-1");
  net.link("isp", "sw", "straight"); net.link("pc", "sw", "straight");
  assert.equal(S.analyzeBuild(net, cost, 900).objective.inet, false);
  assert.equal(net.canLink("pc", "sw").ok, false);
  const r = new S.Net(); r.add("r", "router", "R"); r.add("a", "switch", "A"); r.add("b", "switch", "B"); r.add("c", "switch", "C"); r.add("d", "switch", "D");
  r.link("r", "a", "straight"); r.link("r", "b", "straight"); r.link("r", "c", "straight"); assert.equal(r.canLink("r", "d").ok, false);
});
t("chained switches break star", () => {
  const net = new S.Net(); net.add("isp", "isp", "ISP"); net.add("r", "router", "R1"); net.add("s1", "switch", "S1"); net.add("s2", "switch", "S2");
  for (let i = 1; i <= 4; i++) net.add("pc" + i, "pc", "PC-" + i);
  net.link("isp", "r", "straight"); net.link("r", "s1", "straight"); net.link("s1", "s2", "cross");
  net.link("pc1", "s1", "straight"); net.link("pc2", "s1", "straight"); net.link("pc3", "s2", "straight"); net.link("pc4", "s2", "straight");
  const a = S.analyzeBuild(net, cost, 900); assert.equal(a.objective.star, false); assert.equal(a.objective.inet, true);
});

const ch3 = D.chapters[2];
const pcs = ch3.fixed.filter((f) => f.kind === "pc").map((f) => ({ name: f.name, dept: f.dept, port: f.port }));
t("vlan default config fails policy", () => {
  const cfg = S.defaultVlanCfg(ch3); const e = S.evalVlan(cfg, pcs);
  assert.equal(e.obj.vlan, false); assert.equal(e.obj.trunk, false); assert.equal(e.obj.route, false); assert.equal(e.obj.all, false);
});
function good() { const cfg = S.defaultVlanCfg(ch3); pcs.forEach((p) => (cfg.ports[p.port].vlan = S.DEPT_VLAN[p.dept])); cfg.ports[cfg.uplink].mode = "trunk"; cfg.routing = true; cfg.aclBlockGuest = true; return cfg; }
t("vlan correct config passes all 8 tests", () => { const e = S.evalVlan(good(), pcs); assert.deepEqual(e.obj, { vlan: true, trunk: true, route: true, acl: true, all: true }); assert.equal(e.tests.length, 8); });
t("without ACL guests reach Admin (policy violated)", () => { const c = good(); c.aclBlockGuest = false; const e = S.evalVlan(c, pcs); assert.equal(e.obj.acl, false); assert.equal(e.obj.all, false); assert.equal(e.tests.find((x) => x.test.id === 5).result.ok, true); });
t("access-only uplink blocks routed traffic", () => { const c = good(); c.ports[c.uplink].mode = "access"; assert.equal(S.vlanReach(c, pcs[0], "internet").ok, false); assert.equal(S.vlanReach(c, pcs[0], pcs[2]).ok, false); });
t("misplaced port VLAN leaks Tamu into Admin VLAN", () => { const c = good(); const tamu = pcs.find((p) => p.name === "Tamu-1"); c.ports[tamu.port].vlan = 10; assert.equal(S.evalVlan(c, pcs).obj.vlan, false); assert.equal(S.vlanReach(c, tamu, pcs.find((p) => p.name === "Admin-1")).ok, true); });

t("tickets: every fault is diagnosable with the right tool and unique fix", () => {
  for (const tk of D.tickets) {
    const env = S.ticketEnv(tk);
    const link = S.runTool(env, "link"), vlan = S.runTool(env, "vlan"), gw = S.runTool(env, "ping_gw"), net = S.runTool(env, "ping_ip"), nm = S.runTool(env, "ping_name"), ipc = S.runTool(env, "ipconfig");
    if (tk.fault === "cable") { assert.equal(link.tone, "bad"); assert.match(ipc.lines.join(" "), /169\.254/); }
    if (tk.fault === "vlan") { assert.equal(vlan.tone, "bad"); assert.equal(link.tone, "ok"); }
    if (tk.fault === "gateway") { assert.equal(gw.tone, "bad"); assert.match(ipc.lines.join(" "), /192\.168\.10\.1\b/); assert.notEqual(env.gw, env.realGw); }
    if (tk.fault === "dns") { assert.equal(gw.tone, "ok"); assert.equal(net.tone, "ok"); assert.equal(nm.tone, "bad"); assert.match(ipc.lines.join(" "), /192\.168\.10\.99/); }
    assert.equal(S.fixFor[tk.cause], tk.fix);
    for (const c of D.causes) if (c.id !== tk.cause) assert.ok(S.refute(env, c.id).length > 10);
  }
});
t("content sanity: unique ids, objectives have tips, quizzes valid", () => {
  const ids = D.chapters.map((c) => c.id); assert.deepEqual(ids, [1, 2, 3, 4]);
  for (const c of D.chapters) { assert.ok(c.objectives.length >= 3); for (const o of c.objectives) assert.ok(o.id && o.label && o.tip); for (const q of c.quiz) { assert.ok(q.opts.length === 4 && q.ans >= 0 && q.ans < 4 && q.why); } }
});
console.log(`\n${n} tests passed`);
