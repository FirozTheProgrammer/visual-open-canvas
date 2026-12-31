import { useState } from 'react';
import { Palette, Plus, Type } from 'lucide-react';
import { useBuilderStore } from '../../store/useBuilderStore';

/**
 * Normalizes a CSS hex or rgb/rgba color string to a `#rrggbb` fallback
 * suitable for `<input type="color">`.
 */
function toPickerHex(cssColor: string): string {
  const trimmed = cssColor.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed;
  }
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  const rgbMatch = trimmed.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/,
  );
  if (rgbMatch) {
    const toHex = (n: string | undefined) =>
      Math.max(0, Math.min(255, Number(n ?? 0)))
        .toString(16)
        .padStart(2, '0');
    return `#${toHex(rgbMatch[1])}${toHex(rgbMatch[2])}${toHex(rgbMatch[3])}`;
  }
  return '#6366f1';
}

export function TokensPanel() {
  const colors = useBuilderStore((s) => s.tokens.colors);
  const textStyles = useBuilderStore((s) => s.tokens.textStyles);
  const updateColorToken = useBuilderStore((s) => s.updateColorToken);
  const addColorToken = useBuilderStore((s) => s.addColorToken);

  const [isAdding, setIsAdding] = useState(false);
  const [newTokenName, setNewTokenName] = useState('');
  const [newTokenColor, setNewTokenColor] = useState('#22C55E');

  const colorList = Object.values(colors);
  const textStyleList = Object.values(textStyles);

  const handleCreateToken = () => {
    const name = newTokenName.trim();
    if (!name) return;
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!slug) return;

    const added = addColorToken({
      id: slug,
      name,
      value: newTokenColor,
    });
    if (added) {
      setNewTokenName('');
      setIsAdding(false);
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
            onClick={() => setIsAdding((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/15 transition-colors cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>New</span>
          </button>
        </div>

        {isAdding && (
          <div className="rounded-xl border border-indigo-500/40 bg-neutral-900 p-2.5 space-y-2">
            <input
              type="text"
              placeholder="Token name (e.g. Success)"
              value={newTokenName}
              onChange={(e) => setNewTokenName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateToken();
                if (e.key === 'Escape') setIsAdding(false);
              }}
              className="w-full rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 text-xs text-neutral-100 outline-none focus:border-indigo-500"
            />
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={toPickerHex(newTokenColor)}
                onChange={(e) => setNewTokenColor(e.target.value)}
                aria-label="New token color"
                className="h-7 w-8 shrink-0 cursor-pointer rounded border border-neutral-700 bg-transparent p-0"
              />
              <input
                type="text"
                value={newTokenColor}
                onChange={(e) => setNewTokenColor(e.target.value)}
                aria-label="New token color value"
                className="flex-1 min-w-0 rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 font-mono text-[11px] text-neutral-200 outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleCreateToken}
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
              className="rounded-xl border border-neutral-800/90 bg-neutral-900/60 p-2.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-neutral-100">
                  {token.name}
                </span>
                <code className="shrink-0 rounded bg-neutral-950 px-1.5 py-0.5 font-mono text-[10px] text-neutral-400">
                  {token.id}
                </code>
              </div>

              <div className="flex items-center gap-2">
                <label
                  className="relative flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg ring-1 ring-white/15"
                  style={{ backgroundColor: token.value }}
                  title={`Pick color for ${token.name}`}
                >
                  <input
                    type="color"
                    value={toPickerHex(token.value)}
                    onChange={(event) =>
                      updateColorToken(token.id, { value: event.target.value })
                    }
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

      {/* Typography Tokens Overview */}
      <section className="space-y-2">
        <div className="flex items-center gap-1.5 px-0.5">
          <Type className="h-3.5 w-3.5 text-neutral-400" />
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
            Text Styles ({textStyleList.length})
          </h3>
        </div>
        <div className="space-y-1.5">
          {textStyleList.map((style) => (
            <div
              key={style.id}
              className="flex items-center justify-between rounded-lg border border-neutral-800/80 bg-neutral-900/40 px-2.5 py-2"
            >
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-neutral-200">
                  {style.name}
                </div>
                <div className="font-mono text-[10px] text-neutral-500">
                  {style.fontSize}px · {style.fontWeight} · lh {style.lineHeight}
                </div>
              </div>
              <code className="rounded bg-neutral-950 px-1.5 py-0.5 font-mono text-[10px] text-neutral-400">
                {style.id}
              </code>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
