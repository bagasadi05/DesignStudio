import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

interface ArtboardData {
  id: string;
  name: string;
  file: string;
  width: number;
  height: number;
  x: number;
  y: number;
  html: string;
  rawHtml: string;
}

interface TweakDef {
  key: string;
  label: string;
  type: 'color' | 'text' | 'number' | 'select';
  value: string;
  unit?: string;
}

interface StudioState {
  projects: string[];
  activeProject: string | null;
  projectDir: string | null;
  artboards: ArtboardData[];
  tweaks: { artboardId?: string; tweaks: TweakDef[] };
  templates?: Array<{ id: string; name: string; refTag: string; description: string; defaultTheme: string }>;
  components?: Array<{ id: string; name: string; category: string; description: string }>;
  themePresets?: Array<{ id: string; name: string; variables: Record<string, string> }>;
}

interface LayerNode {
  nodeId: string;
  kind: 'Row' | 'Column' | 'Text' | 'Graphic' | 'Box';
  label: string;
  depth: number;
  locked: boolean;
}

interface CanvasComment {
  id: number;
  artboardId: string;
  x: number;
  y: number;
  nodeId: string | null;
  text: string;
}

type ToolMode = 'select' | 'hand' | 'text' | 'frame' | 'shape' | 'comment';

const FONT_OPTIONS = [
  'Poppins',
  'Plus Jakarta Sans',
  'Montserrat',
  'Inter',
  'Roboto',
  'Playfair Display',
  'Amiri',
];

const ARTBOARD_PRESETS = [
  { label: 'Flyer / IG Portrait (1080×1350)', w: 1080, h: 1350 },
  { label: 'IG Square (1080×1080)', w: 1080, h: 1080 },
  { label: 'IG Story / Poster Vertikal (1080×1920)', w: 1080, h: 1920 },
  { label: 'A4 Portrait Cetak (1240×1754)', w: 1240, h: 1754 },
  { label: 'Sertifikat Landscape (1754×1240)', w: 1754, h: 1240 },
  { label: 'Medali / Badge (800×800)', w: 800, h: 800 },
];

const app = new App({ name: 'Design Studio', version: '0.3.0' }, {});

let state: StudioState = {
  projects: [],
  activeProject: null,
  projectDir: null,
  artboards: [],
  tweaks: { tweaks: [] },
};

let activeArtboardId: string | null = null;
let selectedNodeId: string | null = null;
let activeTab: 'properties' | 'assets' | 'code' | 'tweaks' = 'properties';
let toolMode: ToolMode = 'select';
let zoom = 0.36;
let panX = 40;
let panY = 32;
let isPanning = false;
let panStart = { x: 0, y: 0, ox: 0, oy: 0 };
let dragNodeState: {
  ab: ArtboardData;
  nodeId: string;
  el: HTMLElement;
  startX: number;
  startY: number;
  baseTx: number;
  baseTy: number;
  baseScale: number;
  moved: boolean;
} | null = null;
let cachedAssets: {
  projectAssets: Array<{ name: string; source: 'project' | 'brand'; htmlSrc: string; dataUri: string }>;
  brandAssets: Array<{ name: string; source: 'project' | 'brand'; htmlSrc: string; dataUri: string }>;
} = { projectAssets: [], brandAssets: [] };
let statusMsg = '';
let canMessageHost = false;
let canUpdateContext = false;
let comments: CanvasComment[] = [];
let nextCommentId = 1;

const shadowHosts = new Map<string, ShadowRoot>();
const loadedFontHrefs = new Set<string>();
const assetUriCache = new Map<string, string>();
const assetInflight = new Map<string, Promise<string | null>>();

async function resolveAssetUri(project: string, rawSrc: string): Promise<string | null> {
  const rel = rawSrc.replace(/\\/g, '/').replace(/^\.\.\//, '');
  if (!rel.startsWith('assets/')) return null;
  const key = `${project}::${rel}`;
  const cached = assetUriCache.get(key);
  if (cached) return cached;

  let pending = assetInflight.get(key);
  if (!pending) {
    pending = (async () => {
      try {
        const res = await app.callServerTool({
          name: 'app_get_asset',
          arguments: { project, asset_path: rel, max_dim: 1080 },
        });
        const sc = res.structuredContent as { dataUri?: string } | undefined;
        if (sc?.dataUri) {
          assetUriCache.set(key, sc.dataUri);
          return sc.dataUri;
        }
      } catch {
        // ignore missing asset
      }
      return null;
    })();
    assetInflight.set(key, pending);
  }
  const uri = await pending;
  assetInflight.delete(key);
  return uri;
}

function hydrateShadowAssets(shadow: ShadowRoot, project: string): void {
  const imgs = Array.from(shadow.querySelectorAll<HTMLImageElement>('img[src]'));
  for (const img of imgs) {
    const src = img.getAttribute('src') || '';
    if (src.startsWith('data:') || src.startsWith('http://') || src.startsWith('https://')) continue;
    const rel = src.replace(/\\/g, '/').replace(/^\.\.\//, '');
    const cached = assetUriCache.get(`${project}::${rel}`);
    if (cached) {
      img.src = cached;
    } else {
      resolveAssetUri(project, src).then((uri) => {
        if (uri) img.src = uri;
      });
    }
  }
}

function setStatus(msg: string, timeoutMs = 3500): void {
  statusMsg = msg;
  const el = document.getElementById('status-toast');
  if (el) {
    el.textContent = msg;
    el.style.opacity = msg ? '1' : '0';
  }
  if (msg && timeoutMs > 0) {
    window.setTimeout(() => {
      if (statusMsg === msg) setStatus('', 0);
    }, timeoutMs);
  }
}

function getActiveArtboard(): ArtboardData | null {
  if (!state.artboards.length) return null;
  return state.artboards.find((a) => a.id === activeArtboardId) || state.artboards[0];
}

function adaptCssForShadowDom(css: string): string {
  // In Shadow DOM, :root does not match anything — rewrite :root to :host so CSS custom properties work!
  return css
    .replace(/:root\b/g, ':host')
    .replace(/(^|[},\s])html\s*,\s*body(?=\s*\{)/gm, '$1:host')
    .replace(/(^|[},\s])body(?=\s*\{)/gm, '$1:host');
}

function extractBodyAndHead(html: string): { styles: string; fontLinks: string[]; bodyHtml: string } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const fontLinks: string[] = [];
  doc.querySelectorAll('link[rel="stylesheet"]').forEach((lnk) => {
    const href = lnk.getAttribute('href');
    if (href && href.startsWith('https://fonts.googleapis.com')) {
      fontLinks.push(href);
    }
  });
  let styles = '';
  doc.querySelectorAll('style').forEach((st) => {
    styles += adaptCssForShadowDom(st.textContent || '') + '\n';
  });
  return { styles, fontLinks, bodyHtml: doc.body ? doc.body.innerHTML : html };
}

function ensureGlobalFonts(hrefs: string[]): void {
  for (const href of hrefs) {
    if (loadedFontHrefs.has(href)) continue;
    loadedFontHrefs.add(href);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }
}

function loadGoogleFontFamily(family: string): void {
  const encoded = encodeURIComponent(family).replace(/%20/g, '+');
  ensureGlobalFonts([
    `https://fonts.googleapis.com/css2?family=${encoded}:wght@400;500;600;700;800&display=swap`,
  ]);
}

function parseTransformState(el: HTMLElement): { tx: number; ty: number; scale: number } {
  const tr = el.style.transform || '';
  const tm = tr.match(/translate\(\s*([-\d.]+)px\s*,\s*([-\d.]+)px\s*\)/);
  const sm = tr.match(/scale\(\s*([-\d.]+)\s*\)/);
  return {
    tx: tm ? Math.round(parseFloat(tm[1])) : 0,
    ty: tm ? Math.round(parseFloat(tm[2])) : 0,
    scale: sm ? parseFloat(sm[1]) : 1,
  };
}

function formatTransform(tx: number, ty: number, scale: number): string {
  const parts: string[] = [];
  if (tx !== 0 || ty !== 0) parts.push(`translate(${Math.round(tx)}px, ${Math.round(ty)}px)`);
  if (Math.abs(scale - 1) > 0.005) parts.push(`scale(${Number(scale.toFixed(2))})`);
  return parts.join(' ');
}

function prettifyNodeId(id: string): string {
  return id
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function extractLayers(root: ShadowRoot): LayerNode[] {
  const result: LayerNode[] = [];
  const walk = (el: Element, depth: number) => {
    const nodeId = el.getAttribute('data-node-id');
    if (nodeId) {
      const style = window.getComputedStyle(el);
      const tag = el.tagName.toLowerCase();
      const isLeaf = el.children.length === 0;
      let kind: LayerNode['kind'] = 'Box';
      if (tag === 'svg' || tag === 'img' || (el.querySelector(':scope > img, :scope > svg') && !(el.textContent || '').trim())) {
        kind = 'Graphic';
      } else if (isLeaf || /^h[1-6]|p|span|a$/.test(tag)) {
        kind = 'Text';
      } else if (style.display === 'flex') {
        kind = style.flexDirection === 'row' ? 'Row' : 'Column';
      }

      // Only show quoted text for leaf text nodes; containers/graphics show clean readable nodeId
      const leafText = isLeaf ? (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24) : '';
      result.push({
        nodeId,
        kind,
        label: leafText ? `"${leafText}"` : prettifyNodeId(nodeId),
        depth,
        locked: el.getAttribute('data-locked') === 'true',
      });
    }
    Array.from(el.children).forEach((child) => walk(child, nodeId ? depth + 1 : depth));
  };
  Array.from(root.children).forEach((c) => {
    if (c.tagName.toLowerCase() !== 'style') walk(c, 0);
  });
  return result;
}

function layerIcon(kind: LayerNode['kind']): string {
  switch (kind) {
    case 'Row':
      return '◫';
    case 'Column':
      return '⬓';
    case 'Text':
      return 'T';
    case 'Graphic':
      return '◇';
    default:
      return '▢';
  }
}

function applyTransform(): void {
  const stage = document.getElementById('canvas-stage');
  if (stage) {
    stage.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
  }
  const zoomLabel = document.getElementById('zoom-label');
  if (zoomLabel) {
    zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
  }
}

function fitToView(targetAb?: ArtboardData | null): void {
  const viewport = document.getElementById('canvas-viewport');
  const ab = targetAb ?? getActiveArtboard();
  if (!viewport || !ab) return;
  const vw = viewport.clientWidth - 64;
  const vh = viewport.clientHeight - 104;
  zoom = Math.max(0.15, Math.min(1, Math.min(vw / ab.width, vh / ab.height)));
  panX = (viewport.clientWidth - ab.width * zoom) / 2 - ab.x * zoom;
  panY = (viewport.clientHeight - ab.height * zoom) / 2 - ab.y * zoom;
  applyTransform();
}

function renderArtboardTabs(): void {
  const bar = document.getElementById('artboard-tabs');
  if (!bar) return;
  if (!state.artboards.length) {
    bar.innerHTML = '';
    bar.style.display = 'none';
    return;
  }
  bar.style.display = 'flex';
  bar.innerHTML = '';
  for (const ab of state.artboards) {
    const btn = document.createElement('button');
    btn.className = `ab-tab ${ab.id === activeArtboardId ? 'active' : ''}`;
    btn.textContent = ab.name;
    btn.title = `${ab.name} (${ab.width}×${ab.height})`;
    btn.addEventListener('click', () => {
      activeArtboardId = ab.id;
      selectedNodeId = null;
      renderArtboardTabs();
      highlightSelection();
      renderSidebar();
      fitToView(ab);
    });
    bar.appendChild(btn);
  }
}

function setToolMode(mode: ToolMode): void {
  toolMode = mode;
  document.querySelectorAll('.tool-btn').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-tool') === mode);
  });
  const viewport = document.getElementById('canvas-viewport');
  if (viewport) {
    viewport.style.cursor =
      mode === 'hand' ? 'grab' : mode === 'select' ? 'default' : 'crosshair';
  }
}

