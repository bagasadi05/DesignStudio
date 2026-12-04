export interface SchoolComponent {
  id: string;
  name: string;
  category: 'header' | 'footer' | 'schedule' | 'accent';
  description: string;
  html: string;
}

export const SOCIAL_ICONS_SVG = `<span style="display:inline-flex;align-items:center;gap:12px;margin-left:4px;">
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="#ffffff" stroke="none"/></svg>
  <svg width="24" height="24" viewBox="0 0 24 24" fill="#ffffff"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33zM9.75 15.02V8.48l5.75 3.27-5.75 3.27z"/></svg>
  <svg width="21" height="21" viewBox="0 0 24 24" fill="#ffffff"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>
</span>`;

export const GLOBE_ICON_SVG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`;

export function renderLogoPillHtml(nodeId = 'brand-logos'): string {
  return `<div data-node-id="${nodeId}" data-locked="true" style="display:inline-flex;align-items:center;gap:22px;background:#ffffff;padding:10px 30px;border-radius:20px;box-shadow:0 10px 26px rgba(0,0,0,0.18);">
  <img src="../assets/logo-adiwiyata.png" alt="Logo Adiwiyata" style="height:76px;width:auto;display:block;object-fit:contain;" />
  <span style="width:1.5px;height:52px;background:rgba(15,23,42,0.16);"></span>
  <img src="../assets/logo-al-irsyad-color.png" alt="Logo Al-Irsyad" style="height:76px;width:auto;display:block;object-fit:contain;" />
</div>`;
}

export function renderSignatureFooterHtml(bgCss = 'var(--footer-bg, #075236)', nodeId = 'social-footer-bar'): string {
  return `<div data-node-id="${nodeId}" data-locked="true" style="width:100%;display:flex;align-items:center;justify-content:center;gap:22px;background:${bgCss};color:#ffffff;border:3px solid #ffffff;border-radius:999px;padding:12px 28px;box-shadow:0 10px 24px rgba(0,0,0,0.22);font-family:'Plus Jakarta Sans',sans-serif;font-size:19px;font-weight:700;">
  <span style="display:inline-flex;align-items:center;gap:10px;">${GLOBE_ICON_SVG}<span>mialirsyadkotamadiun.sch.id</span></span>
  <span style="width:1.5px;height:22px;background:rgba(255,255,255,0.45);"></span>
  <span style="display:inline-flex;align-items:center;gap:10px;"><span>@mialirsyad_madiun</span>${SOCIAL_ICONS_SVG}</span>
</div>`;
}

export function renderMottoRibbonHtml(nodeId = 'motto'): string {
  return `<div data-node-id="${nodeId}" data-locked="true" style="display:inline-block;background:var(--theme-accent, #facc15);color:#0f172a;padding:7px 28px;border-radius:10px;font-family:'Poppins',sans-serif;font-size:18px;font-weight:800;letter-spacing:0.12em;box-shadow:0 6px 16px rgba(0,0,0,0.16);">MENJULANG TINGGI, MENGUKIR PRESTASI</div>`;
}

export const SCHOOL_COMPONENTS: SchoolComponent[] = [
  {
    id: 'logo-pill',
    name: 'Logo Pill Sekolah (76px)',
    category: 'header',
    description: 'Pil putih berisi logo resmi Adiwiyata & Al-Irsyad ukuran besar 76px sesuai Rule #1.',
    html: renderLogoPillHtml(),
  },
  {
    id: 'signature-footer-green',
    name: 'Footer Bar Hijau Islami',
    category: 'footer',
    description: 'Kapsul hijau solid + border putih tebal berisi website & @mialirsyad_madiun + IG/YT/TikTok.',
    html: renderSignatureFooterHtml('linear-gradient(90deg, #06452d 0%, #0c6b47 50%, #06452d 100%)'),
  },
  {
    id: 'signature-footer-blue',
    name: 'Footer Bar Biru Sekolah',
    category: 'footer',
    description: 'Kapsul biru tua solid + border putih tebal untuk tema biru ASAS/Prestasi.',
    html: renderSignatureFooterHtml('linear-gradient(90deg, #08306b 0%, #0d47a1 50%, #08306b 100%)'),
  },
  {
    id: 'motto-ribbon',
    name: 'Pita Motto Kuning',
    category: 'footer',
    description: 'Pita kuning cerah MENJULANG TINGGI, MENGUKIR PRESTASI di atas footer bar.',
    html: renderMottoRibbonHtml(),
  },
  {
    id: 'date-badge',
    name: 'Kotak Tanggal Kuning (ASAS)',
    category: 'schedule',
    description: 'Blok tanggal kuning khas jadwal ASAS (JUMAT / 27 / NOV 2026).',
    html: `<div data-node-id="date-badge" style="width:146px;background:var(--theme-accent, #facc15);color:#0b2447;border-radius:18px;padding:12px 10px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;flex-shrink:0;">
  <span style="background:#0b2447;color:#ffffff;font-size:15px;font-weight:800;padding:2px 12px;border-radius:6px;letter-spacing:0.08em;">JUMAT</span>
  <span style="font-family:'Poppins',sans-serif;font-size:48px;font-weight:800;line-height:1.05;margin-top:4px;">27</span>
  <span style="font-size:16px;font-weight:800;letter-spacing:0.04em;">NOV 2026</span>
</div>`,
  },
  {
    id: 'schedule-row',
    name: 'Baris Jadwal Mapel',
    category: 'schedule',
    description: 'Baris mapel dengan header warna tema + baris kelas & jam (gaya ref-03).',
    html: `<div data-node-id="schedule-row" style="flex:1;border:2px solid rgba(13,71,161,0.22);border-radius:14px;overflow:hidden;background:#ffffff;">
  <div style="background:var(--theme-primary, #1558b0);color:#ffffff;padding:12px 22px;font-family:'Poppins',sans-serif;font-size:28px;font-weight:800;font-style:italic;">Matematika</div>
  <div style="display:flex;justify-content:space-between;align-items:center;padding:14px 22px;font-size:22px;font-weight:700;color:#0f294d;">
    <span>Kelas 1–2</span>
    <span style="font-family:'Poppins',sans-serif;font-weight:800;">07.30–09.30</span>
  </div>
</div>`,
  },
  {
    id: 'quote-bubble',
    name: 'Kotak Kutipan Dashed',
    category: 'accent',
    description: 'Balon kutipan putih dengan garis putus-putus (gaya ref-01).',
    html: `<div data-node-id="quote-bubble" style="background:#ffffff;border:3px dashed var(--theme-primary, #1558b0);border-radius:26px;padding:18px 32px;text-align:center;color:#0b2447;font-size:22px;font-weight:700;line-height:1.4;box-shadow:0 10px 24px rgba(0,0,0,0.12);">
  “Allah tidak membebani seseorang melainkan sesuai dengan kesanggupannya.”<br/><span style="color:var(--theme-primary, #1558b0);font-weight:800;">(QS. Al-Baqarah : 286)</span>
</div>`,
  },
  {
    id: 'highlight-pill',
    name: 'Pil Highlight Kuning',
    category: 'accent',
    description: 'Pil kuning cerah untuk menonjolkan jam pulang atau pengumuman penting.',
    html: `<div data-node-id="highlight-pill" style="display:inline-flex;align-items:center;gap:10px;background:var(--theme-accent, #facc15);color:#0b2447;padding:8px 22px;border-radius:999px;font-family:'Poppins',sans-serif;font-size:20px;font-weight:800;box-shadow:0 6px 14px rgba(0,0,0,0.14);">Kls 1–2 : Pukul 07.30 – 10.15</div>`,
  },
];
