import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import {
  CheckCircle2,
  Columns3,
  Download,
  Eye,
  FolderOpen,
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
import { useBuilderStore } from '../../store/useBuilderStore';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  clampZoom,
  useEditorUIStore,
} from '../../store/useEditorUIStore';
import { QuickInsertMenu } from './QuickInsertMenu';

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

  const canUndo = useStore(useBuilderStore.temporal, (s) => s.pastStates.length > 0);
  const canRedo = useStore(useBuilderStore.temporal, (s) => s.futureStates.length > 0);

  const zoom = useEditorUIStore((s) => s.zoom);
  const viewMode = useEditorUIStore((s) => s.viewMode);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);
  const saveStatus = useEditorUIStore((s) => s.saveStatus);

  const setViewMode = useEditorUIStore((s) => s.setViewMode);
  const setActiveBreakpoint = useEditorUIStore((s) => s.setActiveBreakpoint);
  const setViewport = useEditorUIStore((s) => s.setViewport);
  const requestFitToScreen = useEditorUIStore((s) => s.requestFitToScreen);
  const setPreviewMode = useEditorUIStore((s) => s.setPreviewMode);
  const setExportModalOpen = useEditorUIStore((s) => s.setExportModalOpen);
  const setProjectsModalOpen = useEditorUIStore((s) => s.setProjectsModalOpen);

  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(projectName);

  useEffect(() => {
    setNameDraft(projectName);
  }, [projectName]);

  const commitName = () => {
    const trimmed = nameDraft.trim();
    if (trimmed) setProjectName(trimmed);
    else setNameDraft(projectName);
    setIsEditingName(false);
  };

  const applyStepZoom = (nextZoomRaw: number) => {
    const ui = useEditorUIStore.getState();
    const nextZoom = clampZoom(nextZoomRaw);
    const canvasWidth = Math.max(320, window.innerWidth - 540);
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

  return (
    <header className="h-12 shrink-0 border-b border-neutral-800/90 bg-neutral-950 px-3 flex items-center justify-between gap-2 z-30">
      {/* Left: Brand, Projects, Name, Saved Status, Insert, Undo/Redo */}
      <div className="flex items-center gap-1.5 min-w-0">
        <div
          title="Visual Open Canvas"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30"
        >
          <Layers className="h-4 w-4" />
        </div>

        <button
          type="button"
          onClick={() => setProjectsModalOpen(true)}
          title="Projects & Templates"
          className="inline-flex h-7 items-center gap-1 rounded-md bg-neutral-900 px-2 text-xs font-medium text-neutral-200 ring-1 ring-neutral-800 hover:bg-neutral-800 transition-colors cursor-pointer"
        >
          <FolderOpen className="h-3.5 w-3.5 text-indigo-400" />
          <span className="hidden xl:inline">Projects</span>
        </button>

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
            className="h-7 w-36 rounded-md border border-indigo-500 bg-neutral-900 px-2 text-xs font-semibold text-neutral-100 outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => setIsEditingName(true)}
            title="Click to rename project"
            className="max-w-[148px] truncate rounded-md px-1.5 py-1 text-xs font-semibold text-neutral-100 hover:bg-neutral-900 transition-colors cursor-pointer"
          >
            {projectName}
          </button>
        )}

        <span
          title={`Auto-save status: ${saveStatus}`}
          className="hidden xl:inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] text-neutral-500"
        >
          <CheckCircle2
            className={`h-3 w-3 ${
              saveStatus === 'saved'
                ? 'text-emerald-500/80'
                : saveStatus === 'saving'
                  ? 'text-amber-400 animate-pulse'
                  : 'text-neutral-600'
            }`}
          />
          <span>{saveStatus === 'saving' ? 'Saving…' : 'Saved'}</span>
        </span>

        <div className="h-4 w-px bg-neutral-800 mx-0.5" />

        <QuickInsertMenu />

        <div className="flex items-center rounded-md bg-neutral-900 ring-1 ring-neutral-800 p-0.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={() => useBuilderStore.temporal.getState().undo()}
            title="Undo (⌘Z)"
            aria-label="Undo"
            className="flex h-6 w-6 items-center justify-center rounded text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={() => useBuilderStore.temporal.getState().redo()}
            title="Redo (⇧⌘Z)"
            aria-label="Redo"
            className="flex h-6 w-6 items-center justify-center rounded text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Center: View Mode & Breakpoints */}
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
            className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-medium cursor-pointer ${
              viewMode === 'all' ? 'bg-neutral-800 text-neutral-100' : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Columns3 className="h-3 w-3" />
            <span className="hidden md:inline">All</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('single')}
            title="Single Breakpoint focus"
            className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-medium cursor-pointer ${
              viewMode === 'single' ? 'bg-neutral-800 text-neutral-100' : 'text-neutral-400 hover:text-neutral-200'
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
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveBreakpoint(id)}
                className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-medium cursor-pointer ${
                  isActive ? 'bg-indigo-600 text-white shadow-sm' : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span className="hidden lg:inline">{label}</span>
                <span className={`font-mono text-[10px] ${isActive ? 'text-indigo-100' : 'text-neutral-500'}`}>
                  {breakpoints[id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Zoom, Preview, Export */}
      <div className="flex items-center gap-1.5">
        <div className="flex items-center rounded-lg bg-neutral-900 p-0.5 ring-1 ring-neutral-800">
          <button
            type="button"
            disabled={zoom <= MIN_ZOOM + 0.001}
            onClick={() => applyStepZoom(zoom / 1.2)}
            aria-label="Zoom out"
            className="flex h-6 w-6 items-center justify-center rounded text-neutral-300 hover:bg-neutral-800 disabled:opacity-35 cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => applyStepZoom(1)}
            title="Reset zoom to 100%"
            className="h-6 min-w-[44px] px-1 font-mono text-[11px] font-medium text-neutral-200 hover:bg-neutral-800 rounded cursor-pointer"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            disabled={zoom >= MAX_ZOOM - 0.001}
            onClick={() => applyStepZoom(zoom * 1.2)}
            aria-label="Zoom in"
            className="flex h-6 w-6 items-center justify-center rounded text-neutral-300 hover:bg-neutral-800 disabled:opacity-35 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <div className="mx-0.5 h-3.5 w-px bg-neutral-800" />
          <button
            type="button"
            onClick={requestFitToScreen}
            title="Fit to screen"
            aria-label="Fit to screen"
            className="flex h-6 w-6 items-center justify-center rounded text-neutral-300 hover:bg-neutral-800 cursor-pointer"
          >
            <Maximize2 className="h-3 w-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPreviewMode(true)}
          className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-neutral-900 px-2.5 text-xs font-medium text-neutral-200 ring-1 ring-neutral-800 hover:bg-neutral-800 cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Preview</span>
        </button>

        <button
          type="button"
          onClick={() => setExportModalOpen(true)}
          className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
}
