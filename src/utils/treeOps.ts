import type { BuilderNode, NodeType } from '../types/builder';

let fallbackCounter = 1;

export function generateNodeId(type: NodeType): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `node-${type}-${crypto.randomUUID().slice(0, 8)}`;
  }
  const suffix = `${Date.now().toString(36)}-${(fallbackCounter++).toString(36)}`;
  return `node-${type}-${suffix}`;
}

/**
 * Returns the node itself followed by all descendant IDs in pre-order traversal.
 */
export function collectDescendantIds(
  nodes: Record<string, BuilderNode>,
  rootNodeId: string,
): string[] {
  const collected: string[] = [];
  const stack: string[] = [rootNodeId];
  const visited = new Set<string>();

  while (stack.length > 0) {
    const currentId = stack.pop();
    if (!currentId || visited.has(currentId)) continue;
    visited.add(currentId);
    collected.push(currentId);

    const node = nodes[currentId];
    if (node && node.childrenIds.length > 0) {
      for (let i = node.childrenIds.length - 1; i >= 0; i -= 1) {
        const childId = node.childrenIds[i];
        if (childId) {
          stack.push(childId);
        }
      }
    }
  }

  return collected;
}

/**
 * Returns true if `candidateId` is `ancestorId` or any descendant of `ancestorId`.
 * Used by `moveNode` to strictly prevent parent-child cycles.
 */
export function isDescendant(
  nodes: Record<string, BuilderNode>,
  ancestorId: string,
  candidateId: string,
): boolean {
  let cursor: string | null = candidateId;
  const visited = new Set<string>();

  while (cursor !== null) {
    if (cursor === ancestorId) {
      return true;
    }
    if (visited.has(cursor)) {
      return false;
    }
    visited.add(cursor);
    cursor = nodes[cursor]?.parentId ?? null;
  }

  return false;
}

/**
 * Returns ancestor IDs from immediate parent up to the page root.
 */
export function getAncestors(
  nodes: Record<string, BuilderNode>,
  nodeId: string,
): string[] {
  const ancestors: string[] = [];
  const visited = new Set<string>([nodeId]);
  let cursor: string | null = nodes[nodeId]?.parentId ?? null;

  while (cursor !== null && !visited.has(cursor)) {
    visited.add(cursor);
    ancestors.push(cursor);
    cursor = nodes[cursor]?.parentId ?? null;
  }

  return ancestors;
}

export interface ClonedSubtreeResult {
  rootId: string;
  nodes: BuilderNode[];
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Deep-clones a node and its entire descendant subtree with fresh IDs and remapped
 * `parentId` / `childrenIds` references. Does not mutate the source map.
 */
export function cloneSubtree(
  nodes: Record<string, BuilderNode>,
  sourceRootId: string,
  options?: {
    targetParentId?: string | null;
    rootNameSuffix?: string;
    idFactory?: (type: NodeType) => string;
  },
): ClonedSubtreeResult | null {
  const sourceRoot = nodes[sourceRootId];
  if (!sourceRoot) {
    return null;
  }

  const makeId = options?.idFactory ?? generateNodeId;
  const subtreeIds = collectDescendantIds(nodes, sourceRootId);
  const idMap = new Map<string, string>();

  for (const originalId of subtreeIds) {
    const originalNode = nodes[originalId];
    if (originalNode) {
      idMap.set(originalId, makeId(originalNode.type));
    }
  }

  const clonedRootId = idMap.get(sourceRootId);
  if (!clonedRootId) {
    return null;
  }

  const clonedNodes: BuilderNode[] = [];
  for (const originalId of subtreeIds) {
    const originalNode = nodes[originalId];
    const mappedId = idMap.get(originalId);
    if (!originalNode || !mappedId) continue;

    const isRoot = originalId === sourceRootId;
    const mappedParentId = isRoot
      ? (options?.targetParentId !== undefined
          ? options.targetParentId
          : originalNode.parentId)
      : originalNode.parentId
        ? (idMap.get(originalNode.parentId) ?? null)
        : null;

    const mappedChildrenIds = originalNode.childrenIds
      .map((childId) => idMap.get(childId))
      .filter((childId): childId is string => childId !== undefined);

    const cloned = deepClone(originalNode);
    cloned.id = mappedId;
    cloned.parentId = mappedParentId;
    cloned.childrenIds = mappedChildrenIds;

    if (isRoot && options?.rootNameSuffix) {
      cloned.name = `${originalNode.name}${options.rootNameSuffix}`;
    }

    clonedNodes.push(cloned);
  }

  return {
    rootId: clonedRootId,
    nodes: clonedNodes,
  };
}
