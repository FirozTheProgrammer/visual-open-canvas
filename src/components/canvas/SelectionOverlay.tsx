import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import { Component, Lock } from 'lucide-react';
import type { Breakpoint, SizeValue, StyleProps } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import {
  useEditorUIStore,
  type CanvasBoxRect,
} from '../../store/useEditorUIStore';
import { measureNodeInArtboard } from '../../utils/canvasDropTarget';

type ResizeHandle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

const MIN_RESIZE_PX = 8;

const HANDLE_CURSORS: Record<ResizeHandle, string> = {
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  nw: 'nwse-resize',
  se: 'nwse-resize',
};

const ALL_HANDLES: readonly ResizeHandle[] = [
  'n',
  's',
  'e',
  'w',
  'ne',
  'nw',
  'se',
  'sw',
] as const;

interface ResizeSession {
  handle: ResizeHandle;
  handleEl: HTMLDivElement;
  pointerId: number;
  nodeId: string;
  breakpoint: Breakpoint;
  zoom: number;
  startClientX: number;
  startClientY: number;
  startWidth: number;
  startHeight: number;
  originalWidth: SizeValue | undefined;
  originalHeight: SizeValue | undefined;
  lastWidth: number;
  lastHeight: number;
  hasChanged: boolean;
  onKeyDown: (event: KeyboardEvent) => void;
}

export interface SelectionOverlayProps {
  breakpoint: Breakpoint;
  artboardRef: RefObject<HTMLDivElement | null>;
}

function getHandleContainerStyle(
  handle: ResizeHandle,
  invZoom: number,
): CSSProperties {
  const cornerHit = 16 * invZoom;
  const edgeThickness = 12 * invZoom;
  const isCorner =
    handle === 'nw' || handle === 'ne' || handle === 'sw' || handle === 'se';

  const base: CSSProperties = {
    position: 'absolute',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: HANDLE_CURSORS[handle],
    touchAction: 'none',
    WebkitUserSelect: 'none',
    userSelect: 'none',
    zIndex: isCorner ? 3 : 2,
  };

  switch (handle) {
    case 'nw':
      return {
        ...base,
        left: `${-cornerHit / 2}px`,
        top: `${-cornerHit / 2}px`,
        width: `${cornerHit}px`,
        height: `${cornerHit}px`,
      };
    case 'ne':
      return {
        ...base,
        right: `${-cornerHit / 2}px`,
        top: `${-cornerHit / 2}px`,
        width: `${cornerHit}px`,
        height: `${cornerHit}px`,
      };
    case 'sw':
      return {
        ...base,
        left: `${-cornerHit / 2}px`,
        bottom: `${-cornerHit / 2}px`,
        width: `${cornerHit}px`,
        height: `${cornerHit}px`,
      };
    case 'se':
      return {
        ...base,
        right: `${-cornerHit / 2}px`,
        bottom: `${-cornerHit / 2}px`,
        width: `${cornerHit}px`,
        height: `${cornerHit}px`,
      };
    case 'n':
      return {
        ...base,
        left: `${cornerHit / 2}px`,
        right: `${cornerHit / 2}px`,
        top: `${-edgeThickness / 2}px`,
        height: `${edgeThickness}px`,
      };
    case 's':
      return {
        ...base,
        left: `${cornerHit / 2}px`,
        right: `${cornerHit / 2}px`,
        bottom: `${-edgeThickness / 2}px`,
        height: `${edgeThickness}px`,
      };
    case 'w':
      return {
        ...base,
        top: `${cornerHit / 2}px`,
        bottom: `${cornerHit / 2}px`,
        left: `${-edgeThickness / 2}px`,
        width: `${edgeThickness}px`,
      };
    case 'e':
      return {
        ...base,
        top: `${cornerHit / 2}px`,
        bottom: `${cornerHit / 2}px`,
        right: `${-edgeThickness / 2}px`,
        width: `${edgeThickness}px`,
      };
  }
}