function highlightSelection(): void {
  shadowHosts.forEach((shadow, abId) => {
    shadow.querySelectorAll('.__ag-selected').forEach((el) => el.classList.remove('__ag-selected'));
    if (abId === activeArtboardId && selectedNodeId) {
      const target = shadow.querySelector(`[data-node-id="${CSS.escape(selectedNodeId)}"]`);
      if (target) target.classList.add('__ag-selected');
    }
  });
}

function renderCommentPins(wrapper: HTMLElement, abId: string): void {
  wrapper.querySelectorAll('.comment-pin').forEach((p) => p.remove());
  for (const c of comments.filter((x) => x.artboardId === abId)) {
    const pin = document.createElement('div');
    pin.className = 'comment-pin';
    pin.style.left = `${c.x}px`;
    pin.style.top = `${c.y}px`;
    pin.title = c.text;
    pin.textContent = String(c.id);
    pin.addEventListener('click', (e) => {
      e.stopPropagation();
      if (confirm(`Komentar #${c.id}: "${c.text}"\n\nHapus komentar ini?`)) {
        comments = comments.filter((x) => x.id !== c.id);
        renderCanvas();
        updateCommentsBadge();
      }
    });
    wrapper.appendChild(pin);
  }
}

function updateCommentsBadge(): void {
  const btn = document.getElementById('btn-send-comments');
  if (!btn) return;
  if (comments.length > 0) {
    btn.style.display = 'inline-flex';
    btn.textContent = `Kirim ${comments.length} Komentar`;
  } else {
    btn.style.display = 'none';
  }
}

function insertElementIntoArtboard(ab: ArtboardData, kind: 'text' | 'frame' | 'shape', targetNodeId: string | null): void {
  const parser = new DOMParser();
  const doc = parser.parseFromString(ab.rawHtml, 'text/html');
  const container =
    (targetNodeId && doc.querySelector(`[data-node-id="${CSS.escape(targetNodeId)}"]`)) ||
    doc.querySelector('[data-node-id="main-column"]') ||
    doc.querySelector('[data-node-id="root"]') ||
    doc.body;

  const uid = `${kind}-${Date.now().toString(36).slice(-4)}`;
  let el: HTMLElement;
  if (kind === 'text') {
    el = doc.createElement('p');
    el.setAttribute('data-node-id', uid);
    el.textContent = 'Teks Baru — double-click untuk edit';
    el.style.cssText = 'margin: 8px 0; font-size: 32px; font-weight: 700; color: #ffffff; text-align: center;';
  } else if (kind === 'frame') {
    el = doc.createElement('div');
    el.setAttribute('data-node-id', uid);
    el.style.cssText =
      'display: flex; flex-direction: row; gap: 16px; padding: 24px; border-radius: 20px; background: rgba(255,255,255,0.14); border: 1.5px solid rgba(255,255,255,0.28); align-items: center; justify-content: center;';
    const child = doc.createElement('span');
    child.setAttribute('data-node-id', `${uid}-label`);
    child.textContent = 'Frame Baru';
    child.style.cssText = 'font-size: 24px; font-weight: 600; color: #ffffff;';
    el.appendChild(child);
  } else {
    el = doc.createElement('div');
    el.setAttribute('data-node-id', uid);
    el.style.cssText =
      'width: 180px; height: 64px; border-radius: 999px; background: #f5c84c; align-self: center;';
  }

  container.appendChild(el);
  selectedNodeId = uid;
  setToolMode('select');
  saveHtmlEdit(ab.id, '<!DOCTYPE html>\n' + doc.documentElement.outerHTML);
}

