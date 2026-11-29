// Generates every image + copies fonts into ../assets.
// Run: node assets.mjs   (needs headless Chromium via Playwright, no network)
import "./lib/debug.mjs";
import { mkdirSync, writeFileSync, copyFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { withCanvas } = require("./lib/canvas.cjs");
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const ASSETS = join(ROOT, "assets");
const FONTS_SRC = join(HERE, "node_modules/@expo-google-fonts");
const helpers = readFileSync(join(HERE, "lib/draw_helpers.js"), "utf8");

// ---- fonts ----------------------------------------------------------------------------------
const FONTS = [
  ["rajdhani", "600SemiBold", "Rajdhani_600SemiBold", "Rajdhani", 600],
  ["rajdhani", "700Bold", "Rajdhani_700Bold", "Rajdhani", 700],
  ["inter", "400Regular", "Inter_400Regular", "Inter", 400],
  ["inter", "600SemiBold", "Inter_600SemiBold", "Inter", 600],
  ["jetbrains-mono", "400Regular", "JetBrainsMono_400Regular", "JetBrains Mono", 400],
  ["jetbrains-mono", "700Bold", "JetBrainsMono_700Bold", "JetBrains Mono", 700],
  ["orbitron", "700Bold", "Orbitron_700Bold", "Orbitron", 700],
  ["orbitron", "900Black", "Orbitron_900Black", "Orbitron", 900],
];

// ---- image specs: [folder, name, w, h, generator, args] ----------------------------------------
const S = [];
const add = (folder, name, w, h, fn, args = {}) => S.push({ folder, name, w, h, fn, args });
// UI (generated at 1.5x: RR.S = 1.5, game resolution 1920x1080)
add("ui", "ui_panel", 192, 192, "panel");
add("ui", "ui_panel_flat", 96, 96, "panelFlat");
add("ui", "ui_btn_fill", 144, 90, "btnFill");
add("ui", "ui_btn_edge", 144, 90, "btnEdge");
add("ui", "ui_tag_fill", 72, 54, "tagFill");
add("ui", "ui_tag_edge", 72, 54, "tagEdge");
// 1x variants (for the 1280x720 render mode): same art drawn at 1.5x then downscaled
add("ui", "ui_panel_1x", 128, 128, "panel", { __down: 1.5 });
add("ui", "ui_panel_flat_1x", 64, 64, "panelFlat", { __down: 1.5 });
add("ui", "ui_btn_fill_1x", 96, 60, "btnFill", { __down: 1.5 });
add("ui", "ui_btn_edge_1x", 96, 60, "btnEdge", { __down: 1.5 });
add("ui", "ui_tag_fill_1x", 48, 36, "tagFill", { __down: 1.5 });
add("ui", "ui_tag_edge_1x", 48, 36, "tagEdge", { __down: 1.5 });
add("ui", "ui_glow", 192, 192, "glow");
add("ui", "ui_dot", 48, 48, "dot");
add("ui", "ui_ring", 96, 96, "ring");
add("ui", "ui_solid", 8, 8, "solid");
add("ui", "ui_vignette", 960, 540, "vignette");
add("ui", "ui_gradv", 8, 192, "gradV");
add("ui", "ui_gradh", 192, 8, "gradH");
add("ui", "ui_gradvd", 8, 192, "gradVd");
add("ui", "ui_scan", 256, 12, "scan");
add("ui", "ui_logo", 192, 192, "logo");
// share/PWA icons (assets/share is NOT wiped: it also holds og-image.jpg, cropped from docs/screenshots/01-menu.png)
add("share", "icon-512", 512, 512, "appIcon");
add("share", "icon-192", 192, 192, "appIcon");
add("share", "apple-touch-icon", 180, 180, "appIcon");
add("share", "favicon-64", 64, 64, "appIcon");
// icons (names must match ICONS in draw_helpers.js)
const ICON_NAMES = [
  "router", "switch", "hub", "pc", "server", "isp", "plug", "trash", "cursor", "play", "check", "cross", "warn", "info", "help", "coin",
  "star", "lock", "left", "right", "up", "down", "plus", "minus", "book", "home", "pause", "shield", "vlan", "subnet", "clock", "bolt",
  "terminal", "search", "pulse", "topo", "rotate", "menu", "flag", "trophy", "mail", "gear", "download", "eye", "wrench", "cable",
];
ICON_NAMES.forEach((n) => add("icons", "icon_" + n, 96, 96, "icon", { name: n, lw: 2.1 }));
// 3D textures
add("tex", "tex_floor_grid", 240, 240, "floorGrid");
add("tex", "tex_floor_glow", 360, 360, "floorGlow");
add("tex", "tex_wall", 256, 250, "wall");
add("tex", "tex_metal", 128, 128, "metal");
add("tex", "tex_rack_front", 128, 256, "rackFront", { seed: 5 });
add("tex", "tex_rack_front2", 128, 256, "rackFront", { seed: 19 });
add("tex", "tex_rack_side", 128, 256, "rackSide");
add("tex", "tex_rack_top", 128, 128, "rackTop");
add("tex", "tex_pad", 128, 128, "pad");
add("tex", "tex_cell", 128, 128, "cell");
add("tex", "tex_zone", 128, 128, "zone");
for (const k of ["router", "switch", "hub", "isp", "server"]) {
  add("tex", `tex_${k}_top`, 256, 256, `${k}Top`);
  add("tex", `tex_${k}_front`, 256, 128, `${k}Front`);
}
const DEPT = { "": "#38BDF8", admin: "#60A5FA", lab: "#34D399", guru: "#FBBF24", tamu: "#F472B6" };
for (const [k, color] of Object.entries(DEPT)) add("tex", k ? `tex_pc_screen_${k}` : "tex_pc_screen", 256, 160, "pcScreen", { color });
add("tex", "tex_pc_body", 128, 128, "pcBody");
add("tex", "tex_pc_base", 256, 128, "pcBase");

// ---- run ------------------------------------------------------------------------------------
for (const d of ["ui", "icons", "tex", "fonts"]) { rmSync(join(ASSETS, d), { recursive: true, force: true }); mkdirSync(join(ASSETS, d), { recursive: true }); }
mkdirSync(join(ASSETS, "share"), { recursive: true });

for (const [pkg, dir, file] of FONTS) {
  const src = join(FONTS_SRC, pkg, dir, file + ".ttf");
  if (!existsSync(src)) throw new Error("missing font " + src);
  copyFileSync(src, join(ASSETS, "fonts", file.replace("_", "-") + ".ttf"));
}
for (const pkg of ["rajdhani", "inter", "jetbrains-mono", "orbitron"]) {
  copyFileSync(join(FONTS_SRC, pkg, "LICENSE_FONT"), join(ASSETS, "fonts", `LICENSE-${pkg}.txt`));
}

await withCanvas(async (render) => {
  for (const s of S) {
    const png = await render(s.w, s.h, helpers, `await __draw('${s.fn}', ctx, w, h, args);`, s.args);
    writeFileSync(join(ASSETS, s.folder, s.name + ".png"), png);
  }
  // QA-only contact sheet of all icons (not part of the game)
  const sheet = await render(640, 64 * Math.ceil(ICON_NAMES.length / 10), helpers, `await D.iconSheet(ctx, w, h, args);`);
  writeFileSync(join(HERE, "qa", "icon_sheet.png"), sheet);
}, {
  fonts: FONTS.map(([pkg, dir, file, family, weight]) => ({ family, weight, file: join(FONTS_SRC, pkg, dir, file + ".ttf") })),
});
console.log(`generated ${S.length} images + ${FONTS.length} fonts -> ${ASSETS}`);
