import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { temporal } from 'zundo';
import type { Draft } from 'immer';
import {
  CONTAINER_NODE_TYPES,
  type Breakpoint,
  type BreakpointConfig,
  type BuilderNode,
  type ColorToken,
  type ComponentDefinition,
  type DesignTokens,
  type EditableInteractiveState,
  type NodeAnimation,
  type NodePropsMap,
  type NodeType,
  type Page,
  type ProjectDocument,
  type ResponsiveStyles,
  type StyleProps,
  type TextStyleToken,
  type TransitionEasing,
} from '../types/builder';
import { createStarterProject } from '../data/starterTemplates';
import {
  buildComponentFromSubtree,
  materializeInstanceSubtree,
} from '../utils/componentOps';
import {
  cloneSubtree,
  collectDescendantIds,
  generateNodeId,
  isDescendant,
} from '../utils/treeOps';
import { useEditorUIStore } from './useEditorUIStore';

/* -------------------------------------------------------------------------- */
/*                               Node Defaults                                */
/* -------------------------------------------------------------------------- */

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function getDefaultNodeName(type: NodeType): string {
  switch (type) {
    case 'frame':
      return 'Frame';
    case 'stack':
      return 'Stack';
    case 'text':
      return 'Text';
    case 'image':
      return 'Image';
    case 'button':
      return 'Button';
    case 'link':
      return 'Link';
    case 'icon':
      return 'Icon';
    case 'embed':
      return 'Embed';
    case 'componentInstance':
      return 'Component';
  }
}

function getDefaultNodeProps<T extends NodeType>(type: T): NodePropsMap[T] {
  const defaults: NodePropsMap = {
    frame: { tag: 'div' },
    stack: { tag: 'div' },
    text: { content: 'New text block', tag: 'p' },
    image: {
      src: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
      alt: 'Placeholder image',
      loading: 'lazy',
    },
    button: { label: 'Button', variant: 'primary' },
    link: { label: 'Learn more', href: '#', target: '_self' },
    icon: { name: 'Sparkles', size: 20, strokeWidth: 2 },
    embed: { html: '', title: 'Embedded Content' },
    componentInstance: { componentId: '', propOverrides: {} },
  };
  return deepClone(defaults[type]);
}

function getDefaultDesktopStyles(type: NodeType): StyleProps {
  switch (type) {
    case 'frame':
      return {
        display: 'flex',
        position: 'relative',
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'flex-start',
        width: { mode: 'fill' },
        height: { mode: 'hug' },
        padding: { top: 24, right: 24, bottom: 24, left: 24 },
      };
    case 'stack':
      return {
        display: 'flex',
        position: 'relative',
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'flex-start',
        gap: 16,
        width: { mode: 'hug' },
        height: { mode: 'hug' },
      };
    case 'text':
      return {
        position: 'relative',
        width: { mode: 'hug' },
        height: { mode: 'hug' },
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 16,
        fontWeight: 400,
        lineHeight: 1.5,
        color: 'token:color:text-primary',
      };
    case 'image':
      return {
        position: 'relative',
        width: { mode: 'fill' },
        height: { mode: 'fixed', value: 320 },
        borderRadius: 12,
        objectFit: 'cover',
        overflow: 'hidden',
      };
    case 'button':
      return {
        display: 'inline-flex',
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        width: { mode: 'hug' },
        height: { mode: 'hug' },
        padding: { top: 12, right: 20, bottom: 12, left: 20 },
        borderRadius: 10,
        background: {
          type: 'solid',
          color: 'token:color:accent',
        },
        color: '#FFFFFF',
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
        cursor: 'pointer',
      };
    case 'link':
      return {
        display: 'inline-flex',
        position: 'relative',
        alignItems: 'center',
        width: { mode: 'hug' },
        height: { mode: 'hug' },
        color: 'token:color:accent',
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 15,
        fontWeight: 500,
        textDecoration: 'none',
        cursor: 'pointer',
      };
    case 'icon':
      return {
        display: 'inline-flex',
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
        width: { mode: 'fixed', value: 20 },
        height: { mode: 'fixed', value: 20 },
        color: 'token:color:text-primary',
      };
    case 'embed':
      return {
        position: 'relative',
        width: { mode: 'fill' },
        height: { mode: 'fixed', value: 360 },
        overflow: 'hidden',
      };
    case 'componentInstance':
      return {};
  }
}

function applyStylePatch(
  target: Draft<StyleProps>,
  patch: Partial<StyleProps>,
): void {
  const targetRecord = target as Record<string, unknown>;
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) {
      delete targetRecord[key];
    } else {
      targetRecord[key] = value;
    }
  }
}

function detachColorTokenFromStyle(
  style: Draft<StyleProps>,
  tokenRef: string,
  fallbackValue: string,
): void {
  if (style.color === tokenRef) {
    style.color = fallbackValue;
  }
  if (style.background) {
    if (style.background.type === 'solid' && style.background.color === tokenRef) {
      style.background.color = fallbackValue;
    } else if (
      style.background.type === 'linear-gradient' ||
      style.background.type === 'radial-gradient'
    ) {
      for (const stop of style.background.stops) {
        if (stop.color === tokenRef) {
          stop.color = fallbackValue;
        }
      }
    }
  }
  const borderKeys = [
    'border',
    'borderTop',
    'borderRight',
    'borderBottom',
    'borderLeft',
  ] as const;
  for (const key of borderKeys) {
    const border = style[key];
    if (border && border.color === tokenRef) {
      border.color = fallbackValue;
    }
  }
  if (style.effects?.shadows) {
    for (const shadow of style.effects.shadows) {
      if (shadow.color === tokenRef) {
        shadow.color = fallbackValue;
      }
    }
  }
}