function renderCanvas(): void {
  const stage = document.getElementById('canvas-stage');
  if (!stage) return;
  stage.innerHTML = '';
  shadowHosts.clear();

  if (!state.artboards.length) {
    stage.innerHTML = `
      <div class="empty-state">
        <h2>Belum ada artboard</h2>
        <p>Ketik brief desain di chat Antigravity, atau buat contoh flyer untuk mencoba editor.</p>
        <button id="btn-create-demo" class="btn-primary">Buat Contoh Flyer</button>
      </div>`;
    document.getElementById('btn-create-demo')?.addEventListener('click', createDemo);
    return;
  }

  for (const ab of state.artboards) {
    const wrapper = document.createElement('div');
    wrapper.className = `artboard-wrap ${ab.id === activeArtboardId ? 'active' : ''}`;
    wrapper.style.left = `${ab.x}px`;
    wrapper.style.top = `${ab.y}px`;

    const titleBar = document.createElement('div');
    titleBar.className = 'artboard-title';
    titleBar.textContent = `${ab.name}  ·  ${ab.width}×${ab.height}`;
    titleBar.addEventListener('click', () => {
      activeArtboardId = ab.id;
      selectedNodeId = null;
      renderSidebar();
      highlightSelection();
    });

    const host = document.createElement('div');
    host.className = 'artboard-host';
    host.style.width = `${ab.width}px`;
    host.style.height = `${ab.height}px`;

    const shadow = host.attachShadow({ mode: 'open' });
    const { styles, fontLinks, bodyHtml } = extractBodyAndHead(ab.html);
    ensureGlobalFonts(fontLinks);

    const styleEl = document.createElement('style');
    styleEl.textContent = `
      :host { display: block; width: ${ab.width}px; height: ${ab.height}px; overflow: hidden; }
      ${styles}
      .__ag-selected {
        outline: 3px solid #3b82f6 !important;
        outline-offset: 2px !important;
      }
      [data-node-id]:hover {
        outline: 1.5px dashed rgba(59, 130, 246, 0.8);
        cursor: pointer;
      }
    `;
    shadow.appendChild(styleEl);

    const container = document.createElement('div');
    container.innerHTML = bodyHtml;
    while (container.firstChild) {
      shadow.appendChild(container.firstChild);
    }

    if (state.activeProject) {
      hydrateShadowAssets(shadow, state.activeProject);
    }

    // Drag-to-move selected/clicked element directly on canvas (respects data-locked="true")
    shadow.addEventListener('mousedown', (ev) => {
      if (toolMode !== 'select' || ev.button !== 0) return;
      const target = ev.target as HTMLElement | null;
      const nodeEl = target?.closest?.('[data-node-id]') as HTMLElement | null;
      const nodeId = nodeEl?.getAttribute('data-node-id');
      if (!nodeEl || !nodeId || nodeId === 'root' || nodeEl.isContentEditable) return;
      if (nodeEl.closest('[data-locked="true"]')) return;
      const tr = parseTransformState(nodeEl);
      dragNodeState = {
        ab,
        nodeId,
        el: nodeEl,
        startX: ev.clientX,
        startY: ev.clientY,
        baseTx: tr.tx,
        baseTy: tr.ty,
        baseScale: tr.scale,
        moved: false,
      };
    });

    shadow.addEventListener('click', (ev) => {
      if (toolMode === 'hand') return;
      ev.stopPropagation();
      const target = ev.target as HTMLElement | null;
      const nodeEl = target?.closest?.('[data-node-id]') as HTMLElement | null;
      const nodeId = nodeEl?.getAttribute('data-node-id') || null;
      activeArtboardId = ab.id;
      renderArtboardTabs();

      if (toolMode === 'text' || toolMode === 'frame' || toolMode === 'shape') {
        insertElementIntoArtboard(ab, toolMode, nodeId);
        return;
      }

      if (toolMode === 'comment') {
        const rect = host.getBoundingClientRect();
        const cx = Math.round((ev.clientX - rect.left) / zoom);
        const cy = Math.round((ev.clientY - rect.top) / zoom);
        openCommentModal(ab.id, cx, cy, nodeId);
        return;
      }

      selectedNodeId = nodeId;
      highlightSelection();
      renderSidebar();
      syncSelectionToHostContext();
    });

    // Double-click any leaf text element to edit inline directly on canvas!
    shadow.addEventListener('dblclick', (ev) => {
      if (toolMode !== 'select') return;
      ev.stopPropagation();
      const target = ev.target as HTMLElement | null;
      const nodeEl = target?.closest?.('[data-node-id]') as HTMLElement | null;
      if (!nodeEl || nodeEl.children.length > 0) return;
      if (nodeEl.closest('[data-locked="true"]')) {
        setStatus('Elemen dikunci (data-locked). Buka kunci di panel Props jika ingin mengedit.');
        return;
      }
      const nid = nodeEl.getAttribute('data-node-id');
      if (!nid) return;

      nodeEl.contentEditable = 'true';
      nodeEl.focus();
      const onFinish = () => {
        nodeEl.contentEditable = 'false';
        nodeEl.removeEventListener('blur', onFinish);
        const newText = nodeEl.textContent || '';
        const updated = patchNodeInRawHtml(ab.rawHtml, nid, (el) => {
          el.textContent = newText;
        });
        saveHtmlEdit(ab.id, updated);
      };
      nodeEl.addEventListener('blur', onFinish);
    });

    shadowHosts.set(ab.id, shadow);
    wrapper.appendChild(titleBar);
    wrapper.appendChild(host);
    renderCommentPins(wrapper, ab.id);
    stage.appendChild(wrapper);
  }

  highlightSelection();
  applyTransform();
}

function rgbToHex(rgb: string): string {
  const m = rgb.match(/\d+/g);
  if (!m || m.length < 3) return '#ffffff';
  return (
    '#' +
    m
      .slice(0, 3)
      .map((n) => Number(n).toString(16).padStart(2, '0'))
      .join('')
  );
}

async function saveHtmlEdit(artboardId: string, newHtml: string): Promise<void> {
  if (!state.activeProject) return;
  setStatus('Menyimpan...');
  const res = await app.callServerTool({
    name: 'app_update_html',
    arguments: {
      project: state.activeProject,
      artboard_id: artboardId,
      html: newHtml,
    },
  });
  if (res.structuredContent) {
    applyState(res.structuredContent as unknown as StudioState, false);
    setStatus('Tersimpan');
  }
}

function patchNodeInRawHtml(
  rawHtml: string,
  nodeId: string,
  updater: (el: HTMLElement, doc: Document) => void
): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');
  const el = doc.querySelector(`[data-node-id="${CSS.escape(nodeId)}"]`) as HTMLElement | null;
  if (!el) return rawHtml;
  updater(el, doc);
  return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
}

