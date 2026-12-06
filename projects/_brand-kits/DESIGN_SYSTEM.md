# Design System & Panduan Produksi Flyer — MIS Al-Irsyad Kota Madiun

Dokumen ini adalah spesifikasi tetap (machine-readable) untuk membuat flyer sekolah di **Antigravity Design Studio** (atau ditempel sebagai instruksi tetap di model AI lain).

## 1. Pemisahan Tugas (Hybrid Architecture)
- **Kode (HTML/CSS/SVG)**: seluruh teks, angka jadwal, logo resmi, kartu informasi, dan footer bar.
- **Generator Gambar (`image-generator`)**: HANYA untuk latar atmosferik (watercolor, bokeh, lentera, piala blur) dan ilustrasi objek tanpa teks (`STRICTLY ZERO text, letters, logos`).

## 2. Kanvas Tetap & Zona Koordinat (`1080 × 1350 px`)
Gunakan **CSS Grid dengan baris tetap** (`grid-template-rows`) atau zona terukur agar header & footer tidak pernah tergeser/terpotong:
- **Zona 1 — Header (`y: 0–136px`, `data-locked="true"`)**: Logo Adiwiyata + Al-Irsyad minimal tinggi **72–76px** di dalam pil putih bersih.
- **Zona 2 — Hero (`y: 136–400px`)**: Kicker/Script + Judul Utama (`≥ 72–110px` ExtraBold) + Subjudul + Tanggal.
- **Zona 3 — Konten Utama (`y: 400–1170px`)**: Jadwal, kartu prestasi, atau foto kegiatan + kutipan/motivasi.
- **Zona 4 — Footer (`y: 1170–1350px`, `data-locked="true"`)**: Pita Motto kuning `#facc15` + Signature Footer Bar kapsul solid + border putih tebal `3px`.

## 3. Data Tetap & Aturan Wajib (DILARANG BERUBAH — `data-locked="true"`)
- **Nama Sekolah**: `MIS AL-IRSYAD KOTA MADIUN`
- **Website**: `mialirsyadkotamadiun.sch.id`
- **Media Sosial**: `@mialirsyad_madiun` (ikon Instagram, YouTube, TikTok)
- **Motto**: `MENJULANG TINGGI, MENGUKIR PRESTASI`
- **Standar Busana Karakter**: Setiap ilustrasi orang/siswa/guru — **perempuan WAJIB berhijab & berlengan panjang**, **laki-laki WAJIB berlengan panjang** (tidak pernah lengan pendek).
- **Token Lengkap**: [design-tokens.json](file:///C:/Users/yuiop/Projects/gemini-design-studio/projects/_brand-kits/design-tokens.json)

## 4. 5 Template Resmi (Siap Pakai via `create_from_template`)
1. `jadwal-asesmen` — Papan gantung biru/hijau + kotak tanggal kuning (`ref-03`)
2. `pengumuman-ujian-motivasi` — Pengumuman ASAS + balon kutipan + catatan penting (`ref-01`)
3. `congrats-prestasi` — Ucapan juara 5 lapis `"Congrats"` + latar piala blur (`ref-02`)
4. `hari-besar-bingkai-emas` — Ucapan hari besar + galeri bingkai foto emas (`ref-04`)
5. `agenda-lomba-hijau-putih` — Daftar lomba per jenjang bersih hijau-putih (`ref-05`)

## 5. Checklist Audit Wajib (Putaran Render → Lihat → Perbaiki)
Setiap flyer WAJIB lewat `render_preview` sebelum dianggap selesai:
- [ ] `hasDocumentOverflow === false` dan `overflowIssues.length === 0`
- [ ] `brandChecks.passed === true` (logo ≥ 68px, footer bar solid, website & handle persis benar)
- [ ] Tidak ada elemen teks yang tumpang tindih dengan ornamen latar atau elemen lain
- [ ] Semua blok `data-locked="true"` (logo, motto, footer bar) tetap utuh
- [ ] Ukuran huruf nyaman dibaca di layar HP (WhatsApp)
