# Rack & Route — Arsitek Data Center

Game simulasi **3D** untuk belajar **Jaringan Komputer**, dibuat dengan **GDevelop** (proyek `game.json` + ekspor HTML5).

### ▶ Mainkan online: **https://rfkyrhmnz.github.io/rack-and-route/**

Gratis, tanpa instalasi, tanpa akun — cukup buka tautan di browser (Chrome/Edge/Firefox/Safari terbaru). Lihat [Akses & berbagi](#akses--berbagi) untuk perangkat yang didukung.
Pemain menjadi teknisi/arsitek jaringan yang menyelesaikan kontrak klien dalam 4 bab:

| Bab | Klien | Topik | Level Bloom (revisi) | Mekanik inti |
|---|---|---|---|---|
| 01 Rintisan | Warnet Kilat | Topologi star, hub vs switch vs router, jenis kabel | C2–C3 | Membangun topologi 3D dengan anggaran terbatas |
| 02 Penataan Alamat | SMK Nusantara | Subnetting & **VLSM** | C3 | Perencana subnet dengan peta alamat /25 |
| 03 Segmentasi | SMK Nusantara | **VLAN**, trunk, inter-VLAN routing, **ACL** | C3–C4 | Konfigurasi port/router + 8 skenario uji konektivitas |
| 04 Hari-H: Insiden | SMK Nusantara | **Troubleshooting** sistematis (bottom-up) | C4–C5 | 4 tiket help desk, alat diagnosa, diagnosis berbasis bukti |

Tiap bab: briefing → bermain dengan syarat kontrak **live (✓/✗)** → kuis cepat → hasil (bintang, skor, catatan belajar).

## Tampilan

| | |
|---|---|
| ![Menu](docs/screenshots/01-menu.png) | ![Pilih misi](docs/screenshots/02-pilih-misi.png) |
| ![Bab 1](docs/screenshots/04-bab1-membangun-topologi.png) | ![Bab 2](docs/screenshots/06-bab2-perencana-vlsm.png) |
| ![Bab 3](docs/screenshots/08-bab3-vlan-trunk-acl.png) | ![Bab 4](docs/screenshots/09-bab4-diagnosa-tiket.png) |

Tangkapan layar lain (briefing, hasil, hasil uji konektivitas, diagnosis, jeda) ada di `docs/screenshots/`.

---

## Cara menjalankan

> Game HTML5 GDevelop **tidak bisa dibuka dengan klik-ganda `index.html`** (browser memblokir `file://` lewat CORS).
> Jalankan lewat server lokal:

```bash
./play.sh            # Linux / macOS  (atau: python3 -m http.server 8080 --directory build)
play.bat             # Windows (butuh Python 3)
```

Lalu buka `http://localhost:8080`. Game dirender 1920×1080 (layar ≥ 1700 px) atau 1280×720 (layar lebih kecil), lalu otomatis di-letterbox ke ukuran jendela; bisa diubah di *Pengaturan*.

**Kontrol:** klik-kanan + geser = putar kamera · roda mouse = zoom · klik-tengah / Shift+geser / WASD = geser · Q/E = putar · R = reset ·
`1–3` pilih perangkat · `C` kabel · `X` hapus · `V` pilih · `Esc` batal/jeda · `T` uji konektivitas (Bab 3) · `1–6` alat diagnosa (Bab 4).
Tombol kamera juga tersedia di layar (kiri-atas area 3D) untuk pengguna trackpad/layar sentuh.

Pintasan developer: `http://localhost:8080/?chapter=3` langsung membuka bab 3 (melewati kunci progres).

## Akses & berbagi

- **Tautan publik:** repo ini publik dan game dilayani GitHub Pages dari branch `gh-pages` (folder akar). Bagikan tautan di atas; pratinjau gambar + judul muncul otomatis saat dibagikan di WhatsApp/Telegram/X (meta Open Graph).
- **Perangkat:** paling nyaman di laptop/PC (mouse + keyboard) atau tablet lanskap. Di **HP** game bisa dimainkan lewat sentuhan (ketuk = klik; kamera lewat tombol di layar) tetapi teks kecil; posisi potret otomatis meminta layar diputar ke lanskap.
- **Persyaratan:** browser dengan **WebGL** dan JavaScript. Bila WebGL tidak tersedia, halaman menampilkan pesan penjelas (bukan layar hitam).
- **Instal seperti aplikasi:** manifest + ikon tersedia, jadi menu browser *Tambahkan ke layar utama / Install* berfungsi. Belum ada mode offline (service worker).
- **Hosting di tempat lain (nama proyek: `rack-and-route`):** game ini murni statis; yang diterbitkan adalah folder `build/` (tanpa build command). Konfigurasi sudah ada di repo:
  | Platform | Cara | Alamat yang diharapkan |
  |---|---|---|
  | Netlify | *Add new site → Import from Git* → pilih repo ini (`netlify.toml` sudah mengatur `publish = build`); atau drag-drop folder `build/` | `rack-and-route.netlify.app` |
  | Vercel | *Add New → Project → Import* repo ini (`vercel.json` sudah mengatur `outputDirectory = build`) | `rack-and-route.vercel.app` |
  | Cloudflare Pages | *Workers & Pages → Create → Pages → Connect to Git*; build command kosong, output directory `build` | `rack-and-route.pages.dev` |
  | itch.io | zip isi `build/` (mis. `cd build && zip -r ../rack-and-route.zip .`), unggah sebagai *HTML*, centang *This file will be played in the browser* | `<akun>.itch.io/rack-and-route` |

  Subdomain bisa saja sudah dipakai orang lain; platform akan menawarkan nama terdekat. Hasil impor langsung dari Git memakai `build/` apa adanya, sehingga `og:image`/canonical di dalamnya masih menunjuk ke alamat GitHub Pages (game tetap jalan normal). Untuk pratinjau share yang menunjuk ke alamat sendiri, buat salinan dengan `node tools/mkdist.mjs https://rack-and-route.netlify.app dist/netlify` lalu unggah folder `dist/netlify`, atau bangun ulang dengan `RR_SITE_URL=https://alamat-anda/ node tools/build.mjs`.

## Membuka di editor GDevelop

1. Buka **GDevelop 5** → *Open a project* → *Open a project file from your computer* → pilih **`game.json`** di folder ini.
2. Struktur yang akan terlihat di editor:
   - **Scene** `Menu` dan `Game` (layer 3D + layer `Labels`/`HUD`/`Modal`, efek: Hemisphere/Directional light, Linear fog, Bloom).
   - **Objects (global):** objek 3D (`Tile`, `RackBody`, `DevRouter`, `DevSwitch`, `PcShell`, `Cable`, `Packet`, …), objek UI (`UiPanel`, `UiBtn`, `Txt*`, `UiIcon` dengan animasi per ikon).
   - **Extension `Rack & Route`** berisi aksi `InitScene` & `UpdateScene` — dipanggil oleh event di kedua scene.
   - **JavaScript resources** (`lib/rr_*.js`) berisi logika game (lihat di bawah). Klik kanan resource → *Open in external editor* untuk mengedit.
3. Tekan **Preview** untuk menjalankan dari editor.

> **Scene tampak kosong di editor — itu normal.** Dunia 3D, UI, dan perangkat dibuat oleh kode saat scene dimulai (`InitScene`),
> bukan ditaruh manual sebagai *instance*. Untuk mengubah tampilan: ubah properti objek (tekstur, ukuran, material) di *Objects*,
> atau ubah kode di `lib/`. Event tiap scene hanya dua baris: *At the beginning of the scene → InitScene* dan *Every frame → UpdateScene*.

> **Catatan jujur:** project dibangun dan divalidasi dengan *core* GDevelop yang sama (libGD 5.6.269, dimuat ulang persis seperti jalur editor)
> lalu diekspor & diuji otomatis di Chromium. Saya **tidak dapat membuka GUI editor** di lingkungan pembuatan, jadi tampilan panel editor belum diverifikasi secara visual.
> Watermark "Made with GDevelop" dan logo loading dibiarkan pada pengaturan bawaan GDevelop.

## Privasi, hosting, dan performa

- **Tanpa telemetri pihak ketiga.** Runtime GDevelop mengirim ping sesi anonim ke `api.gdevelop-app.com` bila project punya `projectUuid`.
  Project ini sengaja **tanpa `projectUuid`**, jadi build ini tidak menghubungi server mana pun. Bila Anda membuka lalu menyimpan/mengekspor ulang dari editor,
  GDevelop akan membuat UUID baru dan perilaku bawaan GDevelop (ping analitik anonim) berlaku lagi. Log belajar di game ini **hanya disimpan lokal** dan baru dibagikan bila pemain menekan *Ekspor Log*.
- **Hosting.** Engine (PIXI.js) memakai `eval`, sehingga game ini **tidak berjalan di halaman dengan CSP ketat tanpa `unsafe-eval`** (mis. beberapa embed/sandbox).
  Server statis biasa (server lokal/sekolah, atau layanan seperti GitHub Pages/Netlify yang tidak membatasi `eval`) seharusnya berfungsi — unggah isi folder `build/`.
  Yang saya uji hanya: server lokal (`play.sh`), `file://` dengan flag CORS dimatikan, dan berbagai ukuran jendela; layanan hosting pihak ketiga **belum** saya coba.
- **Komputer lama.** *Pengaturan* punya dua tuas performa: **Resolusi tajam (Full HD)** dan **Efek visual penuh** (Bloom, bayangan, LED).
  Resolusi dipilih otomatis (Full HD 1920×1080 bila layar ≥ 1700 px, selain itu 1280×720) dan bisa diubah manual (halaman dimuat ulang).
  Ruang 3D memakai slab tekstur berulang untuk lantai/dinding sehingga draw call tetap rendah.

## Gaya visual: "HOLO HUD"

Antarmuka dirancang bergaya HUD holografik: panel bersudut potong dengan braket neon, tombol flat (isi + garis tepi menyala), tag bersudut,
tipografi teknis (Orbitron untuk judul/angka, Rajdhani/Inter/JetBrains Mono untuk isi), lantai grid yang menyala (Bloom), animasi boot-in berurutan,
dan sapuan *scan* tipis pada panel. Seluruh tata letak ditulis dalam koordinat logis 1280×720 dan dikalikan `RR.S` (1,5 atau 1) oleh toolkit UI
(`lib/rr_ui.js`), sehingga teks & garis tajam di Full HD tanpa mengubah kode tata letak.

## Arsitektur (hybrid visual + JavaScript)

Logika simulasi (graf jaringan, VLSM, VLAN/ACL, tiket) terlalu kompleks untuk event visual, jadi **objek, scene, layer, efek 3D, dan font tetap objek GDevelop**,
sedangkan logika ditulis sebagai JavaScript yang dimuat lewat *extension source file* (cara resmi GDevelop untuk file JS):

```
rack-and-route/
├─ game.json            ← proyek GDevelop (dibuka di editor)
├─ build/               ← hasil ekspor HTML5 (siap main lewat play.sh)
├─ assets/              ← gambar UI/ikon/tekstur 3D + font (dibuat prosedural, lisensi font di assets/fonts); share/ = ikon aplikasi & gambar pratinjau
├─ lib/                 ← kode game (JS resources)
│  ├─ rr_core.js        namespace, tween, penyimpanan, telemetri belajar, audio WebAudio, input, pengiriman scene
│  ├─ rr_ui.js          toolkit UI di atas objek GDevelop (panel, tombol, stepper, toggle, modal, toast, tooltip)
│  ├─ rr_data.js        konten: bab, kontrak, tujuan, kuis, tiket, teks bantuan (Bahasa Indonesia)
│  ├─ rr_sim.js         simulasi jaringan MURNI (IPv4/VLSM, graf perangkat, bandwidth, VLAN/ACL, tiket) — diuji unit
│  ├─ rr_world.js       dunia 3D: ruang data center, perangkat, kabel, paket, kamera orbit, raycast, label
│  ├─ rr_menu.js        scene Menu
│  ├─ rr_game.js        scene Game: HUD, briefing/jeda/kuis/hasil, skor + mode Bab 1
│  └─ rr_modes.js       mode Bab 2 (VLSM), Bab 3 (VLAN/ACL), Bab 4 (diagnosa)
├─ tools/               ← generator proyek + pengujian (lihat bawah)
└─ docs/                ← rancangan akademik & tangkapan layar
```

## Membangun ulang & menguji

```bash
cd tools
npm install                 # gdcore-tools (core GDevelop) + font
node assets.mjs             # buat ulang gambar/ikon/tekstur (Chromium headless via Playwright)
node build.mjs              # tulis game.json → muat ulang → ekspor ke build/
node test/sim.test.mjs      # 16 uji unit simulasi jaringan
node qa/play_ch1.cjs        # uji end-to-end per bab (klik mouse sungguhan di Chromium)
node qa/play_ch2.cjs  node qa/play_ch3.cjs  node qa/play_ch4.cjs  node qa/play_misc.cjs
```

Skrip QA memerlukan Playwright + Chromium: `npm install` lalu `npx playwright install chromium` (screenshot QA ditulis ke folder temp sistem: `rr-qa/`).

## Fitur untuk penelitian pembelajaran

- **Telemetri aktivitas** (tombol *Ekspor Log* di menu → JSON): tiap aksi bermakna dicatat (`place`, `cable{type,correct}`, `prefix`, `set_vlan`, `run_tests`, `diag_tool`, `quiz`, `result`, `error`, `hint`, …) beserta waktu — dasar analisis proses belajar, bukan hanya skor akhir.
- **Umpan balik instan** pada syarat kontrak + tooltip penjelasan, **petunjuk bertingkat** (mengurangi skor), kuis cepat tiap bab, dan *catatan belajar*.
- Rancangan teori, pemetaan Bloom, rubrik skor, dan saran instrumen evaluasi: lihat **`docs/RANCANGAN.md`**.

## Lisensi & kredit

- Mesin: GDevelop (MIT). Font: Rajdhani, Inter, JetBrains Mono, Orbitron — SIL Open Font License (lihat `assets/fonts/LICENSE-*.txt`).
- Seluruh grafis (tekstur, ikon, UI) dibuat prosedural lewat skrip; efek suara disintesis dengan WebAudio (tanpa file audio).
