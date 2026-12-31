import {
  Lock,
  Monitor,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Tablet,
} from 'lucide-react';
import type { Breakpoint, StyleProps } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { AppearanceSection } from '../inspector/AppearanceSection';
import { ComponentInstanceSection } from '../inspector/ComponentInstanceSection';
import { LayoutSection } from '../inspector/LayoutSection';
import { MotionSection } from '../inspector/MotionSection';
import { PropsSection } from '../inspector/PropsSection';
import { SizeSection } from '../inspector/SizeSection';
import { SpacingSection } from '../inspector/SpacingSection';
import { StateSwitcherBar } from '../inspector/StateSwitcherBar';
import { TypographySection } from '../inspector/TypographySection';
import { RightPanelHeader } from './RightPanelHeader';

const BP_LABELS: Record<
  Breakpoint,
  { label: string; Icon: typeof Monitor }
> = {
  desktop: { label: 'Desktop', Icon: Monitor },
  tablet: { label: 'Tablet', Icon: Tablet },
  mobile: { label: 'Mobile', Icon: Smartphone },
};

const TYPOGRAPHY_NODE_TYPES = new Set([
  'text',
  'button',
  'link',
  'frame',
  'stack',
]);

export function RightPanel() {
  const nodes = useBuilderStore((s) => s.nodes);
  const pages = useBuilderStore((s) => s.pages);
  const activePageId = useBuilderStore((s) => s.activePageId);
  const breakpoints = useBuilderStore((s) => s.breakpoints);
  const resetNodeStyleProp = useBuilderStore((s) => s.resetNodeStyleProp);

  const selectedNodeId = useEditorUIStore((s) => s.selectedNodeId);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);
  const activeState = useEditorUIStore((s) => s.activeState);
  const selectNode = useEditorUIStore((s) => s.selectNode);

  const selectedNode = selectedNodeId ? nodes[selectedNodeId] : undefined;
  const pageRootId = pages[activePageId]?.rootId ?? null;
  const bpInfo = BP_LABELS[activeBreakpoint];
  const BpIcon = bpInfo.Icon;

  if (!selectedNode) {
    return (
      <aside
        aria-label="Inspector panel"
        className="w-[280px] shrink-0 border-l border-neutral-800/90 bg-neutral-950 flex flex-col h-full z-20 p-4"
      >
        <div className="flex items-center justify-between border-b border-neutral-800/90 pb-3">
          <span className="text-xs font-semibold text-neutral-200">
            Inspector
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
            <BpIcon className="h-3 w-3" />
            {bpInfo.label} · {breakpoints[activeBreakpoint]}
          </span>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center text-center px-3 space-y-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-900 text-neutral-500 ring-1 ring-neutral-800">
            <SlidersHorizontal className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium text-neutral-200">
              No layer selected
            </p>
            <p className="text-[11px] leading-relaxed text-neutral-500">
              Click any element on an artboard or in the Layers tree to inspect
              its responsive properties.
            </p>
          </div>
          {pageRootId && (
            <button
              type="button"
              onClick={() => selectNode(pageRootId)}
              className="rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Select Page Root
            </button>
          )}
        </div>
      </aside>
    );
  }

  const overrideKeys =
    activeBreakpoint === 'desktop'
      ? []
      : (Object.keys(
          selectedNode.styles[activeBreakpoint] ?? {},
        ) as (keyof StyleProps)[]);
  const overrideCount = overrideKeys.length;
  const isInstance = selectedNode.type === 'componentInstance';
  const showTypography = TYPOGRAPHY_NODE_TYPES.has(selectedNode.type);

  return (
    <aside
      aria-label="Inspector panel"
      className="w-[280px] shrink-0 border-l border-neutral-800/90 bg-neutral-950 flex flex-col h-full z-20"
    >
      <RightPanelHeader
        node={selectedNode}
        activeBreakpoint={activeBreakpoint}
        breakpointWidth={breakpoints[activeBreakpoint]}
      />

      {/* Interactive State Switcher (Default | Hover | Active) */}
      <StateSwitcherBar node={selectedNode} />

      {/* Responsive Override Bar (Default state on tablet/mobile) */}
      {activeState === 'default' && activeBreakpoint !== 'desktop' && (
        <div className="flex items-center justify-between border-b border-neutral-800/80 bg-blue-500/5 px-3 py-1.5 text-[10px]">
          <span className="inline-flex items-center gap-1.5 text-neutral-300">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                overrideCount > 0 ? 'bg-blue-500' : 'bg-neutral-600'
              }`}
            />
            {overrideCount > 0
              ? `${overrideCount} ${bpInfo.label} override${overrideCount === 1 ? '' : 's'}`
              : `Inheriting from ${activeBreakpoint === 'mobile' ? 'Tablet / Desktop' : 'Desktop'}`}
          </span>
          {overrideCount > 0 && !selectedNode.locked && (
            <button
              type="button"
              onClick={() =>
                resetNodeStyleProp(
                  selectedNode.id,
                  overrideKeys,
                  activeBreakpoint,
                )
              }
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-blue-400 hover:bg-blue-500/15 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              <span>Reset All</span>
            </button>
          )}
        </div>
      )}

      {/* Scrollable Inspector Sections */}
      <div className="editor-scroll flex-1 overflow-y-auto">
        {selectedNode.locked && (
          <div className="mx-3 mt-2.5 flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[10px] text-amber-200">
            <Lock className="h-3 w-3 shrink-0" />
            <span>Layer is locked. Unlock to edit properties.</span>
          </div>
        )}

        <div
          className={selectedNode.locked ? 'pointer-events-none opacity-55' : ''}
        >
          {isInstance && <ComponentInstanceSection node={selectedNode} />}
          <LayoutSection
            key={`layout-${selectedNode.id}-${activeBreakpoint}-${activeState}`}
            node={selectedNode}
          />
          <SizeSection node={selectedNode} />
          <SpacingSection
            key={`spacing-${selectedNode.id}-${activeBreakpoint}-${activeState}`}
            node={selectedNode}
          />
          {showTypography && <TypographySection node={selectedNode} />}
          <AppearanceSection
            key={`appearance-${selectedNode.id}-${activeBreakpoint}-${activeState}`}
            node={selectedNode}
          />
          <MotionSection node={selectedNode} />
          {!isInstance && <PropsSection node={selectedNode} />}
        </div>
      </div>
    </aside>
  );
}