function patchCssVarInRawHtml(rawHtml: string, key: string, value: string): string {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(${escaped}\\s*:\\s*)([^;]+)(;)`);
  if (re.test(rawHtml)) {
    return rawHtml.replace(re, `$1${value}$3`);
  }
  return rawHtml;
}

async function syncSelectionToHostContext(): Promise<void> {
  if (!canUpdateContext) return;
  const ab = getActiveArtboard();
  if (!ab || !selectedNodeId) {
    await app.updateModelContext({ content: [] }).catch(() => {});
    return;
  }
  const shadow = shadowHosts.get(ab.id);
  const el = shadow?.querySelector(`[data-node-id="${CSS.escape(selectedNodeId)}"]`) as HTMLElement | null;
  const snippet = el ? el.outerHTML.slice(0, 600) : '';
  await app
    .updateModelContext({
      content: [
        {
          type: 'text',
          text: `Elemen terpilih: data-node-id="${selectedNodeId}" di proyek "${state.activeProject}", artboard "${ab.id}" (${ab.file}):\n${snippet}`,
        },
      ],
    })
    .catch(() => {});
}

function duplicateSelectedNode(ab: ArtboardData, nodeId: string): void {
  const updated = patchNodeInRawHtml(ab.rawHtml, nodeId, (el) => {
    const clone = el.cloneNode(true) as HTMLElement;
    const newId = `${nodeId}-copy-${Date.now().toString(36).slice(-3)}`;
    clone.setAttribute('data-node-id', newId);
    el.parentElement?.insertBefore(clone, el.nextSibling);
    selectedNodeId = newId;
  });
  saveHtmlEdit(ab.id, updated);
}

function deleteSelectedNode(ab: ArtboardData, nodeId: string): void {
  if (nodeId === 'root') {
    setStatus('Elemen root tidak bisa dihapus.');
    return;
  }
  const shadow = shadowHosts.get(ab.id);
  const elCheck = shadow?.querySelector(`[data-node-id="${CSS.escape(nodeId)}"]`);
  if (elCheck?.getAttribute('data-locked') === 'true') {
    setStatus('Elemen terkunci (🔒). Buka kunci dulu di panel Props sebelum menghapus.');
    return;
  }
  const updated = patchNodeInRawHtml(ab.rawHtml, nodeId, (el) => {
    el.remove();
  });
  selectedNodeId = null;
  saveHtmlEdit(ab.id, updated);
}

async function loadAssetsPanel(): Promise<void> {
  if (!state.activeProject) return;
  const res = await app.callServerTool({
    name: 'app_list_assets',
    arguments: { project: state.activeProject },
  });
  if (res.structuredContent) {
    cachedAssets = res.structuredContent as unknown as typeof cachedAssets;
    if (activeTab === 'assets') renderSidebar();
  }
}

async function insertImageAssetToArtboard(ab: ArtboardData, htmlSrc: string, name: string): Promise<void> {
  const uid = `img-${name.replace(/[^a-z0-9]/gi, '').slice(0, 10).toLowerCase()}-${Date.now().toString(36).slice(-3)}`;
  const parser = new DOMParser();
  const doc = parser.parseFromString(ab.rawHtml, 'text/html');
  const container =
    (selectedNodeId && doc.querySelector(`[data-node-id="${CSS.escape(selectedNodeId)}"]`)) ||
    doc.querySelector('[data-node-id="main-column"]') ||
    doc.querySelector('[data-node-id="root"]') ||
    doc.body;

  const img = doc.createElement('img');
  img.setAttribute('data-node-id', uid);
  img.setAttribute('src', htmlSrc);
  img.setAttribute('alt', name);
  img.style.cssText =
    'width: 240px; height: auto; display: block; align-self: center; filter: drop-shadow(0 14px 20px rgba(0,0,0,0.28));';
  container.appendChild(img);

  selectedNodeId = uid;
  await saveHtmlEdit(ab.id, '<!DOCTYPE html>\n' + doc.documentElement.outerHTML);
  setStatus(`Aset "${name}" disisipkan — drag di kanvas untuk atur posisi!`);
}

async function insertComponentToArtboard(ab: ArtboardData, componentId: string): Promise<void> {
  const res = await app.callServerTool({ name: 'app_get_component', arguments: { id: componentId } });
  const sc = res.structuredContent as { html?: string; name?: string } | undefined;
  if (!sc?.html) return;

  const parser = new DOMParser();
  const doc = parser.parseFromString(ab.rawHtml, 'text/html');
  const container =
    (selectedNodeId && doc.querySelector(`[data-node-id="${CSS.escape(selectedNodeId)}"]`)) ||
    doc.querySelector('[data-node-id="main-column"]') ||
    doc.querySelector('[data-node-id="root"]') ||
    doc.body;

  const temp = doc.createElement('div');
  temp.innerHTML = sc.html;
  const node = temp.firstElementChild as HTMLElement | null;
  if (!node) return;
  const baseId = node.getAttribute('data-node-id') || componentId;
  const finalId = doc.querySelector(`[data-node-id="${CSS.escape(baseId)}"]`)
    ? `${baseId}-${Date.now().toString(36).slice(-3)}`
    : baseId;
  node.setAttribute('data-node-id', finalId);
  container.appendChild(node);

  selectedNodeId = finalId;
  await saveHtmlEdit(ab.id, '<!DOCTYPE html>\n' + doc.documentElement.outerHTML);
  setStatus(`Komponen "${sc.name || componentId}" disisipkan!`);
}

function renderSidebar(): void {
  const body = document.getElementById('sidebar-body');
  if (!body) return;

  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-tab') === activeTab);
  });

  const ab = getActiveArtboard();
  if (!ab) {
    body.innerHTML = '<div class="muted">Pilih atau buat artboard terlebih dahulu.</div>';
    return;
  }

  if (activeTab === 'assets') {
    const comps = state.components || [];
    body.innerHTML = `
      <div class="panel-section">
        <div class="group-title">Komponen Sekolah Siap Pakai</div>
        <div class="comp-grid" id="school-components-grid"></div>
      </div>
      <div class="divider"></div>
      <div class="panel-section">
        <div class="group-title">Upload Gambar Baru</div>
        <label style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--text-muted);">
          <input id="asset-remove-bg" type="checkbox" checked /> Auto hapus background (PNG transparan)
        </label>
        <input id="asset-file-input" type="file" accept="image/*" style="display:none;" />
        <button id="btn-upload-asset" class="btn-primary" style="width:100%;">+ Upload dari Komputer</button>
      </div>
      <div class="divider"></div>
      <div class="panel-section">
        <div class="section-head">
          <span class="group-title">Aset Proyek (${cachedAssets.projectAssets.length})</span>
          <button id="btn-reload-assets" class="btn btn-sm">↻</button>
        </div>
        <div class="asset-grid" id="project-assets-grid"></div>
      </div>
      <div class="divider"></div>
      <div class="panel-section">
        <div class="group-title">Brand Kit Sekolah (${cachedAssets.brandAssets.length})</div>
        <div class="asset-grid" id="brand-assets-grid"></div>
      </div>
    `;

    const compGrid = document.getElementById('school-components-grid')!;
    for (const c of comps) {
      const btn = document.createElement('button');
      btn.className = 'btn btn-sm';
      btn.style.textAlign = 'left';
      btn.title = c.description;
      btn.textContent = `+ ${c.name}`;
      btn.addEventListener('click', () => insertComponentToArtboard(ab, c.id));
      compGrid.appendChild(btn);
    }

    const fileInput = document.getElementById('asset-file-input') as HTMLInputElement;
    document.getElementById('btn-upload-asset')?.addEventListener('click', () => fileInput.click());
    document.getElementById('btn-reload-assets')?.addEventListener('click', () => loadAssetsPanel());

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file || !state.activeProject) return;
      const removeBg = (document.getElementById('asset-remove-bg') as HTMLInputElement).checked;
      setStatus(removeBg ? 'Mengupload & menghapus background...' : 'Mengupload gambar...', 0);
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = String(reader.result || '');
        const base64 = dataUrl.split(',')[1] || '';
        const res = await app.callServerTool({
          name: 'app_upload_asset',
          arguments: {
            project: state.activeProject,
            filename: file.name,
            base64,
            remove_bg: removeBg,
          },
        });
        const sc = res.structuredContent as { htmlSrc?: string; name?: string } | undefined;
        await loadAssetsPanel();
        if (sc?.htmlSrc && sc?.name) {
          await insertImageAssetToArtboard(ab, sc.htmlSrc, sc.name);
        } else {
          setStatus('Upload selesai!');
        }
      };
      reader.readAsDataURL(file);
    });

    const renderGrid = (
      gridEl: HTMLElement,
      items: typeof cachedAssets.projectAssets,
      isBrand: boolean
    ) => {
      if (!items.length) {
        gridEl.innerHTML = '<div class="muted">Belum ada aset.</div>';
        return;
      }
      for (const item of items) {
        const card = document.createElement('div');
        card.className = 'asset-card';
        card.innerHTML = `
          <div class="asset-thumb"><img src="${item.dataUri}" alt="${item.name}" /></div>
          <div class="asset-name" title="${item.name}">${item.name}</div>
          <button class="btn btn-sm" style="width:100%;">+ Sisipkan</button>
        `;
        card.querySelector('button')?.addEventListener('click', async () => {
          if (isBrand && state.activeProject) {
            setStatus('Menyalin aset brand...');
            const res = await app.callServerTool({
              name: 'app_upload_asset',
              arguments: { project: state.activeProject, brand_asset_name: item.name },
            });
            const sc = res.structuredContent as { htmlSrc?: string } | undefined;
            await insertImageAssetToArtboard(ab, sc?.htmlSrc || item.htmlSrc, item.name);
          } else {
            await insertImageAssetToArtboard(ab, item.htmlSrc, item.name);
          }
        });
        gridEl.appendChild(card);
      }
    };

    renderGrid(document.getElementById('project-assets-grid')!, cachedAssets.projectAssets, false);
    renderGrid(document.getElementById('brand-assets-grid')!, cachedAssets.brandAssets, true);
    return;
  }

  if (activeTab === 'code') {
    body.innerHTML = `
      <div class="panel-section">
        <div class="section-head">
          <span>${ab.file}</span>
          <button id="btn-save-code" class="btn-primary btn-sm">Simpan Kode</button>
        </div>
        <textarea id="code-editor" class="code-editor" spellcheck="false"></textarea>
      </div>`;
    const editor = document.getElementById('code-editor') as HTMLTextAreaElement;
    editor.value = ab.rawHtml;
    document.getElementById('btn-save-code')?.addEventListener('click', () => {
      saveHtmlEdit(ab.id, editor.value);
    });
    return;
  }

  if (activeTab === 'tweaks') {
    const tweaks = state.tweaks?.tweaks || [];
    const presets = state.themePresets || [];
    body.innerHTML = `
      <div class="panel-section">
        <div class="group-title">Preset Tema Sekolah (1 Klik)</div>
        <div id="theme-presets-row" style="display:flex;flex-direction:column;gap:6px;"></div>
      </div>
      <div class="divider"></div>
      <div class="panel-section" id="tweaks-list"></div>
    `;

    const presetRow = document.getElementById('theme-presets-row')!;
    for (const preset of presets) {
      const btn = document.createElement('button');
      btn.className = 'btn';
      btn.style.display = 'flex';
      btn.style.alignItems = 'center';
      btn.style.gap = '8px';
      const swatch = preset.variables['--theme-primary'] || '#0c6b47';
      btn.innerHTML = `<span style="width:14px;height:14px;border-radius:50%;background:${swatch};display:inline-block;border:1px solid rgba(255,255,255,0.4);"></span><span>${preset.name}</span>`;
      btn.addEventListener('click', () => {
        let updated = ab.rawHtml;
        for (const [k, v] of Object.entries(preset.variables)) {
          updated = patchCssVarInRawHtml(updated, k, v);
        }
        saveHtmlEdit(ab.id, updated);
        setStatus(`Tema "${preset.name}" diterapkan!`);
      });
      presetRow.appendChild(btn);
    }

    const list = document.getElementById('tweaks-list')!;
    if (!tweaks.length) {
      list.innerHTML = '<div class="muted">Belum ada tweaks terdaftar di tweaks.json.</div>';
      return;
    }
    for (const tw of tweaks) {
      const row = document.createElement('div');
      row.className = 'prop-row';
      row.innerHTML = `<label>${tw.label} <small>(${tw.key})</small></label>`;
      const input = document.createElement('input');
      input.type = tw.type === 'color' ? 'color' : tw.type === 'number' ? 'number' : 'text';
      input.value = tw.value;
      input.className = tw.type === 'color' ? 'color-input' : 'text-input';
      input.addEventListener('change', () => {
        const val = tw.unit ? `${input.value}${tw.unit}` : input.value;
        const updated = patchCssVarInRawHtml(ab.rawHtml, tw.key, val);
        saveHtmlEdit(ab.id, updated);
      });
      row.appendChild(input);
      list.appendChild(row);
    }
    return;
  }

  // Properties Tab
  const shadow = shadowHosts.get(ab.id);
  const layers = shadow ? extractLayers(shadow) : [];
  const selectedEl =
    shadow && selectedNodeId
      ? (shadow.querySelector(`[data-node-id="${CSS.escape(selectedNodeId)}"]`) as HTMLElement | null)
      : null;

  let inspectorHtml =
    '<div class="muted">Klik elemen di kanvas atau Layer Tree. Double-click teks di kanvas untuk edit langsung.</div>';

  if (selectedEl && selectedNodeId) {
    const cs = window.getComputedStyle(selectedEl);
    const fontFamily = (cs.fontFamily || 'Poppins').split(',')[0].replace(/['"]/g, '').trim();
    const fontSize = Math.round(parseFloat(cs.fontSize) || 24);
    const fontWeight = cs.fontWeight || '700';
    const lineHeightPx = parseFloat(cs.lineHeight);
    const lineHeight = Number.isFinite(lineHeightPx) ? (lineHeightPx / Math.max(1, fontSize)).toFixed(2) : '1.20';
    const letterSpacing = Math.round(parseFloat(cs.letterSpacing) || 0);
    const colorHex = rgbToHex(cs.color);
    const bgHex = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? rgbToHex(cs.backgroundColor) : '';
    const align = cs.textAlign || 'left';
    const display = cs.display === 'flex' ? 'flex' : 'block';
    const flexDir = cs.flexDirection === 'row' ? 'row' : 'column';
    const gap = parseInt(cs.gap, 10) || 0;
    const padding = parseInt(cs.paddingTop, 10) || 0;
    const radius = parseInt(cs.borderRadius, 10) || 0;
    const opacity = Math.round((parseFloat(cs.opacity) || 1) * 100);
    const blendMode = cs.mixBlendMode || 'normal';
    const hasDropShadow = (selectedEl.style.filter || '').includes('drop-shadow');
    const trState = parseTransformState(selectedEl);
    const isHidden = selectedEl.style.visibility === 'hidden';
    const isLocked = selectedEl.getAttribute('data-locked') === 'true';
    const widthVal = selectedEl.style.width || '';
    const heightVal = selectedEl.style.height || '';
    const isLeafText = selectedEl.children.length === 0;

    inspectorHtml = `
      <div class="prop-group">
        <div class="section-head">
          <span class="group-title">Element: <code>${selectedNodeId}</code></span>
          <div style="display:flex;gap:4px;">
            <button id="btn-lock-node" class="btn btn-sm" title="${isLocked ? 'Buka Kunci Elemen' : 'Kunci Elemen (data-locked)'}">${isLocked ? '🔒' : '🔓'}</button>
            <button id="btn-vis-node" class="btn btn-sm" title="Sembunyikan / Tampilkan">${isHidden ? '🚫' : '👁'}</button>
            <button id="btn-dup-node" class="btn btn-sm" title="Duplikat">⧉</button>
            <button id="btn-del-node" class="btn btn-sm" title="Hapus">✕</button>
          </div>
        </div>

        <div class="divider"></div>
        <div class="section-head">
          <span class="group-title">Position &amp; Scale (Drag di Kanvas)</span>
          <button id="btn-reset-pos" class="btn btn-sm" title="Reset posisi ke 0,0">Reset</button>
        </div>
        <div class="prop-grid" style="grid-template-columns:1fr 1fr 1fr;">
          <div class="prop-row"><label>X (px)</label><input id="prop-tx" type="number" class="text-input" value="${trState.tx}" /></div>
          <div class="prop-row"><label>Y (px)</label><input id="prop-ty" type="number" class="text-input" value="${trState.ty}" /></div>
          <div class="prop-row"><label>Scale (%)</label><input id="prop-scale" type="number" class="text-input" value="${Math.round(trState.scale * 100)}" /></div>
        </div>

        <div class="divider"></div>
        <div class="group-title">Text</div>
        ${
          isLeafText
            ? `<div class="prop-row"><textarea id="prop-text" class="text-input" rows="2"></textarea></div>`
            : ''
        }
        <div class="prop-row">
          <label>Font</label>
          <select id="prop-font" class="text-input">
            ${[...new Set([fontFamily, ...FONT_OPTIONS])]
              .map((f) => `<option value="${f}" ${f === fontFamily ? 'selected' : ''}>${f}</option>`)
              .join('')}
          </select>
        </div>
        <div class="prop-grid">
          <div class="prop-row"><label>Weight</label>
            <select id="prop-weight" class="text-input">
              ${[
                ['400', 'Regular'],
                ['500', 'Medium'],
                ['600', 'SemiBold'],
                ['700', 'Bold'],
                ['800', 'ExtraBold'],
              ]
                .map(([w, lbl]) => `<option value="${w}" ${fontWeight === w ? 'selected' : ''}>${lbl}</option>`)
                .join('')}
            </select>
          </div>
          <div class="prop-row"><label>Size (px)</label><input id="prop-size" type="number" class="text-input" value="${fontSize}" /></div>
        </div>
        <div class="prop-grid">
          <div class="prop-row"><label>Line Height</label><input id="prop-lh" type="number" step="0.05" class="text-input" value="${lineHeight}" /></div>
          <div class="prop-row"><label>Spacing (px)</label><input id="prop-ls" type="number" class="text-input" value="${letterSpacing}" /></div>
        </div>
        <div class="prop-grid">
          <div class="prop-row"><label>Color</label><input id="prop-color" type="color" class="color-input" value="${colorHex}" /></div>
          <div class="prop-row"><label>Align</label>
            <select id="prop-align" class="text-input">
              ${['left', 'center', 'right', 'justify']
                .map((a) => `<option value="${a}" ${align === a ? 'selected' : ''}>${a}</option>`)
                .join('')}
            </select>
          </div>
        </div>

        <div class="divider"></div>
        <div class="group-title">Size & Layout</div>
        <div class="prop-grid">
          <div class="prop-row"><label>Width</label><input id="prop-w" type="text" placeholder="auto / 100%" class="text-input" value="${widthVal}" /></div>
          <div class="prop-row"><label>Height</label><input id="prop-h" type="text" placeholder="auto" class="text-input" value="${heightVal}" /></div>
        </div>
        <div class="prop-grid">
          <div class="prop-row"><label>Display</label>
            <select id="prop-display" class="text-input">
              <option value="flex" ${display === 'flex' ? 'selected' : ''}>Flex</option>
              <option value="block" ${display === 'block' ? 'selected' : ''}>Block</option>
            </select>
          </div>
          <div class="prop-row"><label>Direction</label>
            <select id="prop-dir" class="text-input">
              <option value="column" ${flexDir === 'column' ? 'selected' : ''}>Column</option>
              <option value="row" ${flexDir === 'row' ? 'selected' : ''}>Row</option>
            </select>
          </div>
        </div>
        <div class="prop-grid">
          <div class="prop-row"><label>Gap (px)</label><input id="prop-gap" type="number" class="text-input" value="${gap}" /></div>
          <div class="prop-row"><label>Padding (px)</label><input id="prop-padding" type="number" class="text-input" value="${padding}" /></div>
        </div>

        <div class="divider"></div>
        <div class="group-title">Appearance</div>
        <div class="prop-grid">
          <div class="prop-row"><label>Background</label><input id="prop-bg" type="color" class="color-input" value="${bgHex || '#075e3c'}" /></div>
          <div class="prop-row"><label>Apply BG?</label>
            <label style="display:flex;align-items:center;gap:6px;padding-top:6px;">
              <input id="prop-bg-on" type="checkbox" ${bgHex ? 'checked' : ''} /> Aktif
            </label>
          </div>
        </div>
        <div class="prop-grid">
          <div class="prop-row"><label>Radius (px)</label><input id="prop-radius" type="number" class="text-input" value="${radius}" /></div>
          <div class="prop-row"><label>Opacity (%)</label><input id="prop-opacity" type="number" min="0" max="100" class="text-input" value="${opacity}" /></div>
        </div>
        <div class="prop-grid">
          <div class="prop-row"><label>Blend Mode</label>
            <select id="prop-blend" class="text-input">
              ${['normal', 'multiply', 'screen', 'overlay', 'soft-light']
                .map((m) => `<option value="${m}" ${blendMode === m ? 'selected' : ''}>${m}</option>`)
                .join('')}
            </select>
          </div>
          <div class="prop-row"><label>Contour Shadow</label>
            <label style="display:flex;align-items:center;gap:6px;padding-top:6px;">
              <input id="prop-dropshadow" type="checkbox" ${hasDropShadow ? 'checked' : ''} /> Aktif
            </label>
          </div>
        </div>

        <button id="btn-apply-props" class="btn-primary" style="width:100%;margin-top:6px;">Simpan Perubahan</button>
      </div>`;
  }

  body.innerHTML = `
    <div class="panel-section">
      <div class="group-title">Layers (${layers.length})</div>
      <div class="layer-tree" id="layer-tree"></div>
    </div>
    <div class="panel-section">${inspectorHtml}</div>
  `;

  const tree = document.getElementById('layer-tree')!;
  for (const layer of layers) {
    const item = document.createElement('div');
    item.className = `layer-item ${layer.nodeId === selectedNodeId ? 'selected' : ''}`;
    item.style.paddingLeft = `${8 + layer.depth * 12}px`;
    item.innerHTML = `<span class="layer-icon">${layerIcon(layer.kind)}</span> <span class="layer-kind">${layer.kind}</span> <span class="layer-lbl">${layer.label}</span>${layer.locked ? ' <span title="Terkunci (data-locked)" style="margin-left:auto;font-size:10px;">🔒</span>' : ''}`;
    item.addEventListener('click', () => {
      selectedNodeId = layer.nodeId;
      highlightSelection();
      renderSidebar();
      syncSelectionToHostContext();
    });
    tree.appendChild(item);
  }

  if (selectedEl && selectedNodeId) {
    const textInput = document.getElementById('prop-text') as HTMLTextAreaElement | null;
    if (textInput) textInput.value = selectedEl.textContent || '';

    document.getElementById('btn-lock-node')?.addEventListener('click', () => {
      const updated = patchNodeInRawHtml(ab.rawHtml, selectedNodeId!, (el) => {
        if (el.getAttribute('data-locked') === 'true') {
          el.removeAttribute('data-locked');
        } else {
          el.setAttribute('data-locked', 'true');
        }
      });
      saveHtmlEdit(ab.id, updated);
    });
    document.getElementById('btn-vis-node')?.addEventListener('click', () => {
      const updated = patchNodeInRawHtml(ab.rawHtml, selectedNodeId!, (el) => {
        el.style.visibility = el.style.visibility === 'hidden' ? '' : 'hidden';
      });
      saveHtmlEdit(ab.id, updated);
    });
    document.getElementById('btn-reset-pos')?.addEventListener('click', () => {
      const updated = patchNodeInRawHtml(ab.rawHtml, selectedNodeId!, (el) => {
        el.style.transform = '';
      });
      saveHtmlEdit(ab.id, updated);
    });
    document.getElementById('btn-dup-node')?.addEventListener('click', () => {
      duplicateSelectedNode(ab, selectedNodeId!);
    });
    document.getElementById('btn-del-node')?.addEventListener('click', () => {
      deleteSelectedNode(ab, selectedNodeId!);
    });

    const readProps = () => ({
      tx: Number((document.getElementById('prop-tx') as HTMLInputElement).value || 0),
      ty: Number((document.getElementById('prop-ty') as HTMLInputElement).value || 0),
      scale: Number((document.getElementById('prop-scale') as HTMLInputElement).value || 100) / 100,
      font: (document.getElementById('prop-font') as HTMLSelectElement).value,
      weight: (document.getElementById('prop-weight') as HTMLSelectElement).value,
      size: (document.getElementById('prop-size') as HTMLInputElement).value,
      lh: (document.getElementById('prop-lh') as HTMLInputElement).value,
      ls: (document.getElementById('prop-ls') as HTMLInputElement).value,
      color: (document.getElementById('prop-color') as HTMLInputElement).value,
      align: (document.getElementById('prop-align') as HTMLSelectElement).value,
      w: (document.getElementById('prop-w') as HTMLInputElement).value.trim(),
      h: (document.getElementById('prop-h') as HTMLInputElement).value.trim(),
      display: (document.getElementById('prop-display') as HTMLSelectElement).value,
      dir: (document.getElementById('prop-dir') as HTMLSelectElement).value,
      gap: (document.getElementById('prop-gap') as HTMLInputElement).value,
      padding: (document.getElementById('prop-padding') as HTMLInputElement).value,
      bgOn: (document.getElementById('prop-bg-on') as HTMLInputElement).checked,
      bg: (document.getElementById('prop-bg') as HTMLInputElement).value,
      radius: (document.getElementById('prop-radius') as HTMLInputElement).value,
      opacity: Number((document.getElementById('prop-opacity') as HTMLInputElement).value) / 100,
      blend: (document.getElementById('prop-blend') as HTMLSelectElement).value,
      dropShadow: (document.getElementById('prop-dropshadow') as HTMLInputElement).checked,
    });

    const applyStylesToElement = (el: HTMLElement, p: ReturnType<typeof readProps>) => {
      if (textInput) el.textContent = textInput.value;
      el.style.fontFamily = `'${p.font}', sans-serif`;
      el.style.fontWeight = p.weight;
      el.style.fontSize = `${p.size}px`;
      el.style.lineHeight = p.lh;
      el.style.letterSpacing = `${p.ls}px`;
      el.style.color = p.color;
      el.style.textAlign = p.align;
      if (p.w) el.style.width = p.w;
      if (p.h) el.style.height = p.h;
      if (p.display === 'flex') {
        el.style.display = 'flex';
        el.style.flexDirection = p.dir;
        if (Number(p.gap) > 0) el.style.gap = `${p.gap}px`;
      }
      if (Number(p.padding) > 0) el.style.padding = `${p.padding}px`;
      if (p.bgOn) el.style.backgroundColor = p.bg;
      if (Number(p.radius) > 0) el.style.borderRadius = `${p.radius}px`;
      el.style.opacity = String(p.opacity);
      el.style.mixBlendMode = p.blend;
      el.style.transform = formatTransform(p.tx, p.ty, p.scale);
      el.style.filter = p.dropShadow
        ? 'drop-shadow(0 18px 24px rgba(0,0,0,0.42)) drop-shadow(0 4px 10px rgba(0,0,0,0.25))'
        : '';
    };

    // Live Preview: update Shadow DOM element immediately as user tweaks any control!
    const liveInputs = [
      'prop-tx', 'prop-ty', 'prop-scale',
      'prop-text', 'prop-font', 'prop-weight', 'prop-size', 'prop-lh', 'prop-ls',
      'prop-color', 'prop-align', 'prop-w', 'prop-h', 'prop-display', 'prop-dir',
      'prop-gap', 'prop-padding', 'prop-bg', 'prop-bg-on', 'prop-radius',
      'prop-opacity', 'prop-blend', 'prop-dropshadow',
    ];
    for (const id of liveInputs) {
      document.getElementById(id)?.addEventListener('input', () => {
        const p = readProps();
        loadGoogleFontFamily(p.font);
        applyStylesToElement(selectedEl, p);
      });
    }

    document.getElementById('btn-apply-props')?.addEventListener('click', () => {
      const p = readProps();
      loadGoogleFontFamily(p.font);

      const updatedHtml = patchNodeInRawHtml(ab.rawHtml, selectedNodeId!, (el, doc) => {
        applyStylesToElement(el, p);
        // Ensure chosen Google Font is also linked in the saved HTML for Playwright export
        const encoded = encodeURIComponent(p.font).replace(/%20/g, '+');
        const href = `https://fonts.googleapis.com/css2?family=${encoded}:wght@400;500;600;700;800&display=swap`;
        if (!doc.querySelector(`link[href*="${encoded}"]`)) {
          const lnk = doc.createElement('link');
          lnk.rel = 'stylesheet';
          lnk.href = href;
          doc.head.appendChild(lnk);
        }
      });
      saveHtmlEdit(ab.id, updatedHtml);
    });
  }
}

