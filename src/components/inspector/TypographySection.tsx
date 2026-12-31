import { Unlink2 } from 'lucide-react';
import type {
  BuilderNode,
  FontWeight,
  StyleProps,
  TextStyleTokenRef,
} from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import {
  GOOGLE_FONTS,
  extractPrimaryFontName,
  loadGoogleFont,
  toFontFamilyCss,
} from '../../utils/googleFonts';
import { resolveBreakpointStyles } from '../../utils/resolveStyles';
import {
  parseTextStyleTokenId,
  resolveTextStyleToken,
} from '../../utils/tokenResolver';
import {
  INSPECTOR_LABEL_CLASS,
  INSPECTOR_SELECT_CLASS,
  isStyleOverridden,
} from './inspectorHelpers';
import {
  ColorPickerControl,
  InspectorSection,
  OverrideDot,
  ScrubNumberInput,
} from './InspectorPrimitives';
import { TypographyAlignControls } from './TypographyAlignControls';

const FONT_WEIGHTS: { value: FontWeight; label: string }[] = [
  { value: 100, label: '100 · Thin' },
  { value: 200, label: '200 · Extra Light' },
  { value: 300, label: '300 · Light' },
  { value: 400, label: '400 · Regular' },
  { value: 500, label: '500 · Medium' },
  { value: 600, label: '600 · SemiBold' },
  { value: 700, label: '700 · Bold' },
  { value: 800, label: '800 · ExtraBold' },
  { value: 900, label: '900 · Black' },
];

const TYPOGRAPHY_RESET_KEYS: (keyof StyleProps)[] = [
  'textStyle',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
  'textAlign',
  'textTransform',
  'textDecoration',
  'color',
];

function parseNumericLineHeight(value: number | string | undefined): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = parseFloat(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 1.5;
}

