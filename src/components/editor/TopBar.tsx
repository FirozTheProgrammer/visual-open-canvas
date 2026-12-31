import { useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';
import {
  Columns3,
  Download,
  Eye,
  EyeOff,
  Layers,
  Maximize2,
  Minus,
  Monitor,
  Plus,
  Redo2,
  Smartphone,
  Square,
  Tablet,
  Undo2,
} from 'lucide-react';
import type { Breakpoint } from '../../types/builder';
import {
  PRIMITIVE_PRESETS,
  SECTION_BLOCKS,
  buildPrimitiveNodeInput,
  createSectionBlockSubtree,
  type PrimitivePresetId,
  type SectionBlockId,
} from '../../data/starterTemplates';
import {
  resolveInsertTargetId,
  useBuilderStore,
} from '../../store/useBuilderStore';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  clampZoom,
  useEditorUIStore,
} from '../../store/useEditorUIStore';

const BREAKPOINT_PILLS: readonly {
  id: Breakpoint;
  label: string;
  Icon: typeof Monitor;
}[] = [
  { id: 'desktop', label: 'Desktop', Icon: Monitor },
  { id: 'tablet', label: 'Tablet', Icon: Tablet },
  { id: 'mobile', label: 'Mobile', Icon: Smartphone },
] as const;

