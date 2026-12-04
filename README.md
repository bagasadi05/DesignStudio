# Antigravity Design Studio

Studio desain grafis berbasis HTML/CSS (**tiruan Claude Design**) yang otaknya **100% Antigravity** (tanpa perlu `GEMINI_API_KEY` terpisah), berjalan sebagai **MCP Server + MCP App Side Pane + Designer Skill**.

## Fitur Utama
- **MCP App Side Pane Kanvas**: kanvas pan/zoom multi-artboard berdampingan dengan chat Antigravity, Artboard Tabs, Layer Tree bersih (dengan proteksi `🔒 data-locked`), Drag-to-Move di kanvas, Live Preview Properties, Tab `Assets` (upload + auto hapus background + 8 komponen sekolah siap pakai), Tab `Code`, Tab `Tweaks` (preset tema 1-klik **Biru Sekolah** & **Hijau Islami**), Comment Pins, dan **✦ Ask Antigravity**.
- **5 Template Resmi Sekolah** (`src/core/templates.ts`):
  1. `jadwal-asesmen` — Papan gantung biru/hijau + kotak tanggal kuning
  2. `pengumuman-ujian-motivasi` — Pengumuman ASAS + balon kutipan + catatan penting
  3. `congrats-prestasi` — Ucapan juara 5 lapis *"Congrats"* + latar piala blur & konfeti emas
  4. `hari-besar-bingkai-emas` — Ucapan hari besar + galeri bingkai foto emas
  5. `agenda-lomba-hijau-putih` — Daftar lomba per jenjang bersih hijau-putih
- **Playwright Visual QA + Brand Rule Checker Otomatis**: cek *zero overflow*, ukuran logo `≥ 68px`, footer bar kapsul solid, website/sosmed resmi, ukuran judul minimum, dan deteksi tumpang tindih teks.
- **Auto Background Removal (Offline)**: hapus latar solid menjadi PNG transparan + *auto-trim* via Playwright Canvas.
- **Proteksi `data-locked="true"`**: melindungi Logo Pill, Motto, dan Signature Footer Bar agar tidak berubah tidak sengaja baik oleh AI maupun di editor.
- **Versioning Otomatis**: revisi besar otomatis disimpan sebagai `v2`, `v3` berdampingan tanpa menimpa versi lama.
- **Brand Kit & Design System**: tersedia di `projects/_brand-kits/` (`design-tokens.json`, `DESIGN_SYSTEM.md`, logo transparan, latar template, dan referensi).

## Instalasi & Pemakaian di Antigravity

1. Clone repo dan install dependensi:
   ```powershell
   git clone https://github.com/bagasadi05/DesignStudio.git
   cd DesignStudio
   npm install
   npm run build
   ```

2. Salin folder `plugin/` ke direktori plugin Antigravity:
   - Windows: `C:\Users\<USER>\.gemini\config\plugins\design-studio\`
   - Sesuaikan path `dist/mcp/server.js`, `--data_dir`, dan `DESIGN_STUDIO_APP_HTML` di `mcp_config.json` sesuai lokasi folder clone kamu.

3. Buka **Design Studio** lewat tombol **`+`** di Side Pane kanan atau menu **Design Studio** di Sidebar kiri Antigravity!
