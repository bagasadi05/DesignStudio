import fs from 'node:fs/promises';
import path from 'node:path';
import type { ArtboardRenderer } from './renderer.js';

export interface RemoveBgOptions {
  /** Color distance tolerance (0-255). Default 38 works well for solid white/studio backgrounds. */
  tolerance?: number;
  /** Soft edge feathering range beyond tolerance. Default 28. */
  feather?: number;
  /** Auto-crop transparent padding around the subject. Default true. */
  autoTrim?: boolean;
}

export interface RemoveBgResult {
  outputPath: string;
  originalWidth: number;
  originalHeight: number;
  width: number;
  height: number;
  removedPixelsPercent: number;
}

/**
 * Removes solid/studio backgrounds from raster illustrations using border-connected
 * BFS flood-fill + soft alpha feathering + optional tight bounding-box trim,
 * powered by Playwright's headless Canvas (zero external model downloads, 100% offline).
 *
 * Because it floods inward from the image borders, interior white areas (e.g., pages
 * of an open book/Al-Qur'an or white highlights) are preserved intact.
 */
export async function removeBackgroundWithPlaywright(params: {
  renderer: ArtboardRenderer;
  inputPath: string;
  outputPath: string;
  options?: RemoveBgOptions;
}): Promise<RemoveBgResult> {
  const tolerance = params.options?.tolerance ?? 38;
  const feather = params.options?.feather ?? 28;
  const autoTrim = params.options?.autoTrim ?? true;

  const rawBuf = await fs.readFile(params.inputPath);
  const ext = path.extname(params.inputPath).toLowerCase();
  const mime =
    ext === '.jpg' || ext === '.jpeg'
      ? 'image/jpeg'
      : ext === '.webp'
        ? 'image/webp'
        : 'image/png';
  const dataUrl = `data:${mime};base64,${rawBuf.toString('base64')}`;

  const result = await params.renderer.runInPage(async (page) => {
    return page.evaluate(
      async ({ src, tol, feath, trim }) => {
        const img = new Image();
        img.src = src;
        await img.decode();

        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(img, 0, 0);

        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        // Sample border pixels to estimate the dominant background color
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let samples = 0;
        const samplePx = (x: number, y: number) => {
          const idx = (y * w + x) * 4;
          if (data[idx + 3] < 20) return;
          sumR += data[idx];
          sumG += data[idx + 1];
          sumB += data[idx + 2];
          samples++;
        };
        const stepX = Math.max(1, Math.floor(w / 40));
        const stepY = Math.max(1, Math.floor(h / 40));
        for (let x = 0; x < w; x += stepX) {
          samplePx(x, 0);
          samplePx(x, h - 1);
        }
        for (let y = 0; y < h; y += stepY) {
          samplePx(0, y);
          samplePx(w - 1, y);
        }

        const bgR = samples ? sumR / samples : 255;
        const bgG = samples ? sumG / samples : 255;
        const bgB = samples ? sumB / samples : 255;

        const colorDist = (idx: number) => {
          const dr = data[idx] - bgR;
          const dg = data[idx + 1] - bgG;
          const db = data[idx + 2] - bgB;
          // Weighted Euclidean distance (closer to human perception)
          return Math.sqrt(0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db);
        };

        const visited = new Uint8Array(w * h);
        const isBg = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const maxDist = tol + feath;

        const tryEnqueue = (x: number, y: number) => {
          const p = y * w + x;
          if (visited[p]) return;
          const idx = p * 4;
          if (data[idx + 3] < 10 || colorDist(idx) <= maxDist) {
            visited[p] = 1;
            queue[tail++] = p;
          }
        };

        // Seed BFS from all 4 borders
        for (let x = 0; x < w; x++) {
          tryEnqueue(x, 0);
          tryEnqueue(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          tryEnqueue(0, y);
          tryEnqueue(w - 1, y);
        }

        let removedCount = 0;
        while (head < tail) {
          const p = queue[head++];
          const idx = p * 4;
          const d = colorDist(idx);

          if (d <= tol) {
            data[idx + 3] = 0;
            isBg[p] = 1;
            removedCount++;
          } else {
            // Soft feathered alpha transition along subject edges
            const ratio = Math.min(1, Math.max(0, (d - tol) / Math.max(1, feath)));
            data[idx + 3] = Math.round(data[idx + 3] * ratio * ratio);
          }

          // Only continue flood-fill through confident background pixels
          if (d <= tol + feath * 0.45) {
            const x = p % w;
            const y = (p - x) / w;
            if (x > 0) tryEnqueue(x - 1, y);
            if (x < w - 1) tryEnqueue(x + 1, y);
            if (y > 0) tryEnqueue(x, y - 1);
            if (y < h - 1) tryEnqueue(x, y + 1);
          }
        }

        ctx.putImageData(imgData, 0, 0);

        let outW = w;
        let outH = h;
        let finalCanvas = canvas;

        if (trim) {
          let minX = w;
          let minY = h;
          let maxX = 0;
          let maxY = 0;
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              if (data[(y * w + x) * 4 + 3] > 16) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
          if (maxX > minX && maxY > minY) {
            const pad = 8;
            const sx = Math.max(0, minX - pad);
            const sy = Math.max(0, minY - pad);
            const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
            const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);
            const cropped = document.createElement('canvas');
            cropped.width = sw;
            cropped.height = sh;
            cropped.getContext('2d')!.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
            finalCanvas = cropped;
            outW = sw;
            outH = sh;
          }
        }

        const outDataUrl = finalCanvas.toDataURL('image/png');
        return {
          base64: outDataUrl.split(',')[1],
          originalWidth: w,
          originalHeight: h,
          width: outW,
          height: outH,
          removedPixelsPercent: Math.round((removedCount / (w * h)) * 1000) / 10,
        };
      },
      { src: dataUrl, tol: tolerance, feath: feather, trim: autoTrim }
    );
  });

  await fs.mkdir(path.dirname(params.outputPath), { recursive: true });
  await fs.writeFile(params.outputPath, Buffer.from(result.base64, 'base64'));

  return {
    outputPath: params.outputPath,
    originalWidth: result.originalWidth,
    originalHeight: result.originalHeight,
    width: result.width,
    height: result.height,
    removedPixelsPercent: result.removedPixelsPercent,
  };
}
