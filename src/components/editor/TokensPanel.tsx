import { useEffect, useRef, useState } from 'react';
import { Palette, Plus, Trash2, Type } from 'lucide-react';
import type { FontWeight } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import {
  GOOGLE_FONTS,
  loadGoogleFont,
  toFontFamilyCss,
} from '../../utils/googleFonts';
import { beginHistoryBatch, type HistoryBatch } from '../../utils/historyBatch';
import { parseColorToRgba, rgbaToHex } from '../inspector/inspectorHelpers';
import { TextStyleTokenItem } from './TextStyleTokenItem';

function createUniqueSlug(
  name: string,
  existing: Record<string, unknown>,
  fallback: string,
): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || fallback;
  if (!(base in existing)) return base;
  let counter = 2;
  while (`${base}-${counter}` in existing) counter += 1;
  return `${base}-${counter}`;
}

function toPickerHex(cssColor: string): string {
  const rgba = parseColorToRgba(cssColor);
  return rgbaToHex(rgba.r, rgba.g, rgba.b);
}

export function TokensPanel() {
  const colors = useBuilderStore((s) => s.tokens.colors);
  const textStyles = useBuilderStore((s) => s.tokens.textStyles);
  const addColorToken = useBuilderStore((s) => s.addColorToken);
  const updateColorToken = useBuilderStore((s) => s.updateColorToken);
  const deleteColorToken = useBuilderStore((s) => s.deleteColorToken);
  const addTextStyleToken = useBuilderStore((s) => s.addTextStyleToken);
  const updateTextStyleToken = useBuilderStore((s) => s.updateTextStyleToken);
  const deleteTextStyleToken = useBuilderStore((s) => s.deleteTextStyleToken);

  const [isAddingColor, setIsAddingColor] = useState(false);
  const [newColorName, setNewColorName] = useState('');
  const [newColorValue, setNewColorValue] = useState('#22C55E');

  const [isAddingText, setIsAddingText] = useState(false);
  const [newTextName, setNewTextName] = useState('');
  const [newTextFont, setNewTextFont] = useState('Inter');
  const [newTextSize, setNewTextSize] = useState(20);
  const [newTextWeight, setNewTextWeight] = useState<FontWeight>(600);
  const [newTextLineHeight, setNewTextLineHeight] = useState(1.3);

  const batchRef = useRef<HistoryBatch | null>(null);

  useEffect(() => {
    return () => {
      if (batchRef.current) {
        batchRef.current.cancel();
        batchRef.current = null;
      }
    };
  }, []);

  const colorList = Object.values(colors);
  const textStyleList = Object.values(textStyles);

  const handleCreateColor = () => {
    const name = newColorName.trim();
    if (!name) return;
    const id = createUniqueSlug(name, colors, 'color');
    const added = addColorToken({ id, name, value: newColorValue });
    if (added) {
      setNewColorName('');
      setIsAddingColor(false);
    }
  };

  const handleCreateTextStyle = () => {
    const name = newTextName.trim();
    if (!name) return;
    const id = createUniqueSlug(name, textStyles, 'text-style');
    const fontFamily = toFontFamilyCss(newTextFont);
    loadGoogleFont(fontFamily);
    const added = addTextStyleToken({
      id,
      name,
      fontFamily,
      fontSize: Math.max(6, Number(newTextSize) || 16),
      fontWeight: newTextWeight,
      lineHeight: Math.max(0.5, Number(newTextLineHeight) || 1.4),
    });
    if (added) {
      setNewTextName('');
      setIsAddingText(false);
    }
  };

  const startColorBatch = () => {
    if (!batchRef.current) {
      batchRef.current = beginHistoryBatch();
    }
  };

  const endColorBatch = () => {
    if (batchRef.current) {
      batchRef.current.commit();
      batchRef.current = null;
    }
  };

  return (
    <div className="p-3 space-y-5">
      {/* Color Tokens */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-1.5">
            <Palette className="h-3.5 w-3.5 text-indigo-400" />
            <h3 className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Color Tokens ({colorList.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setIsAddingColor((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/15 transition-colors cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>New</span>
          </button>
        </div>

        {isAddingColor && (
          <div className="rounded-xl border border-indigo-500/40 bg-neutral-900 p-2.5 space-y-2">
            <input
              type="text"
              placeholder="Token name (e.g. Success)"
              value={newColorName}
              onChange={(e) => setNewColorName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateColor();
                if (e.key === 'Escape') setIsAddingColor(false);
              }}
              className="w-full rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 text-xs text-neutral-100 outline-none focus:border-indigo-500"
            />
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={toPickerHex(newColorValue)}
                onChange={(e) => setNewColorValue(e.target.value)}
                aria-label="New token color"
                className="h-7 w-8 shrink-0 cursor-pointer rounded border border-neutral-700 bg-transparent p-0"
              />
              <input
                type="text"
                value={newColorValue}
                onChange={(e) => setNewColorValue(e.target.value)}
                aria-label="New token color value"
                className="flex-1 min-w-0 rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 font-mono text-[11px] text-neutral-200 outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleCreateColor}
                className="rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500 cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {colorList.map((token) => (
            <div
              key={token.id}
              className="rounded-xl border border-neutral-800/90 bg-neutral-900/60 p-2 space-y-2"
            >
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={token.name}
                  onChange={(e) =>
                    updateColorToken(token.id, { name: e.target.value })
                  }
                  aria-label={`Rename ${token.id} color token`}
                  className="min-w-0 flex-1 rounded bg-transparent px-1 py-0.5 text-xs font-medium text-neutral-100 outline-none focus:bg-neutral-950 focus:ring-1 focus:ring-indigo-500"
                />
                <code className="shrink-0 rounded bg-neutral-950 px-1.5 py-0.5 font-mono text-[9px] text-neutral-500">
                  {token.id}
                </code>
                <button
                  type="button"
                  onClick={() => deleteColorToken(token.id)}
                  title={`Delete ${token.name}`}
                  aria-label={`Delete ${token.name} color token`}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-neutral-500 hover:bg-red-500/15 hover:text-red-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <label
                  className="checkerboard-bg relative flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg ring-1 ring-white/15"
                  title={`Pick color for ${token.name}`}
                >
                  <span
                    className="absolute inset-0"
                    style={{ backgroundColor: token.value }}
                  />
                  <input
                    type="color"
                    value={toPickerHex(token.value)}
                    onPointerDown={startColorBatch}
                    onChange={(event) =>
                      updateColorToken(token.id, { value: event.target.value })
                    }
                    onBlur={endColorBatch}
                    aria-label={`${token.name} color picker`}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </label>

                <input
                  type="text"
                  value={token.value}
                  onChange={(event) =>
                    updateColorToken(token.id, { value: event.target.value })
                  }
                  aria-label={`${token.name} CSS color value`}
                  className="h-7 flex-1 min-w-0 rounded-lg border border-neutral-800 bg-neutral-950 px-2 font-mono text-[11px] text-neutral-200 outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Text Style Tokens */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-1.5">
            <Type className="h-3.5 w-3.5 text-indigo-400" />
            <h3 className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Text Styles ({textStyleList.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setIsAddingText((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/15 transition-colors cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>New</span>
          </button>
        </div>

        {isAddingText && (
          <div className="rounded-xl border border-indigo-500/40 bg-neutral-900 p-2.5 space-y-2">
            <input
              type="text"
              placeholder="Style name (e.g. Section Title)"
              value={newTextName}
              onChange={(e) => setNewTextName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateTextStyle();
                if (e.key === 'Escape') setIsAddingText(false);
              }}
              className="w-full rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 text-xs text-neutral-100 outline-none focus:border-indigo-500"
            />
            <select
              value={newTextFont}
              onChange={(e) => setNewTextFont(e.target.value)}
              aria-label="New text style font"
              className="h-7 w-full rounded-md border border-neutral-800 bg-neutral-950 px-2 text-xs text-neutral-100 outline-none focus:border-indigo-500"
            >
              {GOOGLE_FONTS.map((font) => (
                <option key={font.name} value={font.name}>
                  {font.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-3 gap-1.5">
              <input
                type="number"
                min={6}
                value={newTextSize}
                onChange={(e) => setNewTextSize(Number(e.target.value))}
                placeholder="Size"
                aria-label="New text style size"
                className="h-7 rounded-md border border-neutral-800 bg-neutral-950 px-1.5 font-mono text-[11px] text-neutral-100 outline-none focus:border-indigo-500"
              />
              <select
                value={newTextWeight}
                onChange={(e) =>
                  setNewTextWeight(Number(e.target.value) as FontWeight)
                }
                aria-label="New text style weight"
                className="h-7 rounded-md border border-neutral-800 bg-neutral-950 px-1 font-mono text-[11px] text-neutral-100 outline-none focus:border-indigo-500"
              >
                {[300, 400, 500, 600, 700, 800].map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0.5}
                max={4}
                step={0.05}
                value={newTextLineHeight}
                onChange={(e) => setNewTextLineHeight(Number(e.target.value))}
                placeholder="LH"
                aria-label="New text style line height"
                className="h-7 rounded-md border border-neutral-800 bg-neutral-950 px-1.5 font-mono text-[11px] text-neutral-100 outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="button"
              onClick={handleCreateTextStyle}
              className="w-full rounded-md bg-indigo-600 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500 cursor-pointer"
            >
              Add Text Style
            </button>
          </div>
        )}

        <div className="space-y-1.5">
          {textStyleList.map((token) => (
            <TextStyleTokenItem
              key={token.id}
              token={token}
              onUpdate={(patch) => updateTextStyleToken(token.id, patch)}
              onDelete={() => deleteTextStyleToken(token.id)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
