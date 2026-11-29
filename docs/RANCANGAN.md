# Rancangan Akademik — Rack & Route

Dokumen ini menjelaskan landasan desain, pemetaan capaian → mekanik → bukti, aturan penilaian, batasan model, dan saran desain penelitian.
Ditulis agar bisa dipakai langsung sebagai bahan Bab III (pengembangan produk) dan lampiran instrumen.

## 1. Tujuan media

Rack & Route adalah media pembelajaran berbasis *game* 3D untuk materi **Jaringan Komputer** pada jenjang SMK TJKT / mahasiswa pemula–menengah.
Berbeda dari kuis bergamifikasi, game ini menempatkan pemelajar pada **tugas autentik** (merancang, mengonfigurasi, mendiagnosa) dengan konsekuensi langsung
(anggaran, kontrak klien, tiket), sehingga mendorong tingkat kognitif **C3–C5**, bukan hanya mengingat (C1–C2).

## 2. Landasan desain (dan wujudnya di game)

| Prinsip | Wujud di game |
|---|---|
| *Game-based learning* / pembelajaran situasional | Skenario klien (warnet, sekolah) + tiket help desk; konteks 3D ruang data center |
| *Constructive alignment* (Biggs) | Tiap tujuan bab → syarat kontrak terukur → mekanik yang hanya bisa dilewati bila konsep benar (mis. hub gagal syarat bandwidth) |
| Taksonomi Bloom revisi | Bab 1 (C2–C3) → Bab 2 (C3) → Bab 3 (C3–C4) → Bab 4 (C4–C5): kompleksitas meningkat bertahap |
| Beban kognitif & multimedia (Mayer) | Panel kontrak selalu terlihat (*signaling*); satu fokus per bab (*segmenting*); 3D dipakai hanya untuk konteks spasial perangkat/kabel (*coherence*), sedangkan perhitungan dilakukan di UI 2D |
| Umpan balik segera & *scaffolding* | Syarat kontrak ✓/✗ live + tooltip alasan; petunjuk bertingkat (−40 poin); alasan tiap tes konektivitas; penolakan diagnosis disertai bukti pembantah |
| Pembelajaran berbasis masalah | Bab 4: pemelajar harus mengumpulkan bukti dulu (ping/ipconfig/cek kabel/VLAN) sebelum menetapkan akar masalah |
| Motivasi (ARCS) & *flow* | Bintang & skor (Confidence/Satisfaction), kesulitan menanjak, bonus opsional (tantangan tambahan) |

## 3. Pemetaan capaian → aktivitas → bukti

| Bab | Capaian (indikator) | Aktivitas | Objektif (id) | Bukti di log |
|---|---|---|---|---|
| 1 | Memilih perangkat sesuai fungsi; menerapkan topologi star; memilih kabel straight/crossover; menjelaskan collision domain | Taruh router/switch/hub, tarik kabel, pilih jenis kabel | `inet`, `bw`, `cable`, `star`, `budget`* | `place`, `cable{type,correct}`, `error{cable_type}` |
| 2 | Menghitung host usable (2ⁿ−2); memilih prefix terkecil yang cukup; menerapkan VLSM tanpa tumpang tindih | Atur prefix 4 subnet dalam blok 192.168.10.0/25 | `fit`, `space`, `eff`* | `prefix{id,prefix}` (urutan percobaan) |
| 3 | Mengonfigurasi VLAN access/trunk; inter-VLAN routing; ACL sesuai kebijakan | Atur VLAN 6 port, trunk uplink, routing, ACL; jalankan 8 tes | `vlan`, `trunk`, `route`, `acl`, `all`* | `set_vlan`, `set_mode`, `set_routing`, `set_acl`, `run_tests{pass}` |
| 4 | Troubleshooting bottom-up; membaca ping/ipconfig; membedakan masalah L1/L2/L3/DNS | 4 tiket: alat diagnosa → penyebab → perbaikan | `solve`, `lowerr`*, `fast`* | `diag_tool{tool,tone}`, `error{cause:/fix:}`, `ticket_solved{steps,errors}` |

\* = objektif **bonus** (bukan syarat kelulusan kontrak).

## 4. Penilaian

