// Generates the GDevelop project (game.json) with libGD, reloads it exactly like the editor would, and exports HTML5.
//   node build.mjs            -> game.json + build/
//   node build.mjs --no-export
import "./lib/debug.mjs";
import { gd, exportProject, loadProject } from "gdcore-tools";
import { mkdirSync, writeFileSync, readdirSync, existsSync, rmSync, readFileSync, copyFileSync } from "node:fs";
import { dirname, join, basename } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const IS_VARIANT = !!process.env.RR_BUILD_DIR;
const PROJECT_FILE = join(ROOT, IS_VARIANT ? "game.variant.json" : "game.json");
const BUILD = process.env.RR_BUILD_DIR || join(ROOT, "build");
const FX = ["hemi", "sun", "fog", "bloom"]; // layer effects enabled on both scenes
const NO_EXPORT = process.argv.includes("--no-export");

const W = 1920, H = 1080; // physical resolution; the UI is laid out in logical 1280x720 and scaled by RR.S = 1.5
const hex = (h) => parseInt(h.replace("#", ""), 16);

// ----------------------------------------------------------------------------------------------
// project
// ----------------------------------------------------------------------------------------------
const project = gd.ProjectHelper.createNewGDJSProject();
project.setName("Rack & Route");
project.setAuthor("");
project.setDescription("Rack & Route — game simulasi 3D untuk belajar jaringan komputer: topologi, VLSM, VLAN/ACL, dan troubleshooting.");
project.setVersion("1.0.0");
project.setPackageName("com.rackroute.game");
// projectUuid is intentionally left empty: the GDevelop runtime only sends its anonymous session-analytics ping when a uuid exists.
project.setOrientation("landscape");
project.setProjectFile(PROJECT_FILE);
project.setGameResolutionSize(W, H);
project.setAdaptGameResolutionAtRuntime(false);
project.setSizeOnStartupMode("");
project.setScaleMode("linear");
project.setAntialiasingMode("MSAA");
project.setPixelsRounding(false);
project.setMaximumFPS(60);
project.setMinimumFPS(20);

// loading screen look (the GDevelop logo/watermark are intentionally left at their defaults)
project.getLoadingScreen().setBackgroundColor(hex("#04070D")).setProgressBarColor(hex("#19E3FF")).setMinDuration(1.2);
project.getWatermark().setPlacement("bottom-right");

// ----------------------------------------------------------------------------------------------
// resources
// ----------------------------------------------------------------------------------------------
const rm = project.getResourcesManager();
const stem = (f) => basename(f).replace(/\.[^.]+$/, "");
const imageNames = new Set();
for (const folder of ["ui", "icons", "tex"]) {
  for (const f of readdirSync(join(ROOT, "assets", folder)).filter((x) => x.endsWith(".png")).sort()) {
    const r = new gd.ImageResource();
    r.setName(stem(f)); r.setFile(`assets/${folder}/${f}`); r.setSmooth(true); r.setUserAdded(true);
    rm.addResource(r); r.delete(); imageNames.add(stem(f));
  }
}
const fontNames = new Set();
for (const f of readdirSync(join(ROOT, "assets", "fonts")).filter((x) => x.endsWith(".ttf")).sort()) {
  const r = new gd.FontResource();
  r.setName(stem(f)); r.setFile(`assets/fonts/${f}`); r.setUserAdded(true);
  rm.addResource(r); r.delete(); fontNames.add(stem(f));
}
const JS_ORDER = ["rr_core.js", "rr_ui.js", "rr_data.js", "rr_sim.js", "rr_world.js", "rr_menu.js", "rr_game.js", "rr_modes.js"];
const jsFiles = JS_ORDER.filter((f) => existsSync(join(ROOT, "lib", f)));
for (const f of jsFiles) {
  const r = new gd.JavaScriptResource();
  r.setName(f); r.setFile(`lib/${f}`); r.setUserAdded(true);
  rm.addResource(r); r.delete();
}
const needImg = (n) => { if (!imageNames.has(n)) throw new Error("missing image resource: " + n); return n; };
const needFont = (n) => { if (!fontNames.has(n)) throw new Error("missing font resource: " + n); return n; };

