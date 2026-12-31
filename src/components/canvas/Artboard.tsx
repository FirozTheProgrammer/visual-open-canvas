import { useRef, type CSSProperties } from 'react';
import { Monitor, Smartphone, Tablet } from 'lucide-react';
import type { Breakpoint } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { buildTokenCssVars } from '../../utils/tokenResolver';
import { NodeRenderer } from './NodeRenderer';
import { SelectionOverlay } from './SelectionOverlay';

export interface ArtboardProps {
  breakpoint: Breakpoint;
  width: number;
  rootId: string;
}

const BREAKPOINT_META: Record<
  Breakpoint,
  { label: string; Icon: typeof Monitor }
> = {
  desktop: { label: 'Desktop', Icon: Monitor },
  tablet: { label: 'Tablet', Icon: Tablet },
  mobile: { label: 'Mobile', Icon: Smartphone },
};

export function Artboard({ breakpoint, width, rootId }: ArtboardProps) {
  const artboardBodyRef = useRef<HTMLDivElement | null>(null);
  const tokens = useBuilderStore((s) => s.tokens);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);
  const zoom = useEditorUIStore((s) => s.zoom);
  const isPreviewMode = useEditorUIStore((s) => s.isPreviewMode);
  const setActiveBreakpoint = useEditorUIStore((s) => s.setActiveBreakpoint);
  const selectNode = useEditorUIStore((s) => s.selectNode);

  const isActive = activeBreakpoint === breakpoint;
  const { label, Icon } = BREAKPOINT_META[breakpoint];
  const tokenCssVars = buildTokenCssVars(tokens);
  const invZoom = 1 / Math.max(zoom, 0.15);

  const artboardStyle: CSSProperties = {
    width: `${width}px`,
    minHeight: '900px',
    ...(tokenCssVars as CSSProperties),
  };

  return (
    <div
      className="relative flex flex-col shrink-0"
      style={{ width: `${width}px` }}
      data-artboard-container={breakpoint}
    >
      {/* Floating Breakpoint Header Label — counter-scaled so it stays legible at all zoom levels */}
      <div
        className="mb-3 flex items-center"
        style={{
          height: `${28 * invZoom}px`,
        }}
      >
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setActiveBreakpoint(breakpoint);
            if (!isPreviewMode) {
              selectNode(rootId);
            }
          }}
          style={{
            transform: `scale(${invZoom})`,
            transformOrigin: 'bottom left',
          }}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
            isActive
              ? 'bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/50'
              : 'bg-neutral-900/90 text-neutral-400 ring-1 ring-neutral-800 hover:text-neutral-200 hover:ring-neutral-700'
          }`}
        >
          <Icon className="h-3.5 w-3.5 shrink-0" />
          <span>
            {label} · {width}px
          </span>
          {breakpoint !== 'desktop' && (
            <span className="ml-1 rounded bg-neutral-800/90 px-1 py-0.5 text-[10px] text-neutral-400">
              inherits
            </span>
          )}
        </button>
      </div>

      {/* Artboard Canvas Surface */}
      <div
        ref={artboardBodyRef}
        data-artboard-bp={breakpoint}
        style={{
          ...artboardStyle,
          boxShadow: isActive
            ? `0 0 0 ${1.5 * invZoom}px rgba(99, 102, 241, 0.55), 0 30px 90px -20px rgba(0, 0, 0, 0.85)`
            : `0 0 0 ${1 * invZoom}px rgba(63, 63, 70, 0.7), 0 24px 70px -20px rgba(0, 0, 0, 0.75)`,
        }}
        className="relative bg-neutral-950 transition-shadow"
      >
        <NodeRenderer nodeId={rootId} breakpoint={breakpoint} />
        <SelectionOverlay breakpoint={breakpoint} artboardRef={artboardBodyRef} />
      </div>
    </div>
  );
}
