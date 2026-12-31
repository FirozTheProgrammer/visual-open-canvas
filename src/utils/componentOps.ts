import type {
  BuilderNode,
  BuilderNodeOfType,
  ComponentDefinition,
  ExposedComponentProp,
  NodeInteractiveStates,
  ResponsiveStyles,
} from '../types/builder';
import {
  cloneSubtree,
  collectDescendantIds,
  generateNodeId,
} from './treeOps';

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function generateComponentId(
  name: string,
  existing: Record<string, ComponentDefinition>,
): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'component';
  const candidate = `comp-${base}`;
  if (!(candidate in existing)) return candidate;
  let counter = 2;
  while (`${candidate}-${counter}` in existing) {
    counter += 1;
  }
  return `${candidate}-${counter}`;
}

/**
 * Walks a component subtree and exposes editable text, image, and link props
 * so instances can override them independently without mutating the master.
 */
export function extractExposedProps(
  nodes: Record<string, BuilderNode>,
  rootNodeId: string,
): ExposedComponentProp[] {
  const ids = collectDescendantIds(nodes, rootNodeId);
  const exposed: ExposedComponentProp[] = [];

  for (const id of ids) {
    const node = nodes[id];
    if (!node) continue;

    switch (node.type) {
      case 'text':
        exposed.push({
          key: `${node.id}:content`,
          label: node.name || 'Text',
          kind: 'text',
          nodeId: node.id,
          field: 'content',
          defaultValue: node.props.content,
        });
        break;
      case 'button':
        exposed.push({
          key: `${node.id}:label`,
          label: `${node.name || 'Button'} Label`,
          kind: 'text',
          nodeId: node.id,
          field: 'label',
          defaultValue: node.props.label,
        });
        if (node.props.href !== undefined && node.props.href !== '') {
          exposed.push({
            key: `${node.id}:href`,
            label: `${node.name || 'Button'} Link`,
            kind: 'href',
            nodeId: node.id,
            field: 'href',
            defaultValue: node.props.href,
          });
        }
        break;
      case 'link':
        exposed.push({
          key: `${node.id}:label`,
          label: `${node.name || 'Link'} Label`,
          kind: 'text',
          nodeId: node.id,
          field: 'label',
          defaultValue: node.props.label,
        });
        exposed.push({
          key: `${node.id}:href`,
          label: `${node.name || 'Link'} URL`,
          kind: 'href',
          nodeId: node.id,
          field: 'href',
          defaultValue: node.props.href,
        });
        break;
      case 'image':
        exposed.push({
          key: `${node.id}:src`,
          label: `${node.name || 'Image'} URL`,
          kind: 'image',
          nodeId: node.id,
          field: 'src',
          defaultValue: node.props.src,
        });
        break;
      default:
        break;
    }
  }

  return exposed;
}

export function buildComponentFromSubtree(
  allNodes: Record<string, BuilderNode>,
  sourceRootId: string,
  name: string,
  existingComponents: Record<string, ComponentDefinition>,
): {
  component: ComponentDefinition;
  instanceNode: BuilderNodeOfType<'componentInstance'>;
} | null {
  const sourceRoot = allNodes[sourceRootId];
  if (!sourceRoot || sourceRoot.parentId === null) return null;

  const trimmedName = name.trim() || sourceRoot.name || 'Component';
  const compId = generateComponentId(trimmedName, existingComponents);
  const cloned = cloneSubtree(allNodes, sourceRootId, {
    targetParentId: null,
  });
  if (!cloned) return null;

  const compNodes: Record<string, BuilderNode> = {};
  for (const node of cloned.nodes) {
    compNodes[node.id] = node;
  }

  const exposedProps = extractExposedProps(compNodes, cloned.rootId);
  const component: ComponentDefinition = {
    id: compId,
    name: trimmedName,
    rootNodeId: cloned.rootId,
    nodes: compNodes,
    exposedProps,
  };

  // Preserve original node ID so selection and parent reference stay seamless
  const instanceNode: BuilderNodeOfType<'componentInstance'> = {
    id: sourceRootId,
    name: trimmedName,
    type: 'componentInstance',
    parentId: sourceRoot.parentId,
    childrenIds: [],
    props: {
      componentId: compId,
      propOverrides: {},
    },
    styles: { desktop: {} },
    locked: false,
    hidden: sourceRoot.hidden,
  };

  return { component, instanceNode };
}