function renderProjectSelect(): void {
  const sel = document.getElementById('project-select') as HTMLSelectElement | null;
  if (!sel) return;
  sel.innerHTML = state.projects.length
    ? state.projects
        .map((p) => `<option value="${p}" ${p === state.activeProject ? 'selected' : ''}>${p}</option>`)
        .join('')
    : '<option value="">(Belum ada proyek)</option>';
}

function applyState(next: StudioState, shouldFit = false): void {
  state = next;
  if (!activeArtboardId || !state.artboards.some((a) => a.id === activeArtboardId)) {
    activeArtboardId = state.artboards[0]?.id || null;
  }
  renderProjectSelect();
  renderArtboardTabs();
  renderCanvas();
  renderSidebar();
  if (shouldFit) {
    requestAnimationFrame(() => fitToView());
  }
}

async function refreshState(project?: string, shouldFit = false): Promise<void> {
  const res = await app.callServerTool({
    name: 'app_get_state',
    arguments: project ? { project } : state.activeProject ? { project: state.activeProject } : {},
  });
  if (res.structuredContent) {
    applyState(res.structuredContent as unknown as StudioState, shouldFit);
  }
}

async function createDemo(): Promise<void> {
  setStatus('Membuat contoh flyer...');
  const res = await app.callServerTool({ name: 'app_create_demo', arguments: {} });
  if (res.structuredContent) {
    applyState(res.structuredContent as unknown as StudioState, true);
    setStatus('Contoh flyer siap!');
  }
}

