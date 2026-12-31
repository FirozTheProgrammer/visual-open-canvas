import { useState } from 'react';
import { ChevronDown, ChevronRight, Trash2 } from 'lucide-react';
import type { FontWeight, TextStyleToken } from '../../types/builder';
import {
  GOOGLE_FONTS,
  extractPrimaryFontName,
  loadGoogleFont,
  toFontFamilyCss,
} from '../../utils/googleFonts';
import {
  INSPECTOR_SELECT_CLASS,
  SEGMENT_BTN_ACTIVE,
  SEGMENT_BTN_BASE,
  SEGMENT_BTN_IDLE,
  SEGMENT_GROUP_CLASS,
} from '../inspector/inspectorHelpers';
import { ScrubNumberInput } from '../inspector/InspectorPrimitives';

const WEIGHT_OPTIONS: { value: FontWeight; label: string }[] = [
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

export interface TextStyleTokenItemProps {
  token: TextStyleToken;
  onUpdate: (patch: Partial<Omit<TextStyleToken, 'id'>>) => void;
  onDelete: () => void;
}

export function TextStyleTokenItem({
  token,
  onUpdate,
  onDelete,
}: TextStyleTokenItemProps) {
  const [isOpen, setIsOpen] = useState(false);
  const primaryFont = extractPrimaryFontName(token.fontFamily);
  const numericLineHeight =
    typeof token.lineHeight === 'number'
      ? token.lineHeight
      : parseFloat(token.lineHeight) || 1.4;
  const hasCustomFont = !GOOGLE_FONTS.some(
    (f) => f.name.toLowerCase() === primaryFont.toLowerCase(),
  );

  return (
    <div className="rounded-xl border border-neutral-800/90 bg-neutral-900/50 overflow-hidden">
      <div className="flex items-center gap-1.5 px-2 py-2">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left cursor-pointer"
        >
          {isOpen ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
          )}
          <div className="min-w-0 flex-1">
            <div
              className="truncate text-xs text-neutral-100"
              style={{
                fontFamily: token.fontFamily,
                fontWeight: token.fontWeight,
                textTransform: token.textTransform,
              }}
            >
              {token.name}
            </div>
            <div className="truncate font-mono text-[10px] text-neutral-500">
              {primaryFont} · {token.fontSize}px · {token.fontWeight} · lh{' '}
              {numericLineHeight}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onDelete}
          title={`Delete ${token.name}`}
          aria-label={`Delete ${token.name} text style token`}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-neutral-500 hover:bg-red-500/15 hover:text-red-400 transition-colors cursor-pointer"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>

      {isOpen && (
        <div className="border-t border-neutral-800/80 bg-neutral-950/60 p-2.5 space-y-2">
          {/* Rename */}
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={token.name}
              onChange={(e) => onUpdate({ name: e.target.value })}
              aria-label="Text style name"
              className="h-7 min-w-0 flex-1 rounded-md border border-neutral-800 bg-neutral-900 px-2 text-xs font-medium text-neutral-100 outline-none focus:border-indigo-500"
            />
            <code className="shrink-0 rounded bg-neutral-900 px-1.5 py-1 font-mono text-[9px] text-neutral-500">
              {token.id}
            </code>
          </div>

          {/* Font family */}
          <select
            value={primaryFont}
            onChange={(e) => {
              const css = toFontFamilyCss(e.target.value);
              loadGoogleFont(css);
              onUpdate({ fontFamily: css });
            }}
            aria-label="Token font family"
            className={INSPECTOR_SELECT_CLASS}
          >
            {GOOGLE_FONTS.map((font) => (
              <option key={font.name} value={font.name}>
                {font.name}
              </option>
            ))}
            {hasCustomFont && <option value={primaryFont}>{primaryFont}</option>}
          </select>

          {/* Weight & Size */}
          <div className="grid grid-cols-[1fr_76px] gap-1.5">
            <select
              value={token.fontWeight}
              onChange={(e) =>
                onUpdate({ fontWeight: Number(e.target.value) as FontWeight })
              }
              aria-label="Token font weight"
              className={INSPECTOR_SELECT_CLASS}
            >
              {WEIGHT_OPTIONS.map((w) => (
                <option key={w.value} value={w.value}>
                  {w.label}
                </option>
              ))}
            </select>
            <ScrubNumberInput
              label="Sz"
              value={token.fontSize}
              min={6}
              unit="px"
              ariaLabel="Token font size"
              onChange={(fontSize) => onUpdate({ fontSize })}
            />
          </div>

          {/* Line height & Letter spacing */}
          <div className="grid grid-cols-2 gap-1.5">
            <ScrubNumberInput
              label="LH"
              value={numericLineHeight}
              min={0.5}
              max={4}
              step={0.05}
              ariaLabel="Token line height"
              onChange={(lineHeight) => onUpdate({ lineHeight })}
            />
            <ScrubNumberInput
              label="LS"
              value={token.letterSpacing ?? 0}
              step={0.1}
              unit="px"
              ariaLabel="Token letter spacing"
              onChange={(letterSpacing) => onUpdate({ letterSpacing })}
            />
          </div>

          {/* Transform */}
          <div className={SEGMENT_GROUP_CLASS}>
            {(
              [
                { value: 'none', label: '–' },
                { value: 'uppercase', label: 'TT' },
                { value: 'lowercase', label: 'tt' },
                { value: 'capitalize', label: 'Tt' },
              ] as const
            ).map(({ value, label }) => (
              <button
                key={value}
                type="button"
                title={`Transform: ${value}`}
                onClick={() => onUpdate({ textTransform: value })}
                className={`${SEGMENT_BTN_BASE} ${
                  (token.textTransform ?? 'none') === value
                    ? SEGMENT_BTN_ACTIVE
                    : SEGMENT_BTN_IDLE
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
