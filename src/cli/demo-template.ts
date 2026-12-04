export const DEMO_FLYER_HTML = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Flyer Ujian Praktek Kamis</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg-top: #075e3c;
      --bg-bottom: #033422;
      --accent-gold: #f5c84c;
      --accent-mint: #a7f3d0;
      --card-bg: #ffffff;
      --text-light: #ffffff;
      --text-dark: #063826;
      --font-main: 'Poppins', 'Segoe UI', system-ui, sans-serif;
    }

    * {
      box-sizing: border-box;
    }

    html, body {
      margin: 0;
      padding: 0;
      width: 1080px;
      height: 1350px;
      overflow: hidden;
      font-family: var(--font-main);
    }

    .artboard {
      position: relative;
      width: 1080px;
      height: 1350px;
      background: radial-gradient(circle at 50% 18%, #0f8a59 0%, var(--bg-top) 45%, var(--bg-bottom) 100%);
      color: var(--text-light);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 52px 64px 44px;
      overflow: hidden;
    }

    .bg-pattern {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 0;
      opacity: 0.12;
      background-image:
        radial-gradient(circle at 12% 22%, #ffffff 2px, transparent 2px),
        radial-gradient(circle at 88% 76%, #ffffff 2px, transparent 2px),
        repeating-linear-gradient(45deg, rgba(255,255,255,0.22) 0 1px, transparent 1px 44px),
        repeating-linear-gradient(-45deg, rgba(255,255,255,0.22) 0 1px, transparent 1px 44px);
    }

    .content {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      height: 100%;
      justify-content: space-between;
    }

    .header-row {
      display: flex;
      flex-direction: row;
      justify-content: space-between;
      align-items: center;
      gap: 24px;
    }

    .brand-pill {
      display: flex;
      align-items: center;
      gap: 14px;
      background: rgba(255, 255, 255, 0.96);
      color: var(--text-dark);
      padding: 12px 24px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 22px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
    }

    .web-pill {
      background: rgba(255, 255, 255, 0.14);
      border: 1.5px solid rgba(255, 255, 255, 0.35);
      color: #ffffff;
      padding: 12px 24px;
      border-radius: 999px;
      font-size: 20px;
      font-weight: 600;
    }

    .hero {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 14px;
      margin-top: 12px;
    }

    .eyebrow {
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 0.18em;
      color: var(--accent-mint);
      text-transform: uppercase;
    }

    .main-title {
      margin: 0;
      font-size: 112px;
      font-weight: 800;
      line-height: 1.04;
      letter-spacing: -0.025em;
      text-shadow: 0 8px 28px rgba(0, 0, 0, 0.28);
    }

    .subtitle {
      margin: 0;
      font-size: 50px;
      font-weight: 700;
      line-height: 1.15;
      color: #ecfdf5;
    }

    .date-pill {
      margin-top: 10px;
      background: var(--card-bg);
      color: var(--text-dark);
      padding: 14px 40px;
      border-radius: 999px;
      font-size: 32px;
      font-weight: 800;
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.22);
    }

    .cards-row {
      display: flex;
      flex-direction: row;
      gap: 28px;
      width: 100%;
    }

    .schedule-card {
      flex: 1;
      background: var(--card-bg);
      color: var(--text-dark);
      border-radius: 28px;
      padding: 34px 32px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.22);
    }

    .card-badge {
      display: flex;
      align-items: baseline;
      gap: 12px;
    }

    .card-label {
      font-size: 24px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #0f766e;
    }

    .card-grade {
      font-size: 64px;
      font-weight: 800;
      line-height: 1;
      color: var(--text-dark);
    }

    .card-divider {
      height: 3px;
      width: 100%;
      background: linear-gradient(90deg, #10b981, transparent);
      border-radius: 4px;
    }

    .card-topic {
      font-size: 30px;
      font-weight: 700;
      color: #064e3b;
    }

    .card-meta {
      display: flex;
      flex-direction: column;
      gap: 10px;
      font-size: 24px;
      font-weight: 600;
      color: #1f2937;
    }

    .time-badge {
      display: inline-block;
      background: #d1fae5;
      color: #065f46;
      padding: 2px 12px;
      border-radius: 8px;
      font-weight: 800;
    }

    .bottom-row {
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: 28px;
    }

    .quote-box {
      flex: 1.25;
      background: rgba(255, 255, 255, 0.1);
      border: 1.5px solid rgba(255, 255, 255, 0.28);
      border-radius: 24px;
      padding: 28px 32px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .quote-tag {
      font-size: 18px;
      font-weight: 700;
      letter-spacing: 0.16em;
      color: var(--accent-gold);
    }

    .quote-text {
      margin: 0;
      font-size: 26px;
      font-weight: 600;
      line-height: 1.4;
      color: #ffffff;
    }

    .quote-ref {
      font-size: 20px;
      color: var(--accent-mint);
      font-weight: 600;
    }

    .illustration-wrap {
      flex: 0.85;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .footer {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      border-top: 1.5px solid rgba(255, 255, 255, 0.24);
      padding-top: 20px;
    }

    .motto {
      font-size: 24px;
      font-weight: 800;
      letter-spacing: 0.12em;
      color: var(--accent-gold);
    }

    .socials {
      font-size: 20px;
      font-weight: 500;
      color: rgba(255, 255, 255, 0.88);
    }
  </style>
</head>
<body>
  <div class="artboard" data-node-id="root">
    <div class="bg-pattern" aria-hidden="true"></div>
    <div class="content" data-node-id="main-column">
      <div class="header-row" data-node-id="header-row">
        <div class="brand-pill" data-node-id="brand-pill">
          <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
            <circle cx="18" cy="18" r="17" fill="#075e3c" stroke="#f5c84c" stroke-width="2"/>
            <path d="M18 8L21 15H28L22.5 19.5L24.5 27L18 22.5L11.5 27L13.5 19.5L8 15H15L18 8Z" fill="#f5c84c"/>
          </svg>
          <span>MIS AL-IRSYAD KOTA MADIUN</span>
        </div>
        <div class="web-pill" data-node-id="website-pill">www.misalirsyadkotamadiun.sch.id</div>
      </div>

      <div class="hero" data-node-id="hero-column">
        <div class="eyebrow" data-node-id="eyebrow">SELAMAT MELAKSANAKAN</div>
        <h1 class="main-title" data-node-id="main-title">Ujian Praktek</h1>
        <p class="subtitle" data-node-id="subtitle">Ibadah dan Dzikir Pagi</p>
        <div class="date-pill" data-node-id="date-pill">Kamis, 3 Desember 2026</div>
      </div>

      <div class="cards-row" data-node-id="cards-row">
        <div class="schedule-card" data-node-id="card-kelas-1-3">
          <div class="card-badge">
            <span class="card-label">KELAS</span>
            <span class="card-grade">1–3</span>
          </div>
          <div class="card-divider"></div>
          <div class="card-topic">Ujian Dzikir Pagi</div>
          <div class="card-meta">
            <div>Kepulangan pukul <span class="time-badge">10.15</span></div>
            <div>Seragam sekolah sesuai hari</div>
          </div>
        </div>

        <div class="schedule-card" data-node-id="card-kelas-4-6">
          <div class="card-badge">
            <span class="card-label">KELAS</span>
            <span class="card-grade">4–6</span>
          </div>
          <div class="card-divider"></div>
          <div class="card-topic">Ujian Wudhu dan Sholat</div>
          <div class="card-meta">
            <div>Kepulangan pukul <span class="time-badge">10.45</span></div>
            <div>Seragam sekolah sesuai hari</div>
          </div>
        </div>
      </div>

      <div class="bottom-row" data-node-id="bottom-row">
        <div class="quote-box" data-node-id="quote-box">
          <div class="quote-tag">MOTIVASI</div>
          <p class="quote-text">"Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram."</p>
          <div class="quote-ref">(QS. Ar-Ra'd: 28)</div>
        </div>
        <div class="illustration-wrap" data-node-id="quran-illustration">
          <svg width="260" height="210" viewBox="0 0 260 210" fill="none">
            <ellipse cx="130" cy="186" rx="92" ry="14" fill="rgba(0,0,0,0.32)"/>
            <path d="M58 176L114 118L146 118L202 176L180 182L130 138L80 182Z" fill="#7c3f1d" stroke="#451a03" stroke-width="3"/>
            <path d="M36 92C72 78 106 84 130 106C154 84 188 78 224 92L206 146C174 134 148 138 130 156C112 138 86 134 54 146L36 92Z" fill="#fef3c7" stroke="#b45309" stroke-width="4"/>
            <line x1="130" y1="106" x2="130" y2="156" stroke="#b45309" stroke-width="3"/>
            <path d="M62 104C84 98 104 102 118 114M68 118C88 113 106 116 118 126M198 104C176 98 156 102 142 114M192 118C172 113 154 116 142 126" stroke="#92400e" stroke-width="3" stroke-linecap="round"/>
          </svg>
        </div>
      </div>

      <div class="footer" data-node-id="footer">
        <div class="motto">MENJULANG TINGGI, MENGUKIR PRESTASI</div>
        <div class="socials">misalirsyadkotamadiun.sch.id &nbsp;•&nbsp; @misalirsyadkotamadiun</div>
      </div>
    </div>
  </div>
</body>
</html>`;
