/* Rack & Route — static content: chapters (contracts), objectives, quizzes, incident tickets, help texts.
 * All player-facing text is Indonesian. Keep ids stable: rr_sim.js / rr_game.js reference them. */
(function (g) {
  'use strict';
  const RR = g.RR;
  const D = (RR.data = {});

  D.price = { hub: 60, switch: 150, router: 350, cable: 12 };
  D.devInfo = {
    hub: { name: 'Hub', icon: 'hub', desc: 'Mengulang sinyal ke SEMUA port. Satu collision domain: bandwidth dibagi rata.', layer: 'Layer 1 (Fisik)', ports: 5 },
    switch: { name: 'Switch', icon: 'switch', desc: 'Meneruskan frame berdasarkan MAC address. Tiap port = collision domain sendiri.', layer: 'Layer 2 (Data Link)', ports: 8 },
    router: { name: 'Router', icon: 'router', desc: 'Menghubungkan jaringan berbeda & meneruskan paket berdasarkan alamat IP.', layer: 'Layer 3 (Network)', ports: 3 },
    isp: { name: 'Modem ISP', icon: 'isp', desc: 'Gerbang ke Internet milik penyedia layanan (ISP).', layer: 'WAN', ports: 1 },
    pc: { name: 'Komputer', icon: 'pc', desc: 'Perangkat pengguna akhir (host).', layer: 'Host', ports: 1 },
    server: { name: 'Server', icon: 'server', desc: 'Menyediakan layanan jaringan.', layer: 'Host', ports: 1 },
  };

  /** Cable chooser rule table (classic MDI/MDI-X rule). */
  D.cableRules = [
    ['PC ↔ Switch / Hub', 'Straight-through'],
    ['Router ↔ Switch / Modem ISP', 'Straight-through'],
    ['Switch ↔ Switch · Hub ↔ Switch', 'Crossover'],
    ['PC ↔ Router · PC ↔ PC', 'Crossover'],
  ];

  // --------------------------------------------------------------------------------------------
  // Chapters
  // --------------------------------------------------------------------------------------------
  D.chapters = [
    {
      id: 1, key: 'topologi', num: '01', title: 'Rintisan', name: 'Warnet Kilat', topic: 'Topologi & Perangkat Jaringan', icon: 'topo', color: '#38BDF8', difficulty: 1, mode: 'build', est: '± 6 menit',
      grid: { cols: 8, rows: 5 }, budget: 900,
      client: { name: 'Warnet Kilat', owner: 'Pak Anto' },
      story: 'Pak Anto baru membuka warnet dengan 4 PC. Pelanggannya gamer dan mahasiswa, jadi koneksi harus lancar untuk semua PC sekaligus. Anggaran terbatas — pilih perangkat dengan bijak, lalu rangkai topologi star dari modem ISP sampai ke setiap PC.',
      fixed: [
        { kind: 'isp', c: 0, r: 2, name: 'ISP' },
        { kind: 'pc', c: 6, r: 0, name: 'PC-1' }, { kind: 'pc', c: 6, r: 1, name: 'PC-2' },
        { kind: 'pc', c: 6, r: 3, name: 'PC-3' }, { kind: 'pc', c: 6, r: 4, name: 'PC-4' },
      ],
      palette: ['hub', 'switch', 'router'],
      goals: ['Membedakan fungsi hub, switch, dan router', 'Merancang topologi star', 'Memilih jenis kabel (straight / crossover) yang tepat', 'Memahami collision domain & bandwidth'],
      objectives: [
        { id: 'inet', label: 'Semua PC terhubung ke Internet', req: true, tip: 'Jalur harus lengkap: PC → Switch/Hub → Router → Modem ISP, dengan kabel yang benar.' },
        { id: 'bw', label: 'Bandwidth efektif tiap PC ≥ 50 Mbps', req: true, tip: 'Hub membagi satu collision domain ke semua port. Switch memberi bandwidth penuh per port.' },
        { id: 'cable', label: 'Semua kabel sesuai jenis perangkat', req: true, tip: 'Perangkat berbeda jenis → straight-through. Perangkat sejenis → crossover.' },
        { id: 'star', label: 'Topologi star (satu perangkat pusat)', req: true, tip: 'Semua PC terhubung ke SATU switch/hub yang sama, bukan berantai.' },
        { id: 'budget', label: 'Hemat: pertahankan sisa anggaran ≥ $250', req: false, tip: 'Bonus (batasan): selesaikan rancangan tanpa perangkat atau kabel yang tidak perlu, sehingga sisa anggaran tetap ≥ $250.' },
      ],
      quiz: [
        { q: 'Mengapa 4 PC yang disambung lewat HUB mendapat bandwidth lebih kecil dibanding lewat SWITCH?', opts: ['Hub memakai satu collision domain: bandwidth dibagi bersama', 'Hub bekerja di Layer 3 sehingga lebih lambat', 'Kabel ke hub selalu crossover', 'Hub tidak mengenal alamat IP'], ans: 0, why: 'Hub mengulang sinyal ke semua port (satu collision domain). Switch memisahkan collision domain per port sehingga tiap PC memperoleh bandwidth penuh.' },
        { q: 'Perangkat mana yang diperlukan agar jaringan lokal bisa terhubung ke Internet (jaringan lain)?', opts: ['Hub', 'Switch', 'Router', 'Repeater'], ans: 2, why: 'Router bekerja di Layer 3: meneruskan paket antar jaringan berbeda berdasarkan alamat IP — di sini antara LAN dan jaringan ISP.' },
      ],
      notes: [
        { t: 'Hub vs Switch', b: 'Hub = 1 collision domain (bandwidth dibagi). Switch = 1 collision domain per port (bandwidth penuh) dan belajar MAC address.' },
        { t: 'Topologi Star', b: 'Semua host terhubung ke satu perangkat pusat. Mudah dikelola & kegagalan satu kabel tidak mematikan yang lain; titik lemahnya perangkat pusat.' },
        { t: 'Straight vs Crossover', b: 'Aturan klasik: beda jenis perangkat → straight-through; sejenis → crossover. Perangkat modern umumnya punya Auto-MDIX sehingga keduanya berfungsi.' },
      ],
    },
    {
      id: 2, key: 'vlsm', num: '02', title: 'Penataan Alamat', name: 'SMK Nusantara', topic: 'Subnetting & VLSM', icon: 'subnet', color: '#2DD4BF', difficulty: 2, mode: 'plan', est: '± 8 menit',
      grid: { cols: 8, rows: 4 }, budget: 0,
      client: { name: 'SMK Nusantara', owner: 'Bu Ratna' },
      story: 'SMK Nusantara hanya diberi satu blok alamat IP oleh ISP: 192.168.10.0/25 (128 alamat). Alokasikan subnet untuk Lab Komputer, Wi-Fi Tamu, Administrasi, dan link ke ISP. Gunakan VLSM agar tidak ada alamat yang terbuang — dan masih ada ruang untuk pertumbuhan.',
      block: { base: '192.168.10.0', prefix: 25 },
      requests: [
        { id: 'lab', label: 'Lab Komputer', hosts: 50, dept: 'lab' },
        { id: 'tamu', label: 'Wi-Fi Tamu', hosts: 25, dept: 'tamu' },
        { id: 'admin', label: 'Administrasi', hosts: 12, dept: 'admin' },
        { id: 'link', label: 'Link Router–ISP', hosts: 2, dept: null },
      ],
      layout: { zones: [{ dept: 'lab', c0: 0, r0: 0, c1: 1, r1: 1 }, { dept: 'tamu', c0: 3, r0: 0, c1: 4, r1: 1 }, { dept: 'admin', c0: 6, r0: 0, c1: 7, r1: 1 }] },
      goals: ['Menghitung jumlah host usable (2ⁿ − 2)', 'Menentukan prefix terkecil yang cukup', 'Menerapkan VLSM tanpa tumpang tindih', 'Membaca network, broadcast, dan range host'],
      objectives: [
        { id: 'fit', label: 'Setiap subnet cukup untuk kebutuhan host-nya', req: true, tip: 'Host usable = 2^(32−prefix) − 2 (dikurangi alamat network & broadcast).' },
        { id: 'space', label: 'Semua subnet muat di blok /25 tanpa tumpang tindih', req: true, tip: 'Subnet harus rata (aligned) pada kelipatan ukurannya. Alokasikan dari yang terbesar.' },
        { id: 'eff', label: 'Efisiensi alamat ≥ 80%', req: false, tip: 'Efisiensi = total kebutuhan host ÷ total host usable yang dialokasikan.' },
      ],
      quiz: [
        { q: 'Berapa alamat BROADCAST dari subnet Lab Komputer 192.168.10.0/26?', opts: ['192.168.10.62', '192.168.10.63', '192.168.10.64', '192.168.10.255'], ans: 1, why: '/26 = 64 alamat (0–63). Alamat pertama (.0) adalah network, alamat terakhir (.63) adalah broadcast. Host usable: .1 – .62.' },
        { q: 'Mengapa 25 host untuk Wi-Fi Tamu memerlukan /27 dan bukan /28?', opts: ['/28 hanya menyediakan 14 host usable', '/27 lebih hemat daripada /28', 'Prefix /28 tidak boleh dipakai di VLSM', '/28 tidak memiliki alamat broadcast'], ans: 0, why: '/28 = 16 alamat → 14 host usable (< 25). /27 = 32 alamat → 30 host usable (≥ 25) — prefix terkecil yang cukup.' },
      ],
      notes: [
        { t: 'Rumus host usable', b: 'Jumlah host = 2^(32 − prefix) − 2. Contoh /26 → 64 − 2 = 62 host.' },
        { t: 'Aturan VLSM', b: 'Urutkan kebutuhan dari yang terbesar, beri prefix terkecil yang cukup, lalu tempatkan berurutan agar blok tetap rata (aligned) tanpa celah.' },
        { t: 'Alamat khusus', b: 'Alamat pertama = network ID, alamat terakhir = broadcast; keduanya tidak boleh diberikan ke host.' },
      ],
    },
    {
      id: 3, key: 'vlan', num: '03', title: 'Segmentasi', name: 'SMK Nusantara', topic: 'VLAN, Trunk & ACL', icon: 'vlan', color: '#A78BFA', difficulty: 3, mode: 'configure', est: '± 8 menit',
      grid: { cols: 8, rows: 5 }, budget: 0,
      client: { name: 'SMK Nusantara', owner: 'Pak Dedi' },
      story: 'Semua PC sekolah kini tercolok ke satu switch dan "bisa saling lihat". Tamu tidak boleh menjangkau komputer Administrasi dan Lab, tetapi tetap perlu Internet. Pisahkan jaringan dengan VLAN, hubungkan ke router lewat trunk (router-on-a-stick), lalu amankan dengan ACL.',
      depts: ['admin', 'lab', 'tamu'],
      fixed: [
        { kind: 'isp', c: 0, r: 2, name: 'ISP' }, { kind: 'router', c: 2, r: 2, name: 'R1' }, { kind: 'switch', c: 4, r: 2, name: 'SW1' },
        { kind: 'pc', c: 6, r: 0, name: 'Lab-1', dept: 'lab', port: 1 }, { kind: 'pc', c: 7, r: 1, name: 'Tamu-1', dept: 'tamu', port: 2 },
        { kind: 'pc', c: 6, r: 4, name: 'Admin-1', dept: 'admin', port: 3 }, { kind: 'pc', c: 7, r: 0, name: 'Lab-2', dept: 'lab', port: 4 },
        { kind: 'pc', c: 7, r: 3, name: 'Admin-2', dept: 'admin', port: 5 }, { kind: 'pc', c: 7, r: 4, name: 'Tamu-2', dept: 'tamu', port: 6 },
      ],
      uplinkPort: 8,
      policy: 'Admin & Lab boleh saling akses. Tamu hanya boleh ke Internet.',
      goals: ['Memahami VLAN sebagai pemisah broadcast domain', 'Mengonfigurasi port access & trunk', 'Memahami inter-VLAN routing (router-on-a-stick)', 'Menerapkan ACL untuk kebijakan keamanan'],
      objectives: [
        { id: 'vlan', label: 'Tiap port PC berada di VLAN departemennya', req: true, tip: 'Admin = VLAN 10, Lab = VLAN 20, Tamu = VLAN 30. Warna PC menunjukkan departemen.' },
        { id: 'trunk', label: 'Port uplink ke router bermode TRUNK', req: true, tip: 'Trunk membawa banyak VLAN lewat satu kabel (tagging 802.1Q).' },
        { id: 'route', label: 'Inter-VLAN routing aktif di router', req: true, tip: 'Tanpa router, antar-VLAN tidak bisa berkomunikasi — termasuk menuju Internet.' },
        { id: 'acl', label: 'Tamu terisolasi dari Admin & Lab', req: true, tip: 'Pasang ACL: blokir lalu lintas VLAN 30 menuju VLAN 10 dan 20. Jalankan Uji Konektivitas.' },
        { id: 'all', label: 'Semua tes konektivitas lulus', req: false, tip: 'Bonus: 8 dari 8 skenario tes sesuai kebijakan sekolah.' },
      ],
      quiz: [
        { q: 'Mengapa port switch yang terhubung ke router harus berupa TRUNK?', opts: ['Agar membawa frame dari banyak VLAN sekaligus (tagging 802.1Q)', 'Agar kecepatan port menjadi lebih tinggi', 'Agar port tersebut otomatis memblokir tamu', 'Agar kabel tidak perlu crossover'], ans: 0, why: 'Port access hanya membawa satu VLAN tanpa tag. Trunk membawa semua VLAN dengan tag 802.1Q sehingga router (sub-interface) bisa membedakan VLAN-nya.' },
        { q: 'Dua PC beda VLAN pada switch yang sama tidak bisa saling ping. Apa yang diperlukan agar bisa (jika kebijakan mengizinkan)?', opts: ['Menukar kabelnya', 'Perangkat Layer 3: router/inter-VLAN routing', 'Menambah hub', 'Menyamakan nama PC'], ans: 1, why: 'VLAN memisahkan broadcast domain (Layer 2). Komunikasi antar-VLAN harus dirutekan di Layer 3 oleh router atau switch Layer 3.' },
      ],
      notes: [
        { t: 'VLAN', b: 'Virtual LAN memecah satu switch fisik menjadi beberapa broadcast domain logis — meningkatkan keamanan dan mengurangi broadcast.' },
        { t: 'Access vs Trunk', b: 'Access: 1 VLAN, untuk perangkat ujung. Trunk: banyak VLAN ber-tag 802.1Q, untuk link antar-switch / ke router.' },
        { t: 'ACL', b: 'Daftar aturan permit/deny. Aturan dievaluasi berurutan; letakkan aturan spesifik (blokir Tamu→Admin/Lab) sebelum aturan umum.' },
      ],
    },
    {
      id: 4, key: 'insiden', num: '04', title: 'Hari-H: Insiden', name: 'SMK Nusantara', topic: 'Troubleshooting Jaringan', icon: 'wrench', color: '#FBBF24', difficulty: 4, mode: 'diagnose', est: '± 10 menit',
      grid: { cols: 8, rows: 5 }, budget: 0,
      client: { name: 'SMK Nusantara', owner: 'Help Desk' },
      story: 'Jaringan sekolah sudah live — dan tiket keluhan mulai berdatangan. Jadilah teknisi: kumpulkan bukti dengan alat diagnosa (ping, ipconfig, cek kabel, cek VLAN), tentukan akar masalah, lalu perbaiki. Semakin efisien diagnosamu, semakin tinggi reputasimu.',
      goals: ['Menerapkan pendekatan troubleshooting sistematis (bottom-up)', 'Membaca output ping & ipconfig', 'Membedakan masalah fisik, IP/gateway, DNS, dan VLAN', 'Mengambil keputusan berbasis bukti'],
      objectives: [
        { id: 'solve', label: 'Selesaikan semua tiket', req: true, tip: 'Diagnosa → tentukan akar masalah → terapkan perbaikan.' },
        { id: 'lowerr', label: 'Diagnosa tepat: kesalahan ≤ 2', req: false, tip: 'Bonus: hindari menebak. Gunakan alat diagnosa dulu.' },
        { id: 'fast', label: 'Efisien: rata-rata ≤ 5 langkah diagnosa per tiket', req: false, tip: 'Bonus: pilih alat yang paling informatif (bottom-up: kabel → IP → gateway → DNS).' },
      ],
      quiz: [
        { q: 'PC mendapat IP 169.254.x.x (APIPA) dan LED link mati. Akar masalah yang paling mungkin?', opts: ['DNS server salah', 'Masalah fisik: kabel/port (Layer 1)', 'ACL memblokir website', 'Subnet mask terlalu kecil'], ans: 1, why: 'APIPA muncul saat DHCP gagal. Dengan LED link mati, mulai dari Layer 1: kabel putus/longgar atau port bermasalah.' },
        { q: 'Ping ke 8.8.8.8 berhasil, tetapi ping ke google.com gagal ("could not find host"). Apa yang salah?', opts: ['Kabel putus', 'Gateway salah', 'Pengaturan DNS', 'VLAN salah'], ans: 2, why: 'Konektivitas IP normal (8.8.8.8 balas) tetapi nama domain tidak ter-resolve → masalah DNS.' },
      ],
      notes: [
        { t: 'Bottom-up', b: 'Mulai dari Layer 1 (kabel/LED) → Layer 2 (VLAN/port) → Layer 3 (IP/gateway) → layanan (DNS). Hemat waktu dan sistematis.' },
        { t: 'Ping bertahap', b: 'Ping gateway → ping IP Internet → ping nama domain. Titik gagal pertama menunjukkan lapisan bermasalah.' },
        { t: 'Dokumentasi', b: 'Catat gejala, bukti, akar masalah, dan perbaikan — dasar knowledge base help desk.' },
      ],
    },
  ];

  // --------------------------------------------------------------------------------------------
  // Chapter 4 incident tickets. `fault` ids are interpreted by rr_sim.js (RR.sim.ticketEnv).
  // --------------------------------------------------------------------------------------------
  D.tickets = [
    { id: 't1', pc: 'Lab-2', title: 'PC Lab-2 tidak bisa internet', complaint: '"Pak, komputer Lab-2 tiba-tiba tidak bisa internetan, ikon jaringannya silang merah."', fault: 'cable', cause: 'cable', fix: 'replace_cable' },
    { id: 't2', pc: 'Admin-1', title: 'Admin-1 tidak bisa buka website', complaint: '"Saya bisa ke komputer Lab, tapi semua website tidak mau terbuka. Pesan: server tidak ditemukan."', fault: 'dns', cause: 'dns', fix: 'set_dns' },
    { id: 't3', pc: 'Tamu-1', title: 'Wi-Fi Tamu-1 tersambung tapi tidak ada internet', complaint: '"Terhubung ke jaringan, IP sudah muncul, tapi tidak bisa keluar sama sekali. Ping pun timeout."', fault: 'gateway', cause: 'gateway', fix: 'set_gateway' },
    { id: 't4', pc: 'Lab-1', title: 'Lab-1 tidak terhubung ke printer Lab', complaint: '"Komputer ini tidak bisa lihat PC lain di Lab padahal kabelnya menyala. Bisa tolong dicek?"', fault: 'vlan', cause: 'vlan', fix: 'set_vlan' },
  ];
  D.causes = [
    { id: 'cable', label: 'Kabel / port rusak (Layer 1)', icon: 'cable' },
    { id: 'vlan', label: 'Port berada di VLAN yang salah (Layer 2)', icon: 'vlan' },
    { id: 'gateway', label: 'Default gateway salah (Layer 3)', icon: 'router' },
    { id: 'dns', label: 'Pengaturan DNS salah', icon: 'search' },
    { id: 'acl', label: 'ACL memblokir lalu lintas', icon: 'shield' },
  ];
  D.fixes = [
    { id: 'replace_cable', label: 'Ganti kabel UTP', icon: 'plug' },
    { id: 'set_vlan', label: 'Pindahkan port ke VLAN yang benar', icon: 'vlan' },
    { id: 'set_gateway', label: 'Perbaiki default gateway', icon: 'router' },
    { id: 'set_dns', label: 'Atur DNS ke 8.8.8.8', icon: 'search' },
    { id: 'edit_acl', label: 'Hapus aturan ACL', icon: 'shield' },
  ];
  D.diagTools = [
    { id: 'link', label: 'Cek Kabel', icon: 'plug', tip: 'Layer 1: apakah ada sinyal link?' },
    { id: 'vlan', label: 'Cek VLAN', icon: 'vlan', tip: 'Layer 2: port ini ada di VLAN berapa?' },
    { id: 'ipconfig', label: 'ipconfig', icon: 'terminal', tip: 'Layer 3: IP, mask, gateway, DNS milik PC.' },
    { id: 'ping_gw', label: 'Ping Gateway', icon: 'pulse', tip: 'Apakah router terjangkau?' },
    { id: 'ping_ip', label: 'Ping 8.8.8.8', icon: 'pulse', tip: 'Apakah jalur ke Internet (IP) normal?' },
    { id: 'ping_name', label: 'Ping Domain', icon: 'search', tip: 'Ping google.com — apakah nama domain bisa di-resolve (DNS)?' },
  ];

  // --------------------------------------------------------------------------------------------
  // Help texts
  // --------------------------------------------------------------------------------------------
  D.howto = [
    { icon: 'cursor', t: 'Pilih & lihat', b: 'Klik perangkat atau kabel untuk melihat detailnya di panel kanan. Arahkan kursor ke tombol untuk petunjuk.' },
    { icon: 'plus', t: 'Bangun', b: 'Pilih perangkat di toolbar bawah lalu klik sel lantai kosong untuk menaruhnya. Tombol 1–3 = pilih cepat, Esc = batal.' },
    { icon: 'cable', t: 'Hubungkan', b: 'Pilih alat Kabel (C), klik perangkat pertama, lalu perangkat kedua, kemudian pilih jenis kabel yang tepat.' },
    { icon: 'rotate', t: 'Kamera 3D', b: 'Klik-kanan + geser: putar. Roda mouse: zoom. Klik-tengah / Shift+geser atau W A S D: geser. Q/E: putar. R: reset.' },
    { icon: 'flag', t: 'Kontrak', b: 'Panel kiri menunjukkan syarat kontrak secara langsung (✓/✗). Penuhi semua syarat wajib lalu tekan "Selesaikan Kontrak".' },
  ];
  D.about = {
    purpose: 'Rack & Route adalah media pembelajaran berbasis game 3D untuk materi Jaringan Komputer: topologi & perangkat, subnetting/VLSM, VLAN-trunk-ACL, dan troubleshooting.',
    outcomes: ['Menganalisis fungsi perangkat jaringan dan memilih topologi yang sesuai kebutuhan', 'Menghitung dan merancang skema pengalamatan IPv4 dengan VLSM', 'Mengonfigurasi segmentasi jaringan (VLAN, trunk, inter-VLAN routing, ACL)', 'Mendiagnosa gangguan jaringan secara sistematis'],
    credit: 'Dibangun dengan GDevelop (3D) · Font: Rajdhani, Inter, JetBrains Mono, Orbitron (SIL OFL) · Seluruh grafis & audio dibuat secara prosedural.',
  };
})(typeof window !== 'undefined' ? window : globalThis);
