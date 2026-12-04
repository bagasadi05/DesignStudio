import fs from 'node:fs/promises';
import path from 'node:path';
import type { ArtboardEntry, CanvasManifest, TweaksFile } from './types.js';

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'untitled'
  );
}

export async function listProjects(projectsRoot: string): Promise<string[]> {
  await fs.mkdir(projectsRoot, { recursive: true });
  const entries = await fs.readdir(projectsRoot, { withFileTypes: true });
  return entries
    .filter((e) => e.isDirectory() && !e.name.startsWith('_'))
    .map((e) => e.name)
    .sort();
}

export class ProjectStore {
  readonly projectDir: string;
  readonly projectName: string;

  constructor(projectsRoot: string, projectName: string) {
    this.projectName = slugify(projectName);
    this.projectDir = path.join(projectsRoot, this.projectName);
  }

  private resolveSafe(relPath: string): string {
    const normalized = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
    const full = path.resolve(this.projectDir, normalized);
    if (!full.startsWith(this.projectDir)) {
      throw new Error(`Path tidak diizinkan di luar direktori proyek: ${relPath}`);
    }
    return full;
  }

  async init(): Promise<CanvasManifest> {
    await fs.mkdir(path.join(this.projectDir, 'artboards'), { recursive: true });
    await fs.mkdir(path.join(this.projectDir, 'assets'), { recursive: true });
    await fs.mkdir(path.join(this.projectDir, 'exports'), { recursive: true });
    await fs.mkdir(path.join(this.projectDir, 'history'), { recursive: true });

    const manifestPath = this.resolveSafe('canvas.json');
    try {
      const raw = await fs.readFile(manifestPath, 'utf-8');
      return JSON.parse(raw) as CanvasManifest;
    } catch {
      const now = new Date().toISOString();
      const manifest: CanvasManifest = {
        projectName: this.projectName,
        createdAt: now,
        updatedAt: now,
        artboards: [],
      };
      await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
      return manifest;
    }
  }

  async getManifest(): Promise<CanvasManifest> {
    const raw = await fs.readFile(this.resolveSafe('canvas.json'), 'utf-8');
    return JSON.parse(raw) as CanvasManifest;
  }

  async saveManifest(manifest: CanvasManifest): Promise<void> {
    manifest.updatedAt = new Date().toISOString();
    await fs.writeFile(
      this.resolveSafe('canvas.json'),
      JSON.stringify(manifest, null, 2),
      'utf-8'
    );
  }

