import path from 'node:path';
import { ProjectStore } from '../core/project-store.js';
import { ArtboardRenderer } from '../core/renderer.js';
import { DEMO_FLYER_HTML } from './demo-template.js';

const projectsRoot = path.resolve(process.cwd(), 'projects');

async function main(): Promise<void> {
  const [command = 'demo', projectName = 'flyer-ujian-demo', formatArg = 'png'] = process.argv.slice(2);
  const renderer = new ArtboardRenderer();

  try {
    if (command === 'demo') {
      const store = new ProjectStore(projectsRoot, 'flyer-ujian-demo');
      await store.init();
      const artboard = await store.createArtboard({
        id: 'flyer-ujian-praktek',
        name: 'Flyer Ujian Praktek Kamis',
        width: 1080,
        height: 1350,
        html: DEMO_FLYER_HTML,
      });
      await store.setTweaks({
        artboardId: artboard.id,
        tweaks: [
          { key: '--bg-top', label: 'Warna Latar Atas', type: 'color', value: '#075e3c' },
          { key: '--bg-bottom', label: 'Warna Latar Bawah', type: 'color', value: '#033422' },
          { key: '--accent-gold', label: 'Warna Aksen Emas', type: 'color', value: '#f5c84c' },
        ],
      });
      const png = await renderer.renderArtboard({ store, artboard, format: 'png', scale: 2 });
      const pdf = await renderer.renderArtboard({ store, artboard, format: 'pdf', scale: 2 });
      console.log(`Demo rendered:\n- PNG: ${png.outputPath}\n- PDF: ${pdf.outputPath}`);
      return;
    }

    if (command === 'render') {
      const store = new ProjectStore(projectsRoot, projectName);
      const manifest = await store.getManifest();
      const format = formatArg === 'pdf' ? 'pdf' : 'png';
      for (const ab of manifest.artboards) {
        const res = await renderer.renderArtboard({ store, artboard: ab, format, scale: 2 });
        console.log(`Rendered ${ab.id} -> ${res.outputPath}`);
      }
      return;
    }

    console.log('Usage: npm run demo  |  tsx src/cli/index.ts render <project> [png|pdf]');
  } finally {
    await renderer.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