function getHandleVisualStyle(
  handle: ResizeHandle,
  invZoom: number,
  rect: CanvasBoxRect,
  borderColor = '#2563eb',
): CSSProperties | null {
  const border = Math.max(1, 1.5 * invZoom);
  const isCorner =
    handle === 'nw' || handle === 'ne' || handle === 'sw' || handle === 'se';

  if (isCorner) {
    const size = 8 * invZoom;
    return {
      width: `${size}px`,
      height: `${size}px`,
      backgroundColor: '#ffffff',
      border: `${border}px solid ${borderColor}`,
      borderRadius: `${2 * invZoom}px`,
      boxShadow: `0 ${1 * invZoom}px ${3 * invZoom}px rgba(0, 0, 0, 0.35)`,
      pointerEvents: 'none',
    };
  }

  const isHorizontalEdge = handle === 'n' || handle === 's';
  if (isHorizontalEdge) {
    if (rect.width < 34 * invZoom) return null;
    return {
      width: `${16 * invZoom}px`,
      height: `${5 * invZoom}px`,
      backgroundColor: '#ffffff',
      border: `${border}px solid ${borderColor}`,
      borderRadius: `${999 * invZoom}px`,
      boxShadow: `0 ${1 * invZoom}px ${3 * invZoom}px rgba(0, 0, 0, 0.35)`,
      pointerEvents: 'none',
    };
  }

  if (rect.height < 34 * invZoom) return null;
  return {
    width: `${5 * invZoom}px`,
    height: `${16 * invZoom}px`,
    backgroundColor: '#ffffff',
    border: `${border}px solid ${borderColor}`,
    borderRadius: `${999 * invZoom}px`,
    boxShadow: `0 ${1 * invZoom}px ${3 * invZoom}px rgba(0, 0, 0, 0.35)`,
    pointerEvents: 'none',
  };
}

/**
 * Isolated editor chrome overlay (ARCHITECTURE.md Invariant #4):
 * Draws hover outlines, selection rings, zoom-adjusted resize handles, floating dimension pills,
 * container drop highlights, and 2px insertion indicators without polluting AST DOM nodes.
 */
