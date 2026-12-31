import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
  type RefObject,
} from 'react';
import { Lock } from 'lucide-react';
import type { Breakpoint } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';

interface BoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SelectionOverlayProps {
  breakpoint: Breakpoint;
  artboardRef: RefObject<HTMLDivElement | null>;
}

function measureNodeInArtboard(
  artboardEl: HTMLDivElement,
  breakpoint: Breakpoint,
  nodeId: string | null,
): BoxRect | null {
  if (!nodeId) return null;

  const escapedId =
    typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
      ? CSS.escape(nodeId)
      : nodeId;

  const targetEl = artboardEl.querySelector<HTMLElement>(
    `[data-artboard-bp="${breakpoint}"][data-node-id="${escapedId}"]`,
  );
  if (!targetEl) return null;

  const artboardRect = artboardEl.getBoundingClientRect();
  const targetRect = targetEl.getBoundingClientRect();
  if (artboardRect.width <= 0 || (targetRect.width <= 0 && targetRect.height <= 0)) {
    return null;
  }

  const unscaledWidth = artboardEl.offsetWidth || artboardRect.width;
  const scale = artboardRect.width / unscaledWidth;

  return {
    left: (targetRect.left - artboardRect.left) / scale,
    top: (targetRect.top - artboardRect.top) / scale,
    width: targetRect.width / scale,
    height: targetRect.height / scale,
  };
}

/**
 * Isolated editor chrome overlay (ARCHITECTURE.md Invariant #4):
 * Draws hover outlines and selection rings + floating node badges using
 * `data-node-id` & `data-artboard-bp` measurements without polluting AST DOM nodes.
 */
export function SelectionOverlay({
  breakpoint,
  artboardRef,
}: SelectionOverlayProps) {
  const selectedNodeId = useEditorUIStore((s) => s.selectedNodeId);
  const hoveredNodeId = useEditorUIStore((s) => s.hoveredNodeId);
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

  const [selectedRect, setSelectedRect] = useState<BoxRect | null>(null);
  const [hoveredRect, setHoveredRect] = useState<BoxRect | null>(null);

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

  if (isPreviewMode) {
    return null;
  }

  const invZoom = 1 / Math.max(zoom, 0.15);
  const isActiveArtboard = activeBreakpoint === breakpoint;
  const selectionStroke = (isActiveArtboard ? 2 : 1.5) * invZoom;
  const hoverStroke = 1.25 * invZoom;

  // Place the floating selection pill inside top-left if the node sits at the very top of the artboard
  const placeTagInside = selectedRect !== null && selectedRect.top < 26 * invZoom;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible"
      style={{ zIndex: 40 }}
    >
      {hoveredRect && hoveredNode && (
        <div
          style={{
            position: 'absolute',
            left: `${hoveredRect.left}px`,
            top: `${hoveredRect.top}px`,
            width: `${hoveredRect.width}px`,
            height: `${hoveredRect.height}px`,
            boxShadow: `inset 0 0 0 ${hoverStroke}px rgba(96, 165, 250, 0.85)`,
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
            <span className="inline-flex items-center rounded bg-blue-500/85 px-1.5 py-0.5 text-[10px] font-medium leading-none text-white shadow-sm whitespace-nowrap">
              {hoveredNode.name}
            </span>
          </div>
        </div>
      )}

      {selectedRect && selectedNode && (
        <div
          style={{
            position: 'absolute',
            left: `${selectedRect.left}px`,
            top: `${selectedRect.top}px`,
            width: `${selectedRect.width}px`,
            height: `${selectedRect.height}px`,
            boxShadow: isActiveArtboard
              ? `0 0 0 ${selectionStroke}px #3b82f6`
              : `0 0 0 ${selectionStroke}px rgba(59, 130, 246, 0.65)`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: `${-selectionStroke}px`,
              top: placeTagInside
                ? `${4 * invZoom}px`
                : `${-3 * invZoom}px`,
              transform: placeTagInside
                ? `translateX(${4 * invZoom}px) scale(${invZoom})`
                : `translateY(-100%) scale(${invZoom})`,
              transformOrigin: placeTagInside ? 'top left' : 'bottom left',
            }}
          >
            <span
              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white shadow-md whitespace-nowrap ${
                isActiveArtboard ? 'bg-blue-600' : 'bg-blue-600/80'
              }`}
            >
              {selectedNode.locked && <Lock className="h-2.5 w-2.5 shrink-0" />}
              <span>{selectedNode.name}</span>
              <span className="text-[10px] font-normal text-blue-100/85">
                · {Math.round(selectedRect.width)}×{Math.round(selectedRect.height)}
              </span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
