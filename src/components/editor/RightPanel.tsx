import { useEffect, useState } from 'react';
import {
  Copy,
  Eye,
  EyeOff,
  Lock,
  Monitor,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { Breakpoint, SizeValue } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { resolveBreakpointStyles } from '../../utils/resolveStyles';

const BP_LABELS: Record<
  Breakpoint,
  { label: string; Icon: typeof Monitor }
> = {
  desktop: { label: 'Desktop', Icon: Monitor },
  tablet: { label: 'Tablet', Icon: Tablet },
  mobile: { label: 'Mobile', Icon: Smartphone },
};

function formatSizeBadge(size: SizeValue | undefined): string {
  if (!size) return 'auto';
  switch (size.mode) {
    case 'fixed':
      return `${size.value}${size.unit ?? 'px'} (fixed)`;
    case 'fill':
      return 'Fill (100%)';
    case 'hug':
      return 'Hug (fit)';
    case 'relative':
      return `${size.value}${size.unit} (rel)`;
  }
}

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
  const parentNode = selectedNode.parentId
    ? nodes[selectedNode.parentId]
    : undefined;
  const resolvedStyles = resolveBreakpointStyles(
    selectedNode,
    activeBreakpoint,
  );
  const overrideCount =
    activeBreakpoint === 'desktop'
      ? Object.keys(selectedNode.styles.desktop).length
      : Object.keys(selectedNode.styles[activeBreakpoint] ?? {}).length;

  const semanticTag =
    'tag' in selectedNode.props && selectedNode.props.tag
      ? `<${selectedNode.props.tag}>`
      : selectedNode.type === 'image'
        ? '<img>'
        : selectedNode.type === 'button'
          ? '<button>'
          : selectedNode.type === 'link'
            ? '<a>'
            : selectedNode.type === 'icon'
              ? '<svg>'
              : '<div>';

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
      {/* Header: Active Breakpoint & Type Badge */}
      <div className="border-b border-neutral-800/90 p-3 space-y-2.5">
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

        {/* Editable Node Name */}
        <div className="space-y-1">
          <label
            htmlFor="inspector-node-name"
            className="block text-[10px] font-medium uppercase tracking-wider text-neutral-500"
          >
            Layer Name
          </label>
          <input
            id="inspector-node-name"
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
            className="h-8 w-full rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 text-xs font-medium text-neutral-100 outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        {/* Quick Node Actions */}
        <div className="flex items-center justify-between pt-0.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => toggleVisibility(selectedNode.id)}
              title={selectedNode.hidden ? 'Show node' : 'Hide node'}
              className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors cursor-pointer ${
                selectedNode.hidden
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              {selectedNode.hidden ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              <span>{selectedNode.hidden ? 'Hidden' : 'Visible'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleLock(selectedNode.id)}
              title={selectedNode.locked ? 'Unlock node' : 'Lock node'}
              className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors cursor-pointer ${
                selectedNode.locked
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              {selectedNode.locked ? (
                <Lock className="h-3.5 w-3.5" />
              ) : (
                <Unlock className="h-3.5 w-3.5" />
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
              className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={isRoot || selectedNode.locked}
              onClick={() => deleteNode(selectedNode.id)}
              title="Delete (⌫)"
              aria-label="Delete node"
              className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-900 text-red-400 hover:bg-red-500/15 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Quick Info Body */}
      <div className="editor-scroll flex-1 overflow-y-auto p-3 space-y-4">
        {/* Breakpoint Cascade Status */}
        <section className="rounded-xl border border-neutral-800/90 bg-neutral-900/50 p-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-neutral-200">
              Responsive Cascade
            </span>
            <span className="rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">
              {activeBreakpoint === 'desktop'
                ? 'Base Layer'
                : `${overrideCount} override${overrideCount === 1 ? '' : 's'}`}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-neutral-400">
            {activeBreakpoint === 'desktop'
              ? 'Desktop (1440px) defines base styles inherited by Tablet and Mobile.'
              : overrideCount > 0
                ? `Customizes ${overrideCount} style propert${overrideCount === 1 ? 'y' : 'ies'} on ${bpInfo.label}; remaining styles inherit down.`
                : `Inheriting 100% of styles from Desktop${activeBreakpoint === 'mobile' ? ' & Tablet' : ''}.`}
          </p>
        </section>

        {/* Quick Node Metadata */}
        <section className="space-y-2">
          <h3 className="px-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
            Quick Info
          </h3>
          <dl className="divide-y divide-neutral-800/80 rounded-xl border border-neutral-800/90 bg-neutral-900/40 text-xs">
            <div className="flex items-center justify-between px-3 py-2">
              <dt className="text-neutral-500">Node ID</dt>
              <dd className="max-w-[150px] truncate font-mono text-[11px] text-neutral-300">
                {selectedNode.id}
              </dd>
            </div>

            <div className="flex items-center justify-between px-3 py-2">
              <dt className="text-neutral-500">Element Tag</dt>
              <dd className="font-mono text-[11px] text-indigo-300">
                {semanticTag}
              </dd>
            </div>

            <div className="flex items-center justify-between px-3 py-2">
              <dt className="text-neutral-500">Parent</dt>
              <dd>
                {parentNode ? (
                  <button
                    type="button"
                    onClick={() => selectNode(parentNode.id)}
                    className="max-w-[140px] truncate text-[11px] font-medium text-indigo-300 hover:underline cursor-pointer"
                  >
                    {parentNode.name}
                  </button>
                ) : (
                  <span className="text-[11px] text-neutral-500">
                    Document Root
                  </span>
                )}
              </dd>
            </div>

            <div className="flex items-center justify-between px-3 py-2">
              <dt className="text-neutral-500">Children</dt>
              <dd className="font-mono text-[11px] text-neutral-300">
                {selectedNode.childrenIds.length}
              </dd>
            </div>

            <div className="flex items-center justify-between px-3 py-2">
              <dt className="text-neutral-500">Layout</dt>
              <dd className="font-mono text-[11px] text-neutral-300">
                {resolvedStyles.display ?? 'block'}
                {resolvedStyles.display === 'flex' ||
                resolvedStyles.display === 'inline-flex'
                  ? ` (${resolvedStyles.flexDirection ?? 'row'})`
                  : ''}
              </dd>
            </div>

            <div className="flex items-center justify-between px-3 py-2">
              <dt className="text-neutral-500">Width</dt>
              <dd className="font-mono text-[11px] text-neutral-300">
                {formatSizeBadge(resolvedStyles.width)}
              </dd>
            </div>

            <div className="flex items-center justify-between px-3 py-2">
              <dt className="text-neutral-500">Height</dt>
              <dd className="font-mono text-[11px] text-neutral-300">
                {formatSizeBadge(resolvedStyles.height)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Phase 4 Inspector Roadmap Card */}
        <section className="rounded-xl border border-dashed border-neutral-800 bg-neutral-900/30 p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-300">
            <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-400" />
            <span>Style Controls (Phase 4)</span>
          </div>
          <p className="text-[11px] leading-relaxed text-neutral-500">
            Full interactive Layout, Sizing, Spacing, Typography, Fill, Border,
            and Effects controls will mount here in Phase 4.
          </p>
        </section>
      </div>
    </aside>
  );
}
