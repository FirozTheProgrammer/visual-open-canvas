import type {
  Breakpoint,
  BuilderNode,
  InteractiveState,
  StyleProps,
} from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { mergeInstanceRootNode } from '../../utils/componentOps';
import { resolveBreakpointStyles } from '../../utils/resolveStyles';
import { isStyleOverridden } from './inspectorHelpers';

export interface InspectorStyleContext {
  styles: StyleProps;
  activeBreakpoint: Breakpoint;
  activeState: InteractiveState;
  patch: (partial: Partial<StyleProps>) => void;
  reset: (keys: keyof StyleProps | (keyof StyleProps)[]) => void;
  hasOverride: (keys: keyof StyleProps | (keyof StyleProps)[]) => boolean;
}

/**
 * Unifies breakpoint style editing (`activeState === 'default'`) and
 * interactive state editing (`activeState === 'hover' | 'active'`) across
 * all inspector sections.
 */
export function useInspectorStyleContext(
  node: BuilderNode,
): InspectorStyleContext {
  const updateNodeStyle = useBuilderStore((s) => s.updateNodeStyle);
  const resetNodeStyleProp = useBuilderStore((s) => s.resetNodeStyleProp);
  const updateNodeStateStyle = useBuilderStore((s) => s.updateNodeStateStyle);
  const resetNodeStateStyleProp = useBuilderStore(
    (s) => s.resetNodeStateStyleProp,
  );
  const components = useBuilderStore((s) => s.components);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);
  const activeState = useEditorUIStore((s) => s.activeState);

  // For component instances, display master root styles overlaid with instance overrides
  const effectiveNode =
    node.type === 'componentInstance' &&
    components[node.props.componentId]?.nodes[
      components[node.props.componentId]!.rootNodeId
    ]
      ? mergeInstanceRootNode(
          components[node.props.componentId]!.nodes[
            components[node.props.componentId]!.rootNodeId
          ]!,
          node,
        )
      : node;

  const baseStyles = resolveBreakpointStyles(effectiveNode, activeBreakpoint);
  const stateOverrides =
    activeState === 'default' ? undefined : node.states?.[activeState];
  const mergedMasterState =
    activeState === 'default'
      ? undefined
      : effectiveNode.states?.[activeState];

  const styles: StyleProps =
    activeState === 'default'
      ? baseStyles
      : { ...baseStyles, ...(mergedMasterState ?? {}) };

  const patch = (partial: Partial<StyleProps>) => {
    if (activeState === 'default') {
      updateNodeStyle(node.id, partial, activeBreakpoint);
    } else {
      updateNodeStateStyle(node.id, activeState, partial);
    }
  };

  const reset = (keys: keyof StyleProps | (keyof StyleProps)[]) => {
    if (activeState === 'default') {
      resetNodeStyleProp(node.id, keys, activeBreakpoint);
    } else {
      resetNodeStateStyleProp(node.id, activeState, keys);
    }
  };

  const hasOverride = (keys: keyof StyleProps | (keyof StyleProps)[]) => {
    if (activeState === 'default') {
      return isStyleOverridden(node, activeBreakpoint, keys);
    }
    if (!stateOverrides) return false;
    const list = Array.isArray(keys) ? keys : [keys];
    return list.some((key) => stateOverrides[key] !== undefined);
  };

  return {
    styles,
    activeBreakpoint,
    activeState,
    patch,
    reset,
    hasOverride,
  };
}