async function undoLast(): Promise<void> {
  if (!state.activeProject) return;
  setStatus('Undo...');
  const res = await app.callServerTool({
    name: 'app_undo',
    arguments: { project: state.activeProject },
  });
  if (res.structuredContent) {
    applyState(res.structuredContent as unknown as StudioState, false);
    setStatus('Undo berhasil');
  }
}

async function exportActive(format: 'png' | 'pdf'): Promise<void> {
  const ab = getActiveArtboard();
  if (!ab || !state.activeProject) return;
  setStatus(`Mengekspor ${format.toUpperCase()}...`, 0);
  const res = await app.callServerTool({
    name: 'app_export',
    arguments: {
      project: state.activeProject,
      artboard_id: ab.id,
      format,
      scale: 2,
    },
  });
  const sc = res.structuredContent as { outputPath?: string } | undefined;
  setStatus(sc?.outputPath ? `Export selesai: ${sc.outputPath}` : 'Export selesai!', 6000);
}

async function sendPromptToAntigravity(text: string): Promise<void> {
  if (canMessageHost) {
    await app.sendMessage({ role: 'user', content: [{ type: 'text', text }] });
    setStatus('Instruksi dikirim ke chat Antigravity!');
  } else {
    await navigator.clipboard?.writeText(text).catch(() => {});
    setStatus('Instruksi disalin (paste ke chat Antigravity).');
  }
}

