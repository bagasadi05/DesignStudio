import fs from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';

async function main(): Promise<void> {
  const result = await build({
    entryPoints: [path.resolve(process.cwd(), 'src/ui/app.ts')],
    bundle: true,
    write: false,
    format: 'esm',
    target: 'es2022',
    minify: true,
  });

  const jsCode = result.outputFiles[0].text;

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Antigravity Design Studio</title>
  <style>
    :root {
      --bg-main: var(--color-background-primary, #121215);
      --bg-panel: var(--color-background-secondary, #1b1c20);
      --bg-elevated: var(--color-background-tertiary, #26282e);
      --text-main: var(--color-text-primary, #f3f4f6);
      --text-muted: var(--color-text-secondary, #9ca3af);
      --border: var(--color-border-primary, rgba(255,255,255,0.1));
      --accent: #3b82f6;
      --font-ui: var(--font-sans, 'Segoe UI', system-ui, sans-serif);
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%;
      overflow: hidden; background: var(--bg-main); color: var(--text-main);
      font-family: var(--font-ui); font-size: 12.5px;
    }
    .shell { display: flex; flex-direction: column; width: 100%; height: 100vh; }
    .topbar {
      height: 44px; display: flex; align-items: center; justify-content: space-between;
      padding: 0 10px; background: var(--bg-panel); border-bottom: 1px solid var(--border); gap: 6px;
    }
    .topbar-group { display: flex; align-items: center; gap: 5px; }
    .artboard-tabs {
      display: none; align-items: center; gap: 4px; padding: 5px 10px;
      background: var(--bg-main); border-bottom: 1px solid var(--border);
      overflow-x: auto; white-space: nowrap;
    }
    .ab-tab {
      background: transparent; border: 1px solid transparent; color: var(--text-muted);
      padding: 4px 11px; border-radius: 999px; cursor: pointer; font-size: 11.5px; font-weight: 600;
    }
    .ab-tab:hover { background: var(--bg-elevated); color: var(--text-main); }
    .ab-tab.active { background: rgba(59,130,246,0.18); border-color: rgba(59,130,246,0.45); color: #93c5fd; }
    .asset-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .comp-grid { display: flex; flex-direction: column; gap: 5px; }
    .asset-card {
      background: var(--bg-main); border: 1px solid var(--border); border-radius: 8px;
      padding: 6px; display: flex; flex-direction: column; gap: 5px;
    }
    .asset-thumb {
      height: 68px; border-radius: 5px; display: flex; align-items: center; justify-content: center;
      overflow: hidden;
      background-image: linear-gradient(45deg, #1f2229 25%, transparent 25%), linear-gradient(-45deg, #1f2229 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1f2229 75%), linear-gradient(-45deg, transparent 75%, #1f2229 75%);
      background-size: 12px 12px; background-position: 0 0, 0 6px, 6px -6px, -6px 0;
    }
    .asset-thumb img { max-width: 100%; max-height: 100%; object-fit: contain; }
    .asset-name { font-size: 10.5px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .workspace { flex: 1; display: flex; min-height: 0; position: relative; }
    .canvas-viewport {
      flex: 1; position: relative; overflow: hidden;
      background-color: var(--bg-main);
      background-image: radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px);
      background-size: 20px 20px;
    }
    .canvas-stage { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
    .artboard-wrap { position: absolute; }
    .artboard-title {
      font-size: 26px; font-weight: 600; color: var(--text-muted); margin-bottom: 12px;
      cursor: pointer; user-select: none; white-space: nowrap;
    }
    .artboard-wrap.active .artboard-title { color: #60a5fa; }
    .artboard-host {
      background: #111; box-shadow: 0 24px 60px rgba(0,0,0,0.5);
      border-radius: 4px; overflow: hidden;
    }
    .comment-pin {
      position: absolute; width: 40px; height: 40px; border-radius: 50% 50% 50% 4px;
      background: #f59e0b; color: #111; font-weight: 800; font-size: 20px;
      display: flex; align-items: center; justify-content: center;
      transform: translate(-50%, -100%); box-shadow: 0 6px 16px rgba(0,0,0,0.45);
      cursor: pointer; z-index: 15;
    }
    .sidebar {
      width: 286px; background: var(--bg-panel); border-left: 1px solid var(--border);
      display: flex; flex-direction: column; min-height: 0;
    }
    .tabs { display: flex; border-bottom: 1px solid var(--border); padding: 4px 6px; gap: 4px; }
    .tab-btn {
      flex: 1; background: transparent; border: none; color: var(--text-muted);
      padding: 7px 6px; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 12px;
    }
    .tab-btn.active { background: var(--bg-elevated); color: var(--text-main); }
    .sidebar-body { flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 10px; }
    .panel-section { display: flex; flex-direction: column; gap: 8px; }
    .section-head { display: flex; align-items: center; justify-content: space-between; font-size: 11px; color: var(--text-muted); gap: 6px; }
    .group-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); }
    .divider { height: 1px; background: var(--border); margin: 4px 0; }
    .layer-tree {
      max-height: 175px; overflow-y: auto; background: var(--bg-main);
      border: 1px solid var(--border); border-radius: 8px; padding: 4px;
    }
    .layer-item {
      padding: 4px 8px; border-radius: 5px; cursor: pointer; font-size: 11.5px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      display: flex; align-items: center; gap: 5px;
    }
    .layer-icon { opacity: 0.7; font-size: 11px; width: 12px; text-align: center; }
    .layer-kind { color: var(--text-muted); font-weight: 600; }
    .layer-item:hover { background: var(--bg-elevated); }
    .layer-item.selected { background: rgba(59,130,246,0.22); color: #93c5fd; font-weight: 600; }
    .prop-group { display: flex; flex-direction: column; gap: 7px; }
    .prop-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .prop-row { display: flex; flex-direction: column; gap: 3px; }
    .prop-row label { font-size: 11px; color: var(--text-muted); }
    .text-input, select {
      background: var(--bg-main); color: var(--text-main); border: 1px solid var(--border);
      border-radius: 6px; padding: 5px 7px; font-size: 12px; font-family: inherit; width: 100%;
    }
    .color-input { width: 100%; height: 30px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg-main); cursor: pointer; }
    .code-editor {
      width: 100%; height: 480px; background: var(--bg-main); color: #e5e7eb;
      border: 1px solid var(--border); border-radius: 8px; padding: 8px;
      font-family: ui-monospace, Consolas, monospace; font-size: 11px; resize: vertical;
    }
    .btn, .btn-primary {
      border: 1px solid var(--border); background: var(--bg-elevated); color: var(--text-main);
      padding: 5px 9px; border-radius: 6px; cursor: pointer; font-size: 12px; font-weight: 600;
      white-space: nowrap;
    }
    .btn:hover { filter: brightness(1.14); }
    .btn-primary { background: var(--accent); border-color: var(--accent); color: #fff; }
    .btn-sm { padding: 3px 7px; font-size: 11px; }
    .floating-bar {
      position: absolute; bottom: 14px; left: 50%; transform: translateX(-50%);
      display: flex; align-items: center; gap: 4px; padding: 5px 8px;
      background: var(--bg-panel); border: 1px solid var(--border); border-radius: 999px;
      box-shadow: 0 12px 32px rgba(0,0,0,0.45); z-index: 20;
    }
    .tool-btn {
      background: transparent; border: none; color: var(--text-muted);
      padding: 6px 9px; border-radius: 999px; cursor: pointer; font-size: 12px; font-weight: 600;
    }
    .tool-btn:hover { color: var(--text-main); }
    .tool-btn.active { background: var(--bg-elevated); color: var(--text-main); }
    .ask-btn {
      background: linear-gradient(135deg, #2563eb, #7c3aed); color: #fff; border: none;
      padding: 6px 13px; border-radius: 999px; cursor: pointer; font-size: 12px; font-weight: 700;
    }
    .ask-popover {
      position: absolute; bottom: 64px; left: 50%; transform: translateX(-50%);
      width: 420px; max-width: calc(100% - 24px);
      background: var(--bg-panel); border: 1px solid var(--border); border-radius: 12px;
      padding: 10px; box-shadow: 0 16px 40px rgba(0,0,0,0.55); z-index: 25;
      display: none; flex-direction: column; gap: 8px;
    }
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(0,0,0,0.55); z-index: 40;
      display: none; align-items: center; justify-content: center;
    }
    .modal-card {
      width: 340px; background: var(--bg-panel); border: 1px solid var(--border);
      border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 10px;
    }
    .empty-state {
      width: 420px; padding: 32px; background: var(--bg-panel); border: 1px solid var(--border);
      border-radius: 14px; text-align: center;
    }
    .muted { color: var(--text-muted); font-size: 12px; }
    #status-toast {
      position: absolute; top: 52px; left: 14px; z-index: 30;
      background: rgba(17,24,39,0.92); color: #f9fafb; border: 1px solid var(--border);
      padding: 6px 12px; border-radius: 8px; font-size: 12px; opacity: 0; transition: opacity 0.2s;
      pointer-events: none;
    }
  </style>
</head>
<body>
  <div class="shell">
    <div class="topbar">
      <div class="topbar-group">
        <select id="project-select" style="width:auto;max-width:140px;"></select>
        <button id="btn-new-ab" class="btn" title="Tambah Artboard / Template">+ Papan</button>
        <button id="btn-dup-version" class="btn" title="Gandakan ke Versi Baru (v2/v3)">+ Versi</button>
        <button id="btn-undo" class="btn" title="Undo (Ctrl+Z)">↶</button>
        <button id="btn-refresh" class="btn" title="Refresh">↻</button>
      </div>
      <div class="topbar-group">
        <button id="btn-zoom-out" class="btn">−</button>
        <span id="zoom-label" style="min-width:40px;text-align:center;">36%</span>
        <button id="btn-zoom-in" class="btn">+</button>
        <button id="btn-zoom-fit" class="btn">Fit</button>
      </div>
      <div class="topbar-group">
        <button id="btn-send-comments" class="btn" style="display:none;background:#d97706;color:#fff;border-color:#d97706;"></button>
        <button id="btn-export-png" class="btn-primary">Export PNG</button>
        <button id="btn-export-pdf" class="btn">PDF</button>
      </div>
    </div>

    <div id="artboard-tabs" class="artboard-tabs"></div>

    <div id="status-toast"></div>

    <div class="workspace">
      <div id="canvas-viewport" class="canvas-viewport">
        <div id="canvas-stage" class="canvas-stage"></div>

        <div id="ask-popover" class="ask-popover">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div id="ask-target-label" class="muted" style="font-size:11px;"></div>
            <button id="btn-ask-variants" class="btn btn-sm" title="Buat 3 arah desain berdampingan">✦ 3 Variasi</button>
          </div>
          <div style="display:flex;gap:6px;">
            <input id="ask-input" class="text-input" placeholder="Misal: ubah judul jadi emas metalik & tambah depth..." />
            <button id="btn-ask-send" class="btn-primary">Kirim</button>
            <button id="btn-ask-cancel" class="btn">✕</button>
          </div>
        </div>

        <div class="floating-bar">
          <button class="tool-btn active" data-tool="select" title="Select (V)">↖</button>
          <button class="tool-btn" data-tool="hand" title="Hand / Geser (H)">✋</button>
          <button class="tool-btn" data-tool="text" title="Tambah Teks (T)">T</button>
          <button class="tool-btn" data-tool="frame" title="Tambah Frame (F)">#</button>
          <button class="tool-btn" data-tool="shape" title="Tambah Shape (R)">▢</button>
          <button class="tool-btn" data-tool="comment" title="Komentar Pin (C)">💬</button>
          <button id="btn-ask-ai" class="ask-btn">✦ Ask Antigravity</button>
        </div>
      </div>

      <aside class="sidebar">
        <div class="tabs">
          <button class="tab-btn active" data-tab="properties">Props</button>
          <button class="tab-btn" data-tab="assets">Assets</button>
          <button class="tab-btn" data-tab="code">Code</button>
          <button class="tab-btn" data-tab="tweaks">Tweaks</button>
        </div>
        <div id="sidebar-body" class="sidebar-body"></div>
      </aside>
    </div>
  </div>

  <div id="new-artboard-modal" class="modal-backdrop">
    <div class="modal-card">
      <div class="group-title">Tambah Papan / Template Sekolah</div>
      <div class="prop-row"><label>Nama Papan (opsional)</label><input id="new-ab-name" class="text-input" placeholder="Misal: Jadwal ASAS Senin" /></div>
      <div class="prop-row"><label>Template atau Papan Kosong</label><select id="new-ab-template" class="text-input"></select></div>
      <div class="prop-row"><label>Tema Warna (untuk Template)</label><select id="new-ab-theme" class="text-input"></select></div>
      <div style="display:flex;justify-content:flex-end;gap:6px;">
        <button id="btn-new-ab-cancel" class="btn">Batal</button>
        <button id="btn-new-ab-create" class="btn-primary">Buat</button>
      </div>
    </div>
  </div>

  <div id="comment-modal" class="modal-backdrop">
    <div class="modal-card">
      <div class="group-title">Tambah Komentar Revisi</div>
      <textarea id="comment-input" class="text-input" rows="3" placeholder="Tulis catatan revisi untuk Antigravity..."></textarea>
      <div style="display:flex;justify-content:flex-end;gap:6px;">
        <button id="btn-comment-cancel" class="btn">Batal</button>
        <button id="btn-comment-save" class="btn-primary">Simpan Pin</button>
      </div>
    </div>
  </div>

  <script type="module">${jsCode}</script>
</body>
</html>`;

  const outDir = path.resolve(process.cwd(), 'dist/ui');
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(path.join(outDir, 'app.html'), html, 'utf-8');
  console.log(`Built MCP App UI -> ${path.join(outDir, 'app.html')} (${(html.length / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