export function TypographySection({ node }: { node: BuilderNode }) {
  const tokens = useBuilderStore((s) => s.tokens);
  const updateNodeStyle = useBuilderStore((s) => s.updateNodeStyle);
  const resetNodeStyleProp = useBuilderStore((s) => s.resetNodeStyleProp);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);

  const styles = resolveBreakpointStyles(node, activeBreakpoint);
  const textToken = resolveTextStyleToken(styles.textStyle, tokens);
  const textStyleList = Object.values(tokens.textStyles);

  const effectiveFontFamily =
    styles.fontFamily ?? textToken?.fontFamily ?? 'Inter, system-ui, sans-serif';
  const primaryFont = extractPrimaryFontName(effectiveFontFamily);
  const effectiveFontSize = styles.fontSize ?? textToken?.fontSize ?? 16;
  const effectiveFontWeight = styles.fontWeight ?? textToken?.fontWeight ?? 400;
  const effectiveLineHeight = parseNumericLineHeight(
    styles.lineHeight ?? textToken?.lineHeight,
  );
  const effectiveLetterSpacing =
    styles.letterSpacing ?? textToken?.letterSpacing ?? 0;
  const effectiveTransform =
    styles.textTransform ?? textToken?.textTransform ?? 'none';

  const patch = (next: Partial<StyleProps>) =>
    updateNodeStyle(node.id, next, activeBreakpoint);

  const handleTokenSelect = (tokenId: string) => {
    if (!tokenId) {
      if (textToken) {
        patch({
          textStyle: undefined,
          fontFamily: effectiveFontFamily,
          fontSize: effectiveFontSize,
          fontWeight: effectiveFontWeight,
          lineHeight: effectiveLineHeight,
          letterSpacing: effectiveLetterSpacing,
          textTransform: effectiveTransform,
        });
      }
      return;
    }
    const chosen = tokens.textStyles[tokenId];
    if (chosen) loadGoogleFont(chosen.fontFamily);
    patch({
      textStyle: `token:text:${tokenId}` as TextStyleTokenRef,
      fontFamily: undefined,
      fontSize: undefined,
      fontWeight: undefined,
      lineHeight: undefined,
      letterSpacing: undefined,
      textTransform: undefined,
    });
  };

  const hasCustomFont = !GOOGLE_FONTS.some(
    (f) => f.name.toLowerCase() === primaryFont.toLowerCase(),
  );

  return (
    <InspectorSection
      title="Typography"
      defaultOpen={node.type === 'text' || node.type === 'button' || node.type === 'link'}
      showReset={isStyleOverridden(node, activeBreakpoint, TYPOGRAPHY_RESET_KEYS)}
      onReset={() =>
        resetNodeStyleProp(node.id, TYPOGRAPHY_RESET_KEYS, activeBreakpoint)
      }
    >
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className={INSPECTOR_LABEL_CLASS}>Text Style</span>
            <OverrideDot nodeId={node.id} prop="textStyle" label="Text Style" />
          </div>
          {textToken && (
            <button
              type="button"
              onClick={() => handleTokenSelect('')}
              title="Unlink text style token"
              className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-[10px] text-indigo-300 hover:bg-indigo-500/15 transition-colors cursor-pointer"
            >
              <Unlink2 className="h-2.5 w-2.5" />
              <span>Unlink</span>
            </button>
          )}
        </div>
        <select
          value={styles.textStyle ? parseTextStyleTokenId(styles.textStyle) : ''}
          onChange={(e) => handleTokenSelect(e.target.value)}
          aria-label="Text style token"
          className={`${INSPECTOR_SELECT_CLASS} ${textToken ? 'border-indigo-500/40 text-indigo-200' : ''}`}
        >
          <option value="">Custom</option>
          {textStyleList.map((token) => (
            <option key={token.id} value={token.id}>
              {token.name} ({token.fontSize}px · {token.fontWeight})
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <div className="flex items-center gap-1.5">
          <span className={INSPECTOR_LABEL_CLASS}>Font</span>
          <OverrideDot nodeId={node.id} prop="fontFamily" label="Font Family" />
        </div>
        <select
          value={primaryFont}
          onChange={(e) => {
            const cssFamily = toFontFamilyCss(e.target.value);
            loadGoogleFont(cssFamily);
            patch({ fontFamily: cssFamily });
          }}
          aria-label="Font family"
          className={INSPECTOR_SELECT_CLASS}
        >
          {GOOGLE_FONTS.map((font) => (
            <option key={font.name} value={font.name}>
              {font.name}
            </option>
          ))}
          {hasCustomFont && <option value={primaryFont}>{primaryFont}</option>}
        </select>
      </div>

      <div className="grid grid-cols-[1fr_82px] gap-1.5">
        <select
          value={effectiveFontWeight}
          onChange={(e) =>
            patch({ fontWeight: Number(e.target.value) as FontWeight })
          }
          aria-label="Font weight"
          className={INSPECTOR_SELECT_CLASS}
        >
          {FONT_WEIGHTS.map((w) => (
            <option key={w.value} value={w.value}>
              {w.label}
            </option>
          ))}
        </select>
        <ScrubNumberInput
          label="Sz"
          value={effectiveFontSize}
          min={6}
          unit="px"
          ariaLabel="Font size"
          overrideDot={<OverrideDot nodeId={node.id} prop="fontSize" label="Font Size" />}
          onChange={(v) => patch({ fontSize: v })}
        />
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <ScrubNumberInput
          label="LH"
          value={effectiveLineHeight}
          min={0.5}
          max={4}
          step={0.05}
          ariaLabel="Line height"
          overrideDot={<OverrideDot nodeId={node.id} prop="lineHeight" label="Line Height" />}
          onChange={(v) => patch({ lineHeight: v })}
        />
        <ScrubNumberInput
          label="LS"
          value={effectiveLetterSpacing}
          step={0.1}
          unit="px"
          ariaLabel="Letter spacing"
          overrideDot={<OverrideDot nodeId={node.id} prop="letterSpacing" label="Letter Spacing" />}
          onChange={(v) => patch({ letterSpacing: v })}
        />
      </div>

      <TypographyAlignControls
        nodeId={node.id}
        align={styles.textAlign ?? 'left'}
        transform={effectiveTransform}
        decoration={styles.textDecoration ?? 'none'}
        onPatch={patch}
      />

      <ColorPickerControl
        label="Color"
        value={styles.color ?? '#FAFAFA'}
        overrideDot={<OverrideDot nodeId={node.id} prop="color" label="Text Color" />}
        onChange={(color) => patch({ color })}
      />
    </InspectorSection>
  );
}