// ----------------------------------------------------------------------------------------------
// extension "RackRoute": editor-visible actions that run the JS game code
// ----------------------------------------------------------------------------------------------
{
  const ext = project.insertNewEventsFunctionsExtension("RackRoute", 0);
  ext.setFullName("Rack & Route");
  ext.setShortDescription("Logika game Rack & Route (simulasi jaringan komputer).");
  ext.setDescription("Menjalankan kode JavaScript game (folder lib/): UI, dunia 3D, simulasi jaringan, dan alur bab. Aksi di bawah dipanggil dari event setiap scene.");
  ext.setVersion("1.0.0");
  ext.setCategory("Game");
  jsFiles.forEach((f) => ext.addSourceFile().setResourceName(f).setIncludePosition("last"));
  const mkAction = (idx, name, full, sentence, js, desc) => {
    const fn = ext.getEventsFunctions().insertNewEventsFunction(name, idx);
    fn.setFunctionType(gd.EventsFunction.Action);
    fn.setFullName(full); fn.setDescription(desc); fn.setSentence(sentence);
    const ev = gd.Serializer.fromJSObject([{ type: "BuiltinCommonInstructions::JsCode", inlineCode: js, parameterObjects: "", useStrict: true, eventsSheetExpanded: true }]);
    fn.getEvents().unserializeFrom(project, ev); ev.delete();
  };
  mkAction(0, "InitScene", "Mulai scene (Rack & Route)", "Mulai scene (Rack & Route)", "RR.sceneInit(runtimeScene);", "Membangun UI dan dunia 3D untuk scene yang sedang berjalan. Panggil sekali di awal scene.");
  mkAction(1, "UpdateScene", "Perbarui scene (Rack & Route)", "Perbarui scene (Rack & Route)", "RR.sceneUpdate(runtimeScene);", "Menjalankan input, animasi, simulasi, dan kamera untuk setiap frame. Panggil di setiap frame.");
}

// ----------------------------------------------------------------------------------------------
// objects (global: shared by every scene)
// ----------------------------------------------------------------------------------------------
const objs = project.getObjects();
let order = 0;
// libGD parses boolean properties from "1"/"0" (the string "true" silently becomes false!)
const setProps = (o, props) => { const c = o.getConfiguration(); for (const [k, v] of Object.entries(props)) c.updateProperty(k, typeof v === "boolean" ? (v ? "1" : "0") : String(v)); };
const newObj = (type, name) => objs.insertNewObject(project, type, name, order++);

// GDevelop 3D cube face semantics (verified by experiment): front=+Z(up) back=-Z(down) left=-X(west) right=+X(east) top=-Y(north) bottom=+Y(south)
const FACE = { up: "front", down: "back", west: "left", east: "right", north: "top", south: "bottom" };
function cube(name, { w, h, d, faces = {}, all, hide = [], repeat = [], orient, mat = "StandardWithoutMetalness", tint = "255;255;255", transparent = false, cast = true, receive = true }) {
  const o = newObj("Scene3D::Cube3DObject", name);
  const props = { width: w, height: h, depth: d, materialType: mat, tint, enableTextureTransparency: transparent, isCastingShadow: cast, isReceivingShadow: receive };
  for (const dir of Object.keys(FACE)) {
    const res = faces[dir] || all || "ui_solid";
    props[`${FACE[dir]}FaceResourceName`] = needImg(res);
    props[`${FACE[dir]}FaceVisible`] = !hide.includes(dir);
    props[`${FACE[dir]}FaceResourceRepeat`] = repeat.includes(dir);
  }
  if (orient) props.facesOrientation = orient;
  setProps(o, props);
}
const ALL_BUT = (...keep) => Object.keys(FACE).filter((k) => !keep.includes(k));

