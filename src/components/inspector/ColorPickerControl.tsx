import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Link2, Unlink2 } from 'lucide-react';
import type { ColorTokenRef, ColorValue } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { beginHistoryBatch, type HistoryBatch } from '../../utils/historyBatch';
import {
  isColorTokenRef,
  parseColorTokenId,
} from '../../utils/tokenResolver';
import { ColorPickerPopover } from './ColorPickerPopover';
import {
  formatRgbaToCss,
  parseColorToRgba,
  rgbaToHex,
} from './inspectorHelpers';

export interface ColorPickerControlProps {
  value?: ColorValue;
  onChange: (value: ColorValue) => void;
  label?: string;
  overrideDot?: ReactNode;
  disabled?: boolean;
  compact?: boolean;
  allowTokens?: boolean;
}

export function ColorPickerControl({
  value,
  onChange,
  label,
  overrideDot,
  disabled = false,
  compact = false,
  allowTokens = true,
}: ColorPickerControlProps) {
  const colorTokens = useBuilderStore((s) => s.tokens.colors);
  const tokenList = Object.values(colorTokens);

  const isTokenRef = value !== undefined && isColorTokenRef(value);
  const boundToken = isTokenRef
    ? colorTokens[parseColorTokenId(value)]
    : undefined;
  const resolvedCss = boundToken?.value ?? (isTokenRef ? '#6366f1' : value ?? '');
  const rgba = parseColorToRgba(resolvedCss || '#000000');
  const hexValue = rgbaToHex(rgba.r, rgba.g, rgba.b);
  const opacityPct = Math.round(rgba.a * 100);

  const [isOpen, setIsOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState({ top: 0, left: 0 });
  const [textDraft, setTextDraft] = useState(isTokenRef ? resolvedCss : value ?? '');

  const triggerRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const batchRef = useRef<HistoryBatch | null>(null);

  useEffect(() => {
    setTextDraft(isTokenRef ? resolvedCss : value ?? '');
  }, [isTokenRef, resolvedCss, value]);

  const endBatch = useCallback((commit: boolean) => {
    if (!batchRef.current) return;
    const batch = batchRef.current;
    batchRef.current = null;
    if (commit) batch.commit();
    else batch.cancel();
  }, []);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popWidth = 236;
    const popHeight = allowTokens && tokenList.length > 0 ? 310 : 150;
    let left = Math.max(12, rect.right - popWidth);
    if (left + popWidth > window.innerWidth - 12) {
      left = window.innerWidth - popWidth - 12;
    }
    let top = rect.bottom + 6;
    if (top + popHeight > window.innerHeight - 12) {
      top = Math.max(12, rect.top - popHeight - 6);
    }
    setPopoverPos({ top, left });
  }, [allowTokens, tokenList.length]);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        popoverRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      endBatch(true);
      setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        endBatch(true);
        setIsOpen(false);
      }
    };
    const handleScroll = (event: Event) => {
      if (popoverRef.current?.contains(event.target as Node)) return;
      endBatch(true);
      setIsOpen(false);
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [endBatch, isOpen, updatePosition]);

  const openPopover = () => {
    if (disabled) return;
    updatePosition();
    setIsOpen((prev) => !prev);
  };

  const commitTextDraft = () => {
    const trimmed = textDraft.trim();
    if (trimmed && trimmed !== value) onChange(trimmed);
  };

  return (
    <div className={compact ? 'min-w-0 flex-1' : 'space-y-1'}>
      {label && (
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-medium text-neutral-400">
            {label}
          </span>
          {overrideDot}
        </div>
      )}

      <div
        ref={triggerRef}
        className="flex h-7 w-full items-center gap-1.5 rounded-md border border-neutral-800/90 bg-neutral-900 px-1.5 focus-within:border-indigo-500 transition-colors"
      >
        <button
          type="button"
          disabled={disabled}
          onClick={openPopover}
          title={isOpen ? 'Close color picker' : 'Open color picker'}
          aria-label={label ? `Pick ${label} color` : 'Pick color'}
          className="checkerboard-bg relative h-4 w-4 shrink-0 overflow-hidden rounded-[4px] ring-1 ring-white/15 cursor-pointer disabled:opacity-45"
        >
          <span
            className="absolute inset-0"
            style={{ backgroundColor: resolvedCss || 'transparent' }}
          />
        </button>

        {isTokenRef ? (
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <button
              type="button"
              disabled={disabled}
              onClick={openPopover}
              className="inline-flex min-w-0 flex-1 items-center gap-1 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-medium text-indigo-300 ring-1 ring-indigo-500/30 hover:bg-indigo-500/25 transition-colors cursor-pointer"
              title={`Bound to token:color:${parseColorTokenId(value)}`}
            >
              <Link2 className="h-2.5 w-2.5 shrink-0" />
              <span className="truncate">
                {boundToken?.name ?? parseColorTokenId(value)}
              </span>
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(boundToken?.value ?? (resolvedCss || '#6366f1'))}
              title="Unlink token"
              aria-label="Unlink color token"
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100 transition-colors cursor-pointer"
            >
              <Unlink2 className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <input
              type="text"
              disabled={disabled}
              value={textDraft}
              placeholder="none"
              onChange={(e) => setTextDraft(e.target.value)}
              onBlur={commitTextDraft}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitTextDraft();
                  e.currentTarget.blur();
                } else if (e.key === 'Escape') {
                  setTextDraft(value ?? '');
                  e.currentTarget.blur();
                }
              }}
              aria-label={label ? `${label} color value` : 'Color value'}
              className="min-w-0 flex-1 bg-transparent font-mono text-[10px] text-neutral-200 outline-none placeholder:text-neutral-600"
            />
            {allowTokens && tokenList.length > 0 && (
              <button
                type="button"
                disabled={disabled}
                onClick={openPopover}
                title="Bind color token"
                aria-label="Bind color token"
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-neutral-500 hover:bg-neutral-800 hover:text-indigo-300 transition-colors cursor-pointer"
              >
                <Link2 className="h-3 w-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {isOpen && (
        <ColorPickerPopover
          popoverRef={popoverRef}
          pos={popoverPos}
          resolvedCss={resolvedCss}
          hexValue={hexValue}
          opacityPct={opacityPct}
          allowTokens={allowTokens}
          tokenList={tokenList}
          activeTokenId={isTokenRef ? boundToken?.id : undefined}
          onStartBatch={() => {
            if (!batchRef.current) batchRef.current = beginHistoryBatch();
          }}
          onEndBatch={endBatch}
          onHexChange={(nextHex) => {
            const p = parseColorToRgba(nextHex);
            onChange(formatRgbaToCss(p.r, p.g, p.b, rgba.a));
          }}
          onOpacityChange={(pct) =>
            onChange(
              formatRgbaToCss(rgba.r, rgba.g, rgba.b, Math.max(0, Math.min(1, pct / 100))),
            )
          }
          onBindToken={(tokenId) => {
            endBatch(true);
            onChange(`token:color:${tokenId}` as ColorTokenRef);
            setIsOpen(false);
          }}
        />
      )}
    </div>
  );
}