  async listFiles(): Promise<string[]> {
    const results: string[] = [];
    const walk = async (dir: string, prefix = '') => {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name === 'history') continue;
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
          await walk(path.join(dir, entry.name), rel);
        } else {
          results.push(rel);
        }
      }
    };
    await walk(this.projectDir);
    return results.sort();
  }

  async viewFile(relPath: string, startLine?: number, endLine?: number): Promise<string> {
    const full = this.resolveSafe(relPath);
    const content = await fs.readFile(full, 'utf-8');
    const lines = content.split(/\r?\n/);
    const start = Math.max(1, startLine ?? 1);
    const end = Math.min(lines.length, endLine ?? lines.length);
    return lines
      .slice(start - 1, end)
      .map((line, i) => `${start + i}: ${line}`)
      .join('\n');
  }

  async readRawFile(relPath: string): Promise<string> {
    return fs.readFile(this.resolveSafe(relPath), 'utf-8');
  }

  async snapshot(relPath: string): Promise<void> {
    const full = this.resolveSafe(relPath);
    try {
      const content = await fs.readFile(full, 'utf-8');
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const safeName = relPath.replace(/[\\/]/g, '__');
      const snapPath = path.join(this.projectDir, 'history', `${stamp}__${safeName}`);
      await fs.writeFile(snapPath, content, 'utf-8');
    } catch {
      // File didn't exist yet
    }
  }

  async undoLast(): Promise<{ restored: string; fromSnapshot: string } | null> {
    const historyDir = path.join(this.projectDir, 'history');
    const files = (await fs.readdir(historyDir)).sort().reverse();
    if (files.length === 0) return null;

    const latest = files[0];
    const parts = latest.split('__');
    if (parts.length < 2) return null;
    const relPath = parts.slice(1).join('/');
    const snapFull = path.join(historyDir, latest);
    const content = await fs.readFile(snapFull, 'utf-8');
    await fs.writeFile(this.resolveSafe(relPath), content, 'utf-8');
    await fs.unlink(snapFull);
    return { restored: relPath, fromSnapshot: latest };
  }

  async createArtboard(params: {
    name: string;
    width: number;
    height: number;
    html: string;
    id?: string;
    overwrite?: boolean;
  }): Promise<ArtboardEntry> {
    const manifest = await this.getManifest();
    let baseId = slugify(params.id || params.name);
    let id = baseId;
    let displayName = params.name;

    // P0 Versioning: if an artboard with this ID exists and overwrite is NOT explicitly true,
    // auto-create a new version (e.g. flyer-v2, flyer-v3) so previous work is never silently lost!
    const existingIdx = manifest.artboards.findIndex((a) => a.id === id);
    if (existingIdx >= 0 && !params.overwrite) {
      const cleanBase = baseId.replace(/-v\d+$/, '');
      let v = 2;
      while (manifest.artboards.some((a) => a.id === `${cleanBase}-v${v}`)) {
        v++;
      }
      id = `${cleanBase}-v${v}`;
      if (!/\bv\d+\b/i.test(displayName)) {
        displayName = `${displayName} (v${v})`;
      }
    }

    const file = `artboards/${id}.html`;
    const full = this.resolveSafe(file);

    await this.snapshot(file);
    await fs.writeFile(full, params.html, 'utf-8');

    const targetIdx = manifest.artboards.findIndex((a) => a.id === id);
    const nextX =
      targetIdx >= 0
        ? manifest.artboards[targetIdx].x
        : manifest.artboards.reduce((max, a) => Math.max(max, a.x + a.width + 80), 0);

    const entry: ArtboardEntry = {
      id,
      name: displayName,
      file,
      width: params.width,
      height: params.height,
      x: nextX,
      y: targetIdx >= 0 ? manifest.artboards[targetIdx].y : 0,
      updatedAt: new Date().toISOString(),
    };

    if (targetIdx >= 0) {
      manifest.artboards[targetIdx] = entry;
    } else {
      manifest.artboards.push(entry);
    }

    await this.saveManifest(manifest);
    return entry;
  }

  async duplicateArtboardVersion(sourceArtboardId: string, newName?: string): Promise<ArtboardEntry> {
    const manifest = await this.getManifest();
    const source = manifest.artboards.find((a) => a.id === sourceArtboardId);
    if (!source) {
      throw new Error(`Artboard "${sourceArtboardId}" tidak ditemukan.`);
    }
    const html = await this.readRawFile(source.file);
    const cleanName = (newName || source.name).replace(/\s*\(v\d+\)$/i, '');
    return this.createArtboard({
      id: source.id,
      name: cleanName,
      width: source.width,
      height: source.height,
      html,
      overwrite: false,
    });
  }

  async updateArtboardHtml(artboardId: string, html: string): Promise<ArtboardEntry> {
    const manifest = await this.getManifest();
    const entry = manifest.artboards.find((a) => a.id === artboardId);
    if (!entry) {
      throw new Error(`Artboard "${artboardId}" tidak ditemukan.`);
    }
    await this.snapshot(entry.file);
    await fs.writeFile(this.resolveSafe(entry.file), html, 'utf-8');
    entry.updatedAt = new Date().toISOString();
    await this.saveManifest(manifest);
    return entry;
  }

  async strReplace(
    relPath: string,
    oldStr: string,
    newStr: string,
    allowLocked = false
  ): Promise<{ occurrences: number }> {
    const full = this.resolveSafe(relPath);
    const content = await fs.readFile(full, 'utf-8');

    const count = content.split(oldStr).length - 1;
    if (count === 0) {
      throw new Error(
        `old_str tidak ditemukan di ${relPath}. Panggil view_file terlebih dahulu untuk melihat isi persisnya.`
      );
    }
    if (count > 1) {
      throw new Error(
        `old_str cocok di ${count} tempat pada ${relPath}. Sertakan lebih banyak baris konteks agar unik.`
      );
    }

    const matchIdx = content.indexOf(oldStr);
    const beforeSlice = content.slice(Math.max(0, matchIdx - 1800), matchIdx);
    const insideLockedTag =
      /data-locked=["']true["']/i.test(oldStr) ||
      (/data-locked=["']true["']/i.test(beforeSlice) && !/<\/(div|footer|header|section)>/i.test(beforeSlice.slice(beforeSlice.lastIndexOf('data-locked'))));

    if (!allowLocked && insideLockedTag) {
      throw new Error(
        `Blok ini dikunci (data-locked="true") untuk melindungi logo/motto/footer resmi. Jangan ubah kecuali user meminta secara eksplisit (allow_locked=true).`
      );
    }

    await this.snapshot(relPath);
    const updated = content.replace(oldStr, newStr);
    await fs.writeFile(full, updated, 'utf-8');

    const manifest = await this.getManifest();
    const artboard = manifest.artboards.find((a) => a.file === relPath.replace(/\\/g, '/'));
    if (artboard) {
      artboard.updatedAt = new Date().toISOString();
      await this.saveManifest(manifest);
    }

    return { occurrences: 1 };
  }

  async copyAssetFromPath(sourcePath: string, targetFilename?: string): Promise<string> {
    const filename = (targetFilename || path.basename(sourcePath)).replace(/[^a-zA-Z0-9._-]/g, '-');
    const relPath = `assets/${filename}`;
    const buf = await fs.readFile(sourcePath);
    await fs.writeFile(this.resolveSafe(relPath), buf);
    return relPath;
  }

  async getTweaks(): Promise<TweaksFile> {
    try {
      const raw = await fs.readFile(this.resolveSafe('tweaks.json'), 'utf-8');
      return JSON.parse(raw) as TweaksFile;
    } catch {
      return { tweaks: [] };
    }
  }

  async setTweaks(tweaksFile: TweaksFile): Promise<string> {
    const relPath = 'tweaks.json';
    await this.snapshot(relPath);
    await fs.writeFile(this.resolveSafe(relPath), JSON.stringify(tweaksFile, null, 2), 'utf-8');
    return relPath;
  }

  /**
   * Inline local ../assets/* images as data URIs so the sandboxed MCP App UI
   * can render local illustrations without needing file:// access.
   */
  async inlineLocalAssets(html: string): Promise<string> {
    const regex = /src=["'](?:\.\.\/)?(assets\/[^"']+)["']/g;
    const matches = [...html.matchAll(regex)];
    let result = html;
    for (const m of matches) {
      const relAsset = m[1];
      try {
        const buf = await fs.readFile(this.resolveSafe(relAsset));
        const ext = path.extname(relAsset).toLowerCase();
        const mime =
          ext === '.svg'
            ? 'image/svg+xml'
            : ext === '.jpg' || ext === '.jpeg'
              ? 'image/jpeg'
              : ext === '.webp'
                ? 'image/webp'
                : 'image/png';
        const dataUri = `data:${mime};base64,${buf.toString('base64')}`;
        result = result.replace(m[0], `src="${dataUri}"`);
      } catch {
        // Leave unchanged if missing
      }
    }
    return result;
  }

  getFullPath(relPath: string): string {
    return this.resolveSafe(relPath);
  }
}
