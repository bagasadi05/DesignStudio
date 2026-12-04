export interface ArtboardEntry {
  id: string;
  name: string;
  file: string; // relative path e.g. "artboards/flyer-ujian.html"
  width: number;
  height: number;
  x: number;
  y: number;
  updatedAt: string;
}

export interface CanvasManifest {
  projectName: string;
  createdAt: string;
  updatedAt: string;
  artboards: ArtboardEntry[];
}

export interface TweakDefinition {
  key: string; // CSS custom property e.g. "--primary-color"
  label: string;
  type: 'color' | 'text' | 'number' | 'select';
  value: string;
  options?: string[];
  unit?: string;
}

export interface TweaksFile {
  artboardId?: string;
  tweaks: TweakDefinition[];
}

export interface OverflowIssue {
  nodeId: string;
  tag: string;
  textPreview: string;
  scrollWidth: number;
  clientWidth: number;
  scrollHeight: number;
  clientHeight: number;
}

export interface BrandRuleViolation {
  rule: 'LOGO_SIZE' | 'FOOTER_SHAPE' | 'FOOTER_TEXT' | 'FONT_SIZE' | 'OVERLAP' | 'CONTRAST' | 'EDGE_MARGIN';
  severity: 'error' | 'warning';
  message: string;
  nodeId?: string;
}

export interface BrandCheckSummary {
  passed: boolean;
  logoHeights: number[];
  hasSolidFooterBar: boolean;
  hasOfficialWebsite: boolean;
  hasOfficialSocial: boolean;
  violations: BrandRuleViolation[];
}

export interface RenderMetrics {
  width: number;
  height: number;
  documentScrollWidth: number;
  documentScrollHeight: number;
  hasDocumentOverflow: boolean;
  overflowIssues: OverflowIssue[];
  brandChecks: BrandCheckSummary;
  loadedFonts: string[];
}

export interface RenderResult {
  artboardId: string;
  outputPath: string;
  format: 'png' | 'pdf';
  scale: number;
  metrics: RenderMetrics;
  base64Png?: string;
}