function toggleAskPopover(open?: boolean): void {
  const pop = document.getElementById('ask-popover')!;
  const isOpen = open ?? pop.style.display === 'none';
  pop.style.display = isOpen ? 'flex' : 'none';
  if (isOpen) {
    const target = document.getElementById('ask-target-label')!;
    const ab = getActiveArtboard();
    target.textContent = selectedNodeId
      ? `Target: ${ab?.name || 'Artboard'} → #${selectedNodeId}`
      : `Target: ${ab?.name || 'Proyek aktif'}`;
    (document.getElementById('ask-input') as HTMLInputElement).focus();
  }
}

function openNewArtboardModal(): void {
  const modal = document.getElementById('new-artboard-modal')!;
  const tplSel = document.getElementById('new-ab-template') as HTMLSelectElement;
  const templates = state.templates || [];
  tplSel.innerHTML =
    templates.map((t) => `<option value="tpl:${t.id}">[Template] ${t.name} (${t.refTag})</option>`).join('') +
    ARTBOARD_PRESETS.map((p, idx) => `<option value="blank:${idx}">[Kosong] ${p.label}</option>`).join('');

  const themeSel = document.getElementById('new-ab-theme') as HTMLSelectElement;
  const presets = state.themePresets || [];
  themeSel.innerHTML = presets.map((p) => `<option value="${p.id}">${p.name}</option>`).join('');
  modal.style.display = 'flex';
}

async function duplicateActiveVersion(): Promise<void> {
  const ab = getActiveArtboard();
  if (!ab || !state.activeProject) return;
  setStatus('Membuat versi baru...');
  const res = await app.callServerTool({
    name: 'app_duplicate_artboard',
    arguments: { project: state.activeProject, artboard_id: ab.id },
  });
  if (res.structuredContent) {
    const next = res.structuredContent as unknown as StudioState;
    const newest = next.artboards[next.artboards.length - 1];
    if (newest) activeArtboardId = newest.id;
    applyState(next, true);
    setStatus(`Versi baru "${newest?.name || 'v2'}" siap!`);
  }
}

let pendingComment: { artboardId: string; x: number; y: number; nodeId: string | null } | null = null;

function openCommentModal(artboardId: string, x: number, y: number, nodeId: string | null): void {
  pendingComment = { artboardId, x, y, nodeId };
  const modal = document.getElementById('comment-modal')!;
  const inp = document.getElementById('comment-input') as HTMLTextAreaElement;
  inp.value = '';
  modal.style.display = 'flex';
  inp.focus();
}

