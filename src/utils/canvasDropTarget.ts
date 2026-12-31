import {
  CONTAINER_NODE_TYPES,
  type Breakpoint,
  type BuilderNode,
} from '../types/builder';
import type {
  CanvasBoxRect,
  CanvasDropIndicator,
  CanvasDropTarget,
} from '../store/useEditorUIStore';
import { resolveBreakpointStyles } from './resolveStyles';
import { isDescendant } from './treeOps';

interface MeasuredChild {
  id: string;
  remainingIndex: number;
  domRect: DOMRect;
  box: CanvasBoxRect;
}

function escapeNodeId(nodeId: string): string {
  return typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
    ? CSS.escape(nodeId)
    : nodeId;
}

function queryNodeElement(
  artboardEl: HTMLDivElement,
  breakpoint: Breakpoint,
  nodeId: string,
): HTMLElement | null {
  const escapedId = escapeNodeId(nodeId);
  return artboardEl.querySelector<HTMLElement>(
    `[data-artboard-bp="${breakpoint}"][data-node-id="${escapedId}"]`,
  );
}

/**
 * Measures an element's unscaled bounding box relative to its artboard container.
 */
export function measureElementInArtboard(
  artboardEl: HTMLDivElement,
  targetEl: HTMLElement,
): CanvasBoxRect | null {
  const artboardRect = artboardEl.getBoundingClientRect();
  const targetRect = targetEl.getBoundingClientRect();
  if (
    artboardRect.width <= 0 ||
    (targetRect.width <= 0 && targetRect.height <= 0)
  ) {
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
 * Measures a node's unscaled bounding box inside an artboard via `data-node-id` & `data-artboard-bp`.
 */
export function measureNodeInArtboard(
  artboardEl: HTMLDivElement,
  breakpoint: Breakpoint,
  nodeId: string | null,
): CanvasBoxRect | null {
  if (!nodeId) return null;
  const targetEl = queryNodeElement(artboardEl, breakpoint, nodeId);
  if (!targetEl) return null;
  return measureElementInArtboard(artboardEl, targetEl);
}

function isValidDropContainer(
  nodes: Record<string, BuilderNode>,
  draggedNodeId: string,
  candidateId: string,
): candidateId is string {
  const node = nodes[candidateId];
  if (!node || node.hidden || node.locked) return false;
  if (!CONTAINER_NODE_TYPES.has(node.type)) return false;
  if (isDescendant(nodes, draggedNodeId, node.id)) return false;
  return true;
}

function getContainerAxis(
  node: BuilderNode,
  breakpoint: Breakpoint,
): { isGrid: boolean; isRowFlex: boolean; isReverse: boolean } {
  const styles = resolveBreakpointStyles(node, breakpoint);
  const isGrid = styles.display === 'grid';
  const isFlex = styles.display === 'flex' || styles.display === 'inline-flex';
  const isRowFlex =
    isFlex &&
    (styles.flexDirection === 'row' || styles.flexDirection === 'row-reverse');
  const isReverse =
    isFlex &&
    (styles.flexDirection === 'row-reverse' ||
      styles.flexDirection === 'column-reverse');
  return { isGrid, isRowFlex, isReverse };
}

function groupIntoVisualRows(children: MeasuredChild[]): MeasuredChild[][] {
  if (children.length === 0) return [];
  const rows: MeasuredChild[][] = [];

  for (const child of children) {
    const midY = child.box.top + child.box.height / 2;
    let matchedRow: MeasuredChild[] | undefined;

    for (const row of rows) {
      const sample = row[0];
      if (!sample) continue;
      const rowTop = Math.min(...row.map((c) => c.box.top));
      const rowBottom = Math.max(...row.map((c) => c.box.top + c.box.height));
      const sampleMidY = sample.box.top + sample.box.height / 2;
      const overlapsVertically =
        (midY >= rowTop && midY <= rowBottom) ||
        (sampleMidY >= child.box.top &&
          sampleMidY <= child.box.top + child.box.height);
      if (overlapsVertically) {
        matchedRow = row;
        break;
      }
    }

    if (matchedRow) {
      matchedRow.push(child);
    } else {
      rows.push([child]);
    }
  }

  return rows;
}

function hasHorizontalRowOverlap(children: MeasuredChild[]): boolean {
  if (children.length < 2) return false;
  for (let i = 0; i < children.length; i += 1) {
    const a = children[i];
    if (!a) continue;
    const aMidY = a.box.top + a.box.height / 2;
    for (let j = i + 1; j < children.length; j += 1) {
      const b = children[j];
      if (!b) continue;
      const bTop = b.box.top;
      const bBottom = b.box.top + b.box.height;
      if (aMidY >= bTop && aMidY <= bBottom) {
        return true;
      }
    }
  }
  return false;
}

function pickClosestRow(
  rows: MeasuredChild[][],
  pointerY: number,
): MeasuredChild[] {
  let bestRow: MeasuredChild[] = rows[0] ?? [];
  let bestDist = Infinity;

  for (const row of rows) {
    if (row.length === 0) continue;
    const top = Math.min(...row.map((c) => c.domRect.top));
    const bottom = Math.max(...row.map((c) => c.domRect.bottom));
    let dist = 0;
    if (pointerY < top) {
      dist = top - pointerY;
    } else if (pointerY > bottom) {
      dist = pointerY - bottom;
    }
    if (dist < bestDist) {
      bestDist = dist;
      bestRow = row;
    }
  }

  return bestRow;
}

function buildEmptyContainerIndicator(
  containerRect: CanvasBoxRect,
  horizontal: boolean,
): CanvasDropIndicator {
  if (horizontal) {
    const inset = Math.min(16, containerRect.height * 0.25);
    const length = Math.max(24, containerRect.height - inset * 2);
    return {
      orientation: 'vertical',
      x: containerRect.left + containerRect.width / 2,
      y: containerRect.top + (containerRect.height - length) / 2,
      length,
    };
  }
  const inset = Math.min(16, containerRect.width * 0.25);
  const length = Math.max(24, containerRect.width - inset * 2);
  return {
    orientation: 'horizontal',
    x: containerRect.left + (containerRect.width - length) / 2,
    y: containerRect.top + containerRect.height / 2,
    length,
  };
}

function buildIndicatorBetween(
  orientation: 'horizontal' | 'vertical',
  prevBox: CanvasBoxRect | null,
  nextBox: CanvasBoxRect | null,
  containerRect: CanvasBoxRect,
  leadingEdgeForSingle: boolean,
): CanvasDropIndicator {
  if (orientation === 'horizontal') {
    if (prevBox && nextBox) {
      const prevEnd = prevBox.top + prevBox.height;
      const y = (prevEnd + nextBox.top) / 2;
      const left = Math.min(prevBox.left, nextBox.left);
      const right = Math.max(
        prevBox.left + prevBox.width,
        nextBox.left + nextBox.width,
      );
      const length = Math.max(24, right - left);
      return { orientation: 'horizontal', x: left, y, length };
    }
    if (nextBox) {
      const length = Math.max(24, nextBox.width);
      return {
        orientation: 'horizontal',
        x: nextBox.left,
        y: leadingEdgeForSingle ? nextBox.top : nextBox.top + nextBox.height,
        length,
      };
    }
    if (prevBox) {
      const length = Math.max(24, prevBox.width);
      return {
        orientation: 'horizontal',
        x: prevBox.left,
        y: leadingEdgeForSingle ? prevBox.top : prevBox.top + prevBox.height,
        length,
      };
    }
    return buildEmptyContainerIndicator(containerRect, false);
  }

  // Vertical line (for horizontal rows / multi-column grids)
  if (prevBox && nextBox) {
    const prevEnd = prevBox.left + prevBox.width;
    const x = (prevEnd + nextBox.left) / 2;
    const top = Math.min(prevBox.top, nextBox.top);
    const bottom = Math.max(
      prevBox.top + prevBox.height,
      nextBox.top + nextBox.height,
    );
    const length = Math.max(24, bottom - top);
    return { orientation: 'vertical', x, y: top, length };
  }
  if (nextBox) {
    const length = Math.max(24, nextBox.height);
    return {
      orientation: 'vertical',
      x: leadingEdgeForSingle ? nextBox.left : nextBox.left + nextBox.width,
      y: nextBox.top,
      length,
    };
  }
  if (prevBox) {
    const length = Math.max(24, prevBox.height);
    return {
      orientation: 'vertical',
      x: leadingEdgeForSingle ? prevBox.left : prevBox.left + prevBox.width,
      y: prevBox.top,
      length,
    };
  }
  return buildEmptyContainerIndicator(containerRect, true);
}

/**
 * Hit-tests auto-layout containers and siblings inside an artboard during a canvas drag-to-reorder.
 * Strictly relies on `data-node-id` & `data-artboard-bp` DOM attributes and prevents cycle drops.
 */
export function computeCanvasDropTarget(params: {
  artboardEl: HTMLDivElement;
  breakpoint: Breakpoint;
  draggedNodeId: string;
  clientX: number;
  clientY: number;
  nodes: Record<string, BuilderNode>;
}): CanvasDropTarget | null {
  const { artboardEl, breakpoint, draggedNodeId, clientX, clientY, nodes } =
    params;

  let targetContainerEl: HTMLElement | null = null;
  let targetContainerNode: BuilderNode | null = null;

  const elementsAtPoint = document.elementsFromPoint(clientX, clientY);
  for (const el of elementsAtPoint) {
    if (!(el instanceof HTMLElement)) continue;
    if (!artboardEl.contains(el)) continue;
    if (el.getAttribute('data-artboard-bp') !== breakpoint) continue;
    const candidateId = el.getAttribute('data-node-id');
    if (!candidateId) continue;

    if (isValidDropContainer(nodes, draggedNodeId, candidateId)) {
      const candidateNode = nodes[candidateId];
      if (candidateNode) {
        targetContainerEl = el;
        targetContainerNode = candidateNode;
        break;
      }
    }
  }

  // Fallback to the artboard's root container when the pointer drifts past an edge
  if (!targetContainerEl || !targetContainerNode) {
    const rootEl = artboardEl.querySelector<HTMLElement>(
      `[data-artboard-bp="${breakpoint}"][data-node-id]`,
    );
    const rootId = rootEl?.getAttribute('data-node-id');
    if (rootEl && rootId && isValidDropContainer(nodes, draggedNodeId, rootId)) {
      const rootNode = nodes[rootId];
      if (rootNode) {
        targetContainerEl = rootEl;
        targetContainerNode = rootNode;
      }
    }
  }

  if (!targetContainerEl || !targetContainerNode) {
    return null;
  }

  // Outer-edge escape for tightly stacked nested containers so users can drop between zero-gap sections
  if (
    targetContainerNode.parentId !== null &&
    isValidDropContainer(nodes, draggedNodeId, targetContainerNode.parentId)
  ) {
    const parentNode = nodes[targetContainerNode.parentId];
    if (parentNode) {
      const parentAxis = getContainerAxis(parentNode, breakpoint);
      const containerDomRect = targetContainerEl.getBoundingClientRect();
      const parentIsHorizontal = parentAxis.isRowFlex;
      const axisSize = parentIsHorizontal
        ? containerDomRect.width
        : containerDomRect.height;
      const edgeThreshold = Math.min(8, axisSize * 0.15);
      const nearStart = parentIsHorizontal
        ? clientX - containerDomRect.left <= edgeThreshold
        : clientY - containerDomRect.top <= edgeThreshold;
      const nearEnd = parentIsHorizontal
        ? containerDomRect.right - clientX <= edgeThreshold
        : containerDomRect.bottom - clientY <= edgeThreshold;

      if (edgeThreshold > 0 && (nearStart || nearEnd)) {
        const parentEl = queryNodeElement(artboardEl, breakpoint, parentNode.id);
        if (parentEl) {
          targetContainerEl = parentEl;
          targetContainerNode = parentNode;
        }
      }
    }
  }

  const containerRect = measureElementInArtboard(artboardEl, targetContainerEl);
  if (!containerRect) {
    return null;
  }

  const remainingChildren = targetContainerNode.childrenIds.filter(
    (id) => id !== draggedNodeId,
  );

  const visibleChildren: MeasuredChild[] = [];
  for (let i = 0; i < remainingChildren.length; i += 1) {
    const childId = remainingChildren[i];
    if (!childId) continue;
    const childNode = nodes[childId];
    if (!childNode || childNode.hidden) continue;
    const childEl = queryNodeElement(artboardEl, breakpoint, childId);
    if (!childEl) continue;
    const box = measureElementInArtboard(artboardEl, childEl);
    if (!box) continue;
    visibleChildren.push({
      id: childId,
      remainingIndex: i,
      domRect: childEl.getBoundingClientRect(),
      box,
    });
  }

  const { isGrid, isRowFlex, isReverse } = getContainerAxis(
    targetContainerNode,
    breakpoint,
  );
  const useHorizontalAxis = isRowFlex || (isGrid && hasHorizontalRowOverlap(visibleChildren));

  let targetIndex = remainingChildren.length;
  let indicator: CanvasDropIndicator | null = null;

  if (visibleChildren.length === 0) {
    targetIndex = remainingChildren.length;
    indicator = buildEmptyContainerIndicator(containerRect, useHorizontalAxis);
  } else if (useHorizontalAxis) {
    const rows = groupIntoVisualRows(visibleChildren);
    const activeRow = pickClosestRow(rows, clientY);
    const sortedRow = [...activeRow].sort((a, b) => a.domRect.left - b.domRect.left);

    let insertSlot = sortedRow.length;
    for (let i = 0; i < sortedRow.length; i += 1) {
      const sibling = sortedRow[i];
      if (!sibling) continue;
      const midX = sibling.domRect.left + sibling.domRect.width / 2;
      if (clientX < midX) {
        insertSlot = i;
        break;
      }
    }

    const visualLeft = insertSlot > 0 ? sortedRow[insertSlot - 1] ?? null : null;
    const visualRight =
      insertSlot < sortedRow.length ? sortedRow[insertSlot] ?? null : null;

    if (isReverse) {
      // Visual left-to-right runs opposite DOM order in row-reverse
      if (visualLeft) {
        targetIndex = visualLeft.remainingIndex;
      } else if (visualRight) {
        targetIndex = visualRight.remainingIndex + 1;
      }
    } else {
      if (visualRight) {
        targetIndex = visualRight.remainingIndex;
      } else if (visualLeft) {
        targetIndex = visualLeft.remainingIndex + 1;
      }
    }

    indicator = buildIndicatorBetween(
      'vertical',
      visualLeft?.box ?? null,
      visualRight?.box ?? null,
      containerRect,
      insertSlot === 0,
    );
  } else {
    const sortedCol = [...visibleChildren].sort(
      (a, b) => a.domRect.top - b.domRect.top,
    );

    let insertSlot = sortedCol.length;
    for (let i = 0; i < sortedCol.length; i += 1) {
      const sibling = sortedCol[i];
      if (!sibling) continue;
      const midY = sibling.domRect.top + sibling.domRect.height / 2;
      if (clientY < midY) {
        insertSlot = i;
        break;
      }
    }

    const visualAbove = insertSlot > 0 ? sortedCol[insertSlot - 1] ?? null : null;
    const visualBelow =
      insertSlot < sortedCol.length ? sortedCol[insertSlot] ?? null : null;

    if (isReverse) {
      if (visualAbove) {
        targetIndex = visualAbove.remainingIndex;
      } else if (visualBelow) {
        targetIndex = visualBelow.remainingIndex + 1;
      }
    } else {
      if (visualBelow) {
        targetIndex = visualBelow.remainingIndex;
      } else if (visualAbove) {
        targetIndex = visualAbove.remainingIndex + 1;
      }
    }

    indicator = buildIndicatorBetween(
      'horizontal',
      visualAbove?.box ?? null,
      visualBelow?.box ?? null,
      containerRect,
      insertSlot === 0,
    );
  }

  const draggedNode = nodes[draggedNodeId];
  const currentIndex =
    draggedNode?.parentId === targetContainerNode.id
      ? targetContainerNode.childrenIds.indexOf(draggedNodeId)
      : -1;
  const isNoOp =
    draggedNode?.parentId === targetContainerNode.id &&
    targetIndex === currentIndex;

  return {
    targetParentId: targetContainerNode.id,
    targetIndex,
    containerRect,
    indicator: isNoOp ? null : indicator,
    isNoOp,
  };
}
