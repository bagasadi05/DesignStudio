export interface DesignKitRecipe {
  id: string;
  category: 'texture' | 'pattern' | 'lighting' | 'typography' | 'composition';
  name: string;
  description: string;
  cssOrHtml: string;
}

export const DESIGN_KIT_RECIPES: DesignKitRecipe[] = [
  {
    id: 'film-grain',
    category: 'texture',
    name: 'Subtle Film / Paper Grain',
    description: 'Menghilangkan kesan datar/plastik pada gradasi dengan tekstur grain halus 4-6% opacity.',
    cssOrHtml: `<!-- Letakkan di dalam .artboard dengan z-index: 2; pointer-events: none -->
<svg style="position:absolute;inset:0;width:100%;height:100%;opacity:0.06;mix-blend-mode:overlay;pointer-events:none;z-index:2;" aria-hidden="true">
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch"/></filter>
  <rect width="100%" height="100%" filter="url(#grain)"/>
</svg>`,
  },
  {
    id: 'islamic-star-masked',
    category: 'pattern',
    name: 'Islamic Geometric Pattern + Radial Fade Mask',
    description: 'Pola geometris islami halus yang memudar alami ke tengah (tidak bertabrakan dengan teks utama).',
    cssOrHtml: `<svg style="position:absolute;inset:0;width:100%;height:100%;opacity:0.12;pointer-events:none;z-index:0;-webkit-mask-image:radial-gradient(circle at 50% 45%, transparent 18%, black 85%);mask-image:radial-gradient(circle at 50% 45%, transparent 18%, black 85%);" aria-hidden="true">
  <defs>
    <pattern id="islamic8" width="96" height="96" patternUnits="userSpaceOnUse">
      <path d="M48 6 L58 38 L90 48 L58 58 L48 90 L38 58 L6 48 L38 38 Z" fill="none" stroke="#ffffff" stroke-width="1.2"/>
      <rect x="20" y="20" width="56" height="56" fill="none" stroke="#ffffff" stroke-width="0.9" transform="rotate(45 48 48)"/>
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="url(#islamic8)"/>
</svg>`,
  },
  {
    id: 'ambient-spotlight',
    category: 'lighting',
    name: 'Ambient Spotlight & Rim Glow',
    description: 'Cahaya radial di belakang judul/ilustrasi utama untuk menciptakan kedalaman visual.',
    cssOrHtml: `<div style="position:absolute;top:-120px;left:50%;transform:translateX(-50%);width:900px;height:680px;background:radial-gradient(circle, rgba(245,200,76,0.22) 0%, rgba(16,185,129,0.12) 42%, transparent 72%);filter:blur(24px);pointer-events:none;z-index:0;"></div>`,
  },
  {
    id: 'contour-shadow-illustration',
    category: 'lighting',
    name: 'Contour Drop-Shadow untuk Ilustrasi Transparan',
    description: 'Gunakan filter: drop-shadow (BUKAN box-shadow) agar bayangan mengikuti bentuk asli PNG transparan + ambient glow.',
    cssOrHtml: `.hero-illustration {
  filter: drop-shadow(0 22px 28px rgba(0, 0, 0, 0.42)) drop-shadow(0 4px 10px rgba(0, 0, 0, 0.25));
  position: relative;
  z-index: 4;
}`,
  },
  {
    id: 'gold-metallic-title',
    category: 'typography',
    name: 'Metallic Gold Gradient Title',
    description: 'Teks gradasi emas elegan untuk acara islami, wisuda, sertifikat, atau medali.',
    cssOrHtml: `.gold-title {
  background: linear-gradient(180deg, #fff3c4 0%, #f5c84c 48%, #c88a1b 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 6px 18px rgba(0,0,0,0.35));
  text-wrap: balance;
}`,
  },
  {
    id: 'glass-card',
    category: 'composition',
    name: 'Frosted Glass Card dengan Specular Top Edge',
    description: 'Kartu kaca modern dengan highlight tipis di tepi atas agar terasa berdimensi.',
    cssOrHtml: `.glass-card {
  background: linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.06) 100%);
  border: 1px solid rgba(255,255,255,0.24);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.35), 0 18px 38px rgba(0,0,0,0.26);
  border-radius: 26px;
}`,
  },
  {
    id: 'font-pairings',
    category: 'typography',
    name: 'Kurasi Font Pairings Profesional',
    description: 'Kombinasi font kontras agar desain tidak terasa monoton.',
    cssOrHtml: `1. Islami Elegan: Playfair Display (Judul/Serif) + Plus Jakarta Sans (Body) + Amiri (Arab RTL)
2. Sekolah Modern: Poppins ExtraBold (Judul) + Inter (Body/Jadwal)
3. Editorial / Event: Montserrat Black (Judul) + Plus Jakarta Sans (Sub/Body)
4. Sertifikat / Formal: Playfair Display Bold + Lato`,
  },
];
