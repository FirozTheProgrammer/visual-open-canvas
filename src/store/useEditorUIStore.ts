import { create } from 'zustand';
import type { Breakpoint } from '../types/builder';

export type LeftPanelTab = 'layers' | 'insert' | 'tokens';
export type CanvasViewMode = 'all' | 'single';

export interface ViewportPan {
  x: number;
  y: number;
}

export const MIN_ZOOM = 0.15;
export const MAX_ZOOM = 3;

export function clampZoom(zoom: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));
}

export interface EditorUIState {
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  activeBreakpoint: Breakpoint;
  viewMode: CanvasViewMode;
  zoom: number;
  pan: ViewportPan;
  activeLeftTab: LeftPanelTab;
  isPreviewMode: boolean;
  isExportModalOpen: boolean;
  fitTrigger: number;
}

export interface EditorUIActions {
  selectNode: (nodeId: string | null) => void;
  setHoveredNode: (nodeId: string | null) => void;
  setActiveBreakpoint: (breakpoint: Breakpoint) => void;
  setViewMode: (mode: CanvasViewMode) => void;
  setZoom: (zoom: number) => void;
  setPan: (pan: ViewportPan) => void;
  setViewport: (zoom: number, pan: ViewportPan) => void;
  resetViewport: () => void;
  requestFitToScreen: () => void;
  setActiveLeftTab: (tab: LeftPanelTab) => void;
  setPreviewMode: (enabled: boolean) => void;
  setExportModalOpen: (open: boolean) => void;
}

export type EditorUIStore = EditorUIState & EditorUIActions;

export const useEditorUIStore = create<EditorUIStore>()((set) => ({
  selectedNodeId: 'node-hero-section',
  hoveredNodeId: null,
  activeBreakpoint: 'desktop',
  viewMode: 'all',
  zoom: 0.45,
  pan: { x: 48, y: 56 },
  activeLeftTab: 'layers',
  isPreviewMode: false,
  isExportModalOpen: false,
  fitTrigger: 0,

  selectNode: (nodeId) => set({ selectedNodeId: nodeId }),

  setHoveredNode: (nodeId) => set({ hoveredNodeId: nodeId }),

  setActiveBreakpoint: (breakpoint) => set({ activeBreakpoint: breakpoint }),

  setViewMode: (viewMode) => set({ viewMode }),

  setZoom: (zoom) => set({ zoom: clampZoom(zoom) }),

  setPan: (pan) => set({ pan }),

  setViewport: (zoom, pan) =>
    set({
      zoom: clampZoom(zoom),
      pan,
    }),

  resetViewport: () => set({ zoom: 1, pan: { x: 48, y: 56 } }),

  requestFitToScreen: () =>
    set((state) => ({ fitTrigger: state.fitTrigger + 1 })),

  setActiveLeftTab: (tab) => set({ activeLeftTab: tab }),

  setPreviewMode: (enabled) =>
    set({
      isPreviewMode: enabled,
      ...(enabled ? { hoveredNodeId: null } : {}),
    }),

  setExportModalOpen: (open) => set({ isExportModalOpen: open }),
}));
