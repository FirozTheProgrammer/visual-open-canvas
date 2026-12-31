import { useEffect, useState, type DragEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Box,
  ChevronDown,
  ChevronRight,
  CodeXml,
  Columns2,
  Component,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  Lock,
  MousePointerClick,
  Rows2,
  Sparkles,
  Type,
  Unlock,
} from 'lucide-react';
import { CONTAINER_NODE_TYPES, type BuilderNode } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { getAncestors, isDescendant } from '../../utils/treeOps';

type DropPosition = 'before' | 'inside' | 'after';

interface DragDropIndicator {
  targetNodeId: string;
  position: DropPosition;
}

function NodeTypeIcon({ node }: { node: BuilderNode }) {
  const desktopDisplay = node.styles.desktop.display;
  const desktopDirection = node.styles.desktop.flexDirection;

  switch (node.type) {
    case 'frame':
      return desktopDisplay === 'grid' ? (
        <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-sky-400" />
      ) : (
        <Box className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
      );
    case 'stack':
      return desktopDirection === 'row' || desktopDirection === 'row-reverse' ? (
        <Columns2 className="h-3.5 w-3.5 shrink-0 text-violet-400" />
      ) : (
        <Rows2 className="h-3.5 w-3.5 shrink-0 text-violet-400" />
      );
    case 'text':
      return <Type className="h-3.5 w-3.5 shrink-0 text-emerald-400" />;
    case 'image':
      return <ImageIcon className="h-3.5 w-3.5 shrink-0 text-amber-400" />;
    case 'button':
      return <MousePointerClick className="h-3.5 w-3.5 shrink-0 text-pink-400" />;
    case 'link':
      return <Link2 className="h-3.5 w-3.5 shrink-0 text-cyan-400" />;
    case 'icon':
      return <Sparkles className="h-3.5 w-3.5 shrink-0 text-yellow-400" />;
    case 'embed':
      return <CodeXml className="h-3.5 w-3.5 shrink-0 text-orange-400" />;
    case 'componentInstance':
      return <Component className="h-3.5 w-3.5 shrink-0 text-purple-400" />;
  }
}