// floor / room: ONE slab per surface with a repeated texture (≈400 fewer draw calls than per-cell tiles)
cube("FloorSlab", { w: 960, h: 720, d: 16, faces: { up: "tex_floor_grid", north: "tex_metal", south: "tex_metal", west: "tex_metal", east: "tex_metal" }, repeat: ["up"], hide: ["down"], cast: false });
cube("FloorGlow", { w: 960, h: 720, d: 1, faces: { up: "tex_floor_glow" }, repeat: ["up"], hide: ALL_BUT("up"), mat: "Basic", transparent: true, cast: false, receive: false });
cube("WallLong", { w: 960, h: 20, d: 250, faces: { south: "tex_wall", up: "tex_metal", west: "tex_metal", east: "tex_metal", north: "tex_metal" }, repeat: ["south"], hide: ["down"], cast: false });
cube("WallLongW", { w: 20, h: 720, d: 250, faces: { east: "tex_wall", up: "tex_metal", north: "tex_metal", south: "tex_metal", west: "tex_metal" }, repeat: ["east"], orient: "Z", hide: ["down"], cast: false });
// racks
cube("RackBody", { w: 84, h: 72, d: 200, faces: { south: "tex_rack_front", north: "tex_rack_side", west: "tex_rack_side", east: "tex_rack_side", up: "tex_rack_top" }, hide: ["down"] });
cube("RackBody2", { w: 84, h: 72, d: 200, faces: { south: "tex_rack_front2", north: "tex_rack_side", west: "tex_rack_side", east: "tex_rack_side", up: "tex_rack_top" }, hide: ["down"] });
// network devices (lying boxes: top = icon plate, south+north = port panel)
const dev = (name, kind, w, h, d) => cube(name, { w, h, d, faces: { up: `tex_${kind}_top`, south: `tex_${kind}_front`, north: `tex_${kind}_front`, west: "tex_metal", east: "tex_metal" }, hide: ["down"] });
dev("DevRouter", "router", 92, 92, 26);
dev("DevSwitch", "switch", 104, 84, 22);
dev("DevHub", "hub", 84, 84, 22);
dev("DevIsp", "isp", 100, 100, 52);
dev("DevServer", "server", 80, 90, 44);
// PCs: shell (lit) + emissive screen plane + keyboard base
cube("PcShell", { w: 64, h: 10, d: 46, all: "tex_pc_body", hide: ["down"] });
for (const [n, tex] of [["PcScreen", "tex_pc_screen"], ["PcScreenAdmin", "tex_pc_screen_admin"], ["PcScreenLab", "tex_pc_screen_lab"], ["PcScreenTamu", "tex_pc_screen_tamu"]]) {
  cube(n, { w: 58, h: 1, d: 38, faces: { south: tex }, hide: ALL_BUT("south"), mat: "Basic", cast: false, receive: false });
}
cube("PcBase", { w: 72, h: 44, d: 5, faces: { up: "tex_pc_base", north: "tex_metal", south: "tex_metal", west: "tex_metal", east: "tex_metal" }, hide: ["down"] });
// floor markers (unlit, tinted at runtime)
cube("Pad", { w: 106, h: 106, d: 1.5, faces: { up: "tex_pad" }, hide: ALL_BUT("up"), mat: "Basic", transparent: true, cast: false, receive: false });
cube("Cell", { w: 112, h: 112, d: 1.2, faces: { up: "tex_cell" }, hide: ALL_BUT("up"), mat: "Basic", transparent: true, cast: false, receive: false });
cube("Zone", { w: 120, h: 120, d: 1, faces: { up: "tex_zone" }, hide: ALL_BUT("up"), mat: "Basic", transparent: true, cast: false, receive: false });
// cables / packets / glow bits (solid white texture, tinted at runtime, unlit so Bloom makes them glow)
cube("Cable", { w: 10, h: 7, d: 6, mat: "Basic", cast: false, receive: false });
cube("Packet", { w: 15, h: 15, d: 15, mat: "Basic", cast: false, receive: false });
cube("LedBit", { w: 7, h: 3, d: 7, mat: "Basic", cast: false, receive: false });
cube("Beam", { w: 240, h: 7, d: 4, mat: "Basic", cast: false, receive: false });

