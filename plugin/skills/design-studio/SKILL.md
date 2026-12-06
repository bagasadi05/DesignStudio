---
name: design-studio
description: >-
  Buat, edit, dan ekspor desain grafis kelas agensi/profesional (flyer, poster,
  pengumuman sekolah, sertifikat, medali, feed/story Instagram) menggunakan kanvas
  Design Studio di Side Pane Antigravity (otak 100% Antigravity, auto background
  removal, tekstur & pencahayaan profesional, Brand Kit, dan Visual QA 6 poin).
---

# Antigravity Design Studio — SOP Senior Art Director

Gunakan skill ini setiap kali user meminta membuat, memvariasikan, atau mengedit flyer, poster, sertifikat, medali, atau konten visual di **Design Studio** (MCP server `design-studio_studio`).

Tujuan utama: **hasil desain harus terlihat seperti karya desainer grafis senior (memiliki kedalaman, pencahayaan, tekstur, dan hierarki kuat) — BUKAN seperti halaman web kaku atau gambar stiker tempelan AI.**

---

## Tahap 0: Brief Wajib Sebelum Desain Baru (P0)
Jika user meminta flyer baru TANPA menyebutkan template/gaya secara jelas, **JANGAN langsung menebak gaya**. Tanyakan dulu 3 hal singkat (maks 1 giliran):
1. **Jenis / Template**: pilih salah satu dari 5 template resmi sekolah (`jadwal-asesmen`, `pengumuman-ujian-motivasi`, `congrats-prestasi`, `hari-besar-bingkai-emas`, `agenda-lomba-hijau-putih`) atau gaya custom/Pinterest Hybrid.
2. **Tema Warna**: **Biru Sekolah** (ASAS/Prestasi) atau **Hijau Islami** (MI Al-Irsyad) atau warna khusus.
3. **Isi Wajib**: tanggal, jam/mapel/daftar lomba, nama siswa, atau foto/ilustrasi yang ingin dimasukkan.

---

## Tahap 1: Brand Kit, Rules Wajib User & Art Direction Brief (WAJIB sebelum ngoding)
1. **Cek Brand Kit & Template Dulu**:
   - Panggil `get_brand_kit` terlebih dahulu.
   - Jika cocok dengan salah satu 5 template sekolah, **UTAMAKAN `create_from_template`** lalu sesuaikan isinya lewat `patch_artboard` (jauh lebih cepat, konsisten, dan 100% sesuai gaya sekolah!).
   - Gunakan `get_school_components` bila perlu menyisipkan `logo-pill`, `signature-footer-green/blue`, `motto-ribbon`, `date-badge`, `schedule-row`, `quote-bubble`, atau `highlight-pill`.