function bindEvents(): void {
  document.getElementById('project-select')?.addEventListener('change', (e) => {
    const proj = (e.target as HTMLSelectElement).value;
    if (proj) refreshState(proj, true);
  });

  document.getElementById('btn-refresh')?.addEventListener('click', () => refreshState());
  document.getElementById('btn-undo')?.addEventListener('click', undoLast);
  document.getElementById('btn-dup-version')?.addEventListener('click', duplicateActiveVersion);
  document.getElementById('btn-new-ab')?.addEventListener('click', openNewArtboardModal);
  document.getElementById('btn-export-png')?.addEventListener('click', () => exportActive('png'));
  document.getElementById('btn-export-pdf')?.addEventListener('click', () => exportActive('pdf'));

  document.getElementById('btn-zoom-in')?.addEventListener('click', () => {
    zoom = Math.min(2, zoom + 0.08);
    applyTransform();
  });
  document.getElementById('btn-zoom-out')?.addEventListener('click', () => {
    zoom = Math.max(0.1, zoom - 0.08);
    applyTransform();
  });
  document.getElementById('btn-zoom-fit')?.addEventListener('click', fitToView);

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.getAttribute('data-tab') as 'properties' | 'assets' | 'code' | 'tweaks';
      if (activeTab === 'assets') {
        loadAssetsPanel();
      }
      renderSidebar();
    });
  });

  document.querySelectorAll('.tool-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setToolMode(btn.getAttribute('data-tool') as ToolMode);
    });
  });

  document.getElementById('btn-ask-ai')?.addEventListener('click', () => toggleAskPopover());
  document.getElementById('btn-ask-variants')?.addEventListener('click', async () => {
    const ab = getActiveArtboard();
    toggleAskPopover(false);
    await sendPromptToAntigravity(
      `Di Design Studio proyek "${state.activeProject}", buatkan 3 variasi arah desain profesional (1: Elegan Klasik, 2: Modern Editorial, 3: Ilustratif Dinamis) berdampingan di kanvas berdasarkan konten artboard "${ab?.id || 'utama'}". Gunakan tekstur grain, pola radial-mask, lighting, dan Z-depth overlap — bukan tampilan kaku kotak-kotak.`
    );
  });
  document.getElementById('btn-ask-cancel')?.addEventListener('click', () => toggleAskPopover(false));
  document.getElementById('btn-ask-send')?.addEventListener('click', async () => {
    const inp = document.getElementById('ask-input') as HTMLInputElement;
    const text = inp.value.trim();
    if (!text) return;
    const ab = getActiveArtboard();
    const fullMsg = selectedNodeId
      ? `Di Design Studio proyek "${state.activeProject}", artboard "${ab?.id}" (${ab?.file}), pada elemen data-node-id="${selectedNodeId}": ${text}`
      : `Di Design Studio proyek "${state.activeProject}", artboard "${ab?.id}": ${text}`;
    inp.value = '';
    toggleAskPopover(false);
    await sendPromptToAntigravity(fullMsg);
  });

  document.getElementById('ask-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') document.getElementById('btn-ask-send')?.click();
    if (e.key === 'Escape') toggleAskPopover(false);
  });

  // New Artboard modal
  document.getElementById('btn-new-ab-cancel')?.addEventListener('click', () => {
    document.getElementById('new-artboard-modal')!.style.display = 'none';
  });
  document.getElementById('btn-new-ab-create')?.addEventListener('click', async () => {
    const name = (document.getElementById('new-ab-name') as HTMLInputElement).value.trim();
    const choice = (document.getElementById('new-ab-template') as HTMLSelectElement).value || 'blank:0';
    const theme = (document.getElementById('new-ab-theme') as HTMLSelectElement).value || 'hijau-islami';
    document.getElementById('new-artboard-modal')!.style.display = 'none';
    const project = state.activeProject || 'desain-baru';

    if (choice.startsWith('tpl:')) {
      const tplId = choice.slice(4);
      setStatus('Membuat papan dari template sekolah...');
      const res = await app.callServerTool({
        name: 'app_create_from_template',
        arguments: { project, template_id: tplId, name: name || undefined, theme },
      });
      if (res.structuredContent) {
        const next = res.structuredContent as unknown as StudioState;
        const newest = next.artboards[next.artboards.length - 1];
        if (newest) activeArtboardId = newest.id;
        applyState(next, true);
        setStatus(`Template "${newest?.name || tplId}" dibuat!`);
      }
      return;
    }

    const presetIdx = Number(choice.slice(6) || 0);
    const preset = ARTBOARD_PRESETS[presetIdx] || ARTBOARD_PRESETS[0];
    const finalName = name || 'Desain Baru';
    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${finalName}</title>
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root { --theme-primary: #0c6b47; --theme-dark: #063d28; --theme-accent: #facc15; --footer-bg: #075236; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: ${preset.w}px; height: ${preset.h}px; overflow: hidden; font-family: 'Poppins', sans-serif; }
    .artboard { width: ${preset.w}px; height: ${preset.h}px; background: var(--theme-primary); color: #ffffff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 24px; padding: 64px; }
  </style>
</head>
<body>
  <div class="artboard" data-node-id="root">
    <h1 data-node-id="title" style="margin:0;font-size:84px;font-weight:800;text-align:center;">${finalName}</h1>
    <p data-node-id="subtitle" style="margin:0;font-size:32px;opacity:0.85;text-align:center;">Klik Ask Antigravity atau sisipkan komponen dari tab Assets</p>
  </div>
</body>
</html>`;
    const res = await app.callServerTool({
      name: 'app_create_artboard',
      arguments: { project, name: finalName, width: preset.w, height: preset.h, html },
    });
    if (res.structuredContent) {
      const next = res.structuredContent as unknown as StudioState;
      const newest = next.artboards[next.artboards.length - 1];
      if (newest) activeArtboardId = newest.id;
      applyState(next, true);
      setStatus(`Artboard "${finalName}" dibuat`);
    }
  });

  // Comment modal
  document.getElementById('btn-comment-cancel')?.addEventListener('click', () => {
    document.getElementById('comment-modal')!.style.display = 'none';
    pendingComment = null;
  });
  document.getElementById('btn-comment-save')?.addEventListener('click', () => {
    const inp = document.getElementById('comment-input') as HTMLTextAreaElement;
    const text = inp.value.trim();
    if (text && pendingComment) {
      comments.push({ id: nextCommentId++, ...pendingComment, text });
      renderCanvas();
      updateCommentsBadge();
    }
    document.getElementById('comment-modal')!.style.display = 'none';
    pendingComment = null;
    setToolMode('select');
  });

  document.getElementById('btn-send-comments')?.addEventListener('click', async () => {
    if (!comments.length) return;
    const lines = comments.map(
      (c) => `- Pin #${c.id} (artboard "${c.artboardId}", elemen=${c.nodeId || 'canvas'}, pos=${c.x},${c.y}): ${c.text}`
    );
    const msg = `Tolong terapkan revisi berikut pada proyek Design Studio "${state.activeProject}":\n${lines.join('\n')}`;
    comments = [];
    renderCanvas();
    updateCommentsBadge();
    await sendPromptToAntigravity(msg);
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      undoLast();
      return;
    }
    if (e.key.toLowerCase() === 'v') setToolMode('select');
    if (e.key.toLowerCase() === 'h') setToolMode('hand');
    if (e.key.toLowerCase() === 't') setToolMode('text');
    if (e.key.toLowerCase() === 'f') setToolMode('frame');
    if (e.key.toLowerCase() === 'r') setToolMode('shape');
    if (e.key.toLowerCase() === 'c') setToolMode('comment');
  });

  // Canvas pan & zoom
  const viewport = document.getElementById('canvas-viewport')!;
  viewport.addEventListener('mousedown', (e) => {
    if (toolMode === 'hand' || e.button === 1 || e.altKey) {
      isPanning = true;
      panStart = { x: e.clientX, y: e.clientY, ox: panX, oy: panY };
    }
  });
  window.addEventListener('mousemove', (e) => {
    if (dragNodeState) {
      const dx = (e.clientX - dragNodeState.startX) / zoom;
      const dy = (e.clientY - dragNodeState.startY) / zoom;
      if (!dragNodeState.moved && Math.hypot(dx, dy) * zoom < 4) return;
      dragNodeState.moved = true;
      const nx = Math.round(dragNodeState.baseTx + dx);
      const ny = Math.round(dragNodeState.baseTy + dy);
      dragNodeState.el.style.transform = formatTransform(nx, ny, dragNodeState.baseScale);
      const txIn = document.getElementById('prop-tx') as HTMLInputElement | null;
      const tyIn = document.getElementById('prop-ty') as HTMLInputElement | null;
      if (txIn && selectedNodeId === dragNodeState.nodeId) txIn.value = String(nx);
      if (tyIn && selectedNodeId === dragNodeState.nodeId) tyIn.value = String(ny);
      return;
    }
    if (!isPanning) return;
    panX = panStart.ox + (e.clientX - panStart.x);
    panY = panStart.oy + (e.clientY - panStart.y);
    applyTransform();
  });
  window.addEventListener('mouseup', () => {
    if (dragNodeState) {
      const d = dragNodeState;
      dragNodeState = null;
      if (d.moved) {
        const finalTransform = d.el.style.transform;
        activeArtboardId = d.ab.id;
        selectedNodeId = d.nodeId;
        const updated = patchNodeInRawHtml(d.ab.rawHtml, d.nodeId, (el) => {
          el.style.transform = finalTransform;
        });
        saveHtmlEdit(d.ab.id, updated);
      }
    }
    isPanning = false;
  });
  viewport.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.05 : 0.05;
        zoom = Math.max(0.1, Math.min(2, zoom + delta));
        applyTransform();
      } else {
        panX -= e.deltaX;
        panY -= e.deltaY;
        applyTransform();
      }
    },
    { passive: false }
  );
}

app.ontoolresult = (result) => {
  if (result.structuredContent) {
    applyState(result.structuredContent as unknown as StudioState, !state.artboards.length);
  }
};

app.onhostcontextchanged = (ctx) => {
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

async function boot(): Promise<void> {
  bindEvents();
  await app.connect();
  const ctx = app.getHostContext();
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);

  const caps = app.getHostCapabilities();
  canMessageHost = Boolean((caps as Record<string, unknown>)?.message);
  canUpdateContext = Boolean((caps as Record<string, unknown>)?.updateModelContext);

  if (!state.artboards.length) {
    await refreshState(undefined, true);
  }
}

boot().catch((err) => {
  setStatus(`Gagal connect ke Antigravity: ${String(err)}`, 0);
});
