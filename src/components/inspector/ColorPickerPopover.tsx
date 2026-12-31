import { useEffect, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { ColorToken } from '../../types/builder';

export interface ColorPickerPopoverProps {
  popoverRef: RefObject<HTMLDivElement | null>;
  pos: { top: number; left: number };
  resolvedCss: string;
  hexValue: string;
  opacityPct: number;
  allowTokens: boolean;
  tokenList: ColorToken[];
  activeTokenId?: string;
  onStartBatch: () => void;
  onEndBatch: (commit: boolean) => void;
  onHexChange: (hex: string) => void;
  onOpacityChange: (pct: number) => void;
  onBindToken: (tokenId: string) => void;
}

export function ColorPickerPopover({
  popoverRef,
  pos,
  resolvedCss,
  hexValue,
  opacityPct,
  allowTokens,
  tokenList,
  activeTokenId,
  onStartBatch,
  onEndBatch,
  onHexChange,
  onOpacityChange,
  onBindToken,
}: ColorPickerPopoverProps) {
  useEffect(() => {
    return () => {
      onEndBatch(false);
    };
  }, [onEndBatch]);

  return createPortal(
    <div
      ref={popoverRef}
      role="dialog"
      aria-label="Color picker"
      style={{ top: pos.top, left: pos.left }}
      className="fixed z-[100] w-[236px] rounded-xl border border-neutral-800 bg-neutral-950/98 p-2.5 shadow-2xl shadow-black/70 backdrop-blur-md space-y-2.5"
    >
      <div className="space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
          Custom Color
        </div>
        <div className="flex items-center gap-2">
          <label className="checkerboard-bg relative h-8 w-10 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-white/15">
            <span
              className="absolute inset-0"
              style={{ backgroundColor: resolvedCss || '#6366f1' }}
            />
            <input
              type="color"
              value={hexValue}
              onPointerDown={onStartBatch}
              onInput={(e) => onHexChange(e.currentTarget.value)}
              onChange={(e) => onHexChange(e.target.value)}
              onBlur={() => onEndBatch(true)}
              aria-label="Color swatch picker"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
          <input
            type="text"
            value={hexValue.toUpperCase()}
            onChange={(e) => {
              const v = e.target.value;
              if (
                /^#[0-9a-fA-F]{6}$/.test(v) ||
                /^#[0-9a-fA-F]{3}$/.test(v)
              ) {
                onHexChange(v);
              }
            }}
            aria-label="Hex color"
            className="h-8 flex-1 min-w-0 rounded-md border border-neutral-800 bg-neutral-900 px-2 font-mono text-[11px] text-neutral-100 outline-none focus:border-indigo-500"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-neutral-400">
            <span>Opacity</span>
            <span className="font-mono text-neutral-300">{opacityPct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={opacityPct}
            onPointerDown={onStartBatch}
            onPointerUp={() => onEndBatch(true)}
            onPointerCancel={() => onEndBatch(false)}
            onChange={(e) => onOpacityChange(Number(e.target.value))}
            aria-label="Color opacity"
            className="h-1.5 w-full cursor-pointer accent-indigo-500"
          />
        </div>
      </div>

      {allowTokens && tokenList.length > 0 && (
        <div className="border-t border-neutral-800/90 pt-2 space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
            Color Tokens
          </div>
          <div className="editor-scroll max-h-[156px] overflow-y-auto space-y-0.5 pr-0.5">
            {tokenList.map((token) => {
              const active = activeTokenId === token.id;
              return (
                <button
                  key={token.id}
                  type="button"
                  onClick={() => onBindToken(token.id)}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-500/40'
                      : 'text-neutral-200 hover:bg-neutral-900'
                  }`}
                >
                  <span className="checkerboard-bg relative h-4 w-4 shrink-0 overflow-hidden rounded-[4px] ring-1 ring-white/15">
                    <span
                      className="absolute inset-0"
                      style={{ backgroundColor: token.value }}
                    />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[11px] font-medium">
                    {token.name}
                  </span>
                  <span className="shrink-0 font-mono text-[9px] text-neutral-500">
                    {token.value.length > 9
                      ? `${token.value.slice(0, 7)}…`
                      : token.value}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