2. **RULES WAJIB USER (NON-NEGOTIABLE untuk flyer sekolah)**:
   - **Rule 1 — Logo Besar & Jelas**: Logo sekolah (Al-Irsyad) dan Adiwiyata **WAJIB berukuran besar** (`height: 68px–84px` pada kanvas lebar 1080px) di posisi atas tengah/dominan agar mudah terlihat di layar HP. Pada latar gelap/berwarna, bungkus dalam pil putih bersih (`border-radius: 18px; padding: 10px 26px;`).
   - **Rule 2 — Signature Footer Bar Ber-Shape**: Website & media sosial di bagian paling bawah **WAJIB punya shape/background solid sendiri** — JANGAN PERNAH teks polos menimpa background! Gunakan gaya kapsul penuh (`border-radius: 999px`) warna solid sesuai tema (hijau tua / biru tua) + **border putih tebal `2.5–3px solid #ffffff`**, berisi: ikon globe + `mialirsyadkotamadiun.sch.id` `|` `@mialirsyad_madiun` + ikon putih **Instagram, YouTube, TikTok**. Letakkan motto `MENJULANG TINGGI, MENGUKIR PRESTASI` di atasnya (bisa pakai pita kuning cerah `#facc15` atau kontras tegas).
   - **Rule 3 — DNA Gaya Portfolio Sekolah**: Energik, kontras tinggi, mudah dibaca wali murid di HP, memadukan **Display ExtraBold (`Poppins`/`Montserrat`) + aksen Script elegan** (mis. `Dancing Script` / `Great Vibes` untuk kata pembuka seperti *"Selamat"*, *"Mengucapkan"*, *"Asesmen"*), pita/highlight kuning cerah untuk info penting, dan *depth* foreground–background (elemen blur depan / foto samar belakang / objek 3D).
   - **Rule 4 — Standar Busana Karakter Islami (WAJIB untuk semua prompt `image-generator`)**: Setiap kali membuat ilustrasi karakter orang/siswa/guru: **perempuan WAJIB berhijab rapi & berlengan panjang**, dan **laki-laki WAJIB memakai baju/seragam berlengan panjang** (long sleeves, bukan lengan pendek) + sopan/rapi (mis. berpeci untuk siswa putra). Verifikasi ulang saat Visual QA!
   - **Rule 5 — Anti-Web-UI & Rasa Buatan Manusia (WAJIB)**:
     - **Dilarang pola kartu SaaS & larangan miring acak**: JANGAN menumpuk 3–4 kotak `border-radius` simetris dengan ikon UI kecil di pojok kartu dan baris tabel `Waktu | 06.50`. Gunakan **shape poster organik**: pita bernotch (*swallowtail/folded ribbon*) menumpuk tepi panel, *brush-stroke SVG* di belakang teks, papan jadwal tunggal hangat, dan **balon bicara berekor** yang menunjuk langsung ke karakter. **PENTING**: seluruh elemen data/jadwal (tanggal, label kelas, jam, seragam) WAJIB **lurus (`0deg`) & rata sumbu vertikal** agar rapi dan terbaca — efek miring (`rotate`) HANYA boleh dipakai secukupnya pada elemen ekspresif (mis. huruf judul warna-warni), bukan dimiringkan acak di semua kotak!
     - **Rotasi Font Berkarakter (JANGAN `Poppins` terus!)**:
       - *Fun / Anak MI / Festival*: `Lilita One` / `Baloo 2` / `Chewy` + `Caveat` / `Patrick Hand` (spidol tangan) + `Nunito`
       - *Sporty / Lomba / Prestasi*: `Barlow Condensed` / `Anton` / `Oswald` + `Montserrat`
       - *Elegan / Islami / Hari Besar*: `Fraunces` / `Cormorant Garamond` + `Great Vibes` + `DM Sans`
       - *Ceria / Market Day / Pentas Seni*: `Righteous` / `Shrikhand` + `Quicksand`
     - **Bahasa Manusiawi (Suara Guru Asli)**: tulis singkat, hangat, luwes khas guru MI (*"Semangat ya Sholih-Sholihah!"*, *"Datang tepat waktu jam 06.50 ya!"*). JANGAN mengarang kalimat klise AI (*"Siap Jadi Bintang..."*, *"tunjukkan kreativitas, sportivitas, dan semangat terbaikmu"*) dan jangan menambah kata yang tidak ada di jadwal asli.
3. **Tarik Resep Visual**: Panggil `get_design_kit` untuk mengambil teknik *film grain*, pola geometris bermasker (*radial fade*), *ambient spotlight*, *contour drop-shadow*, dan *font pairing*.
3. **Tetapkan Art Direction (aturan anti-kaku)**:
   - **Aturan Warna 60–30–10**: 60% warna dominan latar (kaya kedalaman/gradasi + grain), 30% warna pendukung/kartu, 10% aksen kontras tinggi (mis. emas metalik atau mint cerah) untuk *focal point*.
   - **Ruang Bernapas (*Whitespace*) ≥ 25%**: jangan penuhi setiap piksel dengan teks atau kotak. Margin tepi minimal 56–72px pada kanvas lebar 1080px.
   - **Kedalaman Layer (Z-Depth Overlap — anti kotak Bootstrap)**: susun struktur utama dengan Flexbox agar rapi & aman, TETAPI ciptakan kedalaman poster nyata:
     - Latar (`z-index: 0`): gradasi berlapis + pola geometris dengan `mask-image` radial fade + *ambient spotlight* di belakang judul/ilustrasi.
     - Konten utama (`z-index: 1`): kartu berdimensi (*specular top border* / shadow lembut), komposisi asimetris bila cocok.
     - Elemen *breakout* (`z-index: 3–4`): ilustrasi utama atau badge boleh sedikit menembus tepi kartu/kotak (`margin-top: -32px` atau `transform: translate(...)`) agar terasa menyatu, bukan terkurung kotak kaku.
     - Tekstur atas (`z-index: 5`): *subtle film/paper grain* (`opacity: 0.05; mix-blend-mode: overlay; pointer-events: none;`).
   - **Tipografi Berkarakter**: gunakan **2 font kontras** (mis. `Playfair Display` + `Plus Jakarta Sans`, atau `Poppins ExtraBold` + `Inter`, plus `Amiri` dengan `dir="rtl"` untuk Arab). Gunakan `text-wrap: balance` pada judul. Semua teks **WAJIB HTML**, bukan teks di dalam gambar AI.

