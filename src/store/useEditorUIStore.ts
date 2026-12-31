import { create } from 'zustand';
import type { Breakpoint } from '../types/builder';

export type LeftPanelTab = 'layers' | 'insert' | 'tokens';

export interface ViewportPan {
  x: number;
  y: number;
}

export interface EditorUIState {
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  activeBreakpoint: Breakpoint;
  zoom: number;
  pan: ViewportPan;
  activeLeftTab: LeftPanelTab;
  isPreviewMode: boolean;
}

export interface EditorUIActions {
  selectNode: (nodeId: string | null) => void;
  setHoveredNode: (nodeId: string | null) => void;
  setActiveBreakpoint: (breakpoint: Breakpoint) => void;
  setZoom: (zoom: number) => void;
  setPan: (pan: ViewportPan) => void;
  resetViewport: () => void;
  setActiveLeftTab: (tab: LeftPanelTab) => void;
  setPreviewMode: (enabled: boolean) => void;
}

export type EditorUIStore = EditorUIState & EditorUIActions;

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 4;

export const useEditorUIStore = create<EditorUIStore>()((set) => ({
  selectedNodeId: 'node-hero-section',
  hoveredNodeId: null,
  activeBreakpoint: 'desktop',
  zoom: 1,
  pan: { x: 0, y: 0 },
  activeLeftTab: 'layers',
  isPreviewMode: false,

  selectNode: (nodeId) => set({ selectedNodeId: nodeId }),

  setHoveredNode: (nodeId) => set({ hoveredNodeId: nodeId }),

  setActiveBreakpoint: (breakpoint) => set({ activeBreakpoint: breakpoint }),

  setZoom: (zoom) =>
    set({ zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom)) }),

  setPan: (pan) => set({ pan }),

  resetViewport: () => set({ zoom: 1, pan: { x: 0, y: 0 } }),

  setActiveLeftTab: (tab) => set({ activeLeftTab: tab }),

  setPreviewMode: (enabled) =>
    set({
      isPreviewMode: enabled,
      ...(enabled ? { hoveredNodeId: null } : {}),
    }),
}));