function detachTextTokenFromStyle(
  style: Draft<StyleProps>,
  tokenRef: string,
  token: TextStyleToken,
): void {
  if (style.textStyle !== tokenRef) return;
  if (style.fontFamily === undefined) style.fontFamily = token.fontFamily;
  if (style.fontSize === undefined) style.fontSize = token.fontSize;
  if (style.fontWeight === undefined) style.fontWeight = token.fontWeight;
  if (style.lineHeight === undefined) style.lineHeight = token.lineHeight;
  if (style.letterSpacing === undefined && token.letterSpacing !== undefined) {
    style.letterSpacing = token.letterSpacing;
  }
  if (style.textTransform === undefined && token.textTransform !== undefined) {
    style.textTransform = token.textTransform;
  }
  delete style.textStyle;
}

/* -------------------------------------------------------------------------- */
/*                                 Store Types                                */
/* -------------------------------------------------------------------------- */

export interface AddNodeInput<T extends NodeType = NodeType> {
  type: T;
  parentId: string;
  index?: number;
  name?: string;
  props?: Partial<NodePropsMap[T]>;
  styles?: Partial<ResponsiveStyles>;
  id?: string;
  select?: boolean;
}

/** Persistent document slice tracked by Zundo undo/redo */
export interface BuilderDocumentState {
  projectId: string;
  projectName: string;
  projectVersion: string;
  createdAt: string;
  updatedAt: string;
  activePageId: string;
  breakpoints: BreakpointConfig;
  tokens: DesignTokens;
  pages: Record<string, Page>;
  /** Single source of truth: normalized flat node map */
  nodes: Record<string, BuilderNode>;
  /** Reusable master component definitions */
  components: Record<string, ComponentDefinition>;
}

export interface BuilderActions {
  setProjectName: (name: string) => void;
  renameNode: (nodeId: string, name: string) => void;
  addNode: <T extends NodeType>(input: AddNodeInput<T>) => string | null;
  insertSubtree: (
    parentId: string,
    rootId: string,
    subtreeNodes: BuilderNode[],
    index?: number,
  ) => string | null;
  deleteNode: (nodeId: string) => void;
  duplicateNode: (nodeId: string) => string | null;
  moveNode: (
    nodeId: string,
    targetParentId: string,
    targetIndex: number,
  ) => boolean;
  updateNodeStyle: (
    nodeId: string,
    stylePatch: Partial<StyleProps>,
    breakpoint?: Breakpoint,
  ) => void;
  resetNodeStyleProp: (
    nodeId: string,
    propKeys: keyof StyleProps | (keyof StyleProps)[],
    breakpoint?: Breakpoint,
  ) => void;
  updateNodeProps: <T extends NodeType = NodeType>(
    nodeId: string,
    propsPatch: Partial<NodePropsMap[T]>,
  ) => void;
  updateColorToken: (
    tokenId: string,
    patch: Partial<Omit<ColorToken, 'id'>>,
  ) => void;
  addColorToken: (token: ColorToken) => boolean;
  deleteColorToken: (tokenId: string) => void;
  addTextStyleToken: (token: TextStyleToken) => boolean;
  updateTextStyleToken: (
    tokenId: string,
    patch: Partial<Omit<TextStyleToken, 'id'>>,
  ) => void;
  deleteTextStyleToken: (tokenId: string) => void;
  updateNodeStateStyle: (
    nodeId: string,
    state: EditableInteractiveState,
    partialStyle: Partial<StyleProps>,
  ) => void;
  resetNodeStateStyleProp: (
    nodeId: string,
    state: EditableInteractiveState,
    propKeys: keyof StyleProps | (keyof StyleProps)[],
  ) => void;
  updateNodeTransition: (
    nodeId: string,
    durationMs: number,
    easing: TransitionEasing,
  ) => void;
  updateNodeAnimation: (
    nodeId: string,
    animation: NodeAnimation | undefined,
  ) => void;
  createComponentFromNode: (nodeId: string, name?: string) => string | null;
  insertComponentInstance: (
    componentId: string,
    targetParentId?: string,
  ) => string | null;
  updateComponentInstanceOverride: (
    nodeId: string,
    propKey: string,
    value: string | undefined,
  ) => void;
  detachComponentInstance: (nodeId: string) => string | null;
  deleteComponentDefinition: (componentId: string) => void;
  addPage: (name?: string) => string;
  duplicatePage: (pageId: string) => string | null;
  deletePage: (pageId: string) => boolean;
  switchPage: (pageId: string) => void;
  updatePageMeta: (
    pageId: string,
    patch: {
      name?: string;
      slug?: string;
      title?: string;
      description?: string;
      ogImage?: string;
    },
  ) => void;
  toggleVisibility: (nodeId: string) => void;
  toggleLock: (nodeId: string) => void;
  loadDocument: (document: ProjectDocument) => void;
  exportDocument: () => ProjectDocument;
  /** Convenience delegates to `useEditorUIStore` (ephemeral UI state) */
  selectNode: (nodeId: string | null) => void;
  setHoveredNode: (nodeId: string | null) => void;
  setActiveBreakpoint: (breakpoint: Breakpoint) => void;
}

/**
 * Resolves the target container ID for inserting primitives or section blocks:
 * - If `selectedNodeId` is an unlocked container (`frame` or `stack`), insert inside it.
 * - Otherwise (leaf selected, locked container selected, or no selection), insert into the active page root.
 */
