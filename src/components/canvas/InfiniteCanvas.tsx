import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { BREAKPOINT_ORDER, type Breakpoint } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { clampZoom, useEditorUIStore } from '../../store/useEditorUIStore';
import { Artboard } from './Artboard';

const ARTBOARD_GAP = 88;
const FIT_PADDING_X = 96;
const FIT_PADDING_Y = 96;

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function InfiniteCanvas() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const activePageId = useBuilderStore((s) => s.activePageId);
  const pages = useBuilderStore((s) => s.pages);
  const breakpoints = useBuilderStore((s) => s.breakpoints);

  const zoom = useEditorUIStore((s) => s.zoom);
  const pan = useEditorUIStore((s) => s.pan);
  const viewMode = useEditorUIStore((s) => s.viewMode);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);
  const fitTrigger = useEditorUIStore((s) => s.fitTrigger);
  const isPreviewMode = useEditorUIStore((s) => s.isPreviewMode);
  const selectNode = useEditorUIStore((s) => s.selectNode);
  const setPan = useEditorUIStore((s) => s.setPan);
  const setViewport = useEditorUIStore((s) => s.setViewport);

  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false);

  const dragSessionRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
  }>({
    active: false,
    startClientX: 0,
    startClientY: 0,
    startPanX: 0,
    startPanY: 0,
    moved: false,
  });

  const activePage = pages[activePageId];
  const rootId = activePage?.rootId ?? null;

  const visibleBreakpoints: readonly Breakpoint[] =
    viewMode === 'all' ? BREAKPOINT_ORDER : [activeBreakpoint];

  const fitArtboardsToViewport = useCallback(() => {
    const viewportEl = viewportRef.current;
    if (!viewportEl) return;

    const rect = viewportEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const bps: readonly Breakpoint[] =
      useEditorUIStore.getState().viewMode === 'all'
        ? BREAKPOINT_ORDER
        : [useEditorUIStore.getState().activeBreakpoint];

    const currentBreakpoints = useBuilderStore.getState().breakpoints;
    const totalContentWidth =
      bps.reduce((acc, bp) => acc + currentBreakpoints[bp], 0) +
      Math.max(0, bps.length - 1) * ARTBOARD_GAP;

    const stageHeight = Math.max(stageRef.current?.offsetHeight ?? 980, 960);

    const availableW = Math.max(240, rect.width - FIT_PADDING_X);
    const availableH = Math.max(240, rect.height - FIT_PADDING_Y);

    const targetZoom = clampZoom(
      Math.min(availableW / totalContentWidth, availableH / stageHeight, 1),
    );

    const nextPanX = Math.round((rect.width - totalContentWidth * targetZoom) / 2);
    const nextPanY = Math.max(
      44,
      Math.round((rect.height - stageHeight * targetZoom) / 2),
    );

    setViewport(targetZoom, { x: nextPanX, y: nextPanY });
  }, [setViewport]);

  // Fit on initial mount, explicit Fit-to-Screen clicks, and viewMode changes
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      fitArtboardsToViewport();
    });
    return () => cancelAnimationFrame(raf);
  }, [fitArtboardsToViewport, fitTrigger, viewMode, isPreviewMode]);

  // Spacebar hold listener for Space + Left-Drag panning
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const ui = useEditorUIStore.getState();
      if (
        event.code === 'Space' &&
        !isEditableElement(event.target) &&
        ui.editingNodeId === null &&
        ui.canvasDrag === null
      ) {
        event.preventDefault();
        setIsSpaceHeld(true);
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        setIsSpaceHeld(false);
      }
    };
    const onWindowBlur = () => {
      setIsSpaceHeld(false);
      setIsPanning(false);
      dragSessionRef.current.active = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, []);

  // Non-passive wheel listener for cursor-anchored Ctrl/Cmd+Wheel / Pinch zoom & 2-finger trackpad pan
  useEffect(() => {
    const viewportEl = viewportRef.current;
    if (!viewportEl) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();

      const state = useEditorUIStore.getState();

      // Pinch-to-zoom (emits ctrlKey: true) or Ctrl / Cmd + Wheel -> cursor-anchored zoom
      if (event.ctrlKey || event.metaKey) {
        const rect = viewportEl.getBoundingClientRect();
        const pointerX = event.clientX - rect.left;
        const pointerY = event.clientY - rect.top;

        // World coordinates pinned under the cursor prior to zoom
        const worldX = (pointerX - state.pan.x) / state.zoom;
        const worldY = (pointerY - state.pan.y) / state.zoom;

        const deltaMultiplier = event.deltaMode === 1 ? 18 : 1;
        const zoomFactor = Math.exp(-event.deltaY * deltaMultiplier * 0.0045);
        const nextZoom = clampZoom(state.zoom * zoomFactor);

        const nextPan = {
          x: pointerX - worldX * nextZoom,
          y: pointerY - worldY * nextZoom,
        };

        state.setViewport(nextZoom, nextPan);
        return;
      }

      // Two-finger trackpad scroll / regular mouse wheel -> smooth pan
      const stepMultiplier = event.deltaMode === 1 ? 18 : 1;
      state.setPan({
        x: state.pan.x - event.deltaX * stepMultiplier,
        y: state.pan.y - event.deltaY * stepMultiplier,
      });
    };

    viewportEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      viewportEl.removeEventListener('wheel', handleWheel);
    };
  }, []);

  // Window-level pointer move/up during active drag panning
  useEffect(() => {
    if (!isPanning) return;

    const handleMouseMove = (event: MouseEvent) => {
      const session = dragSessionRef.current;
      if (!session.active) return;

      const dx = event.clientX - session.startClientX;
      const dy = event.clientY - session.startClientY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        session.moved = true;
      }

      setPan({
        x: session.startPanX + dx,
        y: session.startPanY + dy,
      });
    };

    const handleMouseUp = () => {
      dragSessionRef.current.active = false;
      setIsPanning(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isPanning, setPan]);

  const handleMouseDownCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    const isMiddleButton = event.button === 1;
    const isSpaceLeftDrag = isSpaceHeld && event.button === 0;

    if (isMiddleButton || isSpaceLeftDrag) {
      event.preventDefault();
      event.stopPropagation();
      const currentPan = useEditorUIStore.getState().pan;
      dragSessionRef.current = {
        active: true,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startPanX: currentPan.x,
        startPanY: currentPan.y,
        moved: false,
      };
      setIsPanning(true);
    }
  };

  const handleBackgroundClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (dragSessionRef.current.moved) {
      dragSessionRef.current.moved = false;
      return;
    }
    if (isSpaceHeld) return;

    // Clear selection when clicking empty canvas or stage gap outside any artboard node
    const target = event.target as HTMLElement;
    if (
      !target.closest('[data-node-id]') &&
      !target.closest('[data-editor-control]')
    ) {
      selectNode(null);
    }
  };

  const cursorClass = isPanning
    ? 'cursor-grabbing'
    : isSpaceHeld
      ? 'cursor-grab'
      : 'cursor-default';

  return (
    <div
      ref={viewportRef}
      onMouseDownCapture={handleMouseDownCapture}
      onClick={handleBackgroundClick}
      className={`canvas-dot-grid relative flex-1 h-full overflow-hidden select-none ${cursorClass}`}
      style={{
        backgroundPosition: `${pan.x}px ${pan.y}px`,
      }}
    >
      {/* Transformed Infinite Stage */}
      <div
        ref={stageRef}
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transformOrigin: '0 0',
          gap: `${ARTBOARD_GAP}px`,
          pointerEvents: isSpaceHeld || isPanning ? 'none' : 'auto',
        }}
        className="inline-flex items-start will-change-transform"
      >
        {rootId &&
          visibleBreakpoints.map((bp) => (
            <Artboard
              key={bp}
              breakpoint={bp}
              width={breakpoints[bp]}
              rootId={rootId}
            />
          ))}
      </div>

      {/* Subtle Canvas HUD Hint (bottom-left) */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-lg border border-neutral-800/80 bg-neutral-900/85 px-2.5 py-1 text-[11px] text-neutral-400 backdrop-blur-sm">
        <span>Space + Drag to pan</span>
        <span className="text-neutral-700">·</span>
        <span>⌘/Ctrl + Scroll to zoom</span>
      </div>
    </div>
  );
}