// 2D UI: PanelSprites (9-slice). Textures are drawn at 1.5x, so margins are 1.5x the logical corner size.
const panel = (name, tex, m) => { const o = newObj("PanelSpriteObject::PanelSprite", name); setProps(o, { texture: needImg(tex), leftMargin: m, rightMargin: m, topMargin: m, bottomMargin: m, width: 150, height: 90, tiled: false }); };
panel("UiPanel", "ui_panel", 42);
panel("UiPanelFlat", "ui_panel_flat", 21);
panel("UiBtnFill", "ui_btn_fill", 21);
panel("UiBtnEdge", "ui_btn_edge", 21);
panel("UiTagFill", "ui_tag_fill", 12);
panel("UiTagEdge", "ui_tag_edge", 12);
panel("UiPanel1x", "ui_panel_1x", 28);
panel("UiPanelFlat1x", "ui_panel_flat_1x", 14);
panel("UiBtnFill1x", "ui_btn_fill_1x", 14);
panel("UiBtnEdge1x", "ui_btn_edge_1x", 14);
panel("UiTagFill1x", "ui_tag_fill_1x", 8);
panel("UiTagEdge1x", "ui_tag_edge_1x", 8);
panel("UiGlow", "ui_glow", 0);
panel("UiDot", "ui_dot", 0);
panel("UiRing", "ui_ring", 0);
panel("UiSolid", "ui_solid", 0);
panel("UiVignette", "ui_vignette", 0);
panel("UiGradV", "ui_gradv", 0);
panel("UiGradH", "ui_gradh", 0);
panel("UiGradVd", "ui_gradvd", 0);
panel("UiScan", "ui_scan", 0);
panel("UiLogo", "ui_logo", 0);

// 2D UI: Text objects (one per font)
const text = (name, font) => { const o = newObj("TextObject::Text", name); setProps(o, { text: "", font: needFont(font), characterSize: 20, color: "255;255;255", bold: false, italic: false }); };
text("TxtHead", "Rajdhani-700Bold");
text("TxtHeadS", "Rajdhani-600SemiBold");
text("TxtBody", "Inter-400Regular");
text("TxtBodyB", "Inter-600SemiBold");
text("TxtMono", "JetBrainsMono-400Regular");
text("TxtMonoB", "JetBrainsMono-700Bold");
text("TxtDisp", "Orbitron-900Black");
text("TxtDispM", "Orbitron-700Bold");
text("TxtTech", "Orbitron-700Bold");

// 2D UI: icon sprite (one animation per icon)
{
  const o = newObj("Sprite", "UiIcon");
  const sc = gd.asSpriteConfiguration(o.getConfiguration());
  for (const n of [...imageNames].filter((x) => x.startsWith("icon_")).sort()) {
    const anim = new gd.Animation();
    anim.setName(n.slice(5)); anim.setDirectionsCount(1);
    const sp = new gd.Sprite(); sp.setImageName(n); anim.getDirection(0).addSprite(sp); sp.delete();
    sc.getAnimations().addAnimation(anim); anim.delete();
  }
}