- Skor = Σ objektif (wajib 200, bonus 120) + kuis (40/benar) + efisiensi anggaran (Bab 1: 0,3 × sisa $) − kesalahan (15) − petunjuk (40).
- **Bintang:** ★1 semua syarat wajib; ★2 + semua bonus; ★3 + kesalahan ≤ 2 dan tanpa petunjuk.
- Kuis cepat (2 soal/bab, pilihan ganda + penjelasan) dipakai sebagai *formative check*; hasilnya tercatat di log (`quiz`).

## 5. Batasan model simulasi (penting untuk validitas)

Simulasi sengaja **disederhanakan** (bukan simulator paket seperti Packet Tracer):

1. **Bandwidth** dihitung pada *segmen akses*: switch = 100 Mbps/port, hub = 100 Mbps dibagi jumlah perangkat pada collision domain. *Bottleneck uplink* tidak dimodelkan.
2. **Kabel**: aturan klasik (beda jenis → straight; sejenis → crossover). Perangkat modern punya *Auto-MDIX*; catatan ini ditampilkan sebagai catatan belajar.
3. **Routing/NAT ke ISP** diabstraksi: PC dianggap online bila ada jalur valid PC → hub/switch → router → modem ISP. DHCP, NAT, dan routing dinamis tidak disimulasikan.
4. **VLAN/ACL**: model Layer-2/Layer-3 sederhana (satu switch, router-on-a-stick, satu aturan ACL berbasis VLAN).
5. **Tiket Bab 4** adalah skenario tetap (4 jenis gangguan); keluaran `ping`/`ipconfig` dihasilkan dari model, bukan dari protokol sungguhan.

Karena itu, klaim transfer ke perangkat nyata perlu dibuktikan lewat tes transfer (lihat §7), bukan diasumsikan.

## 6. Skema log telemetri (`Ekspor Log` → JSON)

```jsonc
{ "game": "Rack & Route", "version": "1.0.0", "session": "ab12cd34", "progress": { /* bintang & skor per bab */ },
  "events": [ { "t": 18342 /* ms sejak buka */, "s": "Game", "ch": 3, "type": "set_vlan", "data": { "port": 2, "pc": "Tamu-1", "vlan": 30 } } ] }
```
Jenis event: `scene_init, go, chapter_init, chapter_play, place, remove, remove_cable, cable, prefix, set_vlan, set_mode, set_routing, set_acl, reset_cfg, run_tests,
ticket_open, diag_tool, ticket_solved, hint, error, quiz, finish_request, result, restart, quit`.
Contoh metrik proses: jumlah percobaan hingga objektif terpenuhi, urutan alat diagnosa (kesesuaian dengan bottom-up), waktu per bab, pola kesalahan (mis. `error{cable_type}`).

## 7. Saran desain penelitian (R&D)

- **Model pengembangan:** ADDIE / 4D / Borg & Gall untuk produk; GDLC untuk sisi pengembangan game; kerangka MDA untuk menjelaskan mekanik–dinamika–estetika.
- **Validasi:** ahli materi (kesesuaian konsep, akurasi penyederhanaan §5), ahli media (UI/UX, keterbacaan), uji coba terbatas → lapangan.
- **Efektivitas:** *pretest–posttest* (soal setara C1–C5 + **tugas desain berbasis rubrik** untuk C5–C6, bukan hanya pilihan ganda), N-Gain; sertakan kelompok kontrol / *delayed posttest* untuk menyaring *novelty effect*.
- **Kualitas game edukasi:** MEEGA+; **kebergunaan:** SUS; **beban kognitif:** skala *mental effort* (mis. Paas).
- **Transfer:** tugas praktik di Packet Tracer/Mikrotik (mis. rancang VLAN & ACL untuk skenario baru) dinilai dengan rubrik.
- **Celah penelitian (hipotesis, perlu diverifikasi lewat *systematic literature review*):** media jarkom yang mengintegrasikan tugas berbasis skenario + umpan balik adaptif + log proses
  tampak lebih jarang dibanding media kuis/gamifikasi. Verifikasi di Scopus/Google Scholar/SINTA sebelum dijadikan argumen proposal.

## 8. Pengembangan lanjutan

Bab tambahan (routing statis/OSPF, QoS, keamanan lanjutan), mode adaptif (kesulitan menyesuaikan pola kesalahan), dasbor guru dari log JSON, mode kolaboratif, dan versi VR untuk layer fisik (rack & kabel).
