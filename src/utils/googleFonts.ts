import { useEffect } from 'react';
import { useBuilderStore } from '../store/useBuilderStore';

export interface GoogleFontOption {
  name: string;
  cssFamily: string;
  category: 'sans-serif' | 'serif' | 'monospace';
}

export const GOOGLE_FONTS: readonly GoogleFontOption[] = [
  {
    name: 'Inter',
    cssFamily: 'Inter, system-ui, -apple-system, sans-serif',
    category: 'sans-serif',
  },
  {
    name: 'Plus Jakarta Sans',
    cssFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
    category: 'sans-serif',
  },
  {
    name: 'Space Grotesk',
    cssFamily: "'Space Grotesk', system-ui, sans-serif",
    category: 'sans-serif',
  },
  {
    name: 'DM Sans',
    cssFamily: "'DM Sans', system-ui, sans-serif",
    category: 'sans-serif',
  },
  {
    name: 'Playfair Display',
    cssFamily: "'Playfair Display', Georgia, serif",
    category: 'serif',
  },
  {
    name: 'JetBrains Mono',
    cssFamily: "'JetBrains Mono', ui-monospace, monospace",
    category: 'monospace',
  },
  {
    name: 'Outfit',
    cssFamily: 'Outfit, system-ui, sans-serif',
    category: 'sans-serif',
  },
  {
    name: 'Syne',
    cssFamily: 'Syne, system-ui, sans-serif',
    category: 'sans-serif',
  },
] as const;

const GOOGLE_FONT_MAP = new Map<string, GoogleFontOption>(
  GOOGLE_FONTS.map((font) => [font.name.toLowerCase(), font]),
);

const loadedFonts = new Set<string>();

export function extractPrimaryFontName(fontFamily?: string): string {
  if (!fontFamily) return 'Inter';
  const first = fontFamily.split(',')[0]?.trim() ?? '';
  return first.replace(/^['"]+|['"]+$/g, '').trim() || 'Inter';
}

export function toFontFamilyCss(fontName: string): string {
  const match = GOOGLE_FONT_MAP.get(fontName.trim().toLowerCase());
  if (match) return match.cssFamily;
  const cleaned = extractPrimaryFontName(fontName);
  const quoted = /\s/.test(cleaned) ? `'${cleaned}'` : cleaned;
  return `${quoted}, system-ui, sans-serif`;
}

export function loadGoogleFont(fontFamily?: string): void {
  if (typeof document === 'undefined' || !fontFamily) return;
  const primary = extractPrimaryFontName(fontFamily);
  const match = GOOGLE_FONT_MAP.get(primary.toLowerCase());
  if (!match) return;

  if (loadedFonts.has(match.name)) return;
  loadedFonts.add(match.name);

  const selector = `link[data-jervese-font="${match.name}"]`;
  if (document.head.querySelector(selector)) return;

  const encoded = encodeURIComponent(match.name).replace(/%20/g, '+');
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${encoded}:wght@300;400;500;600;700;800&display=swap`;
  link.setAttribute('data-jervese-font', match.name);
  document.head.appendChild(link);
}

/**
 * Keeps Google Fonts `<link>` tags synchronized with all fonts referenced
 * by Design Tokens and Nodes across all breakpoints.
 */
export function useGoogleFontsSync(): void {
  const textStyles = useBuilderStore((s) => s.tokens.textStyles);
  const nodes = useBuilderStore((s) => s.nodes);

  useEffect(() => {
    for (const token of Object.values(textStyles)) {
      loadGoogleFont(token.fontFamily);
    }
    for (const node of Object.values(nodes)) {
      loadGoogleFont(node.styles.desktop.fontFamily);
      loadGoogleFont(node.styles.tablet?.fontFamily);
      loadGoogleFont(node.styles.mobile?.fontFamily);
    }
  }, [textStyles, nodes]);
}
