import type {
  BoxSpacing,
  Breakpoint,
  BuilderNode,
  StyleProps,
} from '../../types/builder';

export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export function isStyleOverridden(
  node: BuilderNode,
  breakpoint: Breakpoint,
  prop: keyof StyleProps | (keyof StyleProps)[],
): boolean {
  if (breakpoint === 'desktop') return false;
  const overrides = node.styles[breakpoint];
  if (!overrides) return false;
  const keys = Array.isArray(prop) ? prop : [prop];
  return keys.some((key) => overrides[key] !== undefined);
}

function clampByte(n: number): number {
  if (Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(255, Math.round(n)));
}

function clampAlpha(n: number): number {
  if (Number.isNaN(n)) return 1;
  return Math.max(0, Math.min(1, n));
}

export function parseColorToRgba(cssColor?: string): RgbaColor {
  if (!cssColor) return { r: 99, g: 102, b: 241, a: 1 };
  const trimmed = cssColor.trim().toLowerCase();

  if (trimmed === 'transparent') {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  if (trimmed === 'white') {
    return { r: 255, g: 255, b: 255, a: 1 };
  }
  if (trimmed === 'black') {
    return { r: 0, g: 0, b: 0, a: 1 };
  }

  const hex3 = trimmed.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/);
  if (hex3 && hex3[1] && hex3[2] && hex3[3]) {
    return {
      r: parseInt(hex3[1] + hex3[1], 16),
      g: parseInt(hex3[2] + hex3[2], 16),
      b: parseInt(hex3[3] + hex3[3], 16),
      a: 1,
    };
  }

  const hex6 = trimmed.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/);
  if (hex6 && hex6[1] && hex6[2] && hex6[3]) {
    return {
      r: parseInt(hex6[1], 16),
      g: parseInt(hex6[2], 16),
      b: parseInt(hex6[3], 16),
      a: 1,
    };
  }

  const hex8 = trimmed.match(
    /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/,
  );
  if (hex8 && hex8[1] && hex8[2] && hex8[3] && hex8[4]) {
    return {
      r: parseInt(hex8[1], 16),
      g: parseInt(hex8[2], 16),
      b: parseInt(hex8[3], 16),
      a: clampAlpha(parseInt(hex8[4], 16) / 255),
    };
  }

  const rgbMatch = trimmed.match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/,
  );
  if (rgbMatch) {
    return {
      r: clampByte(Number(rgbMatch[1])),
      g: clampByte(Number(rgbMatch[2])),
      b: clampByte(Number(rgbMatch[3])),
      a: rgbMatch[4] !== undefined ? clampAlpha(Number(rgbMatch[4])) : 1,
    };
  }

  return { r: 99, g: 102, b: 241, a: 1 };
}

export function rgbaToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clampByte(n).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function formatRgbaToCss(r: number, g: number, b: number, a: number): string {
  const alpha = clampAlpha(a);
  if (alpha >= 0.995) {
    return rgbaToHex(r, g, b);
  }
  const roundedAlpha = Math.round(alpha * 100) / 100;
  return `rgba(${clampByte(r)}, ${clampByte(g)}, ${clampByte(b)}, ${roundedAlpha})`;
}

export function parseGridColumns(styles: StyleProps): number {
  if (styles.gridColumns !== undefined && styles.gridColumns > 0) {
    return Math.round(styles.gridColumns);
  }
  const tpl = styles.gridTemplateColumns?.trim();
  if (tpl) {
    const repeatMatch = tpl.match(/^repeat\(\s*(\d+)\s*,/i);
    if (repeatMatch) {
      return Math.max(1, Number(repeatMatch[1]));
    }
    const parts = tpl.split(/\s+/).filter(Boolean);
    if (parts.length > 0) return parts.length;
  }
  return 3;
}

export function ensureBoxSpacing(spacing?: BoxSpacing): BoxSpacing {
  return {
    top: spacing?.top ?? 0,
    right: spacing?.right ?? 0,
    bottom: spacing?.bottom ?? 0,
    left: spacing?.left ?? 0,
  };
}

export function clampNumber(
  value: number,
  min?: number,
  max?: number,
): number {
  let next = value;
  if (min !== undefined) next = Math.max(min, next);
  if (max !== undefined) next = Math.min(max, next);
  return next;
}

export function roundToStep(value: number, step: number): number {
  if (!Number.isFinite(step) || step <= 0) return value;
  const decimals = (step.toString().split('.')[1] ?? '').length;
  const factor = 10 ** Math.min(decimals, 4);
  return Math.round(value * factor) / factor;
}

export const INSPECTOR_INPUT_CLASS =
  'h-7 w-full rounded-md border border-neutral-800/90 bg-neutral-900 px-2 text-[11px] text-neutral-100 outline-none focus:border-indigo-500 transition-colors placeholder:text-neutral-600 disabled:opacity-45';

export const INSPECTOR_SELECT_CLASS =
  'h-7 w-full rounded-md border border-neutral-800/90 bg-neutral-900 px-1.5 text-[11px] text-neutral-100 outline-none focus:border-indigo-500 transition-colors cursor-pointer disabled:opacity-45';

export const SEGMENT_GROUP_CLASS =
  'flex items-center rounded-md border border-neutral-800/90 bg-neutral-900/90 p-0.5 gap-0.5';

export const SEGMENT_BTN_BASE =
  'flex-1 inline-flex h-[22px] items-center justify-center rounded-[4px] px-1.5 text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40';

export const SEGMENT_BTN_ACTIVE = 'bg-neutral-700/90 text-white shadow-sm';
export const SEGMENT_BTN_IDLE =
  'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/70';

export const INSPECTOR_LABEL_CLASS =
  'text-[10px] font-medium text-neutral-400 select-none';
