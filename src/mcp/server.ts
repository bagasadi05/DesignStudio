import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { DEMO_FLYER_HTML } from '../cli/demo-template.js';
import { removeBackgroundWithPlaywright } from '../core/bg-remove.js';
import { BrandKitStore, type BrandKit } from '../core/brand-kit.js';
import { SCHOOL_COMPONENTS } from '../core/components.js';
import { DESIGN_KIT_RECIPES } from '../core/design-kit.js';
import { listProjects, ProjectStore } from '../core/project-store.js';
import { ArtboardRenderer } from '../core/renderer.js';
import { SCHOOL_TEMPLATES, THEME_PRESETS } from '../core/templates.js';
import type { ArtboardEntry, TweaksFile } from '../core/types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_URI = 'ui://design-studio/app.html';

function parseArg(flag: string): string | undefined {
  const prefix = `${flag}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : undefined;
}

const DATA_DIR =
  parseArg('--data_dir') ||
  process.env.DESIGN_STUDIO_DATA_DIR ||
  path.resolve(__dirname, '../../projects');

const APP_HTML_PATH =
  process.env.DESIGN_STUDIO_APP_HTML ||
  path.resolve(__dirname, '../../dist/ui/app.html');

const renderer = new ArtboardRenderer();
const brandKitStore = new BrandKitStore(DATA_DIR);

const PANE_META = {
  ui: { resourceUri: APP_URI },
  'com.google.antigravity/ui': {
    entrypoints: [
      { type: 'aux_pane', title: 'Design Studio' },
      { type: 'global', title: 'Design Studio' },
    ],
  },
};

const UPDATE_VIEW_META = {
  ui: { resourceUri: APP_URI },
};

const APP_ONLY_META = {
  ui: { visibility: ['app'] },
};

interface StudioStatePayload {
  projects: string[];
  activeProject: string | null;
  projectDir: string | null;
  artboards: Array<ArtboardEntry & { html: string; rawHtml: string }>;
  tweaks: TweaksFile;
  templates: Array<{ id: string; name: string; refTag: string; description: string; defaultTheme: string }>;
  components: Array<{ id: string; name: string; category: string; description: string }>;
  themePresets: typeof THEME_PRESETS;
}

const STATIC_CATALOG = {
  templates: SCHOOL_TEMPLATES.map((t) => ({
    id: t.id,
    name: t.name,
    refTag: t.refTag,
    description: t.description,
    defaultTheme: t.defaultTheme,
  })),
  components: SCHOOL_COMPONENTS.map((c) => ({
    id: c.id,
    name: c.name,
    category: c.category,
    description: c.description,
  })),
  themePresets: THEME_PRESETS,
};

async function ensureBrandLogosInProject(store: ProjectStore, extraAssets: string[] = []): Promise<void> {
  const brandAssetsDir = path.join(DATA_DIR, '_brand-kits', 'assets');
  for (const fname of ['logo-adiwiyata.png', 'logo-al-irsyad-color.png', ...extraAssets]) {
    try {
      await fs.access(store.getFullPath(`assets/${fname}`));
    } catch {
      try {
        await store.copyAssetFromPath(path.join(brandAssetsDir, fname), fname);
      } catch {
        // Brand asset not present yet; skip
      }
    }
  }
}

async function createPreviewDataUri(fullPath: string, maxDim = 1080): Promise<string> {
  const buf = await fs.readFile(fullPath);
  const ext = path.extname(fullPath).toLowerCase();
  const mime =
    ext === '.svg'
      ? 'image/svg+xml'
      : ext === '.jpg' || ext === '.jpeg'
        ? 'image/jpeg'
        : ext === '.webp'
          ? 'image/webp'
          : 'image/png';

  // If small enough (< 280 KB) or SVG, return verbatim immediately
  if (ext === '.svg' || buf.length <= 280 * 1024) {
    return `data:${mime};base64,${buf.toString('base64')}`;
  }

  // Downscale large raster previews via Playwright canvas so every single MCP response stays well below 1 MiB
  const srcUrl = `data:${mime};base64,${buf.toString('base64')}`;
  const isPng = ext === '.png';
  const resized = await renderer.runInPage(async (page) => {
    return page.evaluate(
      async ({ src, limit, keepAlpha }) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const scale = Math.min(1, limit / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d')!.drawImage(img, 0, 0, w, h);
        return keepAlpha ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.84);
      },
      { src: srcUrl, limit: maxDim, keepAlpha: isPng }
    );
  });
  return resized;
}

async function buildStudioState(preferredProject?: string): Promise<StudioStatePayload> {
  const projects = await listProjects(DATA_DIR);
  const activeProject =
    preferredProject && projects.includes(preferredProject)
      ? preferredProject
      : projects[0] || null;

  if (!activeProject) {
    return {
      projects,
      activeProject: null,
      projectDir: null,
      artboards: [],
      tweaks: { tweaks: [] },
      ...STATIC_CATALOG,
    };
  }

  const store = new ProjectStore(DATA_DIR, activeProject);
  const manifest = await store.init();
  const tweaks = await store.getTweaks();

  // P0 Fix D1: NEVER inline full base64 images inside buildStudioState!
  // Keeping structuredContent tiny (< 50 KB) prevents hitting Antigravity's 1 MiB MCP App payload cap.
  // The UI hydrates ../assets/* lazily via app_get_asset.
  const artboards = await Promise.all(
    manifest.artboards.map(async (ab) => {
      let rawHtml = '';
      try {
        rawHtml = await store.readRawFile(ab.file);
      } catch {
        rawHtml = '';
      }
      return { ...ab, html: rawHtml, rawHtml };
    })
  );

  return {
    projects,
    activeProject,
    projectDir: store.projectDir,
    artboards,
    tweaks,
    ...STATIC_CATALOG,
  };
}

const server = new Server(
  {
    name: 'design-studio',
    version: '0.2.0',
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: APP_URI,
        name: 'Design Studio Canvas',
        description: 'Interactive multi-artboard HTML/CSS design studio (Canvas, Layers, Properties, Code, Tweaks, Export).',
        mimeType: 'text/html;profile=mcp-app',
        _meta: {
          ui: {
            prefersBorder: false,
            csp: {
              resourceDomains: ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'],
            },
          },
        },
      },
    ],
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri !== APP_URI) {
    throw new Error(`Resource tidak ditemukan: ${request.params.uri}`);
  }
  const html = await fs.readFile(APP_HTML_PATH, 'utf-8');
  return {
    contents: [
      {
        uri: APP_URI,
        mimeType: 'text/html;profile=mcp-app',
        text: html,
      },
    ],
  };
});

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'open_studio',
        title: 'Design Studio',
        description:
          'Buka atau segarkan kanvas visual Design Studio di Side Pane Antigravity. Semua argumen opsional.',
        inputSchema: {
          type: 'object',
          properties: {
            project: {
              type: 'string',
              description: 'Nama proyek opsional yang ingin ditampilkan di kanvas.',
            },
          },
        },
        _meta: PANE_META,
      },
      {
        name: 'list_projects',
        description: 'Lihat daftar semua proyek desain yang tersimpan di Design Studio.',
        inputSchema: { type: 'object', properties: {} },
      },
      {
        name: 'list_files',
        description: 'Lihat daftar file di dalam proyek desain tertentu.',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string', description: 'Nama proyek' },
          },
          required: ['project'],
        },
      },
      {
        name: 'view_file',
        description: 'Baca isi file proyek dengan nomor baris. WAJIB dipanggil sebelum patch_artboard.',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string', description: 'Nama proyek' },
            path: { type: 'string', description: 'Path relatif file, misal "artboards/flyer.html"' },
            start_line: { type: 'integer' },
            end_line: { type: 'integer' },
          },
          required: ['project', 'path'],
        },
      },
      {
        name: 'create_artboard',
        description:
          'Buat artboard HTML/CSS baru di kanvas Design Studio. Defaultnya otomatis membuat versi baru (v2, v3) jika ID sudah ada agar versi lama tidak hilang (set overwrite=true hanya jika memang ingin menimpa).',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string', description: 'Nama proyek (akan dibuat otomatis jika belum ada)' },
            name: { type: 'string', description: 'Nama artboard, misal "Flyer Ujian Praktek"' },
            id: { type: 'string', description: 'Slug ID opsional' },
            width: { type: 'integer', description: 'Lebar dalam px (misal 1080)' },
            height: { type: 'integer', description: 'Tinggi dalam px (misal 1350)' },
            html: { type: 'string', description: 'Dokumen HTML lengkap dengan CSS internal dan data-node-id.' },
            overwrite: { type: 'boolean', description: 'Default false (buat versi baru v2/v3). Set true hanya jika ingin menimpa.' },
          },
          required: ['project', 'name', 'width', 'height', 'html'],
        },
        _meta: UPDATE_VIEW_META,
      },
      {
        name: 'duplicate_artboard',
        description: 'Gandakan artboard yang ada menjadi versi baru (v2, v3) agar aman melakukan revisi besar tanpa menghilangkan versi lama.',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string' },
            artboard_id: { type: 'string' },
            new_name: { type: 'string' },
          },
          required: ['project', 'artboard_id'],
        },
        _meta: UPDATE_VIEW_META,
      },
      {
        name: 'create_from_template',
        description:
          'Buat artboard baru langsung dari salah satu 5 template resmi sekolah (jadwal-asesmen, pengumuman-ujian-motivasi, congrats-prestasi, hari-besar-bingkai-emas, agenda-lomba-hijau-putih) lengkap dengan logo resmi, signature footer bar, dan tema Biru/Hijau.',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string', description: 'Nama proyek tujuan' },
            template_id: {
              type: 'string',
              enum: [
                'jadwal-asesmen',
                'pengumuman-ujian-motivasi',
                'congrats-prestasi',
                'hari-besar-bingkai-emas',
                'agenda-lomba-hijau-putih',
              ],
            },
            name: { type: 'string', description: 'Nama artboard opsional' },
            theme: { type: 'string', enum: ['biru-sekolah', 'hijau-islami'] },
          },
          required: ['project', 'template_id'],
        },
        _meta: UPDATE_VIEW_META,
      },
      {
        name: 'get_school_components',
        description: 'Ambil HTML komponen siap pakai sekolah (logo-pill, signature-footer-green/blue, motto-ribbon, date-badge, schedule-row, quote-bubble, highlight-pill).',
        inputSchema: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID komponen opsional; kosongkan untuk semua komponen.' },
          },
        },
      },
      {
        name: 'patch_artboard',
        description:
          'Edit parsial file artboard secara presisi (str_replace) tanpa merusak bagian lain, lalu segarkan kanvas. Secara default menolak edit pada elemen data-locked="true".',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string', description: 'Nama proyek' },
            path: { type: 'string', description: 'Path relatif, misal "artboards/flyer.html"' },
            old_str: { type: 'string', description: 'Teks lama persis seperti di file (harus unik)' },
            new_str: { type: 'string', description: 'Teks pengganti' },
            allow_locked: { type: 'boolean', description: 'Default false. Set true HANYA jika user eksplisit minta ubah elemen terkunci.' },
          },
          required: ['project', 'path', 'old_str', 'new_str'],
        },
        _meta: UPDATE_VIEW_META,
      },
      {
        name: 'import_asset',
        description:
          'Salin gambar lokal (misal hasil subagent image-generator Antigravity atau logo sekolah) ke folder assets/ proyek. Set remove_bg=true untuk otomatis menghapus latar belakang solid menjadi PNG transparan (anti kotak tempelan!).',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string', description: 'Nama proyek' },
            source_path: { type: 'string', description: 'Path absolut file gambar sumber' },
            filename: { type: 'string', description: 'Nama file tujuan opsional, misal "quran.png"' },
            remove_bg: {
              type: 'boolean',
              description: 'Jika true, otomatis hapus latar belakang solid menjadi PNG transparan + auto-trim.',
            },
            tolerance: {
              type: 'integer',
              description: 'Toleransi warna hapus background (default 38, naikkan ke 50-65 jika latar agak bergradasi).',
            },
          },
          required: ['project', 'source_path'],
        },
      },
      {
        name: 'remove_background',
        description:
          'Hapus latar belakang solid dari gambar aset yang sudah ada di proyek (assets/<file>) menjadi PNG transparan + auto-trim, menjaga bagian putih di dalam objek tetap utuh.',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string' },
            asset_path: { type: 'string', description: 'Path relatif aset, misal "assets/quran.png"' },
            output_filename: { type: 'string', description: 'Nama file output opsional, misal "quran-cutout.png"' },
            tolerance: { type: 'integer', description: 'Toleransi jarak warna (default 38)' },
            feather: { type: 'integer', description: 'Soft edge feathering (default 28)' },
          },
          required: ['project', 'asset_path'],
        },
      },
      {
        name: 'get_design_kit',
        description:
          'Ambil resep CSS/SVG profesional (film grain, pola islami radial-mask, ambient spotlight, contour drop-shadow, gold metallic text, frosted glass card, font pairings) agar desain tidak terlihat datar/kaku.',
        inputSchema: {
          type: 'object',
          properties: {
            category: {
              type: 'string',
              enum: ['all', 'texture', 'pattern', 'lighting', 'typography', 'composition'],
            },
          },
        },
      },
      {
        name: 'save_brand_kit',
        description:
          'Simpan profil Brand Kit (nama sekolah/brand, logo, palet warna resmi, font, motto, website, sosmed) agar otomatis dipakai di desain berikutnya.',
        inputSchema: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            tagline: { type: 'string' },
            website: { type: 'string' },
            socials: { type: 'array', items: { type: 'string' } },
            logo_path: { type: 'string' },
            colors: {
              type: 'object',
              properties: {
                primary: { type: 'string' },
                secondary: { type: 'string' },
                accent: { type: 'string' },
                surface: { type: 'string' },
                textLight: { type: 'string' },
                textDark: { type: 'string' },
              },
              required: ['primary', 'secondary', 'accent'],
            },
            fonts: {
              type: 'object',
              properties: {
                heading: { type: 'string' },
                body: { type: 'string' },
                arabic: { type: 'string' },
              },
              required: ['heading', 'body'],
            },
            notes: { type: 'string' },
          },
          required: ['name', 'colors', 'fonts'],
        },
      },
      {
        name: 'get_brand_kit',
        description: 'Ambil Brand Kit tertentu atau daftar semua Brand Kit tersimpan.',
        inputSchema: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'ID/nama brand opsional; kosongkan untuk melihat semua.' },
          },
        },
      },
      {
        name: 'set_tweaks',
        description: 'Daftarkan variabel desain (warna tema, font, dll) ke tweaks.json agar muncul di tab Tweaks.',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string' },
            artboard_id: { type: 'string' },
            tweaks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  key: { type: 'string' },
                  label: { type: 'string' },
                  type: { type: 'string', enum: ['color', 'text', 'number', 'select'] },
                  value: { type: 'string' },
                  unit: { type: 'string' },
                },
                required: ['key', 'label', 'type', 'value'],
              },
            },
          },
          required: ['project', 'tweaks'],
        },
        _meta: UPDATE_VIEW_META,
      },
      {
        name: 'render_preview',
        description:
          'Render artboard ke PNG menggunakan Playwright headless, cek DOM overflow, dan kembalikan gambar PNG ke Antigravity untuk Visual QA.',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string' },
            artboard_id: { type: 'string' },
            scale: { type: 'integer', description: 'Skala 1 (QA cepat) atau 2 (tajam). Default 1.' },
          },
          required: ['project', 'artboard_id'],
        },
      },
      {
        name: 'export_artboard',
        description: 'Export artboard ke file PNG resolusi tinggi (@2x–4x) atau PDF siap cetak.',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string' },
            artboard_id: { type: 'string' },
            format: { type: 'string', enum: ['png', 'pdf'] },
            scale: { type: 'integer', description: 'Skala 1-4 (untuk PNG). Default 2.' },
          },
          required: ['project', 'artboard_id'],
        },
      },
      {
        name: 'undo_last',
        description: 'Kembalikan perubahan terakhir di proyek dari folder history/.',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string' },
          },
          required: ['project'],
        },
        _meta: UPDATE_VIEW_META,
      },
      // App-only tools (called directly by the MCP App UI)
      {
        name: 'app_get_state',
        description: 'App-only: muat state lengkap proyek & artboard.',
        inputSchema: {
          type: 'object',
          properties: { project: { type: 'string' } },
        },
        _meta: APP_ONLY_META,
      },
      {
        name: 'app_update_html',
        description: 'App-only: simpan edit HTML/CSS dari Inspector, Code, atau Tweaks.',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string' },
            artboard_id: { type: 'string' },
            html: { type: 'string' },
          },
          required: ['project', 'artboard_id', 'html'],
        },
        _meta: APP_ONLY_META,
      },
      {
        name: 'app_export',
        description: 'App-only: export artboard ke PNG/PDF dari tombol Export di UI.',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string' },
            artboard_id: { type: 'string' },
            format: { type: 'string', enum: ['png', 'pdf'] },
            scale: { type: 'integer' },
          },
          required: ['project', 'artboard_id'],
        },
        _meta: APP_ONLY_META,
      },
      {
        name: 'app_create_demo',
        description: 'App-only: buat proyek contoh Flyer Ujian Praktek.',
        inputSchema: { type: 'object', properties: {} },
        _meta: APP_ONLY_META,
      },
      {
        name: 'app_undo',
        description: 'App-only: undo perubahan terakhir di proyek.',
        inputSchema: {
          type: 'object',
          properties: { project: { type: 'string' } },
          required: ['project'],
        },
        _meta: APP_ONLY_META,
      },
      {
        name: 'app_create_artboard',
        description: 'App-only: tambah artboard baru dari UI preset.',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string' },
            name: { type: 'string' },
            width: { type: 'integer' },
            height: { type: 'integer' },
            html: { type: 'string' },
          },
          required: ['project', 'name', 'width', 'height', 'html'],
        },
        _meta: APP_ONLY_META,
      },
      {
        name: 'app_list_assets',
        description: 'App-only: daftar aset proyek & logo Brand Kit beserta thumbnail data URI.',
        inputSchema: {
          type: 'object',
          properties: { project: { type: 'string' } },
          required: ['project'],
        },
        _meta: APP_ONLY_META,
      },
      {
        name: 'app_upload_asset',
        description: 'App-only: upload gambar base64 dari UI ke assets/ (opsional auto hapus background).',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string' },
            filename: { type: 'string' },
            base64: { type: 'string' },
            remove_bg: { type: 'boolean' },
            brand_asset_name: { type: 'string', description: 'Salin dari _brand-kits/assets/<name> jika diisi.' },
          },
          required: ['project'],
        },
        _meta: APP_ONLY_META,
      },
      {
        name: 'app_get_asset',
        description: 'App-only: muat satu file aset sebagai data URI (lazy loading anti limit 1 MiB).',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string' },
            asset_path: { type: 'string', description: 'Misal "assets/quran-rehal.png" atau "../assets/quran-rehal.png"' },
            max_dim: { type: 'integer' },
          },
          required: ['project', 'asset_path'],
        },
        _meta: APP_ONLY_META,
      },
      {
        name: 'app_duplicate_artboard',
        description: 'App-only: buat versi baru (v2/v3) dari artboard aktif.',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string' },
            artboard_id: { type: 'string' },
          },
          required: ['project', 'artboard_id'],
        },
        _meta: APP_ONLY_META,
      },
      {
        name: 'app_create_from_template',
        description: 'App-only: buat artboard dari salah satu 5 template sekolah.',
        inputSchema: {
          type: 'object',
          properties: {
            project: { type: 'string' },
            template_id: { type: 'string' },
            name: { type: 'string' },
            theme: { type: 'string' },
          },
          required: ['project', 'template_id'],
        },
        _meta: APP_ONLY_META,
      },
      {
        name: 'app_get_component',
        description: 'App-only: ambil HTML satu komponen sekolah untuk disisipkan ke artboard.',
        inputSchema: {
          type: 'object',
          properties: {
            id: { type: 'string' },
          },
          required: ['id'],
        },
        _meta: APP_ONLY_META,
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: rawArgs } = request.params;
  const args = (rawArgs ?? {}) as Record<string, unknown>;

  try {
    if (name === 'open_studio' || name === 'app_get_state') {
      const state = await buildStudioState(args.project ? String(args.project) : undefined);
      return {
        content: [
          {
            type: 'text',
            text: state.activeProject
              ? `Design Studio aktif di proyek "${state.activeProject}" (${state.artboards.length} artboard).`
              : 'Design Studio terbuka. Belum ada proyek — buat artboard baru dengan create_artboard atau klik "Buat Contoh Flyer".',
          },
        ],
        structuredContent: state as unknown as Record<string, unknown>,
      };
    }

    if (name === 'list_projects') {
      const projects = await listProjects(DATA_DIR);
      return {
        content: [{ type: 'text', text: JSON.stringify({ projects, dataDir: DATA_DIR }, null, 2) }],
      };
    }

    if (name === 'list_files') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      await store.init();
      const files = await store.listFiles();
      return { content: [{ type: 'text', text: JSON.stringify({ project: store.projectName, files }, null, 2) }] };
    }

    if (name === 'view_file') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      const text = await store.viewFile(
        String(args.path),
        args.start_line ? Number(args.start_line) : undefined,
        args.end_line ? Number(args.end_line) : undefined
      );
      return { content: [{ type: 'text', text }] };
    }

    if (name === 'create_artboard') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      await store.init();
      await ensureBrandLogosInProject(store);
      const entry = await store.createArtboard({
        name: String(args.name),
        id: args.id ? String(args.id) : undefined,
        width: Number(args.width || 1080),
        height: Number(args.height || 1350),
        html: String(args.html),
        overwrite: Boolean(args.overwrite),
      });
      const state = await buildStudioState(store.projectName);
      return {
        content: [
          {
            type: 'text',
            text: `Artboard "${entry.name}" (id="${entry.id}", ${entry.width}x${entry.height}) disimpan ke ${entry.file}. Panggil render_preview untuk Visual QA + Brand Rule Check.`,
          },
        ],
        structuredContent: state as unknown as Record<string, unknown>,
      };
    }

    if (name === 'duplicate_artboard' || name === 'app_duplicate_artboard') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      const entry = await store.duplicateArtboardVersion(
        String(args.artboard_id),
        args.new_name ? String(args.new_name) : undefined
      );
      const state = await buildStudioState(store.projectName);
      return {
        content: [{ type: 'text', text: `Versi baru "${entry.name}" (${entry.id}) berhasil dibuat.` }],
        structuredContent: state as unknown as Record<string, unknown>,
      };
    }

    if (name === 'create_from_template' || name === 'app_create_from_template') {
      const tpl = SCHOOL_TEMPLATES.find((t) => t.id === String(args.template_id));
      if (!tpl) {
        throw new Error(`Template "${String(args.template_id)}" tidak ditemukan.`);
      }
      const store = new ProjectStore(DATA_DIR, String(args.project));
      await store.init();
      const TEMPLATE_ASSETS: Record<string, string[]> = {
        'jadwal-asesmen': ['el-megaphone-3d.png'],
        'pengumuman-ujian-motivasi': ['el-megaphone-3d.png', 'el-study-books-3d.png'],
        'congrats-prestasi': ['bg-congrats-blue.jpg'],
        'hari-besar-bingkai-emas': ['bg-hari-besar-green.jpg'],
        'agenda-lomba-hijau-putih': ['bg-agenda-silk-white.jpg'],
      };
      const extraAssets = TEMPLATE_ASSETS[tpl.id] || [];
      await ensureBrandLogosInProject(store, extraAssets);

      let html = tpl.html;
      let tweaks = tpl.tweaks.map((tw) => ({ ...tw }));
      const themeId = args.theme ? String(args.theme) : tpl.defaultTheme;
      const preset = THEME_PRESETS.find((p) => p.id === themeId);
      if (preset) {
        for (const [k, v] of Object.entries(preset.variables)) {
          const esc = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          html = html.replace(new RegExp(`(${esc}\\s*:\\s*)([^;]+)(;)`), `$1${v}$3`);
          const tItem = tweaks.find((t) => t.key === k);
          if (tItem) tItem.value = v;
        }
      }

      const entry = await store.createArtboard({
        id: tpl.id,
        name: args.name ? String(args.name) : tpl.name,
        width: tpl.width,
        height: tpl.height,
        html,
        overwrite: false,
      });
      await store.setTweaks({ artboardId: entry.id, tweaks });
      const state = await buildStudioState(store.projectName);
      return {
        content: [
          {
            type: 'text',
            text: `Artboard "${entry.name}" (${entry.id}) berhasil dibuat dari template "${tpl.name}" (tema ${themeId}).`,
          },
        ],
        structuredContent: state as unknown as Record<string, unknown>,
      };
    }

    if (name === 'get_school_components' || name === 'app_get_component') {
      if (args.id) {
        const comp = SCHOOL_COMPONENTS.find((c) => c.id === String(args.id));
        if (!comp) throw new Error(`Komponen "${String(args.id)}" tidak ditemukan.`);
        return {
          content: [{ type: 'text', text: JSON.stringify(comp, null, 2) }],
          structuredContent: comp as unknown as Record<string, unknown>,
        };
      }
      return {
        content: [{ type: 'text', text: JSON.stringify(SCHOOL_COMPONENTS, null, 2) }],
      };
    }

    if (name === 'app_get_asset') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      const cleanRel = String(args.asset_path).replace(/\\/g, '/').replace(/^\.\.\//, '');
      const fullPath = store.getFullPath(cleanRel);
      const dataUri = await createPreviewDataUri(fullPath, Number(args.max_dim || 1080));
      return {
        content: [{ type: 'text', text: cleanRel }],
        structuredContent: { assetPath: cleanRel, dataUri },
      };
    }

    if (name === 'patch_artboard') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      await store.strReplace(
        String(args.path),
        String(args.old_str),
        String(args.new_str),
        Boolean(args.allow_locked)
      );
      const state = await buildStudioState(store.projectName);
      return {
        content: [{ type: 'text', text: `Berhasil patch ${String(args.path)}. Panggil render_preview untuk cek hasil.` }],
        structuredContent: state as unknown as Record<string, unknown>,
      };
    }

    if (name === 'import_asset') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      await store.init();
      const relPath = await store.copyAssetFromPath(
        String(args.source_path),
        args.filename ? String(args.filename) : undefined
      );

      if (args.remove_bg) {
        const inputFull = store.getFullPath(relPath);
        const pngRel = relPath.replace(/\.(jpg|jpeg|webp|png)$/i, '') + '.png';
        const outputFull = store.getFullPath(pngRel);
        const bgRes = await removeBackgroundWithPlaywright({
          renderer,
          inputPath: inputFull,
          outputPath: outputFull,
          options: {
            tolerance: args.tolerance ? Number(args.tolerance) : undefined,
          },
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  assetPath: pngRel,
                  htmlSrc: `../${pngRel}`,
                  transparent: true,
                  width: bgRes.width,
                  height: bgRes.height,
                  removedPixelsPercent: bgRes.removedPixelsPercent,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ assetPath: relPath, htmlSrc: `../${relPath}`, transparent: false }, null, 2),
          },
        ],
      };
    }

    if (name === 'remove_background') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      const assetRel = String(args.asset_path);
      const inputFull = store.getFullPath(assetRel);
      const outName = args.output_filename
        ? `assets/${String(args.output_filename).replace(/[^a-zA-Z0-9._-]/g, '-')}`
        : assetRel.replace(/\.(jpg|jpeg|webp|png)$/i, '') + '-cutout.png';
      const outputFull = store.getFullPath(outName);
      const bgRes = await removeBackgroundWithPlaywright({
        renderer,
        inputPath: inputFull,
        outputPath: outputFull,
        options: {
          tolerance: args.tolerance ? Number(args.tolerance) : undefined,
          feather: args.feather ? Number(args.feather) : undefined,
        },
      });
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                assetPath: outName,
                htmlSrc: `../${outName}`,
                width: bgRes.width,
                height: bgRes.height,
                removedPixelsPercent: bgRes.removedPixelsPercent,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    if (name === 'get_design_kit') {
      const cat = String(args.category || 'all');
      const items =
        cat === 'all' ? DESIGN_KIT_RECIPES : DESIGN_KIT_RECIPES.filter((r) => r.category === cat);
      return {
        content: [{ type: 'text', text: JSON.stringify(items, null, 2) }],
      };
    }

    if (name === 'save_brand_kit') {
      const saved = await brandKitStore.save({
        id: args.id ? String(args.id) : undefined,
        name: String(args.name),
        tagline: args.tagline ? String(args.tagline) : undefined,
        website: args.website ? String(args.website) : undefined,
        socials: Array.isArray(args.socials) ? args.socials.map(String) : undefined,
        logoPath: args.logo_path ? String(args.logo_path) : undefined,
        colors: args.colors as BrandKit['colors'],
        fonts: args.fonts as BrandKit['fonts'],
        notes: args.notes ? String(args.notes) : undefined,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(saved, null, 2) }],
      };
    }

    if (name === 'get_brand_kit') {
      if (args.id) {
        const kit = await brandKitStore.get(String(args.id));
        return {
          content: [{ type: 'text', text: kit ? JSON.stringify(kit, null, 2) : 'Brand kit tidak ditemukan.' }],
        };
      }
      const list = await brandKitStore.list();
      return {
        content: [{ type: 'text', text: JSON.stringify(list, null, 2) }],
      };
    }

    if (name === 'set_tweaks') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      await store.init();
      await store.setTweaks({
        artboardId: args.artboard_id ? String(args.artboard_id) : undefined,
        tweaks: Array.isArray(args.tweaks) ? (args.tweaks as TweaksFile['tweaks']) : [],
      });
      const state = await buildStudioState(store.projectName);
      return {
        content: [{ type: 'text', text: 'Tweaks berhasil disimpan ke tweaks.json.' }],
        structuredContent: state as unknown as Record<string, unknown>,
      };
    }

    if (name === 'render_preview') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      const manifest = await store.getManifest();
      const ab = manifest.artboards.find((a) => a.id === String(args.artboard_id)) || manifest.artboards[0];
      if (!ab) throw new Error(`Artboard "${String(args.artboard_id)}" tidak ditemukan.`);

      const res = await renderer.renderArtboard({
        store,
        artboard: ab,
        format: 'png',
        scale: Number(args.scale || 1),
        outputFileName: `${ab.id}-qa-preview.png`,
        includeBase64: true,
      });

      const content: Array<{ type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string }> = [
        {
          type: 'text',
          text: JSON.stringify(
            {
              artboardId: ab.id,
              outputPath: res.outputPath,
              metrics: res.metrics,
            },
            null,
            2
          ),
        },
      ];

      if (res.base64Png) {
        content.push({
          type: 'image',
          data: res.base64Png,
          mimeType: 'image/png',
        });
      }

      return { content };
    }

    if (name === 'export_artboard' || name === 'app_export') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      const manifest = await store.getManifest();
      const ab = manifest.artboards.find((a) => a.id === String(args.artboard_id)) || manifest.artboards[0];
      if (!ab) throw new Error(`Artboard "${String(args.artboard_id)}" tidak ditemukan.`);

      const format = args.format === 'pdf' ? 'pdf' : 'png';
      const scale = Number(args.scale || 2);
      const res = await renderer.renderArtboard({ store, artboard: ab, format, scale });

      return {
        content: [
          {
            type: 'text',
            text: `Export berhasil: ${res.outputPath} (overflow=${res.metrics.hasDocumentOverflow})`,
          },
        ],
        structuredContent: {
          outputPath: res.outputPath,
          format: res.format,
          scale: res.scale,
          metrics: res.metrics,
        },
      };
    }

    if (name === 'undo_last' || name === 'app_undo') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      const restored = await store.undoLast();
      const state = await buildStudioState(store.projectName);
      return {
        content: [
          {
            type: 'text',
            text: restored
              ? `Berhasil undo: ${restored.restored}`
              : 'Tidak ada riwayat snapshot untuk di-undo.',
          },
        ],
        structuredContent: state as unknown as Record<string, unknown>,
      };
    }

    if (name === 'app_create_artboard') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      await store.init();
      await store.createArtboard({
        name: String(args.name),
        width: Number(args.width || 1080),
        height: Number(args.height || 1350),
        html: String(args.html),
      });
      const state = await buildStudioState(store.projectName);
      return {
        content: [{ type: 'text', text: `Artboard "${String(args.name)}" ditambahkan.` }],
        structuredContent: state as unknown as Record<string, unknown>,
      };
    }

    if (name === 'app_list_assets') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      await store.init();
      const readAssetDir = async (dir: string, source: 'project' | 'brand') => {
        const items: Array<{ name: string; source: 'project' | 'brand'; htmlSrc: string; dataUri: string }> = [];
        try {
          const files = (await fs.readdir(dir)).filter((f) => /\.(png|jpe?g|webp|svg)$/i.test(f)).sort();
          for (const f of files) {
            const full = path.join(dir, f);
            // Small 220px thumbnails so app_list_assets ALWAYS stays far below 1 MiB even with 20+ photos
            const dataUri = await createPreviewDataUri(full, 220);
            items.push({
              name: f,
              source,
              htmlSrc: `../assets/${f}`,
              dataUri,
            });
          }
        } catch {
          // dir may not exist yet
        }
        return items;
      };

      const projectAssets = await readAssetDir(store.getFullPath('assets'), 'project');
      const brandAssets = await readAssetDir(path.join(DATA_DIR, '_brand-kits', 'assets'), 'brand');
      return {
        content: [{ type: 'text', text: `${projectAssets.length} aset proyek, ${brandAssets.length} aset brand.` }],
        structuredContent: { projectAssets, brandAssets },
      };
    }

    if (name === 'app_upload_asset') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      await store.init();

      if (args.brand_asset_name) {
        const bName = path.basename(String(args.brand_asset_name));
        const srcFull = path.join(DATA_DIR, '_brand-kits', 'assets', bName);
        const rel = await store.copyAssetFromPath(srcFull, bName);
        return {
          content: [{ type: 'text', text: `Aset brand disalin: ${rel}` }],
          structuredContent: { assetPath: rel, htmlSrc: `../${rel}`, name: path.basename(rel) },
        };
      }

      const safeName = String(args.filename || `upload-${Date.now()}.png`).replace(/[^a-zA-Z0-9._-]/g, '-');
      const buf = Buffer.from(String(args.base64 || ''), 'base64');
      const rawRel = `assets/${safeName}`;
      const rawFull = store.getFullPath(rawRel);
      await fs.writeFile(rawFull, buf);

      let finalRel = rawRel;
      if (args.remove_bg) {
        const pngRel = rawRel.replace(/\.(jpg|jpeg|webp|png)$/i, '') + '-cutout.png';
        const outFull = store.getFullPath(pngRel);
        await removeBackgroundWithPlaywright({
          renderer,
          inputPath: rawFull,
          outputPath: outFull,
          options: { tolerance: 38, feather: 26, autoTrim: true },
        });
        finalRel = pngRel;
      }

      return {
        content: [{ type: 'text', text: `Upload berhasil: ${finalRel}` }],
        structuredContent: { assetPath: finalRel, htmlSrc: `../${finalRel}`, name: path.basename(finalRel) },
      };
    }

    if (name === 'app_update_html') {
      const store = new ProjectStore(DATA_DIR, String(args.project));
      await store.updateArtboardHtml(String(args.artboard_id), String(args.html));
      const state = await buildStudioState(store.projectName);
      return {
        content: [{ type: 'text', text: 'Perubahan tersimpan.' }],
        structuredContent: state as unknown as Record<string, unknown>,
      };
    }

    if (name === 'app_create_demo') {
      const store = new ProjectStore(DATA_DIR, 'flyer-ujian-demo');
      await store.init();
      const ab = await store.createArtboard({
        id: 'flyer-ujian-praktek',
        name: 'Flyer Ujian Praktek Kamis',
        width: 1080,
        height: 1350,
        html: DEMO_FLYER_HTML,
      });
      await store.setTweaks({
        artboardId: ab.id,
        tweaks: [
          { key: '--bg-top', label: 'Warna Latar Atas', type: 'color', value: '#075e3c' },
          { key: '--bg-bottom', label: 'Warna Latar Bawah', type: 'color', value: '#033422' },
          { key: '--accent-gold', label: 'Warna Aksen Emas', type: 'color', value: '#f5c84c' },
        ],
      });
      const state = await buildStudioState(store.projectName);
      return {
        content: [{ type: 'text', text: 'Proyek demo berhasil dibuat.' }],
        structuredContent: state as unknown as Record<string, unknown>,
      };
    }

    throw new Error(`Tool tidak dikenal: ${name}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      isError: true,
      content: [{ type: 'text', text: `Error: ${message}` }],
    };
  }
});

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

process.on('SIGINT', async () => {
  await renderer.close();
  process.exit(0);
});

main().catch((err) => {
  console.error('MCP Server fatal error:', err);
  process.exit(1);
});