export function SelectionOverlay({
  breakpoint,
  artboardRef,
}: SelectionOverlayProps) {
  const selectedNodeId = useEditorUIStore((s) => s.selectedNodeId);
  const hoveredNodeId = useEditorUIStore((s) => s.hoveredNodeId);
  const editingNodeId = useEditorUIStore((s) => s.editingNodeId);
  const canvasDrag = useEditorUIStore((s) => s.canvasDrag);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);
  const zoom = useEditorUIStore((s) => s.zoom);
  const isPreviewMode = useEditorUIStore((s) => s.isPreviewMode);

  const nodes = useBuilderStore((s) => s.nodes);
  const tokens = useBuilderStore((s) => s.tokens);

  const selectedNode = selectedNodeId ? nodes[selectedNodeId] : undefined;
  const hoveredNode =
    hoveredNodeId && hoveredNodeId !== selectedNodeId
      ? nodes[hoveredNodeId]
      : undefined;

  const [selectedRect, setSelectedRect] = useState<CanvasBoxRect | null>(null);
  const [hoveredRect, setHoveredRect] = useState<CanvasBoxRect | null>(null);
  const [resizePreview, setResizePreview] = useState<{
    width: number;
    height: number;
  } | null>(null);

  const resizeSessionRef = useRef<ResizeSession | null>(null);

  const finalizeResize = useCallback((commit: boolean) => {
    const session = resizeSessionRef.current;
    if (!session) return;
    resizeSessionRef.current = null;

    window.removeEventListener('keydown', session.onKeyDown);
    document.body.style.cursor = '';

    if (session.handleEl.hasPointerCapture(session.pointerId)) {
      try {
        session.handleEl.releasePointerCapture(session.pointerId);
      } catch {
        // Ignore if capture was already released
      }
    }

    setResizePreview(null);

    // Suppress trailing click after pointerup outside the node so selection isn't cleared
    const suppressClick = (clickEvent: MouseEvent) => {
      clickEvent.stopPropagation();
      clickEvent.preventDefault();
    };
    window.addEventListener('click', suppressClick, true);
    window.setTimeout(() => {
      window.removeEventListener('click', suppressClick, true);
    }, 0);

    const temporal = useBuilderStore.temporal.getState();
    if (session.hasChanged) {
      const affectsWidth =
        session.handle.includes('e') || session.handle.includes('w');
      const affectsHeight =
        session.handle.includes('n') || session.handle.includes('s');

      // Revert to original pre-drag value while Zundo is still paused, then resume and commit ONCE
      const revertPatch: Partial<StyleProps> = {};
      if (affectsWidth) revertPatch.width = session.originalWidth;
      if (affectsHeight) revertPatch.height = session.originalHeight;

      useBuilderStore
        .getState()
        .updateNodeStyle(session.nodeId, revertPatch, session.breakpoint);

      temporal.resume();

      if (commit) {
        const finalPatch: Partial<StyleProps> = {};
        if (affectsWidth) {
          finalPatch.width = {
            mode: 'fixed',
            value: session.lastWidth,
            unit: 'px',
          };
        }
        if (affectsHeight) {
          finalPatch.height = {
            mode: 'fixed',
            value: session.lastHeight,
            unit: 'px',
          };
        }
        useBuilderStore
          .getState()
          .updateNodeStyle(session.nodeId, finalPatch, session.breakpoint);
      }
    } else {
      temporal.resume();
    }
  }, []);

  useEffect(() => {
    return () => {
      finalizeResize(false);
    };
  }, [finalizeResize]);

  const recomputeRects = useCallback(() => {
    const artboardEl = artboardRef.current;
    if (!artboardEl || isPreviewMode) {
      setSelectedRect(null);
      setHoveredRect(null);
      return;
    }

    setSelectedRect(
      measureNodeInArtboard(artboardEl, breakpoint, selectedNodeId),
    );
    setHoveredRect(
      hoveredNodeId && hoveredNodeId !== selectedNodeId
        ? measureNodeInArtboard(artboardEl, breakpoint, hoveredNodeId)
        : null,
    );
  }, [
    artboardRef,
    breakpoint,
    hoveredNodeId,
    isPreviewMode,
    selectedNodeId,
  ]);

  useLayoutEffect(() => {
    recomputeRects();
  }, [recomputeRects, nodes, tokens, zoom]);

  useEffect(() => {
    const artboardEl = artboardRef.current;
    if (!artboardEl || isPreviewMode) return;

    const resizeObserver = new ResizeObserver(() => {
      recomputeRects();
    });
    resizeObserver.observe(artboardEl);

    const handleLoad = () => recomputeRects();
    artboardEl.addEventListener('load', handleLoad, true);
    window.addEventListener('resize', recomputeRects);

    return () => {
      resizeObserver.disconnect();
      artboardEl.removeEventListener('load', handleLoad, true);
      window.removeEventListener('resize', recomputeRects);
    };
  }, [artboardRef, isPreviewMode, recomputeRects]);

  const startResize = (
    handle: ResizeHandle,
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (
      event.button !== 0 ||
      !selectedRect ||
      !selectedNode ||
      selectedNode.locked ||
      selectedNode.parentId === null
    ) {
      return;
    }

    event.stopPropagation();
    event.preventDefault();

    const handleEl = event.currentTarget;
    try {
      handleEl.setPointerCapture(event.pointerId);
    } catch {
      // Continue safely if capture is unavailable
    }

    const ownBpStyles =
      breakpoint === 'desktop'
        ? selectedNode.styles.desktop
        : selectedNode.styles[breakpoint];

    const originalWidth = ownBpStyles?.width
      ? { ...ownBpStyles.width }
      : undefined;
    const originalHeight = ownBpStyles?.height
      ? { ...ownBpStyles.height }
      : undefined;

    // Pause Zundo so the entire drag commits as one single Undo snapshot on pointerup
    useBuilderStore.temporal.getState().pause();

    const onKeyDown = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === 'Escape') {
        keyEvent.preventDefault();
        keyEvent.stopPropagation();
        finalizeResize(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const initialWidth = Math.round(selectedRect.width);
    const initialHeight = Math.round(selectedRect.height);

    resizeSessionRef.current = {
      handle,
      handleEl,
      pointerId: event.pointerId,
      nodeId: selectedNode.id,
      breakpoint,
      zoom: Math.max(useEditorUIStore.getState().zoom, 0.15),
      startClientX: event.clientX,
      startClientY: event.clientY,
      startWidth: selectedRect.width,
      startHeight: selectedRect.height,
      originalWidth,
      originalHeight,
      lastWidth: initialWidth,
      lastHeight: initialHeight,
      hasChanged: false,
      onKeyDown,
    };

    document.body.style.cursor = HANDLE_CURSORS[handle];
    setResizePreview({ width: initialWidth, height: initialHeight });
  };

  const handleResizePointerMove = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const session = resizeSessionRef.current;
    if (!session || event.pointerId !== session.pointerId) return;

    event.stopPropagation();

    const canvasDx = (event.clientX - session.startClientX) / session.zoom;
    const canvasDy = (event.clientY - session.startClientY) / session.zoom;

    const affectsWidth =
      session.handle.includes('e') || session.handle.includes('w');
    const affectsHeight =
      session.handle.includes('n') || session.handle.includes('s');

    let nextWidth = session.lastWidth;
    let nextHeight = session.lastHeight;

    if (session.handle.includes('e')) {
      nextWidth = Math.max(
        MIN_RESIZE_PX,
        Math.round(session.startWidth + canvasDx),
      );
    } else if (session.handle.includes('w')) {
      nextWidth = Math.max(
        MIN_RESIZE_PX,
        Math.round(session.startWidth - canvasDx),
      );
    }

    if (session.handle.includes('s')) {
      nextHeight = Math.max(
        MIN_RESIZE_PX,
        Math.round(session.startHeight + canvasDy),
      );
    } else if (session.handle.includes('n')) {
      nextHeight = Math.max(
        MIN_RESIZE_PX,
        Math.round(session.startHeight - canvasDy),
      );
    }

    if (
      session.hasChanged &&
      nextWidth === session.lastWidth &&
      nextHeight === session.lastHeight
    ) {
      return;
    }

    const patch: Partial<StyleProps> = {};
    if (affectsWidth) {
      patch.width = { mode: 'fixed', value: nextWidth, unit: 'px' };
    }
    if (affectsHeight) {
      patch.height = { mode: 'fixed', value: nextHeight, unit: 'px' };
    }

    session.hasChanged = true;
    session.lastWidth = nextWidth;
    session.lastHeight = nextHeight;

    useBuilderStore
      .getState()
      .updateNodeStyle(session.nodeId, patch, session.breakpoint);

    setResizePreview({
      width: affectsWidth
        ? nextWidth
        : Math.round(selectedRect?.width ?? session.startWidth),
      height: affectsHeight
        ? nextHeight
        : Math.round(selectedRect?.height ?? session.startHeight),
    });
  };

  const handleResizePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const session = resizeSessionRef.current;
    if (!session || event.pointerId !== session.pointerId) return;
    event.stopPropagation();
    finalizeResize(true);
  };

  const handleResizePointerCancel = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const session = resizeSessionRef.current;
    if (!session || event.pointerId !== session.pointerId) return;
    event.stopPropagation();
    finalizeResize(false);
  };

  const handleResizeLostCapture = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const session = resizeSessionRef.current;
    if (!session || event.pointerId !== session.pointerId) return;
    finalizeResize(false);
  };

  if (isPreviewMode) {
    return null;
  }

  const invZoom = 1 / Math.max(zoom, 0.15);
  const isActiveArtboard = activeBreakpoint === breakpoint;
  const isEditingSelected =
    isActiveArtboard &&
    selectedNodeId !== null &&
    editingNodeId === selectedNodeId;
  const isDraggingOnThisArtboard =
    canvasDrag !== null && canvasDrag.breakpoint === breakpoint;
  const isResizing = resizePreview !== null;
  const isComponentInstance = selectedNode?.type === 'componentInstance';
  const isHoveredComponent = hoveredNode?.type === 'componentInstance';

  const selectionStroke = (isActiveArtboard ? 2 : 1.5) * invZoom;
  const hoverStroke = 1.25 * invZoom;

  const placeTagInside =
    selectedRect !== null && selectedRect.top < 26 * invZoom;

  const canResize =
    isActiveArtboard &&
    selectedNode !== undefined &&
    selectedNode.parentId !== null &&
    !selectedNode.locked &&
    !isEditingSelected &&
    !isDraggingOnThisArtboard;

  const dropTarget = isDraggingOnThisArtboard ? canvasDrag.dropTarget : null;
  const dropContainerNode = dropTarget
    ? nodes[dropTarget.targetParentId]
    : undefined;

  const artboardHeight = artboardRef.current?.offsetHeight ?? 900;
  const placeDimensionPillAbove =
    selectedRect !== null &&
    selectedRect.top + selectedRect.height + 28 * invZoom > artboardHeight;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible"
      style={{ zIndex: 40 }}
    >
      {/* Hover Ring */}
      {!isResizing &&
        !isDraggingOnThisArtboard &&
        !isEditingSelected &&
        hoveredRect &&
        hoveredNode && (
          <div
            style={{
              position: 'absolute',
              left: `${hoveredRect.left}px`,
              top: `${hoveredRect.top}px`,
              width: `${hoveredRect.width}px`,
              height: `${hoveredRect.height}px`,
              boxShadow: isHoveredComponent
                ? `inset 0 0 0 ${hoverStroke}px rgba(192, 132, 252, 0.9)`
                : `inset 0 0 0 ${hoverStroke}px rgba(96, 165, 250, 0.85)`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: hoveredRect.top < 22 * invZoom ? `${4 * invZoom}px` : 0,
                transform:
                  hoveredRect.top < 22 * invZoom
                    ? `scale(${invZoom})`
                    : `translateY(-100%) scale(${invZoom})`,
                transformOrigin:
                  hoveredRect.top < 22 * invZoom ? 'top left' : 'bottom left',
              }}
            >
              <span
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium leading-none text-white shadow-sm whitespace-nowrap ${
                  isHoveredComponent ? 'bg-purple-500/90' : 'bg-blue-500/85'
                }`}
              >
                {isHoveredComponent && <Component className="h-2.5 w-2.5 shrink-0" />}
                {hoveredNode.name}
              </span>
            </div>
          </div>
        )}

      {/* Drag-to-Reorder Target Container Highlight & 2px Blue Insertion Indicator */}
      {dropTarget && (
        <>
          <div
            style={{
              position: 'absolute',
              left: `${dropTarget.containerRect.left}px`,
              top: `${dropTarget.containerRect.top}px`,
              width: `${dropTarget.containerRect.width}px`,
              height: `${dropTarget.containerRect.height}px`,
              backgroundColor: 'rgba(59, 130, 246, 0.06)',
              boxShadow: `inset 0 0 0 ${1.5 * invZoom}px rgba(59, 130, 246, 0.75)`,
            }}
          >
            {dropContainerNode && (
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top:
                    dropTarget.containerRect.top < 22 * invZoom
                      ? `${4 * invZoom}px`
                      : `${-3 * invZoom}px`,
                  transform:
                    dropTarget.containerRect.top < 22 * invZoom
                      ? `translateX(${-4 * invZoom}px) scale(${invZoom})`
                      : `translateY(-100%) scale(${invZoom})`,
                  transformOrigin:
                    dropTarget.containerRect.top < 22 * invZoom
                      ? 'top right'
                      : 'bottom right',
                }}
              >
                <span className="inline-flex items-center rounded bg-blue-600/95 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white shadow-sm whitespace-nowrap">
                  Drop in {dropContainerNode.name}
                </span>
              </div>
            )}
          </div>

          {!dropTarget.isNoOp && dropTarget.indicator && (() => {
            const indicator = dropTarget.indicator;
            const lineThickness = 2 * invZoom;
            const capSize = 6 * invZoom;
            const isHorizontal = indicator.orientation === 'horizontal';

            return (
              <div
                style={{
                  position: 'absolute',
                  left: isHorizontal
                    ? `${indicator.x}px`
                    : `${indicator.x - lineThickness / 2}px`,
                  top: isHorizontal
                    ? `${indicator.y - lineThickness / 2}px`
                    : `${indicator.y}px`,
                  width: isHorizontal
                    ? `${indicator.length}px`
                    : `${lineThickness}px`,
                  height: isHorizontal
                    ? `${lineThickness}px`
                    : `${indicator.length}px`,
                  backgroundColor: '#3b82f6',
                  borderRadius: `${999 * invZoom}px`,
                  boxShadow: `0 0 ${4 * invZoom}px rgba(59, 130, 246, 0.7)`,
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    left: isHorizontal
                      ? `${-capSize / 2}px`
                      : `${-(capSize - lineThickness) / 2}px`,
                    top: isHorizontal
                      ? `${-(capSize - lineThickness) / 2}px`
                      : `${-capSize / 2}px`,
                    width: `${capSize}px`,
                    height: `${capSize}px`,
                    borderRadius: '9999px',
                    backgroundColor: '#ffffff',
                    border: `${1.5 * invZoom}px solid #2563eb`,
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    right: isHorizontal ? `${-capSize / 2}px` : undefined,
                    bottom: isHorizontal ? undefined : `${-capSize / 2}px`,
                    left: isHorizontal
                      ? undefined
                      : `${-(capSize - lineThickness) / 2}px`,
                    top: isHorizontal
                      ? `${-(capSize - lineThickness) / 2}px`
                      : undefined,
                    width: `${capSize}px`,
                    height: `${capSize}px`,
                    borderRadius: '9999px',
                    backgroundColor: '#ffffff',
                    border: `${1.5 * invZoom}px solid #2563eb`,
                  }}
                />
              </div>
            );
          })()}
        </>
      )}

      {/* Selected Node Ring & Resize Handles */}
      {selectedRect && selectedNode && (
        <div
          style={{
            position: 'absolute',
            left: `${selectedRect.left}px`,
            top: `${selectedRect.top}px`,
            width: `${selectedRect.width}px`,
            height: `${selectedRect.height}px`,
            ...(isDraggingOnThisArtboard
              ? {
                  outline: `${1.5 * invZoom}px dashed rgba(59, 130, 246, 0.55)`,
                  backgroundColor: 'rgba(59, 130, 246, 0.04)',
                }
              : {
                  boxShadow: isEditingSelected
                    ? `0 0 0 ${selectionStroke}px #6366f1`
                    : isComponentInstance
                      ? `0 0 0 ${selectionStroke}px ${isActiveArtboard ? '#a855f7' : 'rgba(168, 85, 247, 0.7)'}`
                      : isActiveArtboard
                        ? `0 0 0 ${selectionStroke}px #3b82f6`
                        : `0 0 0 ${selectionStroke}px rgba(59, 130, 246, 0.65)`,
                }),
          }}
        >
          {/* Floating Node Name Badge */}
          {!isDraggingOnThisArtboard && (
            <div
              style={{
                position: 'absolute',
                left: `${-selectionStroke}px`,
                top: placeTagInside ? `${4 * invZoom}px` : `${-3 * invZoom}px`,
                transform: placeTagInside
                  ? `translateX(${4 * invZoom}px) scale(${invZoom})`
                  : `translateY(-100%) scale(${invZoom})`,
                transformOrigin: placeTagInside ? 'top left' : 'bottom left',
              }}
            >
              <span
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white shadow-md whitespace-nowrap ${
                  isEditingSelected
                    ? 'bg-indigo-600'
                    : isComponentInstance
                      ? isActiveArtboard
                        ? 'bg-purple-600'
                        : 'bg-purple-600/80'
                      : isActiveArtboard
                        ? 'bg-blue-600'
                        : 'bg-blue-600/80'
                }`}
              >
                {isComponentInstance && (
                  <Component className="h-2.5 w-2.5 shrink-0" />
                )}
                {selectedNode.locked && (
                  <Lock className="h-2.5 w-2.5 shrink-0" />
                )}
                <span>{selectedNode.name}</span>
                {isEditingSelected ? (
                  <span className="rounded bg-indigo-500/70 px-1 py-0.5 text-[9px] font-medium uppercase tracking-wide text-indigo-50">
                    Editing
                  </span>
                ) : (
                  <span className="text-[10px] font-normal text-blue-100/85">
                    · {Math.round(selectedRect.width)}×
                    {Math.round(selectedRect.height)}
                  </span>
                )}
              </span>
            </div>
          )}

          {/* 8 Zoom-Adjusted Resize Handles */}
          {canResize &&
            ALL_HANDLES.map((handle) => {
              const visualStyle = getHandleVisualStyle(
                handle,
                invZoom,
                selectedRect,
                isComponentInstance ? '#9333ea' : '#2563eb',
              );
              return (
                <div
                  key={handle}
                  data-resize-handle={handle}
                  data-editor-control="true"
                  className="pointer-events-auto"
                  style={getHandleContainerStyle(handle, invZoom)}
                  onPointerDown={(event) => startResize(handle, event)}
                  onPointerMove={handleResizePointerMove}
                  onPointerUp={handleResizePointerUp}
                  onPointerCancel={handleResizePointerCancel}
                  onLostPointerCapture={handleResizeLostCapture}
                >
                  {visualStyle && <div style={visualStyle} />}
                </div>
              );
            })}

          {/* Floating Dimension Pill while resizing */}
          {isActiveArtboard && resizePreview && (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: placeDimensionPillAbove ? `${-10 * invZoom}px` : undefined,
                bottom: placeDimensionPillAbove
                  ? undefined
                  : `${-10 * invZoom}px`,
                transform: placeDimensionPillAbove
                  ? `translate(-50%, -100%) scale(${invZoom})`
                  : `translate(-50%, 100%) scale(${invZoom})`,
                transformOrigin: placeDimensionPillAbove
                  ? 'bottom center'
                  : 'top center',
              }}
            >
              <span className="inline-flex items-center rounded-md bg-blue-600 px-2 py-0.5 font-mono text-[11px] font-semibold leading-none text-white shadow-lg ring-1 ring-blue-400/50 whitespace-nowrap tabular-nums">
                {resizePreview.width} × {resizePreview.height}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