// ----------------------------------------------------------------------------------------------
// scenes
// ----------------------------------------------------------------------------------------------
const addEffect = (layout, layerName, name, type, params, enabled = true) => {
  const fx = layout.getLayer(layerName).getEffects();
  const e = fx.insertNewEffect(name, fx.getEffectsCount());
  e.setEffectType(type);
  for (const [k, v] of Object.entries(params)) (typeof v === "string" ? e.setStringParameter(k, v) : e.setDoubleParameter(k, v));
};
function makeScene(name, extraLayers) {
  const layout = project.insertNewLayout(name, project.getLayoutsCount());
  layout.setBackgroundColor(4, 7, 13);
  layout.setWindowDefaultTitle("Rack & Route");
  extraLayers.forEach((ln, i) => layout.insertNewLayer(ln, i + 1));
  const base = layout.getLayer("");
  base.setCameraType("perspective"); base.setCamera3DFieldOfView(42); base.setCamera3DNearPlaneDistance(20); base.setCamera3DFarPlaneDistance(9000);
  for (const ln of extraLayers) layout.getLayer(ln).setRenderingType("2d");
  // 3D lighting + atmosphere
  if (FX.includes("hemi")) addEffect(layout, "", "Hemi", "Scene3D::HemisphereLight", { intensity: 0.62, skyColor: "176;204;255", groundColor: "34;42;78", elevation: 60, rotation: 0 });
  if (FX.includes("sun")) addEffect(layout, "", "Sun", "Scene3D::DirectionalLight", { intensity: 0.95, elevation: 52, rotation: 28, color: "255;243;226", distanceFromCamera: 2200, frustumSize: 1800 });
  if (FX.includes("fog")) addEffect(layout, "", "Fog", "Scene3D::LinearFog", { near: 1500, far: 4200, color: "4;7;13" });
  if (FX.includes("bloom")) addEffect(layout, "", "Bloom", "Scene3D::Bloom", { strength: 0.5, radius: 0.6, threshold: 0.8 });
  const ev = gd.Serializer.fromJSObject([
    { type: "BuiltinCommonInstructions::Standard", conditions: [{ type: { inverted: false, value: "DepartScene" }, parameters: [""] }], actions: [{ type: { inverted: false, value: "RackRoute::InitScene" }, parameters: [""] }], events: [] },
    { type: "BuiltinCommonInstructions::Standard", conditions: [], actions: [{ type: { inverted: false, value: "RackRoute::UpdateScene" }, parameters: [""] }], events: [] },
  ]);
  layout.getEvents().unserializeFrom(project, ev); ev.delete();
  return layout;
}
makeScene("Menu", ["HUD", "Modal"]);
makeScene("Game", ["Labels", "HUD", "Modal"]);
project.setFirstLayout("Menu");

// ----------------------------------------------------------------------------------------------
// save -> reload (editor path) -> export
// ----------------------------------------------------------------------------------------------
const se = new gd.SerializerElement();
project.serializeTo(se);
writeFileSync(PROJECT_FILE, JSON.stringify(JSON.parse(gd.Serializer.toJSON(se)), null, 2) + "\n");
se.delete();
project.delete();
console.log("wrote", PROJECT_FILE);


