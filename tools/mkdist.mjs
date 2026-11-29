// Salin build/ ke folder tujuan dan arahkan URL kanonik/og:image ke alamat hosting target.
//   node tools/mkdist.mjs https://rack-and-route.netlify.app dist/netlify
// (Tanpa ini pun game jalan di host mana saja; hanya pratinjau share/canonical yang menunjuk ke alamat bawaan.)
import { cpSync, readFileSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const [url, out] = process.argv.slice(2);
if (!url || !out) { console.error("usage: node tools/mkdist.mjs <site-url> <outdir>"); process.exit(1); }
const site = url.replace(/\/?$/, "/"), dest = resolve(out);
rmSync(dest, { recursive: true, force: true }); mkdirSync(dest, { recursive: true });
cpSync(join(ROOT, "build"), dest, { recursive: true });
const ip = join(dest, "index.html"), html = readFileSync(ip, "utf8");
const from = (html.match(/<link rel="canonical" href="([^"]+)">/) || [])[1];
if (!from) throw new Error("canonical link not found in build/index.html (run node tools/build.mjs first)");
writeFileSync(ip, html.split(from).join(site));
console.log(`dist -> ${dest}  (${from} => ${site})`);
