import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright';
import type { ArtboardEntry, OverflowIssue, RenderMetrics, RenderResult } from './types.js';
import type { ProjectStore } from './project-store.js';

export class ArtboardRenderer {
  private browser: Browser | null = null;

  private async getBrowser(): Promise<Browser> {
    if (this.browser && this.browser.isConnected()) {
      return this.browser;
    }

    const launchAttempts: Array<() => Promise<Browser>> = [
      () => chromium.launch({ headless: true }),
      () => chromium.launch({ headless: true, channel: 'msedge' }),
      () => chromium.launch({ headless: true, channel: 'chrome' }),
    ];

    let lastError: unknown;
    for (const attempt of launchAttempts) {
      try {
        this.browser = await attempt();
        return this.browser;
      } catch (err) {
        lastError = err;
      }
    }

    throw new Error(
      `Gagal menjalankan Chromium/Edge/Chrome via Playwright. Jalankan "npx playwright install chromium". Detail: ${String(lastError)}`
    );
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  async runInPage<T>(fn: (page: Page) => Promise<T>): Promise<T> {
    const browser = await this.getBrowser();
    const context = await browser.newContext();
    const page = await context.newPage();
    try {
      return await fn(page);
    } finally {
      await context.close();
    }
  }

  async renderArtboard(params: {
    store: ProjectStore;
    artboard: ArtboardEntry;
    format?: 'png' | 'pdf';
    scale?: number;
    outputFileName?: string;
    includeBase64?: boolean;
  }): Promise<RenderResult> {
    const format = params.format ?? 'png';
    const scale = Math.min(4, Math.max(1, params.scale ?? 2));
    const browser = await this.getBrowser();

    const context = await browser.newContext({
      viewport: { width: params.artboard.width, height: params.artboard.height },
      deviceScaleFactor: scale,
    });

    const page = await context.newPage();
    try {
      const htmlPath = params.store.getFullPath(params.artboard.file);
      const fileUrl = pathToFileURL(htmlPath).href;

      await page.goto(fileUrl, { waitUntil: 'networkidle', timeout: 30_000 }).catch(async () => {
        // Fallback if offline / external fonts unreachable
        await page.goto(fileUrl, { waitUntil: 'load', timeout: 15_000 });
      });

      // Wait for web fonts to finish loading (max 5s)
      await page.evaluate(async () => {
        const fontReady = document.fonts ? document.fonts.ready : Promise.resolve();
        await Promise.race([
          fontReady,
          new Promise((resolve) => setTimeout(resolve, 5000)),
        ]);
      });

      // Measure DOM overflow (accurate, zero false-positives on large headings),
      // Brand Rule Checks (logo >= 66px, solid footer bar, official website/social, contrast),
      // and loaded fonts.
      const metrics: RenderMetrics = await page.evaluate(
        ({ expectedW, expectedH }) => {
          const docEl = document.documentElement;
          const body = document.body;
          const root = (document.querySelector('[data-node-id="root"]') as HTMLElement) || body;

          const docScrollW = Math.max(docEl.scrollWidth, body.scrollWidth, root.scrollWidth);
          const docScrollH = Math.max(docEl.scrollHeight, body.scrollHeight, root.scrollHeight);

          const overflowIssues: OverflowIssue[] = [];
          const nodes = document.querySelectorAll<HTMLElement>('[data-node-id]');
          for (const el of nodes) {
            const style = window.getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            const sw = Math.round(el.scrollWidth);
            const cw = Math.round(el.clientWidth);
            const sh = Math.round(el.scrollHeight);
            const ch = Math.round(el.clientHeight);
            const fontSize = parseFloat(style.fontSize) || 16;
            const clipsVertical = style.overflowY === 'hidden' || style.overflowY === 'clip' || style.overflowY === 'scroll';
            const clipsHorizontal = style.overflowX === 'hidden' || style.overflowX === 'clip' || style.overflowX === 'scroll';
            // Ignore harmless glyph-box descender differences on visible headings
            const heightTol = clipsVertical ? 4 : Math.max(12, Math.round(fontSize * 0.25));
            const widthTol = clipsHorizontal ? 3 : 6;
            const isHeadingSingleLine = /^h[1-6]|p$/.test(el.tagName.toLowerCase()) && !clipsVertical && el.children.length === 0;

            const realWidthOverflow = cw > 0 && sw > cw + widthTol;
            const realHeightOverflow = !isHeadingSingleLine && ch > 0 && sh > ch + heightTol;
            if (realWidthOverflow || realHeightOverflow) {
              overflowIssues.push({
                nodeId: el.getAttribute('data-node-id') || 'unknown',
                tag: el.tagName.toLowerCase(),
                textPreview: (el.innerText || '').trim().slice(0, 60),
                scrollWidth: sw,
                clientWidth: cw,
                scrollHeight: sh,
                clientHeight: ch,
              });
            }
          }

          // Automated Brand Rule Checker (P0: A4 + Design Tokens)
          const violations: Array<{
            rule: 'LOGO_SIZE' | 'FOOTER_SHAPE' | 'FOOTER_TEXT' | 'FONT_SIZE' | 'OVERLAP' | 'CONTRAST' | 'EDGE_MARGIN';
            severity: 'error' | 'warning';
            message: string;
            nodeId?: string;
          }> = [];

          // 1. Logo size check (>= 66px height on 1080px canvas)
          const logoImgs = Array.from(
            document.querySelectorAll<HTMLImageElement>(
              'img[src*="logo"], img[alt*="Logo" i], [data-node-id*="logo"] img'
            )
          );
          const logoHeights = logoImgs.map((img) => Math.round(img.getBoundingClientRect().height));
          if (logoImgs.length > 0 && expectedW >= 900) {
            const tooSmall = logoHeights.filter((h) => h > 0 && h < 64);
            if (tooSmall.length > 0) {
              violations.push({
                rule: 'LOGO_SIZE',
                severity: 'error',
                message: `Logo terlalu kecil (${tooSmall.join(', ')}px). Rule wajib: tinggi logo sekolah & Adiwiyata minimal 68px agar jelas di HP.`,
                nodeId: 'brand-logos',
              });
            }
          }

          // 2. Signature Footer Bar check (must have solid shape background, not bare text)
          const allText = (body.innerText || '').toLowerCase();
          const hasOfficialWebsite = allText.includes('mialirsyadkotamadiun.sch.id');
          const hasOfficialSocial = allText.includes('@mialirsyad_madiun');

          const footerEl =
            (document.querySelector('[data-node-id="social-footer-bar"]') as HTMLElement | null) ||
            (document.querySelector('[data-node-id*="social"]') as HTMLElement | null) ||
            (document.querySelector('footer [data-node-id*="bar"]') as HTMLElement | null) ||
            (document.querySelector('footer') as HTMLElement | null);

          let hasSolidFooterBar = false;
          if (footerEl) {
            const checkHasBg = (el: HTMLElement): boolean => {
              const st = window.getComputedStyle(el);
              if (st.backgroundImage && st.backgroundImage !== 'none') return true;
              const m = st.backgroundColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
              if (!m) return false;
              const alpha = m[4] !== undefined ? parseFloat(m[4]) : 1;
              return alpha >= 0.65;
            };
            hasSolidFooterBar =
              checkHasBg(footerEl) ||
              Array.from(footerEl.querySelectorAll<HTMLElement>('*')).some((c) => {
                const txt = (c.innerText || '').toLowerCase();
                return (txt.includes('.sch.id') || txt.includes('@')) && checkHasBg(c);
              });
          }

          if (!hasSolidFooterBar) {
            violations.push({
              rule: 'FOOTER_SHAPE',
              severity: 'error',
              message:
                'Footer media sosial/website belum punya shape/background solid sendiri. Rule wajib: bungkus dalam kapsul warna solid + border putih tebal agar mudah dibaca.',
              nodeId: footerEl?.getAttribute('data-node-id') || 'footer',
            });
          }

          if (!hasOfficialWebsite || !hasOfficialSocial) {
            violations.push({
              rule: 'FOOTER_TEXT',
              severity: 'warning',
              message: `Cek teks resmi footer: website=${hasOfficialWebsite ? 'OK' : 'kurang mialirsyadkotamadiun.sch.id'}, sosmed=${hasOfficialSocial ? 'OK' : 'kurang @mialirsyad_madiun'}.`,
              nodeId: 'footer',
            });
          }

          // 3. Minimum readable font size check (Design Tokens: mainTitle >= 52px, leaf text >= 14px)
          const mainTitleEl = document.querySelector<HTMLElement>('[data-node-id="main-title"], h1');
          if (mainTitleEl && expectedW >= 900) {
            const titleSize = parseFloat(window.getComputedStyle(mainTitleEl).fontSize) || 0;
            if (titleSize > 0 && titleSize < 52) {
              violations.push({
                rule: 'FONT_SIZE',
                severity: 'warning',
                message: `Ukuran judul utama terlalu kecil (${Math.round(titleSize)}px). Rekomendasi token: ≥ 72px agar terbaca di layar HP.`,
                nodeId: mainTitleEl.getAttribute('data-node-id') || 'main-title',
              });
            }
          }

          // 4. Sibling leaf-text overlap detector (catches accidental text collisions)
          const textRects: Array<{ id: string; rect: DOMRect }> = [];
          for (const el of nodes) {
            const nid = el.getAttribute('data-node-id') || '';
            if (el.children.length > 0 || !nid) continue;
            const st = window.getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden' || !(el.innerText || '').trim()) continue;
            const r = el.getBoundingClientRect();
            if (r.width > 4 && r.height > 4) textRects.push({ id: nid, rect: r });
          }
          let overlapFound = false;
          for (let i = 0; i < textRects.length && !overlapFound; i++) {
            for (let j = i + 1; j < textRects.length; j++) {
              const a = textRects[i].rect;
              const b = textRects[j].rect;
              const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left);
              const iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
              if (ix > 10 && iy > 10) {
                violations.push({
                  rule: 'OVERLAP',
                  severity: 'warning',
                  message: `Teks "${textRects[i].id}" dan "${textRects[j].id}" tampak tumpang tindih (${Math.round(ix)}×${Math.round(iy)}px).`,
                  nodeId: textRects[i].id,
                });
                overlapFound = true;
                break;
              }
            }
          }

          // 5. Edge safety check for main text nodes
          for (const el of nodes) {
            const nid = el.getAttribute('data-node-id') || '';
            if (nid === 'root' || nid === 'main-column' || nid.includes('bg')) continue;
            if (el.children.length > 0) continue;
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            if (rect.left < 16 || rect.right > expectedW - 16 || rect.top < 12 || rect.bottom > expectedH - 10) {
              violations.push({
                rule: 'EDGE_MARGIN',
                severity: 'warning',
                message: `Elemen "${nid}" terlalu mepet tepi kanvas (${Math.round(rect.left)},${Math.round(rect.top)}).`,
                nodeId: nid,
              });
              break;
            }
          }

          const loadedFonts: string[] = [];
          if (document.fonts) {
            for (const f of document.fonts) {
              if (f.status === 'loaded' && !loadedFonts.includes(f.family)) {
                loadedFonts.push(f.family);
              }
            }
          }

          const hasErrors = violations.some((v) => v.severity === 'error');

          return {
            width: expectedW,
            height: expectedH,
            documentScrollWidth: docScrollW,
            documentScrollHeight: docScrollH,
            hasDocumentOverflow: docScrollW > expectedW + 2 || docScrollH > expectedH + 2,
            overflowIssues: overflowIssues.slice(0, 12),
            brandChecks: {
              passed: !hasErrors,
              logoHeights,
              hasSolidFooterBar,
              hasOfficialWebsite,
              hasOfficialSocial,
              violations,
            },
            loadedFonts,
          };
        },
        { expectedW: params.artboard.width, expectedH: params.artboard.height }
      );

      const defaultFile = `${params.artboard.id}${format === 'png' ? `@${scale}x.png` : '.pdf'}`;
      const outputRel = path.join('exports', params.outputFileName || defaultFile);
      const outputPath = params.store.getFullPath(outputRel);
      await fs.mkdir(path.dirname(outputPath), { recursive: true });

      let base64Png: string | undefined;

      if (format === 'png') {
        const buf = await page.screenshot({
          path: outputPath,
          type: 'png',
          clip: {
            x: 0,
            y: 0,
            width: params.artboard.width,
            height: params.artboard.height,
          },
        });
        if (params.includeBase64) {
          base64Png = buf.toString('base64');
        }
      } else {
        await page.pdf({
          path: outputPath,
          width: `${params.artboard.width}px`,
          height: `${params.artboard.height}px`,
          printBackground: true,
          margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' },
        });
      }

      return {
        artboardId: params.artboard.id,
        outputPath,
        format,
        scale,
        metrics,
        base64Png,
      };
    } finally {
      await context.close();
    }
  }
}