// ----------------------------------------------------------------------------------------------
// web polish: GDevelop's exported index.html has no <title>, no share metadata and an empty icon list.
// Patched after export so every rebuild keeps it. Public URL is only used for absolute og:image/og:url
// (override with RR_SITE_URL when hosting elsewhere).
// ----------------------------------------------------------------------------------------------
const SITE_URL = (process.env.RR_SITE_URL || "https://rfkyrhmnz.github.io/rack-and-route/").replace(/\/?$/, "/");
const TITLE = "Rack & Route — Game 3D Belajar Jaringan Komputer";
const DESC = "Simulasi 3D untuk belajar jaringan komputer: topologi, subnetting VLSM, VLAN & ACL, dan troubleshooting. Gratis, langsung main di browser.";
const esc = (t) => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
function polishWeb(dir) {
  const SH = join(ROOT, "assets", "share");
  for (const f of readdirSync(SH)) copyFileSync(join(SH, f), join(dir, f));

  const mp = join(dir, "manifest.webmanifest");
  const m = JSON.parse(readFileSync(mp, "utf8"));
  Object.assign(m, { lang: "id", theme_color: "#05101C", background_color: "#05101C", scope: "./" });
  m.icons = [
    { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
    { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
  ];
  writeFileSync(mp, JSON.stringify(m, null, 2) + "\n");

  const ip = join(dir, "index.html");
  let h = readFileSync(ip, "utf8");
  const must = (needle) => { if (!h.includes(needle)) throw new Error("index.html template changed, cannot patch: " + needle); };
  const swap = (needle, rep) => { must(needle); h = h.replace(needle, rep); };

  swap("<html>", '<html lang="id">');
  swap('<meta charset="UTF-8"/>', `<meta charset="UTF-8"/>
    <title>${esc(TITLE)}</title>
    <meta name="description" content="${esc(DESC)}">
    <link rel="canonical" href="${SITE_URL}">
    <link rel="icon" type="image/png" sizes="64x64" href="favicon-64.png">
    <link rel="apple-touch-icon" href="apple-touch-icon.png">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Rack &amp; Route">
    <meta property="og:locale" content="id_ID">
    <meta property="og:title" content="${esc(TITLE)}">
    <meta property="og:description" content="${esc(DESC)}">
    <meta property="og:url" content="${SITE_URL}">
    <meta property="og:image" content="${SITE_URL}og-image.jpg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="Tampilan menu Rack &amp; Route: ruang data center 3D bergaya neon">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(TITLE)}">
    <meta name="twitter:description" content="${esc(DESC)}">
    <meta name="twitter:image" content="${SITE_URL}og-image.jpg">`);
  swap('<meta name="theme-color" content="#000000" />', '<meta name="theme-color" content="#05101C" />');
  swap("maximum-scale=1.0, user-scalable=no", "maximum-scale=1.0, user-scalable=no, viewport-fit=cover");
  swap("</style>", `
        .rr-msg { display: none; position: fixed; inset: 0; z-index: 99999; background: #05101C; color: #E8F3FF;
            font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; text-align: center;
            align-items: center; justify-content: center; flex-direction: column; padding: 24px; box-sizing: border-box; }
        .rr-msg h1 { margin: 16px 0 8px; font-size: 20px; letter-spacing: .04em; color: #19E3FF; }
        .rr-msg p { margin: 0; max-width: 34em; color: #9FB4CC; }
        .rr-msg svg { width: 72px; height: 72px; stroke: #19E3FF; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
        #rr-rotate svg { animation: rr-spin 2.4s ease-in-out infinite; }
        @keyframes rr-spin { 0%, 25% { transform: rotate(0); } 60%, 100% { transform: rotate(-90deg); } }
        @media (orientation: portrait) and (max-width: 820px) { #rr-rotate { display: flex; } }
        body.rr-nogl #rr-nogl { display: flex; }
  </style>`);
  swap("<body>", `<body>
    <div id="rr-rotate" class="rr-msg" role="alert">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>
        <h1>Putar perangkat ke mode lanskap</h1>
        <p>Rack &amp; Route dirancang untuk layar lebar. Putar HP atau tablet Anda, atau buka di laptop/PC untuk pengalaman terbaik.</p>
    </div>
    <div id="rr-nogl" class="rr-msg" role="alert">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/></svg>
        <h1>Browser ini belum mendukung WebGL</h1>
        <p>Game 3D ini membutuhkan WebGL. Coba perbarui browser (Chrome, Edge, Firefox, atau Safari terbaru), aktifkan akselerasi perangkat keras, atau buka di perangkat lain.</p>
    </div>
    <noscript><div class="rr-msg" style="display:flex"><h1>JavaScript dimatikan</h1><p>Rack &amp; Route membutuhkan JavaScript. Aktifkan JavaScript lalu muat ulang halaman.</p></div></noscript>
    <script>try { var c = document.createElement("canvas"); if (!(c.getContext("webgl2") || c.getContext("webgl"))) document.body.classList.add("rr-nogl"); } catch (e) { document.body.classList.add("rr-nogl"); }</script>`);
  writeFileSync(ip, h);
}

if (!NO_EXPORT) {
  const reloaded = await loadProject(PROJECT_FILE);
  rmSync(BUILD, { recursive: true, force: true });
  mkdirSync(BUILD, { recursive: true });
  exportProject(reloaded, BUILD);
  polishWeb(BUILD);
  if (IS_VARIANT) rmSync(PROJECT_FILE, { force: true });
  console.log("exported ->", BUILD);
}