---

## Tahap 2: Aset Visual Transparan (Anti Kotak Tempelan!)
- **Ikon, badge, medali, ornamen sudut**: tulis **inline SVG** tajam dengan gradasi halus.
- **Ilustrasi kompleks / objek 3D / foto subjek** (mis. Al-Qur'an di atas rehal, piala, maskot):
  1. Panggil subagent bawaan `image-generator` dengan instruksi WAJIB:
     `"... isolated on a pure solid flat white #FFFFFF background, centered, full object visible without cropping, no drop shadow on the floor, NO text, NO letters, NO watermark."`
  2. Panggil `import_asset` dengan **`remove_bg: true`** agar latar putihnya otomatis dihapus menjadi **PNG transparan + auto-trim** (bagian putih di dalam objek seperti halaman buku tetap aman).
  3. Di HTML, sisipkan sebagai `<img src="../assets/namafile.png">` dan beri **bayangan kontur** `filter: drop-shadow(0 20px 26px rgba(0,0,0,0.42))` (BUKAN `box-shadow`!) serta letakkan *ambient glow* lembut di belakangnya agar objek benar-benar menyatu dengan pencahayaan poster.

---

## Tahap 2B: Teknik "Pinterest Hybrid Canvas" (Untuk Flyer Estetik / Organik / Non-Kaku)
Jika user meminta gaya estetik, hangat, *Pinterest / Canva Pro*, atau menghindari kesan "CSS murni":
1. **Layer 1 — Bespoke Text-Free Background Art**: Panggil `image-generator` untuk membuat kanvas latar belakang ilustratif (*warm cream cotton paper*, sapuan *watercolor* di sudut, ornamen lentera/botanical/arsitektur halus di pinggir, **>70% ruang tengah kosong bersih**, dan **STRICTLY ZERO text/letters/logos**). Import dengan `import_asset` (tanpa `remove_bg`) lalu pasang sebagai `<img class="bg-art" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none;">`.
2. **Layer 2 — Tipografi HTML Tajam + Logo Resmi**: Susun judul, jadwal, jam, ayat Arab RTL, dan logo Brand Kit sebagai HTML di ruang bersih kanvas — pastikan jarak aman dari ornamen sudut/lentera (cek saat `render_preview`!).
3. **Layer 3 — Foreground Cutout**: Tambahkan ilustrasi objek 3D transparan (`remove_bg: true`) dengan `filter: drop-shadow(...)` lembut yang selaras dengan pencahayaan latar.

---

## Tahap 3: Mode Khusus
- **Mode 3 Variasi Arah Desain**: Jika user meminta "opsi", "variasi", atau proyek flyer penting baru tanpa referensi gaya spesifik, tawarkan atau langsung buat **2–3 artboard berdampingan** di proyek yang sama dengan arah visual berbeda:
  1. *Elegan Klasik / Islami* (serif/emas metalik, ornamen *radial mask*, gradasi dalam)
  2. *Modern Editorial* (tipografi bold besar, grid asimetris, *glass card*, *whitespace* lega)
  3. *Ilustratif Dinamis* (ilustrasi *hero* dominan dengan Z-overlap & badge mengambang)
- **Reference Style Transfer**: Jika user mengunggah gambar referensi flyer bagus, analisis dulu DNA visualnya (palet warna, rasio ukuran judul vs isi, struktur komposisi, gaya dekorasi, pencahayaan) lalu terapkan ke konten baru — jangan menyalin mentah teks/logo referensi.

---

## Tahap 4: Aturan Teknis HTML, Zona Tetap, Kunci (`data-locked`) & Versioning
- **Kanvas Zona Tetap (`1080×1350`)**: Gunakan struktur zona tetap (CSS Grid / koordinat jelas: Header `y:0–136`, Hero `136–400`, Konten `400–1170`, Footer `1170–1350`) agar header & footer tidak pernah tergeser/terpotong. Acuan token lengkap ada di `projects/_brand-kits/design-tokens.json` & `DESIGN_SYSTEM.md`.
- **Kunci Elemen Tetap (`data-locked="true"`)**: Pasang `data-locked="true"` pada Logo Pill, Motto Ribbon, dan Signature Footer Bar. `patch_artboard` otomatis menolak perubahan pada elemen terkunci (kecuali `allow_locked: true` atas permintaan eksplisit user) sehingga website, handle, dan slogan tidak pernah berubah sendiri.
- **Versioning Wajib**: Untuk revisi besar / ganti konsep, **JANGAN menimpa artboard lama** (`overwrite: false` secara default pada `create_artboard`, atau panggil `duplicate_artboard` dulu) agar user selalu bisa membandingkan `v1`, `v2`, `v3` di Artboard Tabs!
- **Edit Parsial Wajib**: Untuk ubah teks/warna/jarak kecil, **WAJIB panggil `view_file` lalu `patch_artboard`** (`str_replace`) agar editan manual user tidak hilang.
- Set `html, body` persis ukuran artboard (`width: <W>px; height: <H>px; margin: 0; overflow: hidden;`).
- Wajib pasang atribut `data-node-id` unik dan deskriptif pada setiap container, judul, subjudul, kartu, badge, dan ilustrasi.
- Definisikan warna tema di `:root` lalu daftarkan variabel penting lewat `set_tweaks`.

---

## Tahap 5: Automated Brand Rule Checker + Rubrik Visual QA 6 Poin (WAJIB)
Panggil `render_preview`, lalu periksa **DUA hal** sebelum melapor selesai:
1. **Automated `metrics.brandChecks`**:
   - Pastikan `brandChecks.passed === true`! Jika ada pelanggaran `LOGO_SIZE` (logo < 68px) atau `FOOTER_SHAPE` (footer polos tanpa kapsul solid), **WAJIB perbaiki dulu** sebelum selesai.
   - Pastikan `hasDocumentOverflow === false` dan `overflowIssues.length === 0`.
2. **Audit Visual Gambar PNG (6 Poin)**:
1. **Anti-Tempelan**: Apakah ada gambar yang masih menyisakan kotak/pinggiran putih kasar? (Jika ya, naikkan `tolerance` di `remove_background` atau perbaiki blending/drop-shadow).
2. **Kedalaman & Komposisi**: Apakah terasa seperti poster desainer dengan *depth*, pencahayaan, dan tekstur — atau masih datar seperti halaman web?
3. **Hierarki 2 Detik**: Apakah judul utama, tanggal/info inti, dan *call-to-action* langsung terbaca jelas dalam sekali lirik?
4. **Ruang Bernapas (*Whitespace*)**: Apakah margin tepi & jarak antar-elemen lega dan seimbang (tidak mepet tepi)?
5. **Tipografi & Ejaan**: Apakah *font pairing* kontras, pemenggalan baris seimbang, dan ejaan Bahasa Indonesia/Arab 100% tepat?
6. **Zero Overflow**: Pastikan `hasDocumentOverflow === false` dan tidak ada teks terpotong.

Jika ada poin yang kurang, perbaiki dengan `patch_artboard` lalu panggil `render_preview` lagi (maks 2 iterasi). Setelah lulus, laporkan ringkas ke user (dan jalankan `export_artboard` bila user minta file PNG/PDF).
