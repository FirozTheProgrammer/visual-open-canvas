import { useEffect, useState } from 'react';
import {
  Copy,
  Eye,
  EyeOff,
  Lock,
  Monitor,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { Breakpoint, StyleProps } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { AppearanceSection } from '../inspector/AppearanceSection';
import { LayoutSection } from '../inspector/LayoutSection';
import { PropsSection } from '../inspector/PropsSection';
import { SizeSection } from '../inspector/SizeSection';
import { SpacingSection } from '../inspector/SpacingSection';
import { TypographySection } from '../inspector/TypographySection';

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
  const renameNode = useBuilderStore((s) => s.renameNode);
  const duplicateNode = useBuilderStore((s) => s.duplicateNode);
  const deleteNode = useBuilderStore((s) => s.deleteNode);
  const toggleLock = useBuilderStore((s) => s.toggleLock);
  const toggleVisibility = useBuilderStore((s) => s.toggleVisibility);
  const resetNodeStyleProp = useBuilderStore((s) => s.resetNodeStyleProp);

  const selectedNodeId = useEditorUIStore((s) => s.selectedNodeId);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);
  const selectNode = useEditorUIStore((s) => s.selectNode);

  const selectedNode = selectedNodeId ? nodes[selectedNodeId] : undefined;
  const pageRootId = pages[activePageId]?.rootId ?? null;
  const bpInfo = BP_LABELS[activeBreakpoint];
  const BpIcon = bpInfo.Icon;

  const [nameInput, setNameInput] = useState(selectedNode?.name ?? '');

  useEffect(() => {
    setNameInput(selectedNode?.name ?? '');
  }, [selectedNode?.id, selectedNode?.name]);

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

  const isRoot = selectedNode.parentId === null;
  const overrideKeys =
    activeBreakpoint === 'desktop'
      ? []
      : (Object.keys(
          selectedNode.styles[activeBreakpoint] ?? {},
        ) as (keyof StyleProps)[]);
  const overrideCount = overrideKeys.length;
  const showTypography = TYPOGRAPHY_NODE_TYPES.has(selectedNode.type);

  const commitRename = () => {
    const trimmed = nameInput.trim();
    if (trimmed && trimmed !== selectedNode.name) {
      renameNode(selectedNode.id, trimmed);
    } else {
      setNameInput(selectedNode.name);
    }
  };

  return (
    <aside
      aria-label="Inspector panel"
      className="w-[280px] shrink-0 border-l border-neutral-800/90 bg-neutral-950 flex flex-col h-full z-20"
    >
      {/* Header: Active Breakpoint, Editable Name & Quick Actions */}
      <div className="border-b border-neutral-800/90 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-md bg-neutral-800/90 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-300">
            {selectedNode.type}
          </span>

          <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300 ring-1 ring-indigo-500/30">
            <BpIcon className="h-3 w-3" />
            <span>
              {bpInfo.label} · {breakpoints[activeBreakpoint]}
            </span>
          </span>
        </div>

        <input
          id="inspector-node-name"
          aria-label="Layer name"
          type="text"
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          onBlur={commitRename}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.currentTarget.blur();
            }
            if (e.key === 'Escape') {
              setNameInput(selectedNode.name);
              e.currentTarget.blur();
            }
          }}
          className="h-7 w-full rounded-md border border-neutral-800 bg-neutral-900 px-2 text-xs font-medium text-neutral-100 outline-none focus:border-indigo-500 transition-colors"
        />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => toggleVisibility(selectedNode.id)}
              title={selectedNode.hidden ? 'Show node' : 'Hide node'}
              className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[10px] font-medium transition-colors cursor-pointer ${
                selectedNode.hidden
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              {selectedNode.hidden ? (
                <EyeOff className="h-3 w-3" />
              ) : (
                <Eye className="h-3 w-3" />
              )}
              <span>{selectedNode.hidden ? 'Hidden' : 'Visible'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleLock(selectedNode.id)}
              title={selectedNode.locked ? 'Unlock node' : 'Lock node'}
              className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[10px] font-medium transition-colors cursor-pointer ${
                selectedNode.locked
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              {selectedNode.locked ? (
                <Lock className="h-3 w-3" />
              ) : (
                <Unlock className="h-3 w-3" />
              )}
              <span>{selectedNode.locked ? 'Locked' : 'Unlocked'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={isRoot}
              onClick={() => duplicateNode(selectedNode.id)}
              title="Duplicate (⌘D)"
              aria-label="Duplicate node"
              className="flex h-6 w-6 items-center justify-center rounded-md bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <Copy className="h-3 w-3" />
            </button>
            <button
              type="button"
              disabled={isRoot || selectedNode.locked}
              onClick={() => deleteNode(selectedNode.id)}
              title="Delete (⌫)"
              aria-label="Delete node"
              className="flex h-6 w-6 items-center justify-center rounded-md bg-neutral-900 text-red-400 hover:bg-red-500/15 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Responsive Override Bar */}
      {activeBreakpoint !== 'desktop' && (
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
          <LayoutSection key={`layout-${selectedNode.id}-${activeBreakpoint}`} node={selectedNode} />
          <SizeSection node={selectedNode} />
          <SpacingSection key={`spacing-${selectedNode.id}-${activeBreakpoint}`} node={selectedNode} />
          {showTypography && <TypographySection node={selectedNode} />}
          <AppearanceSection key={`appearance-${selectedNode.id}-${activeBreakpoint}`} node={selectedNode} />
          <PropsSection node={selectedNode} />
        </div>
      </div>
    </aside>
  );
}
