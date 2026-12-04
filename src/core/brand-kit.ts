import fs from 'node:fs/promises';
import path from 'node:path';

export interface BrandKit {
  id: string;
  name: string;
  tagline?: string;
  website?: string;
  socials?: string[];
  logoPath?: string; // absolute or stored in _brand-kits/assets/
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    surface?: string;
    textLight?: string;
    textDark?: string;
  };
  fonts: {
    heading: string;
    body: string;
    arabic?: string;
  };
  notes?: string;
  updatedAt: string;
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'default-brand'
  );
}

export class BrandKitStore {
  private readonly rootDir: string;

  constructor(dataDir: string) {
    this.rootDir = path.join(dataDir, '_brand-kits');
  }

  async save(kit: Omit<BrandKit, 'id' | 'updatedAt'> & { id?: string }): Promise<BrandKit> {
    await fs.mkdir(this.rootDir, { recursive: true });
    const id = slugify(kit.id || kit.name);
    const full: BrandKit = {
      ...kit,
      id,
      updatedAt: new Date().toISOString(),
    };
    await fs.writeFile(path.join(this.rootDir, `${id}.json`), JSON.stringify(full, null, 2), 'utf-8');
    return full;
  }

  async get(idOrName: string): Promise<BrandKit | null> {
    const id = slugify(idOrName);
    try {
      const raw = await fs.readFile(path.join(this.rootDir, `${id}.json`), 'utf-8');
      return JSON.parse(raw) as BrandKit;
    } catch {
      return null;
    }
  }

  async list(): Promise<BrandKit[]> {
    await fs.mkdir(this.rootDir, { recursive: true });
    const files = (await fs.readdir(this.rootDir)).filter((f) => f.endsWith('.json')).sort();
    const kits: BrandKit[] = [];
    for (const f of files) {
      try {
        const raw = await fs.readFile(path.join(this.rootDir, f), 'utf-8');
        kits.push(JSON.parse(raw) as BrandKit);
      } catch {
        // skip invalid
      }
    }
    return kits;
  }
}
