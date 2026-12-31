import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Monitor, Smartphone, Tablet } from 'lucide-react';
import type { Breakpoint } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import {
  useEditorUIStore,
  type CanvasDropTarget,
} from '../../store/useEditorUIStore';
import { computeCanvasDropTarget } from '../../utils/canvasDropTarget';
import { buildPreviewStateCss } from '../../utils/motionStyles';
import { buildTokenCssVars } from '../../utils/tokenResolver';
import { NodeRenderer } from './NodeRenderer';
import { SelectionOverlay } from './SelectionOverlay';

const DRAG_THRESHOLD_PX = 5;

interface DragSession {
  nodeId: string;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  isDragging: boolean;
  lastDropTarget: CanvasDropTarget | null;
  cleanupListeners: () => void;
}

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
  const dragSessionRef = useRef<DragSession | null>(null);
  const tokens = useBuilderStore((s) => s.tokens);
  const nodes = useBuilderStore((s) => s.nodes);
  const components = useBuilderStore((s) => s.components);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);
  const zoom = useEditorUIStore((s) => s.zoom);
  const isPreviewMode = useEditorUIStore((s) => s.isPreviewMode);
  const setActiveBreakpoint = useEditorUIStore((s) => s.setActiveBreakpoint);
  const selectNode = useEditorUIStore((s) => s.selectNode);

  const previewStateCss = useMemo(
    () =>
      isPreviewMode
        ? buildPreviewStateCss(nodes, components, breakpoint, tokens)
        : '',
    [isPreviewMode, nodes, components, breakpoint, tokens],
  );

  const finishDrag = useCallback((commit: boolean) => {
    const session = dragSessionRef.current;
    if (!session) return;
    dragSessionRef.current = null;

    session.cleanupListeners();

    const artboardEl = artboardBodyRef.current;
    if (artboardEl && artboardEl.hasPointerCapture(session.pointerId)) {
      try {
        artboardEl.releasePointerCapture(session.pointerId);
      } catch {
        // Ignore if capture was already released
      }
    }

    if (session.isDragging) {
      document.body.style.cursor = '';
      useEditorUIStore.getState().setCanvasDrag(null);

      // Suppress the trailing click event after a drag so selection never resets
      const suppressClick = (clickEvent: MouseEvent) => {
        clickEvent.stopPropagation();
        clickEvent.preventDefault();
      };
      window.addEventListener('click', suppressClick, true);
      window.setTimeout(() => {
        window.removeEventListener('click', suppressClick, true);
      }, 0);

      if (
        commit &&
        session.lastDropTarget &&
        !session.lastDropTarget.isNoOp
      ) {
        useBuilderStore
          .getState()
          .moveNode(
            session.nodeId,
            session.lastDropTarget.targetParentId,
            session.lastDropTarget.targetIndex,
          );
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      finishDrag(false);
    };
  }, [finishDrag]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || isPreviewMode) return;
    if (dragSessionRef.current) return;

    const ui = useEditorUIStore.getState();
    if (ui.editingNodeId !== null) return;

    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (target.closest('[data-resize-handle], [data-editor-control]')) return;

    const artboardEl = artboardBodyRef.current;
    if (!artboardEl) return;

    const nodeEl = target.closest<HTMLElement>('[data-node-id]');
    if (!nodeEl || !artboardEl.contains(nodeEl)) return;
    if (nodeEl.getAttribute('data-artboard-bp') !== breakpoint) return;

    const nodeId = nodeEl.getAttribute('data-node-id');
    if (!nodeId || nodeId !== ui.selectedNodeId) return;

    const nodes = useBuilderStore.getState().nodes;
    const node = nodes[nodeId];
    if (!node || node.parentId === null || node.locked) return;

    const parent = nodes[node.parentId];
    if (!parent || parent.locked) return;

    const pointerId = event.pointerId;
    const startClientX = event.clientX;
    const startClientY = event.clientY;

    const onWindowPointerMove = (moveEvent: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || moveEvent.pointerId !== session.pointerId) return;

      if (!session.isDragging) {
        const dist = Math.hypot(
          moveEvent.clientX - session.startClientX,
          moveEvent.clientY - session.startClientY,
        );
        if (dist < DRAG_THRESHOLD_PX) return;

        session.isDragging = true;
        try {
          artboardEl.setPointerCapture(session.pointerId);
        } catch {
          // Pointer may no longer be capturable in synthetic events
        }
        const latestUI = useEditorUIStore.getState();
        latestUI.setActiveBreakpoint(breakpoint);
        latestUI.setHoveredNode(null);
        document.body.style.cursor = 'grabbing';
      }

      const dropTarget = computeCanvasDropTarget({
        artboardEl,
        breakpoint,
        draggedNodeId: session.nodeId,
        clientX: moveEvent.clientX,
        clientY: moveEvent.clientY,
        nodes: useBuilderStore.getState().nodes,
      });

      session.lastDropTarget = dropTarget;
      useEditorUIStore.getState().setCanvasDrag({
        draggedNodeId: session.nodeId,
        breakpoint,
        dropTarget,
      });
    };

    const onWindowPointerUp = (upEvent: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || upEvent.pointerId !== session.pointerId) return;
      finishDrag(true);
    };

    const onWindowPointerCancel = (cancelEvent: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || cancelEvent.pointerId !== session.pointerId) return;
      finishDrag(false);
    };

    const onWindowKeyDown = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === 'Escape') {
        keyEvent.preventDefault();
        keyEvent.stopPropagation();
        finishDrag(false);
      }
    };

    const cleanupListeners = () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerCancel);
      window.removeEventListener('keydown', onWindowKeyDown);
    };

    dragSessionRef.current = {
      nodeId,
      pointerId,
      startClientX,
      startClientY,
      isDragging: false,
      lastDropTarget: null,
      cleanupListeners,
    };

    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);
    window.addEventListener('keydown', onWindowKeyDown);
  };

  const handleLostPointerCapture = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const session = dragSessionRef.current;
    if (!session || event.pointerId !== session.pointerId) return;
    if (session.isDragging) {
      finishDrag(false);
    }
  };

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
        onPointerDown={handlePointerDown}
        onLostPointerCapture={handleLostPointerCapture}
        style={{
          ...artboardStyle,
          boxShadow: isActive
            ? `0 0 0 ${1.5 * invZoom}px rgba(99, 102, 241, 0.55), 0 30px 90px -20px rgba(0, 0, 0, 0.85)`
            : `0 0 0 ${1 * invZoom}px rgba(63, 63, 70, 0.7), 0 24px 70px -20px rgba(0, 0, 0, 0.75)`,
        }}
        className="relative bg-neutral-950 transition-shadow"
      >
        {isPreviewMode && previewStateCss && (
          <style data-jervese-states={breakpoint}>{previewStateCss}</style>
        )}
        <NodeRenderer nodeId={rootId} breakpoint={breakpoint} />
        <SelectionOverlay breakpoint={breakpoint} artboardRef={artboardBodyRef} />
      </div>
    </div>
  );
}