export function resolveInsertTargetId(
  nodes: Record<string, BuilderNode>,
  pages: Record<string, Page>,
  activePageId: string,
  selectedNodeId: string | null,
): string | null {
  const pageRootId = pages[activePageId]?.rootId ?? null;
  if (selectedNodeId) {
    const selected = nodes[selectedNodeId];
    if (
      selected &&
      !selected.locked &&
      CONTAINER_NODE_TYPES.has(selected.type)
    ) {
      return selected.id;
    }
  }
  if (pageRootId) {
    const rootNode = nodes[pageRootId];
    if (rootNode && !rootNode.locked && CONTAINER_NODE_TYPES.has(rootNode.type)) {
      return rootNode.id;
    }
  }
  return null;
}

export type BuilderStore = BuilderDocumentState & BuilderActions;

export type TemporalDocumentSnapshot = Pick<
  BuilderDocumentState,
  | 'projectName'
  | 'activePageId'
  | 'breakpoints'
  | 'tokens'
  | 'pages'
  | 'nodes'
  | 'components'
>;

/* -------------------------------------------------------------------------- */
/*                               Store Creation                               */
/* -------------------------------------------------------------------------- */

const starterProject = createStarterProject();

export const useBuilderStore = create<BuilderStore>()(
  temporal(
    immer<BuilderStore>((set, get) => ({
      projectId: starterProject.id,
      projectName: starterProject.name,
      projectVersion: starterProject.version,
      createdAt: starterProject.createdAt,
      updatedAt: starterProject.updatedAt,
      activePageId: starterProject.activePageId,
      breakpoints: starterProject.breakpoints,
      tokens: starterProject.tokens,
      pages: starterProject.pages,
      nodes: starterProject.nodes,
      components: starterProject.components ?? {},

      setProjectName: (name) => {
        const trimmed = name.trim();
        if (!trimmed || trimmed === get().projectName) return;
        set((draft) => {
          draft.projectName = trimmed;
          draft.updatedAt = new Date().toISOString();
        });
      },

      renameNode: (nodeId, name) => {
        const target = get().nodes[nodeId];
        const trimmed = name.trim();
        if (!target || !trimmed || target.name === trimmed) return;
        set((draft) => {
          const draftNode = draft.nodes[nodeId];
          if (!draftNode) return;
          draftNode.name = trimmed;
          draft.updatedAt = new Date().toISOString();
        });
      },

      addNode: (input) => {
        const currentNodes = get().nodes;
        const parent = currentNodes[input.parentId];
        if (!parent || parent.locked || !CONTAINER_NODE_TYPES.has(parent.type)) {
          return null;
        }

        const newId = input.id ?? generateNodeId(input.type);
        if (currentNodes[newId]) {
          return null;
        }

        const defaultProps = getDefaultNodeProps(input.type);
        const mergedProps = {
          ...defaultProps,
          ...(input.props ?? {}),
        };

        const desktopStyles: StyleProps = {
          ...getDefaultDesktopStyles(input.type),
          ...(input.styles?.desktop ?? {}),
        };

        const styles: ResponsiveStyles = {
          desktop: desktopStyles,
          ...(input.styles?.tablet && Object.keys(input.styles.tablet).length > 0
            ? { tablet: { ...input.styles.tablet } }
            : {}),
          ...(input.styles?.mobile && Object.keys(input.styles.mobile).length > 0
            ? { mobile: { ...input.styles.mobile } }
            : {}),
        };

        const newNode = {
          id: newId,
          name: input.name ?? getDefaultNodeName(input.type),
          type: input.type,
          parentId: input.parentId,
          childrenIds: [],
          props: mergedProps,
          styles,
          locked: false,
          hidden: false,
        } as BuilderNode;

        set((draft) => {
          const draftParent = draft.nodes[input.parentId];
          if (!draftParent) return;

          draft.nodes[newId] = newNode;

          const insertIndex =
            input.index === undefined
              ? draftParent.childrenIds.length
              : Math.max(0, Math.min(input.index, draftParent.childrenIds.length));

          draftParent.childrenIds.splice(insertIndex, 0, newId);
          draft.updatedAt = new Date().toISOString();
        });

        if (input.select ?? true) {
          useEditorUIStore.getState().selectNode(newId);
        }

        return newId;
      },

      insertSubtree: (parentId, rootId, subtreeNodes, index) => {
        const currentNodes = get().nodes;
        const parent = currentNodes[parentId];
        if (!parent || parent.locked || !CONTAINER_NODE_TYPES.has(parent.type)) {
          return null;
        }
        if (subtreeNodes.length === 0) {
          return null;
        }
        for (const candidate of subtreeNodes) {
          if (currentNodes[candidate.id]) {
            return null;
          }
        }

        set((draft) => {
          const draftParent = draft.nodes[parentId];
          if (!draftParent) return;

          for (const node of subtreeNodes) {
            const cloned = deepClone(node);
            if (cloned.id === rootId) {
              cloned.parentId = parentId;
            }
            draft.nodes[cloned.id] = cloned;
          }

          const insertIndex =
            index === undefined
              ? draftParent.childrenIds.length
              : Math.max(0, Math.min(index, draftParent.childrenIds.length));

          draftParent.childrenIds.splice(insertIndex, 0, rootId);
          draft.updatedAt = new Date().toISOString();
        });

        useEditorUIStore.getState().selectNode(rootId);
        return rootId;
      },

      deleteNode: (nodeId) => {
        const target = get().nodes[nodeId];
        if (!target || target.parentId === null || target.locked) {
          return;
        }

        const parentId = target.parentId;
        const toDelete = collectDescendantIds(get().nodes, nodeId);
        const deletedSet = new Set(toDelete);

        set((draft) => {
          const draftTarget = draft.nodes[nodeId];
          if (!draftTarget || draftTarget.parentId === null || draftTarget.locked) {
            return;
          }

          const parent = draft.nodes[draftTarget.parentId];
          if (parent) {
            parent.childrenIds = parent.childrenIds.filter((id) => id !== nodeId);
          }

          for (const id of toDelete) {
            delete draft.nodes[id];
          }

          draft.updatedAt = new Date().toISOString();
        });

        const ui = useEditorUIStore.getState();
        if (ui.selectedNodeId && deletedSet.has(ui.selectedNodeId)) {
          ui.selectNode(parentId);
        }
        if (ui.hoveredNodeId && deletedSet.has(ui.hoveredNodeId)) {
          ui.setHoveredNode(null);
        }
        if (ui.editingNodeId && deletedSet.has(ui.editingNodeId)) {
          ui.setEditingNodeId(null);
        }
      },

      duplicateNode: (nodeId) => {
        const currentNodes = get().nodes;
        const source = currentNodes[nodeId];
        if (!source || source.parentId === null) {
          return null;
        }

        const parentId = source.parentId;
        const parent = currentNodes[parentId];
        if (!parent || parent.locked) {
          return null;
        }

        const clonedResult = cloneSubtree(currentNodes, nodeId, {
          targetParentId: parentId,
          rootNameSuffix: ' Copy',
        });
        if (!clonedResult) {
          return null;
        }

        set((draft) => {
          const draftParent = draft.nodes[parentId];
          if (!draftParent) return;

          for (const cloned of clonedResult.nodes) {
            draft.nodes[cloned.id] = cloned;
          }

          const originalIndex = draftParent.childrenIds.indexOf(nodeId);
          const insertIndex =
            originalIndex === -1 ? draftParent.childrenIds.length : originalIndex + 1;
          draftParent.childrenIds.splice(insertIndex, 0, clonedResult.rootId);

          draft.updatedAt = new Date().toISOString();
        });

        useEditorUIStore.getState().selectNode(clonedResult.rootId);
        return clonedResult.rootId;
      },

      moveNode: (nodeId, targetParentId, targetIndex) => {
        const currentNodes = get().nodes;
        const node = currentNodes[nodeId];
        const targetParent = currentNodes[targetParentId];

        if (!node || node.parentId === null || node.locked) {
          return false;
        }
        if (
          !targetParent ||
          targetParent.locked ||
          !CONTAINER_NODE_TYPES.has(targetParent.type)
        ) {
          return false;
        }
        if (isDescendant(currentNodes, nodeId, targetParentId)) {
          return false;
        }

        const oldParent = currentNodes[node.parentId];
        if (!oldParent || oldParent.locked) {
          return false;
        }

        const currentIndex = oldParent.childrenIds.indexOf(nodeId);
        if (node.parentId === targetParentId) {
          const maxIndex = Math.max(0, targetParent.childrenIds.length - 1);
          const clampedIndex = Math.max(0, Math.min(targetIndex, maxIndex));
          if (currentIndex === clampedIndex) {
            return false;
          }
        }

        set((draft) => {
          const draftNode = draft.nodes[nodeId];
          const draftTargetParent = draft.nodes[targetParentId];
          if (!draftNode || draftNode.parentId === null || !draftTargetParent) {
            return;
          }

          const draftOldParent = draft.nodes[draftNode.parentId];
          if (!draftOldParent) {
            return;
          }

          draftOldParent.childrenIds = draftOldParent.childrenIds.filter(
            (id) => id !== nodeId,
          );

          const clampedInsertIndex = Math.max(
            0,
            Math.min(targetIndex, draftTargetParent.childrenIds.length),
          );
          draftTargetParent.childrenIds.splice(clampedInsertIndex, 0, nodeId);
          draftNode.parentId = targetParentId;
          draft.updatedAt = new Date().toISOString();
        });

        return true;
      },

      updateNodeStyle: (nodeId, stylePatch, breakpoint) => {
        const targetBreakpoint =
          breakpoint ?? useEditorUIStore.getState().activeBreakpoint;
        const targetNode = get().nodes[nodeId];
        if (!targetNode || targetNode.locked) {
          return;
        }
        if (Object.keys(stylePatch).length === 0) {
          return;
        }

        set((draft) => {
          const draftNode = draft.nodes[nodeId];
          if (!draftNode || draftNode.locked) return;

          if (targetBreakpoint === 'desktop') {
            applyStylePatch(draftNode.styles.desktop, stylePatch);
          } else {
            const existingOverrides = draftNode.styles[targetBreakpoint] ?? {};
            draftNode.styles[targetBreakpoint] = existingOverrides;
            applyStylePatch(existingOverrides, stylePatch);

            if (Object.keys(existingOverrides).length === 0) {
              delete draftNode.styles[targetBreakpoint];
            }
          }

          draft.updatedAt = new Date().toISOString();
        });
      },

      resetNodeStyleProp: (nodeId, propKeys, breakpoint) => {
        const targetBreakpoint =
          breakpoint ?? useEditorUIStore.getState().activeBreakpoint;
        const targetNode = get().nodes[nodeId];
        if (!targetNode || targetNode.locked) {
          return;
        }

        const keys = Array.isArray(propKeys) ? propKeys : [propKeys];
        if (keys.length === 0) return;

        const currentLayer =
          targetBreakpoint === 'desktop'
            ? targetNode.styles.desktop
            : targetNode.styles[targetBreakpoint];
        if (!currentLayer) return;

        const hasAny = keys.some((key) => key in currentLayer);
        if (!hasAny) return;

        set((draft) => {
          const draftNode = draft.nodes[nodeId];
          if (!draftNode || draftNode.locked) return;

          const layer =
            targetBreakpoint === 'desktop'
              ? draftNode.styles.desktop
              : draftNode.styles[targetBreakpoint];
          if (!layer) return;

          const layerRecord = layer as Record<string, unknown>;
          for (const key of keys) {
            delete layerRecord[key];
          }

          if (
            targetBreakpoint !== 'desktop' &&
            Object.keys(layer).length === 0
          ) {
            delete draftNode.styles[targetBreakpoint];
          }

          draft.updatedAt = new Date().toISOString();
        });
      },

      updateNodeProps: (nodeId, propsPatch) => {
        const targetNode = get().nodes[nodeId];
        if (!targetNode || targetNode.locked) {
          return;
        }
        if (Object.keys(propsPatch).length === 0) {
          return;
        }

        set((draft) => {
          const draftNode = draft.nodes[nodeId];
          if (!draftNode || draftNode.locked) return;

          const propsRecord = draftNode.props as Record<string, unknown>;
          for (const [key, value] of Object.entries(propsPatch)) {
            if (value === undefined) {
              delete propsRecord[key];
            } else {
              propsRecord[key] = value;
            }
          }

          draft.updatedAt = new Date().toISOString();
        });
      },

      updateColorToken: (tokenId, patch) => {
        const existing = get().tokens.colors[tokenId];
        if (!existing) return;

        set((draft) => {
          const draftToken = draft.tokens.colors[tokenId];
          if (!draftToken) return;
          if (patch.name !== undefined) {
            draftToken.name = patch.name;
          }
          if (patch.value !== undefined) {
            draftToken.value = patch.value;
          }
          if (patch.description !== undefined) {
            draftToken.description = patch.description;
          }
          draft.updatedAt = new Date().toISOString();
        });
      },

      addColorToken: (token) => {
        const id = token.id.trim();
        if (!id || get().tokens.colors[id]) {
          return false;
        }
        set((draft) => {
          draft.tokens.colors[id] = {
            id,
            name: token.name.trim() || id,
            value: token.value.trim() || '#6366F1',
            ...(token.description ? { description: token.description } : {}),
          };
          draft.updatedAt = new Date().toISOString();
        });
        return true;
      },

      deleteColorToken: (tokenId) => {
        const existing = get().tokens.colors[tokenId];
        if (!existing) return;

        const tokenRef = `token:color:${tokenId}`;
        const fallbackValue = existing.value;

        const cleanNode = (node: Draft<BuilderNode>) => {
          detachColorTokenFromStyle(node.styles.desktop, tokenRef, fallbackValue);
          if (node.styles.tablet) {
            detachColorTokenFromStyle(node.styles.tablet, tokenRef, fallbackValue);
          }
          if (node.styles.mobile) {
            detachColorTokenFromStyle(node.styles.mobile, tokenRef, fallbackValue);
          }
          if (node.states?.hover) {
            detachColorTokenFromStyle(node.states.hover, tokenRef, fallbackValue);
          }
          if (node.states?.active) {
            detachColorTokenFromStyle(node.states.active, tokenRef, fallbackValue);
          }
        };

        set((draft) => {
          for (const node of Object.values(draft.nodes)) cleanNode(node);
          for (const comp of Object.values(draft.components)) {
            for (const node of Object.values(comp.nodes)) cleanNode(node);
          }
          delete draft.tokens.colors[tokenId];
          draft.updatedAt = new Date().toISOString();
        });
      },

      addTextStyleToken: (token) => {
        const id = token.id.trim();
        if (!id || get().tokens.textStyles[id]) {
          return false;
        }
        set((draft) => {
          draft.tokens.textStyles[id] = {
            id,
            name: token.name.trim() || id,
            fontFamily: token.fontFamily || 'Inter, system-ui, sans-serif',
            fontSize: token.fontSize,
            fontWeight: token.fontWeight,
            lineHeight: token.lineHeight,
            ...(token.letterSpacing !== undefined
              ? { letterSpacing: token.letterSpacing }
              : {}),
            ...(token.textTransform !== undefined
              ? { textTransform: token.textTransform }
              : {}),
          };
          draft.updatedAt = new Date().toISOString();
        });
        return true;
      },

      updateTextStyleToken: (tokenId, patch) => {
        const existing = get().tokens.textStyles[tokenId];
        if (!existing) return;

        set((draft) => {
          const draftToken = draft.tokens.textStyles[tokenId];
          if (!draftToken) return;
          if (patch.name !== undefined) draftToken.name = patch.name;
          if (patch.fontFamily !== undefined) draftToken.fontFamily = patch.fontFamily;
          if (patch.fontSize !== undefined) draftToken.fontSize = patch.fontSize;
          if (patch.fontWeight !== undefined) draftToken.fontWeight = patch.fontWeight;
          if (patch.lineHeight !== undefined) draftToken.lineHeight = patch.lineHeight;
          if ('letterSpacing' in patch) {
            if (patch.letterSpacing === undefined) {
              delete draftToken.letterSpacing;
            } else {
              draftToken.letterSpacing = patch.letterSpacing;
            }
          }
          if ('textTransform' in patch) {
            if (patch.textTransform === undefined) {
              delete draftToken.textTransform;
            } else {
              draftToken.textTransform = patch.textTransform;
            }
          }
          draft.updatedAt = new Date().toISOString();
        });
      },

      deleteTextStyleToken: (tokenId) => {
        const existing = get().tokens.textStyles[tokenId];
        if (!existing) return;

        const tokenRef = `token:text:${tokenId}`;
        const snapshot: TextStyleToken = { ...existing };

        const cleanNode = (node: Draft<BuilderNode>) => {
          detachTextTokenFromStyle(node.styles.desktop, tokenRef, snapshot);
          if (node.styles.tablet) {
            detachTextTokenFromStyle(node.styles.tablet, tokenRef, snapshot);
          }
          if (node.styles.mobile) {
            detachTextTokenFromStyle(node.styles.mobile, tokenRef, snapshot);
          }
          if (node.states?.hover) {
            detachTextTokenFromStyle(node.states.hover, tokenRef, snapshot);
          }
          if (node.states?.active) {
            detachTextTokenFromStyle(node.states.active, tokenRef, snapshot);
          }
        };

        set((draft) => {
          for (const node of Object.values(draft.nodes)) cleanNode(node);
          for (const comp of Object.values(draft.components)) {
            for (const node of Object.values(comp.nodes)) cleanNode(node);
          }
          delete draft.tokens.textStyles[tokenId];
          draft.updatedAt = new Date().toISOString();
        });
      },

      updateNodeStateStyle: (nodeId, state, partialStyle) => {
        const target = get().nodes[nodeId];
        if (!target || target.locked || Object.keys(partialStyle).length === 0) {
          return;
        }
        set((draft) => {
          const draftNode = draft.nodes[nodeId];
          if (!draftNode || draftNode.locked) return;
          if (!draftNode.states) draftNode.states = {};
          const existing = draftNode.states[state] ?? {};
          draftNode.states[state] = existing;
          applyStylePatch(existing, partialStyle);
          if (Object.keys(existing).length === 0) {
            delete draftNode.states[state];
          }
          draft.updatedAt = new Date().toISOString();
        });
      },

      resetNodeStateStyleProp: (nodeId, state, propKeys) => {
        const target = get().nodes[nodeId];
        if (!target || target.locked) return;
        const current = target.states?.[state];
        if (!current) return;
        const keys = Array.isArray(propKeys) ? propKeys : [propKeys];
        if (!keys.some((k) => k in current)) return;

        set((draft) => {
          const draftNode = draft.nodes[nodeId];
          const layer = draftNode?.states?.[state];
          if (!draftNode || draftNode.locked || !layer) return;
          const record = layer as Record<string, unknown>;
          for (const key of keys) delete record[key];
          if (Object.keys(layer).length === 0 && draftNode.states) {
            delete draftNode.states[state];
          }
          draft.updatedAt = new Date().toISOString();
        });
      },

      updateNodeTransition: (nodeId, durationMs, easing) => {
        const target = get().nodes[nodeId];
        if (!target || target.locked) return;
        set((draft) => {
          const draftNode = draft.nodes[nodeId];
          if (!draftNode || draftNode.locked) return;
          if (!draftNode.states) draftNode.states = {};
          draftNode.states.transitionDurationMs = Math.max(0, Math.round(durationMs));
          draftNode.states.transitionEasing = easing;
          draft.updatedAt = new Date().toISOString();
        });
      },

      updateNodeAnimation: (nodeId, animation) => {
        const target = get().nodes[nodeId];
        if (!target || target.locked) return;
        set((draft) => {
          const draftNode = draft.nodes[nodeId];
          if (!draftNode || draftNode.locked) return;
          if (!animation || animation.preset === 'none') {
            delete draftNode.animation;
          } else {
            draftNode.animation = deepClone(animation);
          }
          draft.updatedAt = new Date().toISOString();
        });
      },

      createComponentFromNode: (nodeId, name) => {
        const state = get();
        const target = state.nodes[nodeId];
        if (
          !target ||
          target.parentId === null ||
          target.locked ||
          target.type === 'componentInstance'
        ) {
          return null;
        }
        const built = buildComponentFromSubtree(
          state.nodes,
          nodeId,
          name ?? target.name,
          state.components,
        );
        if (!built) return null;

        const descendantsToRemove = collectDescendantIds(state.nodes, nodeId).filter(
          (id) => id !== nodeId,
        );

        set((draft) => {
          draft.components[built.component.id] = built.component;
          for (const id of descendantsToRemove) {
            delete draft.nodes[id];
          }
          draft.nodes[nodeId] = built.instanceNode;
          draft.updatedAt = new Date().toISOString();
        });

        useEditorUIStore.getState().selectNode(nodeId);
        return built.component.id;
      },

      insertComponentInstance: (componentId, targetParentId) => {
        const state = get();
        const component = state.components[componentId];
        if (!component) return null;
        const parentId =
          targetParentId ??
          resolveInsertTargetId(
            state.nodes,
            state.pages,
            state.activePageId,
            useEditorUIStore.getState().selectedNodeId,
          );
        if (!parentId) return null;
        return state.addNode({
          type: 'componentInstance',
          parentId,
          name: component.name,
          props: { componentId, propOverrides: {} },
          styles: { desktop: {} },
          select: true,
        });
      },

      updateComponentInstanceOverride: (nodeId, propKey, value) => {
        const target = get().nodes[nodeId];
        if (!target || target.locked || target.type !== 'componentInstance') {
          return;
        }
        set((draft) => {
          const draftNode = draft.nodes[nodeId];
          if (!draftNode || draftNode.locked || draftNode.type !== 'componentInstance') {
            return;
          }
          if (!draftNode.props.propOverrides) {
            draftNode.props.propOverrides = {};
          }
          if (value === undefined) {
            delete draftNode.props.propOverrides[propKey];
          } else {
            draftNode.props.propOverrides[propKey] = value;
          }
          draft.updatedAt = new Date().toISOString();
        });
      },

      detachComponentInstance: (nodeId) => {
        const state = get();
        const instance = state.nodes[nodeId];
        if (!instance || instance.type !== 'componentInstance' || !instance.parentId) {
          return null;
        }
        const component = state.components[instance.props.componentId];
        if (!component) return null;
        const expanded = materializeInstanceSubtree(component, instance);
        if (!expanded) return null;

        set((draft) => {
          const parent = draft.nodes[instance.parentId!];
          if (!parent) return;
          const idx = parent.childrenIds.indexOf(nodeId);
          if (idx === -1) return;
          delete draft.nodes[nodeId];
          for (const node of expanded.nodes) {
            draft.nodes[node.id] = node;
          }
          parent.childrenIds.splice(idx, 1, expanded.rootId);
          draft.updatedAt = new Date().toISOString();
        });

        useEditorUIStore.getState().selectNode(expanded.rootId);
        return expanded.rootId;
      },

      deleteComponentDefinition: (componentId) => {
        const state = get();
        const component = state.components[componentId];
        if (!component) return;

        const referencingInstances = Object.values(state.nodes).filter(
          (n) => n.type === 'componentInstance' && n.props.componentId === componentId,
        );
        const ui = useEditorUIStore.getState();
        let nextSelectedId = ui.selectedNodeId;

        set((draft) => {
          for (const instance of referencingInstances) {
            if (instance.type !== 'componentInstance' || !instance.parentId) continue;
            const parent = draft.nodes[instance.parentId];
            if (!parent) continue;
            const expanded = materializeInstanceSubtree(component, instance);
            if (!expanded) continue;
            const idx = parent.childrenIds.indexOf(instance.id);
            if (idx === -1) continue;
            delete draft.nodes[instance.id];
            for (const node of expanded.nodes) {
              draft.nodes[node.id] = node;
            }
            parent.childrenIds.splice(idx, 1, expanded.rootId);
            if (nextSelectedId === instance.id) {
              nextSelectedId = expanded.rootId;
            }
          }
          delete draft.components[componentId];
          draft.updatedAt = new Date().toISOString();
        });

        if (nextSelectedId !== ui.selectedNodeId) {
          ui.selectNode(nextSelectedId);
        }
      },

      addPage: (name) => {
        const state = get();
        const count = Object.keys(state.pages).length + 1;
        const pageName = name?.trim() || `Page ${count}`;
        const baseSlug = pageName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || `page-${count}`;
        let slug = `/${baseSlug}`;
        const existingSlugs = new Set(Object.values(state.pages).map((p) => p.slug));
        let suffix = 2;
        while (existingSlugs.has(slug)) {
          slug = `/${baseSlug}-${suffix++}`;
        }
        const pageId = `page-${baseSlug}-${Date.now().toString(36)}`;
        const rootId = generateNodeId('frame');
        const sectionId = generateNodeId('frame');
        const headingId = generateNodeId('text');

        set((draft) => {
          draft.nodes[rootId] = {
            id: rootId,
            name: `${pageName} Root`,
            type: 'frame',
            parentId: null,
            childrenIds: [sectionId],
            props: { tag: 'main' },
            styles: {
              desktop: {
                display: 'flex',
                position: 'relative',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'flex-start',
                width: { mode: 'fill' },
                minHeight: { mode: 'relative', value: 100, unit: 'vh' },
                background: { type: 'solid', color: 'token:color:bg' },
                overflowX: 'hidden',
              },
            },
            locked: false,
            hidden: false,
          };
          draft.nodes[sectionId] = {
            id: sectionId,
            name: 'Hero Section',
            type: 'frame',
            parentId: rootId,
            childrenIds: [headingId],
            props: { tag: 'section' },
            styles: {
              desktop: {
                display: 'flex',
                position: 'relative',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 16,
                width: { mode: 'fill' },
                maxWidth: { mode: 'fixed', value: 1200 },
                padding: { top: 96, right: 32, bottom: 96, left: 32 },
              },
            },
            locked: false,
            hidden: false,
          };
          draft.nodes[headingId] = {
            id: headingId,
            name: 'Page Heading',
            type: 'text',
            parentId: sectionId,
            childrenIds: [],
            props: { content: pageName, tag: 'h1' },
            styles: {
              desktop: {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 48,
                fontWeight: 700,
                lineHeight: 1.12,
                letterSpacing: -1.4,
                textAlign: 'center',
                color: 'token:color:text-primary',
              },
              mobile: { fontSize: 32 },
            },
            locked: false,
            hidden: false,
          };
          draft.pages[pageId] = {
            id: pageId,
            name: pageName,
            slug,
            rootId,
            meta: { title: `${pageName} — ${draft.projectName}` },
          };
          draft.activePageId = pageId;
          draft.updatedAt = new Date().toISOString();
        });

        const ui = useEditorUIStore.getState();
        ui.selectNode(rootId);
        ui.setHoveredNode(null);
        ui.setEditingNodeId(null);
        ui.setActiveState('default');
        return pageId;
      },

      duplicatePage: (pageId) => {
        const state = get();
        const sourcePage = state.pages[pageId];
        if (!sourcePage) return null;
        const cloned = cloneSubtree(state.nodes, sourcePage.rootId, {
          targetParentId: null,
        });
        if (!cloned) return null;

        const copyName = `${sourcePage.name} Copy`;
        const baseSlug = sourcePage.slug.replace(/^\/+/, '') || 'page';
        let slug = `/${baseSlug}-copy`;
        const existingSlugs = new Set(Object.values(state.pages).map((p) => p.slug));
        let suffix = 2;
        while (existingSlugs.has(slug)) {
          slug = `/${baseSlug}-copy-${suffix++}`;
        }
        const newPageId = `page-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;

        set((draft) => {
          for (const node of cloned.nodes) {
            draft.nodes[node.id] = node;
          }
          draft.pages[newPageId] = {
            id: newPageId,
            name: copyName,
            slug,
            rootId: cloned.rootId,
            meta: { ...sourcePage.meta, title: `${copyName}` },
          };
          draft.activePageId = newPageId;
          draft.updatedAt = new Date().toISOString();
        });

        const ui = useEditorUIStore.getState();
        ui.selectNode(cloned.rootId);
        ui.setHoveredNode(null);
        ui.setEditingNodeId(null);
        ui.setActiveState('default');
        return newPageId;
      },

      deletePage: (pageId) => {
        const state = get();
        const pageIds = Object.keys(state.pages);
        if (pageIds.length <= 1 || !state.pages[pageId]) return false;

        const targetPage = state.pages[pageId]!;
        const toDelete = collectDescendantIds(state.nodes, targetPage.rootId);
        const remainingIds = pageIds.filter((id) => id !== pageId);
        const nextActiveId =
          state.activePageId === pageId ? remainingIds[0]! : state.activePageId;
        const nextRootId = state.pages[nextActiveId]?.rootId ?? null;

        set((draft) => {
          for (const id of toDelete) {
            delete draft.nodes[id];
          }
          delete draft.pages[pageId];
          draft.activePageId = nextActiveId;
          draft.updatedAt = new Date().toISOString();
        });

        if (state.activePageId === pageId) {
          const ui = useEditorUIStore.getState();
          ui.selectNode(nextRootId);
          ui.setHoveredNode(null);
          ui.setEditingNodeId(null);
          ui.setActiveState('default');
        }
        return true;
      },

      switchPage: (pageId) => {
        const page = get().pages[pageId];
        if (!page) return;
        set((draft) => {
          draft.activePageId = pageId;
        });
        const ui = useEditorUIStore.getState();
        ui.selectNode(page.rootId);
        ui.setHoveredNode(null);
        ui.setEditingNodeId(null);
        ui.setActiveState('default');
        ui.setCanvasDrag(null);
      },

      updatePageMeta: (pageId, patch) => {
        if (!get().pages[pageId]) return;
        set((draft) => {
          const page = draft.pages[pageId];
          if (!page) return;
          if (patch.name !== undefined) page.name = patch.name;
          if (patch.slug !== undefined) {
            const raw = patch.slug.trim();
            page.slug = raw.startsWith('/') ? raw : `/${raw}`;
          }
          if (patch.title !== undefined) page.meta.title = patch.title;
          if (patch.description !== undefined) page.meta.description = patch.description;
          if (patch.ogImage !== undefined) page.meta.ogImage = patch.ogImage;
          draft.updatedAt = new Date().toISOString();
        });
      },

      toggleVisibility: (nodeId) => {
        if (!get().nodes[nodeId]) return;
        set((draft) => {
          const draftNode = draft.nodes[nodeId];
          if (!draftNode) return;
          draftNode.hidden = !draftNode.hidden;
          draft.updatedAt = new Date().toISOString();
        });
      },

      toggleLock: (nodeId) => {
        if (!get().nodes[nodeId]) return;
        set((draft) => {
          const draftNode = draft.nodes[nodeId];
          if (!draftNode) return;
          draftNode.locked = !draftNode.locked;
          draft.updatedAt = new Date().toISOString();
        });
        if (
          get().nodes[nodeId]?.locked &&
          useEditorUIStore.getState().editingNodeId === nodeId
        ) {
          useEditorUIStore.getState().setEditingNodeId(null);
        }
      },

      loadDocument: (document) => {
        set((draft) => {
          draft.projectId = document.id;
          draft.projectName = document.name;
          draft.projectVersion = document.version;
          draft.createdAt = document.createdAt;
          draft.updatedAt = document.updatedAt;
          draft.activePageId = document.activePageId;
          draft.breakpoints = deepClone(document.breakpoints);
          draft.tokens = deepClone(document.tokens);
          draft.pages = deepClone(document.pages);
          draft.nodes = deepClone(document.nodes);
          draft.components = deepClone(document.components ?? {});
        });

        const activePage = document.pages[document.activePageId];
        const ui = useEditorUIStore.getState();
        ui.selectNode(activePage?.rootId ?? null);
        ui.setHoveredNode(null);
        ui.setEditingNodeId(null);
        ui.setCanvasDrag(null);
      },

      exportDocument: () => {
        const state = get();
        return deepClone<ProjectDocument>({
          id: state.projectId,
          name: state.projectName,
          version: state.projectVersion,
          createdAt: state.createdAt,
          updatedAt: state.updatedAt,
          activePageId: state.activePageId,
          breakpoints: state.breakpoints,
          tokens: state.tokens,
          pages: state.pages,
          nodes: state.nodes,
          components: state.components,
        });
      },

      selectNode: (nodeId) => {
        if (nodeId === null) {
          useEditorUIStore.getState().selectNode(null);
          return;
        }
        useEditorUIStore
          .getState()
          .selectNode(get().nodes[nodeId] ? nodeId : null);
      },

      setHoveredNode: (nodeId) => {
        if (nodeId === null) {
          useEditorUIStore.getState().setHoveredNode(null);
          return;
        }
        useEditorUIStore
          .getState()
          .setHoveredNode(get().nodes[nodeId] ? nodeId : null);
      },

      setActiveBreakpoint: (breakpoint) => {
        useEditorUIStore.getState().setActiveBreakpoint(breakpoint);
      },
    })),
    {
      limit: 100,
      partialize: (state): TemporalDocumentSnapshot => ({
        projectName: state.projectName,
        activePageId: state.activePageId,
        breakpoints: state.breakpoints,
        tokens: state.tokens,
        pages: state.pages,
        nodes: state.nodes,
        components: state.components,
      }),
      equality: (pastState, currentState) =>
        pastState.nodes === currentState.nodes &&
        pastState.components === currentState.components &&
        pastState.pages === currentState.pages &&
        pastState.activePageId === currentState.activePageId &&
        pastState.tokens === currentState.tokens &&
        pastState.breakpoints === currentState.breakpoints &&
        pastState.projectName === currentState.projectName,
    },
  ),
);