export function LayersTree() {
  const activePageId = useBuilderStore((s) => s.activePageId);
  const pages = useBuilderStore((s) => s.pages);
  const nodes = useBuilderStore((s) => s.nodes);
  const toggleVisibility = useBuilderStore((s) => s.toggleVisibility);
  const toggleLock = useBuilderStore((s) => s.toggleLock);
  const moveNode = useBuilderStore((s) => s.moveNode);

  const selectedNodeId = useEditorUIStore((s) => s.selectedNodeId);
  const hoveredNodeId = useEditorUIStore((s) => s.hoveredNodeId);
  const selectNode = useEditorUIStore((s) => s.selectNode);
  const setHoveredNode = useEditorUIStore((s) => s.setHoveredNode);

  const rootId = pages[activePageId]?.rootId ?? null;

  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const [dropIndicator, setDropIndicator] = useState<DragDropIndicator | null>(
    null,
  );

  // Auto-expand ancestor containers whenever selection changes
  useEffect(() => {
    if (!selectedNodeId) return;
    const ancestors = getAncestors(
      useBuilderStore.getState().nodes,
      selectedNodeId,
    );
    if (ancestors.length === 0) return;

    setCollapsedIds((prev) => {
      let changed = false;
      const next = new Set(prev);
      for (const ancestorId of ancestors) {
        if (next.has(ancestorId)) {
          next.delete(ancestorId);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [selectedNodeId]);

  if (!rootId || !nodes[rootId]) {
    return (
      <div className="p-4 text-xs text-neutral-500">No active page root.</div>
    );
  }

  const toggleCollapse = (nodeId: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  };

  const handleDragOverRow = (
    event: DragEvent<HTMLDivElement>,
    targetNode: BuilderNode,
  ) => {
    if (!draggedNodeId || draggedNodeId === targetNode.id) return;
    const dragged = nodes[draggedNodeId];
    if (!dragged || dragged.parentId === null || dragged.locked) return;
    if (isDescendant(nodes, draggedNodeId, targetNode.id)) return;

    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';

    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientY - rect.top) / Math.max(1, rect.height);
    const canAcceptChildren =
      CONTAINER_NODE_TYPES.has(targetNode.type) && !targetNode.locked;

    let position: DropPosition;
    if (targetNode.parentId === null) {
      position = 'inside';
    } else if (canAcceptChildren && ratio > 0.28 && ratio < 0.72) {
      position = 'inside';
    } else {
      position = ratio < 0.5 ? 'before' : 'after';
    }

    setDropIndicator({ targetNodeId: targetNode.id, position });
  };

  const handleDropOnRow = (
    event: DragEvent<HTMLDivElement>,
    targetNode: BuilderNode,
  ) => {
    event.preventDefault();
    const sourceId = draggedNodeId;
    const indicator = dropIndicator;
    setDraggedNodeId(null);
    setDropIndicator(null);

    if (!sourceId || !indicator || sourceId === targetNode.id) return;
    const sourceNode = nodes[sourceId];
    if (!sourceNode || sourceNode.parentId === null || sourceNode.locked) return;

    if (indicator.position === 'inside') {
      if (!CONTAINER_NODE_TYPES.has(targetNode.type) || targetNode.locked) {
        return;
      }
      moveNode(sourceId, targetNode.id, targetNode.childrenIds.length);
      setCollapsedIds((prev) => {
        if (!prev.has(targetNode.id)) return prev;
        const next = new Set(prev);
        next.delete(targetNode.id);
        return next;
      });
      return;
    }

    const parentId = targetNode.parentId;
    if (!parentId) return;
    const parent = nodes[parentId];
    if (!parent || parent.locked) return;

    const targetSiblingIndex = parent.childrenIds.indexOf(targetNode.id);
    if (targetSiblingIndex === -1) return;

    const rawBeforeIndex =
      indicator.position === 'before'
        ? targetSiblingIndex
        : targetSiblingIndex + 1;

    let finalIndex = rawBeforeIndex;
    if (sourceNode.parentId === parentId) {
      const currentSourceIndex = parent.childrenIds.indexOf(sourceId);
      if (currentSourceIndex !== -1 && currentSourceIndex < rawBeforeIndex) {
        finalIndex = rawBeforeIndex - 1;
      }
    }

    moveNode(sourceId, parentId, finalIndex);
  };

  const renderTreeNode = (nodeId: string, depth: number) => {
    const node = nodes[nodeId];
    if (!node) return null;

    const isRoot = node.parentId === null;
    const hasChildren = node.childrenIds.length > 0;
    const isCollapsed = collapsedIds.has(node.id);
    const isSelected = selectedNodeId === node.id;
    const isHovered = hoveredNodeId === node.id && !isSelected;

    const parent = node.parentId ? nodes[node.parentId] : undefined;
    const siblingIndex = parent ? parent.childrenIds.indexOf(node.id) : -1;
    const siblingCount = parent ? parent.childrenIds.length : 0;
    const canMoveUp =
      !isRoot && !node.locked && Boolean(parent && !parent.locked) && siblingIndex > 0;
    const canMoveDown =
      !isRoot &&
      !node.locked &&
      Boolean(parent && !parent.locked) &&
      siblingIndex !== -1 &&
      siblingIndex < siblingCount - 1;

    const activeDrop =
      dropIndicator?.targetNodeId === node.id ? dropIndicator.position : null;

    return (
      <div key={node.id} className="select-none">
        <div
          draggable={!isRoot && !node.locked}
          onDragStart={(event) => {
            if (isRoot || node.locked) {
              event.preventDefault();
              return;
            }
            setDraggedNodeId(node.id);
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', node.id);
          }}
          onDragOver={(event) => handleDragOverRow(event, node)}
          onDrop={(event) => handleDropOnRow(event, node)}
          onDragEnd={() => {
            setDraggedNodeId(null);
            setDropIndicator(null);
          }}
          onClick={() => selectNode(node.id)}
          onMouseEnter={() => setHoveredNode(node.id)}
          onMouseLeave={() => {
            if (useEditorUIStore.getState().hoveredNodeId === node.id) {
              setHoveredNode(null);
            }
          }}
          style={{ paddingLeft: `${8 + depth * 14}px` }}
          className={`group relative flex h-7 items-center gap-1.5 pr-1.5 text-xs transition-colors cursor-pointer ${
            isSelected
              ? 'bg-indigo-500/20 text-indigo-100'
              : isHovered
                ? 'bg-neutral-800/80 text-neutral-100'
                : 'text-neutral-300 hover:bg-neutral-900'
          } ${node.hidden ? 'opacity-50' : ''} ${
            activeDrop === 'inside'
              ? 'ring-1 ring-inset ring-blue-500 bg-blue-500/15'
              : ''
          }`}
        >
          {activeDrop === 'before' && (
            <div className="pointer-events-none absolute inset-x-2 top-0 h-0.5 bg-blue-500" />
          )}
          {activeDrop === 'after' && (
            <div className="pointer-events-none absolute inset-x-2 bottom-0 h-0.5 bg-blue-500" />
          )}

          {/* Collapse Toggle */}
          {hasChildren ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                toggleCollapse(node.id);
              }}
              aria-label={isCollapsed ? 'Expand layer' : 'Collapse layer'}
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-neutral-500 hover:bg-neutral-800 hover:text-neutral-200 cursor-pointer"
            >
              {isCollapsed ? (
                <ChevronRight className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
          ) : (
            <span className="h-4 w-4 shrink-0" />
          )}

          <NodeTypeIcon node={node} />

          <span
            className={`flex-1 truncate font-medium leading-none ${
              node.type === 'componentInstance' ? 'text-purple-200' : ''
            }`}
          >
            {node.name}
          </span>

          {/* Quick Sibling Reorder + Lock + Visibility Controls */}
          <div
            className={`flex items-center gap-0.5 ${
              isSelected || node.locked || node.hidden
                ? 'opacity-100'
                : 'opacity-0 group-hover:opacity-100'
            } transition-opacity`}
          >
            {!isRoot && parent && (
              <>
                <button
                  type="button"
                  disabled={!canMoveUp}
                  onClick={(event) => {
                    event.stopPropagation();
                    moveNode(node.id, parent.id, siblingIndex - 1);
                  }}
                  title="Move up"
                  aria-label="Move layer up"
                  className="hidden group-hover:flex h-5 w-5 items-center justify-center rounded text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100 disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={!canMoveDown}
                  onClick={(event) => {
                    event.stopPropagation();
                    moveNode(node.id, parent.id, siblingIndex + 1);
                  }}
                  title="Move down"
                  aria-label="Move layer down"
                  className="hidden group-hover:flex h-5 w-5 items-center justify-center rounded text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100 disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                toggleLock(node.id);
              }}
              title={node.locked ? 'Unlock layer' : 'Lock layer'}
              aria-label={node.locked ? 'Unlock layer' : 'Lock layer'}
              className={`flex h-5 w-5 items-center justify-center rounded hover:bg-neutral-800 cursor-pointer ${
                node.locked
                  ? 'text-amber-400'
                  : 'text-neutral-500 hover:text-neutral-200'
              }`}
            >
              {node.locked ? (
                <Lock className="h-3 w-3" />
              ) : (
                <Unlock className="h-3 w-3 opacity-0 group-hover:opacity-100" />
              )}
            </button>

            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                toggleVisibility(node.id);
              }}
              title={node.hidden ? 'Show layer' : 'Hide layer'}
              aria-label={node.hidden ? 'Show layer' : 'Hide layer'}
              className={`flex h-5 w-5 items-center justify-center rounded hover:bg-neutral-800 cursor-pointer ${
                node.hidden
                  ? 'text-neutral-400'
                  : 'text-neutral-500 hover:text-neutral-200'
              }`}
            >
              {node.hidden ? (
                <EyeOff className="h-3 w-3" />
              ) : (
                <Eye className="h-3 w-3 opacity-0 group-hover:opacity-100" />
              )}
            </button>
          </div>
        </div>

        {hasChildren && !isCollapsed && (
          <div>
            {node.childrenIds.map((childId) => renderTreeNode(childId, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="py-1.5">
      {renderTreeNode(rootId, 0)}
    </div>
  );
}
