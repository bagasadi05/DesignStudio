import { renderLogoPillHtml, renderMottoRibbonHtml, renderSignatureFooterHtml } from './components.js';
import type { TweakDefinition } from './types.js';

export interface ThemePreset {
  id: string;
  name: string;
  variables: Record<string, string>;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'biru-sekolah',
    name: 'Biru Sekolah (ASAS / Prestasi)',
    variables: {
      '--theme-primary': '#1558b0',
      '--theme-dark': '#093170',
      '--theme-accent': '#facc15',
      '--footer-bg': '#0b3c82',
    },
  },
  {
    id: 'hijau-islami',
    name: 'Hijau Islami (MI Al-Irsyad)',
    variables: {
      '--theme-primary': '#0c6b47',
      '--theme-dark': '#063d28',
      '--theme-accent': '#facc15',
      '--footer-bg': '#075236',
    },
  },
];

export interface SchoolTemplate {
  id: string;
  name: string;
  refTag: string;
  description: string;
  defaultTheme: 'biru-sekolah' | 'hijau-islami';
  width: number;
  height: number;
  tweaks: TweakDefinition[];
  html: string;
}

export const SCHOOL_TEMPLATES: SchoolTemplate[] = [
  // TEMPLATE 1: Jadwal Asesmen Papan Gantung (ref-03)
  {
    id: 'jadwal-asesmen',
    name: 'Jadwal Asesmen (Papan Gantung)',
    refTag: 'ref-03',
    description: 'Papan jadwal putih digantung klip di atas latar biru/hijau dengan kotak tanggal kuning & baris mapel rapi.',
    defaultTheme: 'biru-sekolah',
    width: 1080,
    height: 1350,
    tweaks: [
      { key: '--theme-primary', label: 'Warna Utama', type: 'color', value: '#1558b0' },
      { key: '--theme-dark', label: 'Warna Latar Gelap', type: 'color', value: '#093170' },
      { key: '--theme-accent', label: 'Warna Aksen Kuning', type: 'color', value: '#facc15' },
      { key: '--footer-bg', label: 'Warna Footer Bar', type: 'color', value: '#0b3c82' },
    ],
    html: `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Jadwal Asesmen MIS Al-Irsyad</title>
  <link href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Poppins:ital,wght@0,700;0,800;1,700;1,800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --theme-primary: #1558b0;
      --theme-dark: #093170;
      --theme-accent: #facc15;
      --footer-bg: #0b3c82;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 1080px; height: 1350px; overflow: hidden; font-family: 'Plus Jakarta Sans', sans-serif; }
    .artboard {
      position: relative; width: 1080px; height: 1350px;
      background: linear-gradient(180deg, var(--theme-primary) 0%, var(--theme-dark) 100%);
      padding: 28px 66px 30px; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden;
    }
    .grid-bg {
      position: absolute; inset: 0; opacity: 0.14; pointer-events: none; z-index: 0;
      background-image: linear-gradient(rgba(255,255,255,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.28) 1px, transparent 1px);
      background-size: 90px 90px;
    }
    .hang-rope {
      position: absolute; top: 0; height: 210px; width: 6px; z-index: 1; pointer-events: none;
      background: repeating-linear-gradient(180deg, var(--theme-accent) 0 12px, transparent 12px 20px);
    }
    .hang-rope.left { left: 195px; }
    .hang-rope.right { right: 195px; }
    .side-dot {
      position: absolute; width: 32px; height: 32px; border-radius: 50%;
      background: var(--theme-accent); border: 4px solid var(--theme-dark);
      box-shadow: 0 6px 16px rgba(0,0,0,0.24); z-index: 1; pointer-events: none;
    }
    .side-dot.d1 { left: 18px; top: 240px; }
    .side-dot.d2 { right: 18px; top: 310px; }
    .side-dot.d3 { left: 18px; top: 820px; }
    .content { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; justify-content: space-between; height: 100%; }
    .board {
      position: relative; width: 100%; background: #ffffff; border-radius: 34px;
      padding: 40px 44px 36px; box-shadow: 0 26px 58px rgba(0,0,0,0.34);
      display: flex; flex-direction: column; gap: 20px; margin-top: 10px;
    }
    .clip {
      position: absolute; top: -24px; width: 68px; height: 38px; background: #1e293b;
      border-radius: 12px 12px 6px 6px; border-top: 7px solid var(--theme-accent);
      box-shadow: 0 6px 14px rgba(0,0,0,0.25);
    }
    .clip.left { left: 98px; }
    .clip.right { right: 98px; }
    .megaphone-3d {
      position: absolute; right: -34px; bottom: -26px; width: 250px; height: auto;
      z-index: 5; pointer-events: none;
      filter: drop-shadow(0 18px 24px rgba(9, 49, 112, 0.42));
    }
    .board-title-row { display: flex; align-items: baseline; justify-content: center; gap: 14px; }
    .title-bold { font-family: 'Poppins', sans-serif; font-size: 74px; font-weight: 800; color: var(--theme-dark); line-height: 1; margin: 0; letter-spacing: 0.02em; }
    .title-script { font-family: 'Great Vibes', cursive; font-size: 86px; color: var(--theme-primary); line-height: 0.9; margin: 0; }
    .sub-ribbon { align-self: center; background: var(--theme-accent); color: var(--theme-dark); padding: 8px 30px; border-radius: 8px; font-family: 'Poppins', sans-serif; font-size: 26px; font-weight: 800; }
    .school-sub { text-align: center; font-size: 21px; font-weight: 700; color: #1e3a5f; margin-top: -10px; }
    .sched-list { display: flex; flex-direction: column; gap: 18px; }
    .sched-item { display: flex; align-items: stretch; gap: 18px; }
    .date-box {
      width: 142px; background: var(--theme-accent); color: var(--theme-dark); border-radius: 18px;
      padding: 10px; display: flex; flex-direction: column; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .date-day { background: var(--theme-dark); color: #fff; font-size: 14px; font-weight: 800; padding: 2px 12px; border-radius: 6px; letter-spacing: 0.08em; }
    .date-num { font-family: 'Poppins', sans-serif; font-size: 46px; font-weight: 800; line-height: 1.05; }
    .date-mon { font-size: 15px; font-weight: 800; }
    .subj-card { flex: 1; border: 2px solid rgba(13,71,161,0.18); border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; }
    .subj-head { background: linear-gradient(90deg, var(--theme-dark), var(--theme-primary)); color: #fff; padding: 12px 22px; font-family: 'Poppins', sans-serif; font-size: 28px; font-weight: 800; font-style: italic; }
    .subj-body { display: flex; justify-content: space-between; align-items: center; padding: 14px 22px; font-size: 22px; font-weight: 700; color: #0f294d; }
    .quote-line { font-size: 20px; font-weight: 700; font-style: italic; color: var(--theme-dark); line-height: 1.38; margin: 2px 0 0; max-width: 78%; }
    .note-box { background: var(--theme-accent); color: var(--theme-dark); border-radius: 18px; padding: 18px 24px; max-width: 78%; }
    .note-title { font-family: 'Poppins', sans-serif; font-size: 22px; font-weight: 800; margin: 0 0 4px; }
    .note-text { font-size: 18px; font-weight: 600; margin: 0; line-height: 1.35; }
    .footer-wrap { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 12px; }
  </style>
</head>
<body>
  <div class="artboard" data-node-id="root">
    <div class="grid-bg" aria-hidden="true"></div>
    <div class="hang-rope left" aria-hidden="true"></div>
    <div class="hang-rope right" aria-hidden="true"></div>
    <div class="side-dot d1" aria-hidden="true"></div>
    <div class="side-dot d2" aria-hidden="true"></div>
    <div class="side-dot d3" aria-hidden="true"></div>
    <div class="content" data-node-id="main-column">
      ${renderLogoPillHtml('brand-logos')}
      <div class="board" data-node-id="main-board">
        <div class="clip left" aria-hidden="true"></div>
        <div class="clip right" aria-hidden="true"></div>
        <img class="megaphone-3d" data-node-id="megaphone-3d" src="../assets/el-megaphone-3d.png" alt="Megafon" />
        <div class="board-title-row" data-node-id="hero-title-row">
          <h1 class="title-bold" data-node-id="title-bold">JADWAL</h1>
          <span class="title-script" data-node-id="title-script">Asesmen</span>
        </div>
        <div class="sub-ribbon" data-node-id="sub-ribbon">SUMATIF AKHIR SEMESTER (ASAS)</div>
        <div class="school-sub" data-node-id="school-sub">MIS Al Irsyad Kota Madiun · Tahun Ajaran 2026/2027</div>

        <div class="sched-list" data-node-id="schedule-list">
          <div class="sched-item" data-node-id="item-1">
            <div class="date-box"><span class="date-day">JUMAT</span><span class="date-num">27</span><span class="date-mon">NOV 2026</span></div>
            <div class="subj-card">
              <div class="subj-head" data-node-id="subj-1">Matematika</div>
              <div class="subj-body"><span>Kelas 1–2</span><span>07.30–09.30</span></div>
            </div>
          </div>
          <div class="sched-item" data-node-id="item-2">
            <div class="date-box"><span class="date-day">JUMAT</span><span class="date-num">27</span><span class="date-mon">NOV 2026</span></div>
            <div class="subj-card">
              <div class="subj-head" data-node-id="subj-2">SKI</div>
              <div class="subj-body"><span>Kelas 3–6</span><span>07.30–09.00</span></div>
            </div>
          </div>
          <div class="sched-item" data-node-id="item-3">
            <div class="date-box"><span class="date-day">JUMAT</span><span class="date-num">27</span><span class="date-mon">NOV 2026</span></div>
            <div class="subj-card">
              <div class="subj-head" data-node-id="subj-3">Bahasa Jawa</div>
              <div class="subj-body"><span>Kelas 3–6</span><span>09.15–10.45</span></div>
            </div>
          </div>
        </div>

        <p class="quote-line" data-node-id="quote-line">“Allah menyukai hamba-Nya yang tekun dan tidak mudah putus asa.”</p>
        <div class="note-box" data-node-id="encouragement-box">
          <div class="note-title">Sudah setengah jalan nih!</div>
          <p class="note-text">Tetap semangat, jangan sampai kendor ya Sholih/Sholihah!</p>
        </div>
      </div>

      <footer class="footer-wrap" data-node-id="footer">
        ${renderMottoRibbonHtml('motto')}
        ${renderSignatureFooterHtml('var(--footer-bg)', 'social-footer-bar')}
      </footer>
    </div>
  </div>
</body>
</html>`,
  },

  // TEMPLATE 2: Pengumuman + Motivasi & Catatan Penting (ref-01)
  {
    id: 'pengumuman-ujian-motivasi',
    name: 'Pengumuman Ujian + Motivasi',
    refTag: 'ref-01',
    description: 'Latar biru/hijau cerah energik, header pita kuning, balon kutipan dashed, jadwal kanan & catatan penting.',
    defaultTheme: 'biru-sekolah',
    width: 1080,
    height: 1350,
    tweaks: [
      { key: '--theme-primary', label: 'Warna Utama', type: 'color', value: '#1565c0' },
      { key: '--theme-dark', label: 'Warna Gelap', type: 'color', value: '#0a337a' },
      { key: '--theme-accent', label: 'Warna Kuning Aksen', type: 'color', value: '#facc15' },
      { key: '--footer-bg', label: 'Warna Footer Bar', type: 'color', value: '#0b3c82' },
    ],
    html: `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Pengumuman Ujian + Motivasi</title>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&family=Poppins:wght@700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --theme-primary: #1565c0;
      --theme-dark: #0a337a;
      --theme-accent: #facc15;
      --footer-bg: #0b3c82;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 1080px; height: 1350px; overflow: hidden; font-family: 'Plus Jakarta Sans', sans-serif; }
    .artboard {
      position: relative; width: 1080px; height: 1350px;
      background: radial-gradient(circle at 80% 15%, rgba(56,189,248,0.45) 0%, transparent 45%), linear-gradient(170deg, var(--theme-primary) 0%, var(--theme-dark) 100%);
      padding: 32px 62px 30px; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden;
    }
    .content { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; justify-content: space-between; height: 100%; }
    .hero { position: relative; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; width: 100%; }
    .hero-mega {
      position: absolute; left: 10px; top: -18px; width: 142px; height: auto;
      transform: scaleX(-1) rotate(-8deg); z-index: 4;
      filter: drop-shadow(0 12px 18px rgba(0,0,0,0.28));
    }
    .ribbon-top { background: var(--theme-accent); color: var(--theme-dark); padding: 8px 34px; border-radius: 14px; font-family: 'Poppins', sans-serif; font-size: 30px; font-weight: 800; box-shadow: 0 8px 20px rgba(0,0,0,0.2); }
    .hero-title {
      margin: 0; font-family: 'Poppins', sans-serif; font-size: 56px; font-weight: 800; color: #ffffff;
      -webkit-text-stroke: 2.5px var(--theme-dark); paint-order: stroke fill;
      text-shadow: 0 6px 0 var(--theme-dark), 0 12px 24px rgba(0,0,0,0.32); line-height: 1.14;
    }
    .year-pill { background: #ffffff; color: var(--theme-dark); padding: 8px 34px; border-radius: 999px; font-family: 'Poppins', sans-serif; font-size: 26px; font-weight: 800; box-shadow: 0 6px 16px rgba(0,0,0,0.16); }
    .motiv-wrap { display: flex; flex-direction: column; align-items: center; gap: 8px; width: 88%; }
    .motiv-label { background: var(--theme-accent); color: var(--theme-dark); padding: 6px 26px; border-radius: 10px; font-family: 'Poppins', sans-serif; font-size: 22px; font-weight: 800; }
    .quote-bubble { background: #ffffff; border: 3px dashed var(--theme-primary); border-radius: 26px; padding: 16px 32px; text-align: center; color: var(--theme-dark); font-size: 21px; font-weight: 700; line-height: 1.38; width: 100%; box-shadow: 0 10px 22px rgba(0,0,0,0.16); }
    .body-row { display: flex; flex-direction: row; gap: 26px; width: 100%; align-items: stretch; }
    .left-callout {
      flex: 0.88; display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 12px;
      padding: 12px 4px 0;
    }
    .speech-bubble {
      position: relative; background: #ffffff; border: 4px solid var(--theme-primary); border-radius: 28px;
      padding: 22px 24px; color: var(--theme-dark); font-family: 'Poppins', sans-serif; font-size: 25px; font-weight: 800;
      text-align: center; line-height: 1.3; box-shadow: 0 14px 28px rgba(0,0,0,0.22);
    }
    .study-3d {
      width: 340px; height: auto; display: block; margin-top: 4px;
      filter: drop-shadow(0 20px 26px rgba(5, 22, 58, 0.45));
    }
    .right-col { flex: 1.15; display: flex; flex-direction: column; gap: 18px; }
    .sched-card { background: #ffffff; border: 4px solid var(--theme-primary); border-radius: 28px; padding: 22px 26px; display: flex; flex-direction: column; gap: 12px; color: var(--theme-dark); box-shadow: 0 16px 34px rgba(0,0,0,0.22); }
    .sched-head { background: var(--theme-accent); color: var(--theme-dark); padding: 10px 20px; border-radius: 16px; font-family: 'Poppins', sans-serif; font-size: 22px; font-weight: 800; text-align: center; }
    .sched-line { font-size: 23px; font-weight: 800; display: flex; align-items: center; gap: 12px; }
    .num-dot { width: 32px; height: 32px; border-radius: 50%; background: var(--theme-dark); color: #fff; display: inline-flex; align-items: center; justify-content: center; font-size: 17px; }
    .time-pill { background: var(--theme-accent); color: var(--theme-dark); padding: 6px 18px; border-radius: 999px; font-size: 19px; font-weight: 800; align-self: flex-start; }
    .notes-card { background: #ffffff; border: 3px solid var(--theme-primary); border-radius: 24px; padding: 16px 24px; color: var(--theme-dark); display: flex; flex-direction: column; gap: 6px; }
    .notes-head { background: var(--theme-accent); color: var(--theme-dark); padding: 5px 18px; border-radius: 999px; font-weight: 800; font-size: 18px; align-self: flex-start; margin-bottom: 4px; }
    .note-item { font-size: 18px; font-weight: 700; }
    .footer-wrap { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 12px; }
  </style>
</head>
<body>
  <div class="artboard" data-node-id="root">
    <div class="content" data-node-id="main-column">
      ${renderLogoPillHtml('brand-logos')}
      <section class="hero" data-node-id="hero-column">
        <img class="hero-mega" data-node-id="hero-megaphone" src="../assets/el-megaphone-3d.png" alt="Megafon" />
        <div class="ribbon-top" data-node-id="eyebrow">SELAMAT MELAKSANAKAN</div>
        <h1 class="hero-title" data-node-id="main-title">ASESMEN AKHIR SEMESTER (ASAS)</h1>
        <div class="year-pill" data-node-id="year-pill">Tahun Ajaran 2026/2027</div>
      </section>

      <section class="motiv-wrap" data-node-id="motiv-section">
        <div class="motiv-label">Semangat untuk Ananda hari ini</div>
        <div class="quote-bubble" data-node-id="quote-bubble">“Allah tidak membebani seseorang melainkan sesuai dengan kesanggupannya.”<br/>(QS. Al-Baqarah : 286)</div>
      </section>

      <section class="body-row" data-node-id="body-row">
        <div class="left-callout" data-node-id="hero-visual-slot">
          <div class="speech-bubble" data-node-id="speech-bubble">Ananda pasti bisa, kerjakan dengan tenang dan teliti ya!</div>
          <img class="study-3d" data-node-id="study-props-3d" src="../assets/el-study-books-3d.png" alt="Buku dan Toga 3D" />
        </div>
        <div class="right-col" data-node-id="right-column">
          <div class="sched-card" data-node-id="schedule-card">
            <div class="sched-head" data-node-id="sched-date">ASAS · SENIN, 23 Nov 2026</div>
            <div class="sched-line"><span class="num-dot">1</span><span>Al-Qur'an Hadist</span></div>
            <div class="sched-line"><span class="num-dot">2</span><span>Informatika</span></div>
            <div class="time-pill">Kls 1–2 : Pukul 07.30 – 10.15</div>
            <div class="sched-line"><span class="num-dot">1</span><span>Seni Budaya</span></div>
            <div class="sched-line"><span class="num-dot">2</span><span>Bahasa Inggris</span></div>
            <div class="time-pill">Kls 3–6 : Pukul 07.30 – 10.45</div>
          </div>
          <div class="notes-card" data-node-id="notes-card">
            <div class="notes-head">Catatan Penting!</div>
            <div class="note-item">1. Ananda masuk pukul 06.50</div>
            <div class="note-item">2. Gunakan Seragam Sekolah Lengkap</div>
            <div class="note-item">3. Bawa Alat Tulis Pribadi</div>
          </div>
        </div>
      </section>

      <footer class="footer-wrap" data-node-id="footer">
        ${renderMottoRibbonHtml('motto')}
        ${renderSignatureFooterHtml('var(--footer-bg)', 'social-footer-bar')}
      </footer>
    </div>
  </div>
</body>
</html>`,
  },

  // TEMPLATE 3: Congrats Prestasi Siswa (Adopsi Penuh ref-02 / Kejurkot Karate)
  {
    id: 'congrats-prestasi',
    name: 'Congrats Prestasi Lomba (Adopsi Penuh)',
    refTag: 'ref-02',
    description: 'Adopsi penuh poster prestasi: latar biru atmosferik + piala blur & konfeti emas, tab logo menempel atas, 5 lapis "Congrats", pil nama/kelas, kartu kejuaraan terbelah, & footer bar berbingkai putih.',
    defaultTheme: 'biru-sekolah',
    width: 1080,
    height: 1350,
    tweaks: [
      { key: '--theme-primary', label: 'Warna Teks & Aksen Utama', type: 'color', value: '#165eb3' },
      { key: '--theme-dark', label: 'Warna Biru Gelap', type: 'color', value: '#0c4799' },
      { key: '--theme-accent', label: 'Warna Badge Juara', type: 'color', value: '#facc15' },
      { key: '--footer-bg', label: 'Warna Footer Bar', type: 'color', value: '#0c4799' },
    ],
    html: `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Congrats Prestasi Siswa</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,800;1,800&family=Fraunces:opsz,wght@9..144,800&family=Plus+Jakarta+Sans:wght@600;700;800&family=Poppins:wght@700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --theme-primary: #165eb3;
      --theme-dark: #0c4799;
      --theme-accent: #facc15;
      --footer-bg: #0c4799;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; width: 1080px; height: 1350px; overflow: hidden;
      font-family: 'Plus Jakarta Sans', sans-serif;
    }
    .artboard {
      position: relative; width: 1080px; height: 1350px;
      background: linear-gradient(180deg, var(--theme-primary) 0%, var(--theme-dark) 100%);
      display: flex; flex-direction: column; justify-content: space-between; overflow: hidden;
    }
    .bg-art {
      position: absolute; inset: 0; width: 1080px; height: 1350px;
      object-fit: cover; object-position: center; pointer-events: none; z-index: 0;
    }
    /* 5 cascading fading "Congrats" layers behind the student */
    .congrats-stack {
      position: absolute; top: 82px; left: 0; right: 0;
      display: flex; flex-direction: column; align-items: center;
      pointer-events: none; z-index: 1;
      font-family: 'Fraunces', Georgia, serif; font-size: 186px; font-weight: 800;
      line-height: 0.85; letter-spacing: -0.02em; color: #e8f4ff;
      text-shadow: 0 8px 28px rgba(7, 42, 102, 0.25);
    }
    .top-wrap {
      position: relative; z-index: 4; display: flex; justify-content: center; width: 100%;
    }
    .logo-tab {
      display: inline-flex; align-items: center; gap: 22px;
      background: #ffffff; padding: 10px 34px 14px;
      border-radius: 0 0 26px 26px;
      box-shadow: 0 10px 26px rgba(7, 36, 86, 0.22);
    }
    .logo-tab img {
      height: 74px; width: auto; display: block; object-fit: contain;
    }
    .logo-sep { width: 1.5px; height: 50px; background: rgba(15, 23, 42, 0.16); }

    /* Center Stage: Student Photo Slot in front of Congrats */
    .stage-main {
      position: relative; z-index: 3; flex: 1;
      display: flex; flex-direction: column; align-items: center; justify-content: flex-end;
      padding: 0 68px 22px;
    }
    .photo-stage {
      width: 470px; height: 540px; margin-bottom: -30px;
      border-radius: 34px 34px 12px 12px;
      border: 2.5px dashed rgba(255, 255, 255, 0.48);
      background: radial-gradient(circle at 50% 42%, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 72%);
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
      text-align: center; color: rgba(255, 255, 255, 0.9);
      font-size: 19px; font-weight: 700; padding: 28px;
      z-index: 3;
    }
    .name-stack {
      position: relative; z-index: 5;
      display: flex; flex-direction: column; align-items: center; gap: 0;
      margin-bottom: 18px;
    }
    .name-pill {
      background: #ffffff; color: var(--theme-primary);
      padding: 12px 44px; border-radius: 999px;
      font-family: 'Poppins', sans-serif; font-size: 38px; font-weight: 800;
      letter-spacing: 0.01em; line-height: 1.15;
      box-shadow: 0 12px 28px rgba(7, 36, 86, 0.28);
    }
    .class-pill {
      margin-top: 6px;
      background: #ffffff; color: var(--theme-primary);
      padding: 6px 38px; border-radius: 999px;
      font-family: 'Poppins', sans-serif; font-size: 32px; font-weight: 800;
      line-height: 1.15;
      box-shadow: 0 10px 22px rgba(7, 36, 86, 0.24);
    }

    /* Split White Award Card with subtle matte paper texture */
    .award-card {
      position: relative; z-index: 5; width: 100%;
      background: linear-gradient(145deg, #ffffff 0%, #f5f7fb 55%, #ffffff 100%);
      border-radius: 28px; padding: 30px 38px;
      display: flex; flex-direction: row; align-items: center; gap: 28px;
      box-shadow: 0 22px 48px rgba(6, 32, 78, 0.34), inset 0 1px 0 #ffffff;
      overflow: hidden;
    }
    .award-left {
      flex: 1.02; display: flex; flex-direction: column; align-items: center; text-align: center;
    }
    .event-title {
      font-family: 'Barlow Condensed', sans-serif; font-style: italic; font-weight: 800;
      font-size: 56px; line-height: 0.94; color: var(--theme-primary);
      text-transform: uppercase; letter-spacing: 0.01em; margin: 0;
    }
    .event-sub {
      margin-top: 6px;
      font-family: 'Poppins', sans-serif; font-size: 16px; font-weight: 800;
      letter-spacing: 0.14em; color: var(--theme-dark); text-transform: uppercase;
    }
    .award-divider {
      width: 2.5px; height: 126px; background: var(--theme-primary); opacity: 0.42; flex-shrink: 0;
    }
    .award-right {
      flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 10px; text-align: center;
    }
    .juara-badge {
      background: var(--theme-accent); color: var(--theme-primary);
      padding: 5px 28px; border-radius: 10px;
      font-family: 'Poppins', sans-serif; font-size: 32px; font-weight: 800; line-height: 1.15;
    }
    .award-category {
      font-family: 'Poppins', sans-serif; font-size: 25px; font-weight: 800;
      color: var(--theme-primary); line-height: 1.28; text-transform: uppercase;
    }

    /* Signature White Bottom Band + Solid Royal Blue Footer Bar */
    .footer-band {
      position: relative; z-index: 6; width: 100%;
      background: #ffffff; padding: 10px 46px 12px;
      box-shadow: 0 -8px 24px rgba(6, 32, 78, 0.18);
    }
  </style>
</head>
<body>
  <div class="artboard" data-node-id="root">
    <img class="bg-art" src="../assets/bg-congrats-blue.jpg" alt="" aria-hidden="true" />
    <div class="congrats-stack" aria-hidden="true">
      <span style="opacity:0.90;">Congrats</span>
      <span style="opacity:0.58;">Congrats</span>
      <span style="opacity:0.36;">Congrats</span>
      <span style="opacity:0.18;">Congrats</span>
      <span style="opacity:0.09;">Congrats</span>
    </div>

    <div class="top-wrap" data-node-id="header-row">
      <div class="logo-tab" data-node-id="brand-logos" data-locked="true">
        <img src="../assets/logo-al-irsyad-color.png" alt="Logo Al-Irsyad" />
        <span class="logo-sep"></span>
        <img src="../assets/logo-adiwiyata.png" alt="Logo Adiwiyata" />
      </div>
    </div>

    <main class="stage-main" data-node-id="main-column">
      <div class="photo-stage" data-node-id="student-photo-slot">
        <span>Slot Foto Siswa Juara</span>
        <span style="font-size:15px;font-weight:600;opacity:0.85;">Upload foto di tab Assets (centang Auto Hapus Background) lalu klik + Sisipkan &amp; drag ke tengah</span>
      </div>

      <div class="name-stack" data-node-id="student-identity">
        <div class="name-pill" data-node-id="student-name">FAEYZA ALFARIZI AGITA SYAFI</div>
        <div class="class-pill" data-node-id="student-class">KELAS 3B</div>
      </div>

      <section class="award-card" data-node-id="award-card">
        <div class="award-left" data-node-id="award-left">
          <h2 class="event-title" data-node-id="event-name">KEJURKOT KARATE<br/>PIALA KETUA FORKI</h2>
          <div class="event-sub" data-node-id="event-sub">KOTA MADIUN 2026</div>
        </div>
        <div class="award-divider" aria-hidden="true"></div>
        <div class="award-right" data-node-id="award-right">
          <div class="juara-badge" data-node-id="award-rank">JUARA 3</div>
          <div class="award-category" data-node-id="award-category">KATA PERORANGAN PRA<br/>PEMULA PUTRA</div>
        </div>
      </section>
    </main>

    <footer class="footer-band" data-node-id="footer">
      ${renderSignatureFooterHtml('var(--footer-bg)', 'social-footer-bar')}
    </footer>
  </div>
</body>
</html>`,
  },

  // TEMPLATE 4: Hari Besar Bingkai Emas (ref-04)
  {
    id: 'hari-besar-bingkai-emas',
    name: 'Hari Besar (Bingkai Foto Emas)',
    refTag: 'ref-04',
    description: 'Ucapan hari besar bernuansa hijau segar dengan galeri bingkai foto emas, script "Mengucapkan", & judul putih gagah.',
    defaultTheme: 'hijau-islami',
    width: 1080,
    height: 1350,
    tweaks: [
      { key: '--theme-primary', label: 'Hijau Segar Atas', type: 'color', value: '#4d9132' },
      { key: '--theme-dark', label: 'Hijau Tua Bawah', type: 'color', value: '#14471b' },
      { key: '--theme-accent', label: 'Warna Emas Bingkai', type: 'color', value: '#d4a12a' },
      { key: '--footer-bg', label: 'Warna Footer Bar', type: 'color', value: '#1b5e20' },
    ],
    html: `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Ucapan Hari Besar — Bingkai Emas</title>
  <link href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Plus+Jakarta+Sans:ital,wght@0,600;0,700;1,700&family=Poppins:wght@700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --theme-primary: #4d9132;
      --theme-dark: #14471b;
      --theme-accent: #d4a12a;
      --footer-bg: #1b5e20;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 1080px; height: 1350px; overflow: hidden; font-family: 'Plus Jakarta Sans', sans-serif; }
    .artboard {
      position: relative; width: 1080px; height: 1350px;
      background: radial-gradient(circle at 50% 18%, #a6d67a 0%, var(--theme-primary) 42%, var(--theme-dark) 100%);
      padding: 34px 56px 32px; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; color: #ffffff;
    }
    .bg-art {
      position: absolute; inset: 0; width: 1080px; height: 1350px;
      object-fit: cover; object-position: center; pointer-events: none; z-index: 0;
    }
    .content { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; justify-content: space-between; height: 100%; }
    .gallery-row { display: flex; align-items: center; justify-content: center; gap: 22px; width: 100%; }
    .gold-frame {
      position: relative;
      background: linear-gradient(135deg, #fff5c2 0%, #d4a12a 28%, #8f6210 52%, #f4d168 78%, #9c6e14 100%);
      padding: 13px;
      box-shadow: 0 22px 42px rgba(0,0,0,0.42), inset 0 2px 3px rgba(255,255,255,0.65);
      display: flex; align-items: stretch; justify-content: stretch;
    }
    .gold-frame-inner {
      flex: 1; background: linear-gradient(180deg, #f3f4f6 0%, #d1d5db 100%);
      border: 3px solid #6b4708; box-shadow: inset 0 4px 14px rgba(0,0,0,0.28);
      display: flex; align-items: center; justify-content: center; text-align: center;
      color: #374151; font-size: 16px; font-weight: 700; padding: 14px; overflow: hidden;
    }
    .gold-frame-inner img { width: 100%; height: 100%; object-fit: cover; filter: grayscale(100%) contrast(1.08); }
    .frame-main { width: 450px; height: 420px; }
    .frame-side-col { display: flex; flex-direction: column; gap: 20px; }
    .frame-small { width: 220px; height: 190px; }
    .frame-tilt-l { transform: rotate(-2.5deg); }
    .frame-tilt-r { transform: rotate(2.5deg); }
    .text-hero { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 4px; }
    .inst-name { font-family: 'Poppins', sans-serif; font-size: 26px; font-weight: 800; letter-spacing: 0.08em; line-height: 1.25; }
    .script-word { font-family: 'Great Vibes', cursive; font-size: 74px; line-height: 1; margin: 2px 0; color: #fef9c3; }
    .kicker { font-family: 'Poppins', sans-serif; font-size: 28px; font-weight: 700; letter-spacing: 0.42em; }
    .big-title { margin: 4px 0 0; font-family: 'Poppins', sans-serif; font-size: 108px; font-weight: 800; line-height: 0.98; text-shadow: 0 10px 24px rgba(0,0,0,0.28); }
    .theme-quote { font-size: 24px; font-weight: 600; color: rgba(255,255,255,0.92); margin-top: 10px; }
    .motto-italic { font-size: 23px; font-weight: 800; font-style: italic; margin-top: 6px; }
    .footer-wrap { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 14px; }
  </style>
</head>
<body>
  <div class="artboard" data-node-id="root">
    <img class="bg-art" src="../assets/bg-hari-besar-green.jpg" alt="" aria-hidden="true" />
    <div class="content" data-node-id="main-column">
      ${renderLogoPillHtml('brand-logos')}
      <section class="gallery-row" data-node-id="photo-gallery">
        <div class="frame-side-col">
          <div class="gold-frame frame-small frame-tilt-l" data-node-id="photo-1"><div class="gold-frame-inner">Foto Kegiatan 1</div></div>
          <div class="gold-frame frame-small frame-tilt-r" data-node-id="photo-2"><div class="gold-frame-inner">Foto Kegiatan 2</div></div>
        </div>
        <div class="gold-frame frame-main" data-node-id="photo-main"><div class="gold-frame-inner">Foto Utama Kegiatan<br/>(Upload di tab Assets)</div></div>
        <div class="frame-side-col">
          <div class="gold-frame frame-small frame-tilt-r" data-node-id="photo-3"><div class="gold-frame-inner">Foto Kegiatan 3</div></div>
          <div class="gold-frame frame-small frame-tilt-l" data-node-id="photo-4"><div class="gold-frame-inner">Foto Kegiatan 4</div></div>
        </div>
      </section>

      <section class="text-hero" data-node-id="hero-column">
        <div class="inst-name" data-node-id="inst-name">MI AL IRSYAD AL ISLAMIYYAH<br/>KOTA MADIUN</div>
        <div class="script-word" data-node-id="script-word">Mengucapkan</div>
        <div class="kicker" data-node-id="kicker">SELAMAT HARI</div>
        <h1 class="big-title" data-node-id="main-title">SANTRI<br/>NASIONAL</h1>
        <div class="theme-quote" data-node-id="theme-quote">“Santri Menguatkan Negeri Menuju Indonesia Emas”</div>
      </section>

      <footer class="footer-wrap" data-node-id="footer">
        <div class="motto-italic" data-node-id="motto">Menjulang tinggi, mengukir prestasi.</div>
        ${renderSignatureFooterHtml('var(--footer-bg)', 'social-footer-bar')}
      </footer>
    </div>
  </div>
</body>
</html>`,
  },

  // TEMPLATE 5: Agenda Lomba Hijau-Putih Bersih (ref-05)
  {
    id: 'agenda-lomba-hijau-putih',
    name: 'Agenda Lomba (Hijau-Putih Bersih)',
    refTag: 'ref-05',
    description: 'Latar putih bersih elegan beraksen hijau zamrud dengan script "Selamat", judul besar, & kotak daftar lomba per jenjang.',
    defaultTheme: 'hijau-islami',
    width: 1080,
    height: 1350,
    tweaks: [
      { key: '--theme-primary', label: 'Hijau Zamrud Utama', type: 'color', value: '#0c6b47' },
      { key: '--theme-dark', label: 'Hijau Gelap', type: 'color', value: '#053b26' },
      { key: '--theme-accent', label: 'Warna Aksen Emas', type: 'color', value: '#facc15' },
      { key: '--footer-bg', label: 'Warna Footer Bar', type: 'color', value: '#075236' },
    ],
    html: `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Agenda Lomba — Hijau Putih</title>
  <link href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Plus+Jakarta+Sans:wght@600;700;800&family=Poppins:wght@700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --theme-primary: #0c6b47;
      --theme-dark: #053b26;
      --theme-accent: #facc15;
      --footer-bg: #075236;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 1080px; height: 1350px; overflow: hidden; font-family: 'Plus Jakarta Sans', sans-serif; }
    .artboard {
      position: relative; width: 1080px; height: 1350px;
      background: #ffffff;
      padding: 36px 76px 32px; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; color: var(--theme-dark);
    }
    .bg-art {
      position: absolute; inset: 0; width: 1080px; height: 1350px;
      object-fit: cover; object-position: center; pointer-events: none; z-index: 0;
    }
    .content { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; justify-content: space-between; height: 100%; }
    .school-head { display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
    .school-main { font-family: 'Poppins', sans-serif; font-size: 32px; font-weight: 800; letter-spacing: 0.08em; color: var(--theme-dark); }
    .event-pill { background: linear-gradient(90deg, var(--theme-dark), var(--theme-primary)); color: #fff; padding: 6px 36px; border-radius: 999px; font-size: 18px; font-weight: 800; letter-spacing: 0.14em; }
    .event-sub { font-family: 'Poppins', sans-serif; font-size: 24px; font-weight: 800; letter-spacing: 0.06em; color: var(--theme-dark); }
    .hero { display: flex; flex-direction: column; align-items: center; text-align: center; }
    .script-selamat { font-family: 'Great Vibes', cursive; font-size: 92px; color: var(--theme-dark); line-height: 0.85; margin: 0; }
    .big-title { margin: 0; font-family: 'Poppins', sans-serif; font-size: 108px; font-weight: 800; line-height: 0.95; color: var(--theme-primary); letter-spacing: -0.02em; }
    .agenda-label { font-family: 'Poppins', sans-serif; font-size: 26px; font-weight: 800; letter-spacing: 0.18em; color: var(--theme-dark); margin-top: 10px; }
    .agenda-boxes { display: flex; flex-direction: column; gap: 22px; width: 660px; }
    .agenda-box {
      position: relative; background: rgba(255,255,255,0.92); border: 2.5px solid var(--theme-primary);
      border-radius: 22px; padding: 34px 44px 24px; box-shadow: 0 12px 26px rgba(5,59,38,0.08);
    }
    .agenda-pill {
      position: absolute; top: -22px; left: 50%; transform: translateX(-50%);
      background: linear-gradient(90deg, var(--theme-dark), var(--theme-primary)); color: #fff;
      padding: 8px 46px; border-radius: 999px; font-family: 'Poppins', sans-serif; font-size: 26px; font-weight: 800; white-space: nowrap;
    }
    .agenda-list { margin: 0; padding-left: 26px; font-family: 'Poppins', sans-serif; font-size: 26px; font-weight: 700; line-height: 1.5; color: var(--theme-dark); }
  </style>
</head>
<body>
  <div class="artboard" data-node-id="root">
    <img class="bg-art" src="../assets/bg-agenda-silk-white.jpg" alt="" aria-hidden="true" />
    <div class="content" data-node-id="main-column">
      ${renderLogoPillHtml('brand-logos')}
      <div class="school-head" data-node-id="school-head">
        <div class="school-main">MI AL IRSYAD KOTA MADIUN</div>
        <div class="event-pill">PERINGATAN</div>
        <div class="event-sub">HARI SANTRI NASIONAL · TAHUN 2026</div>
      </div>

      <section class="hero" data-node-id="hero-column">
        <div class="script-selamat" data-node-id="script-word">Selamat</div>
        <h1 class="big-title" data-node-id="main-title">HARI<br/>SANTRI</h1>
        <div class="agenda-label" data-node-id="agenda-label">✦ AGENDA LOMBA ✦</div>
      </section>

      <section class="agenda-boxes" data-node-id="agenda-boxes">
        <div class="agenda-box" data-node-id="box-kelas-1-3">
          <div class="agenda-pill">Kelas 1–3</div>
          <ul class="agenda-list">
            <li>Tahfidz</li>
            <li>Adzan</li>
            <li>Mewarnai</li>
          </ul>
        </div>
        <div class="agenda-box" data-node-id="box-kelas-4-6">
          <div class="agenda-pill">Kelas 4–6</div>
          <ul class="agenda-list">
            <li>Tahfidz</li>
            <li>Adzan</li>
            <li>Memakai Sarung (Pa)</li>
            <li>Melipat Mukena (Pi)</li>
          </ul>
        </div>
      </section>

      ${renderSignatureFooterHtml('var(--footer-bg)', 'social-footer-bar')}
    </div>
  </div>
</body>
</html>`,
  },
];
