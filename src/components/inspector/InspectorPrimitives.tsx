import type { ReactNode } from 'react';
import { ChevronRight, RotateCcw } from 'lucide-react';
import type { StyleProps } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { isStyleOverridden } from './inspectorHelpers';

export { ColorPickerControl } from './ColorPickerControl';
export type { ColorPickerControlProps } from './ColorPickerControl';
export { ScrubNumberInput } from './ScrubNumberInput';
export type { ScrubModifiers, ScrubNumberInputProps } from './ScrubNumberInput';

/* -------------------------------------------------------------------------- */
/*                             InspectorSection                               */
/* -------------------------------------------------------------------------- */

export interface InspectorSectionProps {
  title: string;
  defaultOpen?: boolean;
  badge?: ReactNode;
  showReset?: boolean;
  resetTitle?: string;
  onReset?: () => void;
  children: ReactNode;
}

export function InspectorSection({
  title,
  defaultOpen = true,
  badge,
  showReset = false,
  resetTitle = 'Reset section overrides',
  onReset,
  children,
}: InspectorSectionProps) {
  return (
    <details
      open={defaultOpen}
      className="inspector-accordion border-b border-neutral-800/80"
    >
      <summary className="flex cursor-pointer select-none items-center justify-between px-3 py-2 hover:bg-neutral-900/60 transition-colors">
        <span className="flex items-center gap-1.5">
          <ChevronRight className="accordion-chevron h-3 w-3 shrink-0 text-neutral-500" />
          <span className="text-[11px] font-semibold tracking-wide text-neutral-200">
            {title}
          </span>
          {badge}
        </span>

        {showReset && onReset && (
          <button
            type="button"
            title={resetTitle}
            aria-label={resetTitle}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onReset();
            }}
            className="flex h-5 w-5 items-center justify-center rounded text-neutral-500 hover:bg-neutral-800 hover:text-neutral-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        )}
      </summary>

      <div className="px-3 pb-3 pt-1 space-y-2.5">{children}</div>
    </details>
  );
}

/* -------------------------------------------------------------------------- */
/*                                OverrideDot                                 */
/* -------------------------------------------------------------------------- */

export interface OverrideDotProps {
  nodeId: string;
  prop: keyof StyleProps | (keyof StyleProps)[];
  label?: string;
  className?: string;
}

export function OverrideDot({
  nodeId,
  prop,
  label,
  className = '',
}: OverrideDotProps) {
  const node = useBuilderStore((s) => s.nodes[nodeId]);
  const resetNodeStyleProp = useBuilderStore((s) => s.resetNodeStyleProp);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);

  if (!node || !isStyleOverridden(node, activeBreakpoint, prop)) {
    return null;
  }

  const bpLabel = activeBreakpoint === 'mobile' ? 'Mobile' : 'Tablet';
  const title = label
    ? `Reset ${label} override on ${bpLabel}`
    : `Reset ${bpLabel} override`;

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={(event) => {
        event.stopPropagation();
        resetNodeStyleProp(nodeId, prop, activeBreakpoint);
      }}
      className={`inline-flex h-3 w-3 shrink-0 items-center justify-center rounded-full hover:bg-blue-500/20 transition-colors cursor-pointer ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
    </button>
  );
}