function mergeResponsiveStyles(
  master: ResponsiveStyles,
  override: ResponsiveStyles,
): ResponsiveStyles {
  const merged: ResponsiveStyles = {
    desktop: { ...master.desktop, ...override.desktop },
  };
  if (master.tablet || override.tablet) {
    merged.tablet = { ...(master.tablet ?? {}), ...(override.tablet ?? {}) };
  }
  if (master.mobile || override.mobile) {
    merged.mobile = { ...(master.mobile ?? {}), ...(override.mobile ?? {}) };
  }
  return merged;
}

function mergeInteractiveStates(
  master?: NodeInteractiveStates,
  override?: NodeInteractiveStates,
): NodeInteractiveStates | undefined {
  if (!master && !override) return undefined;
  const merged: NodeInteractiveStates = {
    transitionDurationMs:
      override?.transitionDurationMs ?? master?.transitionDurationMs,
    transitionEasing: override?.transitionEasing ?? master?.transitionEasing,
  };
  if (master?.hover || override?.hover) {
    merged.hover = { ...(master?.hover ?? {}), ...(override?.hover ?? {}) };
  }
  if (master?.active || override?.active) {
    merged.active = { ...(master?.active ?? {}), ...(override?.active ?? {}) };
  }
  return merged;
}

/**
 * Merges instance-level style/state/motion overrides onto a master component root node
 * so it renders cleanly without extra wrapper DOM elements.
 */
export function mergeInstanceRootNode(
  masterRoot: BuilderNode,
  instanceNode: BuilderNodeOfType<'componentInstance'>,
): BuilderNode {
  return {
    ...masterRoot,
    id: instanceNode.id,
    name: instanceNode.name,
    parentId: instanceNode.parentId,
    hidden: instanceNode.hidden,
    locked: instanceNode.locked,
    styles: mergeResponsiveStyles(masterRoot.styles, instanceNode.styles),
    states: mergeInteractiveStates(masterRoot.states, instanceNode.states),
    animation: instanceNode.animation ?? masterRoot.animation,
  } as BuilderNode;
}

/**
 * Expands a `componentInstance` back into independent local nodes with all
 * per-instance prop and style overrides materialized.
 */
export function materializeInstanceSubtree(
  component: ComponentDefinition,
  instanceNode: BuilderNodeOfType<'componentInstance'>,
): { rootId: string; nodes: BuilderNode[] } | null {
  const sourceIds = collectDescendantIds(component.nodes, component.rootNodeId);
  if (sourceIds.length === 0) return null;

  const idMap = new Map<string, string>();
  for (const oldId of sourceIds) {
    const src = component.nodes[oldId];
    if (src) {
      idMap.set(oldId, generateNodeId(src.type));
    }
  }

  const newRootId = idMap.get(component.rootNodeId);
  if (!newRootId) return null;

  const overrides = instanceNode.props.propOverrides ?? {};
  const resultNodes: BuilderNode[] = [];

  for (const oldId of sourceIds) {
    const src = component.nodes[oldId];
    const mappedId = idMap.get(oldId);
    if (!src || !mappedId) continue;

    const cloned = deepClone(src);
    cloned.id = mappedId;
    const isRoot = oldId === component.rootNodeId;
    cloned.parentId = isRoot
      ? instanceNode.parentId
      : src.parentId
        ? (idMap.get(src.parentId) ?? null)
        : null;
    cloned.childrenIds = src.childrenIds
      .map((cid) => idMap.get(cid))
      .filter((cid): cid is string => cid !== undefined);

    // Apply matching exposed prop overrides
    for (const prop of component.exposedProps) {
      if (prop.nodeId !== oldId) continue;
      const overrideVal = overrides[prop.key];
      if (overrideVal === undefined) continue;
      (cloned.props as Record<string, unknown>)[prop.field] = overrideVal;
    }

    if (isRoot) {
      cloned.name = instanceNode.name || component.name;
      cloned.hidden = instanceNode.hidden;
      cloned.locked = instanceNode.locked;
      cloned.styles = mergeResponsiveStyles(cloned.styles, instanceNode.styles);
      cloned.states = mergeInteractiveStates(cloned.states, instanceNode.states);
      if (instanceNode.animation) {
        cloned.animation = deepClone(instanceNode.animation);
      }
    }

    resultNodes.push(cloned);
  }

  return { rootId: newRootId, nodes: resultNodes };
}
