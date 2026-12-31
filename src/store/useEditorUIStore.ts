import { create } from 'zustand';
import type { Breakpoint, InteractiveState } from '../types/builder';

export type LeftPanelTab = 'pages' | 'layers' | 'insert' | 'tokens';
export type CanvasViewMode = 'all' | 'single';
export type SaveStatus = 'saved' | 'saving' | 'unsaved';

export interface ViewportPan {
  x: number;
  y: number;
}

export const MIN_ZOOM = 0.15;
export const MAX_ZOOM = 3;

export function clampZoom(zoom: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));
}

export interface CanvasBoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface CanvasDropIndicator {
  orientation: 'horizontal' | 'vertical';
  /** Unscaled artboard-local X coordinate */
  x: number;
  /** Unscaled artboard-local Y coordinate */
  y: number;
  /** Unscaled artboard-local line length */
  length: number;
}

export interface CanvasDropTarget {
  targetParentId: string;
  targetIndex: number;
  containerRect: CanvasBoxRect;
  indicator: CanvasDropIndicator | null;
  isNoOp: boolean;
}

export interface CanvasDragState {
  draggedNodeId: string;
  breakpoint: Breakpoint;
  dropTarget: CanvasDropTarget | null;
}

export interface EditorUIState {
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  editingNodeId: string | null;
  canvasDrag: CanvasDragState | null;
  activeBreakpoint: Breakpoint;
  activeState: InteractiveState;
  previewAnimationNonce: Record<string, number>;
  viewMode: CanvasViewMode;
  zoom: number;
  pan: ViewportPan;
  activeLeftTab: LeftPanelTab;
  isPreviewMode: boolean;
  isExportModalOpen: boolean;
  isProjectsModalOpen: boolean;
  saveStatus: SaveStatus;
  fitTrigger: number;
}

export interface EditorUIActions {
  selectNode: (nodeId: string | null) => void;
  setHoveredNode: (nodeId: string | null) => void;
  setEditingNodeId: (nodeId: string | null) => void;
  setCanvasDrag: (drag: CanvasDragState | null) => void;
  setActiveBreakpoint: (breakpoint: Breakpoint) => void;
  setActiveState: (state: InteractiveState) => void;
  triggerAnimationPreview: (nodeId: string) => void;
  setViewMode: (mode: CanvasViewMode) => void;
  setZoom: (zoom: number) => void;
  setPan: (pan: ViewportPan) => void;
  setViewport: (zoom: number, pan: ViewportPan) => void;
  resetViewport: () => void;
  requestFitToScreen: () => void;
  setActiveLeftTab: (tab: LeftPanelTab) => void;
  setPreviewMode: (enabled: boolean) => void;
  setExportModalOpen: (open: boolean) => void;
  setProjectsModalOpen: (open: boolean) => void;
  setSaveStatus: (status: SaveStatus) => void;
}

export type EditorUIStore = EditorUIState & EditorUIActions;

export const useEditorUIStore = create<EditorUIStore>()((set) => ({
  selectedNodeId: 'node-hero-section',
  hoveredNodeId: null,
  editingNodeId: null,
  canvasDrag: null,
  activeBreakpoint: 'desktop',
  activeState: 'default',
  previewAnimationNonce: {},
  viewMode: 'all',
  zoom: 0.45,
  pan: { x: 48, y: 56 },
  activeLeftTab: 'layers',
  isPreviewMode: false,
  isExportModalOpen: false,
  isProjectsModalOpen: false,
  saveStatus: 'saved',
  fitTrigger: 0,

  selectNode: (nodeId) =>
    set((state) => ({
      selectedNodeId: nodeId,
      editingNodeId: state.editingNodeId === nodeId ? state.editingNodeId : null,
      activeState: state.selectedNodeId === nodeId ? state.activeState : 'default',
    })),

  setHoveredNode: (nodeId) => set({ hoveredNodeId: nodeId }),

  setEditingNodeId: (nodeId) => set({ editingNodeId: nodeId }),

  setCanvasDrag: (canvasDrag) => set({ canvasDrag }),

  setActiveBreakpoint: (breakpoint) =>
    set((state) => ({
      activeBreakpoint: breakpoint,
      editingNodeId:
        state.activeBreakpoint === breakpoint ? state.editingNodeId : null,
    })),

  setActiveState: (activeState) => set({ activeState }),

  triggerAnimationPreview: (nodeId) =>
    set((state) => ({
      previewAnimationNonce: {
        ...state.previewAnimationNonce,
        [nodeId]: (state.previewAnimationNonce[nodeId] ?? 0) + 1,
      },
    })),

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
      ...(enabled
        ? {
            hoveredNodeId: null,
            editingNodeId: null,
            canvasDrag: null,
            activeState: 'default' as const,
          }
        : {}),
    }),

  setExportModalOpen: (open) => set({ isExportModalOpen: open }),

  setProjectsModalOpen: (open) => set({ isProjectsModalOpen: open }),

  setSaveStatus: (saveStatus) => set({ saveStatus }),
}));
