import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { beginHistoryBatch, type HistoryBatch } from '../../utils/historyBatch';
import { clampNumber, roundToStep } from './inspectorHelpers';

export interface ScrubModifiers {
  altKey: boolean;
  shiftKey: boolean;
}

export interface ScrubNumberInputProps {
  label?: string;
  value: number | undefined;
  onChange: (value: number, modifiers: ScrubModifiers) => void;
  onClear?: () => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  placeholder?: string;
  disabled?: boolean;
  allowEmpty?: boolean;
  overrideDot?: ReactNode;
  /** Disable 10x Shift multiplier so parent controls (e.g. Spacing) can use Shift for 4-side sync */
  disableShiftStep?: boolean;
  title?: string;
  ariaLabel?: string;
  className?: string;
}

export function ScrubNumberInput({
  label,
  value,
  onChange,
  onClear,
  min,
  max,
  step = 1,
  unit,
  placeholder = '—',
  disabled = false,
  allowEmpty = false,
  overrideDot,
  disableShiftStep = false,
  title,
  ariaLabel,
  className = '',
}: ScrubNumberInputProps) {
  const [draft, setDraft] = useState(value === undefined ? '' : String(value));
  const [isFocused, setIsFocused] = useState(false);

  const batchRef = useRef<HistoryBatch | null>(null);
  const scrubRef = useRef<{
    pointerId: number;
    startX: number;
    startValue: number;
    el: HTMLElement;
  } | null>(null);

  useEffect(() => {
    if (!isFocused) {
      setDraft(value === undefined ? '' : String(value));
    }
  }, [value, isFocused]);

  useEffect(() => {
    return () => {
      if (batchRef.current) {
        batchRef.current.cancel();
        batchRef.current = null;
      }
      document.body.style.cursor = '';
    };
  }, []);

  const finishScrub = (commit: boolean) => {
    const scrub = scrubRef.current;
    scrubRef.current = null;
    document.body.style.cursor = '';
    if (scrub && scrub.el.hasPointerCapture(scrub.pointerId)) {
      try {
        scrub.el.releasePointerCapture(scrub.pointerId);
      } catch {
        // Ignore if capture was already released
      }
    }
    if (batchRef.current) {
      const batch = batchRef.current;
      batchRef.current = null;
      if (commit) batch.commit();
      else batch.cancel();
    }
  };

  const handleLabelPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();

    const el = event.currentTarget;
    try {
      el.setPointerCapture(event.pointerId);
    } catch {
      // Ignore if pointer capture unavailable
    }

    batchRef.current = beginHistoryBatch();
    scrubRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startValue: value ?? (min !== undefined ? Math.max(0, min) : 0),
      el,
    };
    document.body.style.cursor = 'ew-resize';
  };

  const handleLabelPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const scrub = scrubRef.current;
    if (!scrub || event.pointerId !== scrub.pointerId) return;
    event.preventDefault();

    const deltaX = event.clientX - scrub.startX;
    const multiplier =
      !disableShiftStep && event.shiftKey
        ? 10
        : !disableShiftStep && event.altKey
          ? 0.1
          : 1;
    const raw = scrub.startValue + deltaX * step * multiplier;
    const next = clampNumber(
      roundToStep(raw, step < 1 ? step : 0.01),
      min,
      max,
    );
    const finalVal = step >= 1 && multiplier >= 1 ? Math.round(next) : next;
    onChange(finalVal, { altKey: event.altKey, shiftKey: event.shiftKey });
  };

  const commitDraft = (modifiers: ScrubModifiers) => {
    const trimmed = draft.trim();
    if (trimmed === '') {
      if (allowEmpty && onClear) {
        onClear();
      } else {
        setDraft(value === undefined ? '' : String(value));
      }
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      setDraft(value === undefined ? '' : String(value));
      return;
    }
    const clamped = clampNumber(parsed, min, max);
    setDraft(String(clamped));
    onChange(clamped, modifiers);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitDraft({ altKey: event.altKey, shiftKey: event.shiftKey });
      event.currentTarget.blur();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      setDraft(value === undefined ? '' : String(value));
      event.currentTarget.blur();
      return;
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const dir = event.key === 'ArrowUp' ? 1 : -1;
      const mult = !disableShiftStep && event.shiftKey ? 10 : 1;
      const base = value ?? 0;
      const next = clampNumber(
        roundToStep(base + dir * step * mult, step < 1 ? step : 0.01),
        min,
        max,
      );
      setDraft(String(next));
      onChange(next, { altKey: event.altKey, shiftKey: event.shiftKey });
    }
  };

  return (
    <div
      className={`flex h-7 min-w-0 items-center gap-1 rounded-md border border-neutral-800/90 bg-neutral-900 px-1.5 focus-within:border-indigo-500 transition-colors ${
        disabled ? 'opacity-45' : ''
      } ${className}`}
      title={title}
    >
      {label && (
        <span
          onPointerDown={handleLabelPointerDown}
          onPointerMove={handleLabelPointerMove}
          onPointerUp={(e) => {
            if (scrubRef.current?.pointerId === e.pointerId) finishScrub(true);
          }}
          onPointerCancel={(e) => {
            if (scrubRef.current?.pointerId === e.pointerId) finishScrub(false);
          }}
          onLostPointerCapture={(e) => {
            if (scrubRef.current?.pointerId === e.pointerId) finishScrub(false);
          }}
          title="Drag horizontally to scrub"
          className="inline-flex shrink-0 cursor-ew-resize select-none items-center gap-0.5 text-[10px] font-medium text-neutral-400 hover:text-neutral-200 touch-none"
        >
          <span>{label}</span>
          {overrideDot}
        </span>
      )}
      {!label && overrideDot}
      <input
        type="text"
        inputMode="decimal"
        disabled={disabled}
        value={draft}
        placeholder={placeholder}
        aria-label={ariaLabel ?? label ?? 'Numeric value'}
        onFocus={(e) => {
          setIsFocused(true);
          e.currentTarget.select();
        }}
        onBlur={() => {
          setIsFocused(false);
          commitDraft({ altKey: false, shiftKey: false });
        }}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        className="min-w-0 flex-1 bg-transparent text-right font-mono text-[11px] text-neutral-100 outline-none placeholder:text-neutral-600"
      />
      {unit && (
        <span className="shrink-0 select-none font-mono text-[9px] text-neutral-500">
          {unit}
        </span>
      )}
    </div>
  );
}