export function TopBar() {
  const projectName = useBuilderStore((s) => s.projectName);
  const breakpoints = useBuilderStore((s) => s.breakpoints);
  const setProjectName = useBuilderStore((s) => s.setProjectName);
  const addNode = useBuilderStore((s) => s.addNode);
  const insertSubtree = useBuilderStore((s) => s.insertSubtree);

  const canUndo = useStore(
    useBuilderStore.temporal,
    (s) => s.pastStates.length > 0,
  );
  const canRedo = useStore(
    useBuilderStore.temporal,
    (s) => s.futureStates.length > 0,
  );

  const zoom = useEditorUIStore((s) => s.zoom);
  const viewMode = useEditorUIStore((s) => s.viewMode);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);
  const isPreviewMode = useEditorUIStore((s) => s.isPreviewMode);

  const setViewMode = useEditorUIStore((s) => s.setViewMode);
  const setActiveBreakpoint = useEditorUIStore((s) => s.setActiveBreakpoint);
  const setViewport = useEditorUIStore((s) => s.setViewport);
  const requestFitToScreen = useEditorUIStore((s) => s.requestFitToScreen);
  const setPreviewMode = useEditorUIStore((s) => s.setPreviewMode);
  const setExportModalOpen = useEditorUIStore((s) => s.setExportModalOpen);

  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(projectName);
  const [isInsertMenuOpen, setIsInsertMenuOpen] = useState(false);
  const insertMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setNameDraft(projectName);
  }, [projectName]);

  useEffect(() => {
    if (!isInsertMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        insertMenuRef.current &&
        !insertMenuRef.current.contains(event.target as Node)
      ) {
        setIsInsertMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsInsertMenuOpen(false);
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isInsertMenuOpen]);

  const commitName = () => {
    const trimmed = nameDraft.trim();
    if (trimmed) {
      setProjectName(trimmed);
    } else {
      setNameDraft(projectName);
    }
    setIsEditingName(false);
  };

  const applyStepZoom = (nextZoomRaw: number) => {
    const ui = useEditorUIStore.getState();
    const nextZoom = clampZoom(nextZoomRaw);
    const leftOffset = ui.isPreviewMode ? 0 : 260;
    const rightOffset = ui.isPreviewMode ? 0 : 280;
    const canvasWidth = Math.max(320, window.innerWidth - leftOffset - rightOffset);
    const canvasHeight = Math.max(240, window.innerHeight - 48);

    const centerX = canvasWidth / 2;
    const centerY = canvasHeight / 2;
    const worldX = (centerX - ui.pan.x) / ui.zoom;
    const worldY = (centerY - ui.pan.y) / ui.zoom;

    setViewport(nextZoom, {
      x: centerX - worldX * nextZoom,
      y: centerY - worldY * nextZoom,
    });
  };

  const handleQuickInsertPrimitive = (presetId: PrimitivePresetId) => {
    const state = useBuilderStore.getState();
    const selectedId = useEditorUIStore.getState().selectedNodeId;
    const targetId = resolveInsertTargetId(
      state.nodes,
      state.pages,
      state.activePageId,
      selectedId,
    );
    if (!targetId) return;
    addNode(buildPrimitiveNodeInput(presetId, targetId));
    setIsInsertMenuOpen(false);
  };

  const handleQuickInsertBlock = (blockId: SectionBlockId) => {
    const state = useBuilderStore.getState();
    const selectedId = useEditorUIStore.getState().selectedNodeId;
    const targetId = resolveInsertTargetId(
      state.nodes,
      state.pages,
      state.activePageId,
      selectedId,
    );
    if (!targetId) return;
    const pageRootId = state.pages[state.activePageId]?.rootId;
    const subtree = createSectionBlockSubtree(blockId, targetId);
    const insertIndex =
      blockId === 'navbar' && targetId === pageRootId ? 0 : undefined;
    insertSubtree(targetId, subtree.rootId, subtree.nodes, insertIndex);
    setIsInsertMenuOpen(false);
  };

  return (
    <header className="h-12 shrink-0 border-b border-neutral-800/90 bg-neutral-950 px-3 flex items-center justify-between gap-3 z-30">
      {/* Left: Brand, Project Name, Quick Insert (+), Undo / Redo */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
          <Layers className="h-4 w-4" />
        </div>

        {isEditingName ? (
          <input
            type="text"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitName();
              if (e.key === 'Escape') {
                setNameDraft(projectName);
                setIsEditingName(false);
              }
            }}
            autoFocus
            aria-label="Project name"
            className="h-7 w-40 rounded-md border border-indigo-500 bg-neutral-900 px-2 text-xs font-semibold text-neutral-100 outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => setIsEditingName(true)}
            title="Click to rename project"
            className="max-w-[168px] truncate rounded-md px-2 py-1 text-xs font-semibold text-neutral-100 hover:bg-neutral-900 transition-colors cursor-pointer"
          >
            {projectName}
          </button>
        )}

        <div className="h-4 w-px bg-neutral-800 mx-0.5" />

        {/* Quick Insert (+) Menu */}
        {!isPreviewMode && (
          <div ref={insertMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsInsertMenuOpen((prev) => !prev)}
              aria-expanded={isInsertMenuOpen}
              aria-haspopup="true"
              title="Quick Insert"
              className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors cursor-pointer ${
                isInsertMenuOpen
                  ? 'bg-indigo-600 text-white'
                  : 'bg-neutral-900 text-neutral-200 ring-1 ring-neutral-800 hover:bg-neutral-800'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Insert</span>
            </button>

            {isInsertMenuOpen && (
              <div className="absolute left-0 top-full mt-1.5 w-64 rounded-xl border border-neutral-800 bg-neutral-900 p-2 shadow-2xl z-50">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                  Primitives
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {PRIMITIVE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleQuickInsertPrimitive(preset.id)}
                      className="flex flex-col items-start rounded-lg px-2.5 py-1.5 text-left hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      <span className="text-xs font-medium text-neutral-100">
                        {preset.label}
                      </span>
                      <span className="text-[10px] text-neutral-500">
                        {preset.hint}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="my-1.5 h-px bg-neutral-800" />

                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                  Section Blocks
                </div>
                <div className="space-y-0.5">
                  {SECTION_BLOCKS.map((block) => (
                    <button
                      key={block.id}
                      type="button"
                      onClick={() => handleQuickInsertBlock(block.id)}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      <span className="text-xs font-medium text-neutral-100">
                        {block.label}
                      </span>
                      <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] text-neutral-400">
                        {block.badge}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Undo / Redo */}
        <div className="flex items-center rounded-md bg-neutral-900 ring-1 ring-neutral-800 p-0.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={() => useBuilderStore.temporal.getState().undo()}
            title="Undo (⌘Z)"
            aria-label="Undo"
            className="flex h-6 w-6 items-center justify-center rounded text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={() => useBuilderStore.temporal.getState().redo()}
            title="Redo (⇧⌘Z)"
            aria-label="Redo"
            className="flex h-6 w-6 items-center justify-center rounded text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Center: View Mode Toggle + Breakpoint Pills */}
      <div className="flex items-center gap-2">
        <div
          role="group"
          aria-label="Canvas view mode"
          className="flex items-center rounded-lg bg-neutral-900 p-0.5 ring-1 ring-neutral-800"
        >
          <button
            type="button"
            onClick={() => setViewMode('all')}
            title="All Breakpoints side-by-side"
            className={`inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium transition-colors cursor-pointer ${
              viewMode === 'all'
                ? 'bg-neutral-800 text-neutral-100 shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Columns3 className="h-3 w-3" />
            <span className="hidden md:inline">All</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('single')}
            title="Single Breakpoint focus"
            className={`inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium transition-colors cursor-pointer ${
              viewMode === 'single'
                ? 'bg-neutral-800 text-neutral-100 shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Square className="h-3 w-3" />
            <span className="hidden md:inline">Single</span>
          </button>
        </div>

        <div
          role="group"
          aria-label="Active breakpoint"
          className="flex items-center rounded-lg bg-neutral-900 p-0.5 ring-1 ring-neutral-800"
        >
          {BREAKPOINT_PILLS.map(({ id, label, Icon }) => {
            const isActive = activeBreakpoint === id;
            const pxWidth = breakpoints[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveBreakpoint(id)}
                className={`inline-flex h-6 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span className="hidden lg:inline">{label}</span>
                <span
                  className={
                    isActive
                      ? 'text-indigo-100 font-mono text-[10px]'
                      : 'text-neutral-500 font-mono text-[10px]'
                  }
                >
                  {pxWidth}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Zoom Controls, Preview Toggle, Export */}
      <div className="flex items-center gap-2">
        <div className="flex items-center rounded-lg bg-neutral-900 p-0.5 ring-1 ring-neutral-800">
          <button
            type="button"
            disabled={zoom <= MIN_ZOOM + 0.001}
            onClick={() => applyStepZoom(zoom / 1.2)}
            title="Zoom Out"
            aria-label="Zoom out"
            className="flex h-6 w-6 items-center justify-center rounded text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => applyStepZoom(1)}
            title="Reset zoom to 100%"
            className="h-6 min-w-[46px] px-1.5 font-mono text-[11px] font-medium text-neutral-200 hover:bg-neutral-800 rounded transition-colors cursor-pointer"
          >
            {Math.round(zoom * 100)}%
          </button>

          <button
            type="button"
            disabled={zoom >= MAX_ZOOM - 0.001}
            onClick={() => applyStepZoom(zoom * 1.2)}
            title="Zoom In"
            aria-label="Zoom in"
            className="flex h-6 w-6 items-center justify-center rounded text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>

          <div className="mx-0.5 h-3.5 w-px bg-neutral-800" />

          <button
            type="button"
            onClick={requestFitToScreen}
            title="Fit artboards to screen"
            aria-label="Fit to screen"
            className="flex h-6 w-6 items-center justify-center rounded text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors cursor-pointer"
          >
            <Maximize2 className="h-3 w-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPreviewMode(!isPreviewMode)}
          className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors cursor-pointer ${
            isPreviewMode
              ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40 hover:bg-emerald-500/30'
              : 'bg-neutral-900 text-neutral-200 ring-1 ring-neutral-800 hover:bg-neutral-800'
          }`}
        >
          {isPreviewMode ? (
            <>
              <EyeOff className="h-3.5 w-3.5" />
              <span>Exit Preview</span>
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" />
              <span>Preview</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setExportModalOpen(true)}
          className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
}
