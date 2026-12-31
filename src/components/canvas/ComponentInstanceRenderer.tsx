import { useRef, type CSSProperties, type ElementType, type MouseEvent } from 'react';
import { Component, Sparkles } from 'lucide-react';
import type {
  Breakpoint,
  BuilderNode,
  BuilderNodeOfType,
  ComponentDefinition,
  DesignTokens,
  InteractiveState,
} from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { mergeInstanceRootNode } from '../../utils/componentOps';
import {
  resolveBreakpointStyles,
  resolveStyles,
  type ParentLayoutContext,
} from '../../utils/resolveStyles';
import { ICON_REGISTRY } from './iconRegistry';
import { useNodeMotion } from './useNodeMotion';

function getOverriddenProp(
  component: ComponentDefinition,
  overrides: Record<string, string>,
  nodeId: string,
  field: 'content' | 'label' | 'src' | 'alt' | 'href',
  fallback: string,
): string {
  const exposed = component.exposedProps.find(
    (p) => p.nodeId === nodeId && p.field === field,
  );
  if (exposed && overrides[exposed.key] !== undefined) {
    return overrides[exposed.key] ?? fallback;
  }
  return fallback;
}

interface RenderNodeParams {
  node: BuilderNode;
  component: ComponentDefinition;
  components: Record<string, ComponentDefinition>;
  overrides: Record<string, string>;
  breakpoint: Breakpoint;
  tokens: DesignTokens;
  isPreviewMode: boolean;
  parentLayout?: ParentLayoutContext;
  visitedCompIds: Set<string>;
  isRoot?: boolean;
  rootProps?: {
    ref?: (el: HTMLElement | null) => void;
    dataAttrs?: { 'data-node-id': string; 'data-artboard-bp': Breakpoint };
    previewState?: InteractiveState;
    motionClassName?: string;
    motionStyle?: CSSProperties;
    onClick?: (e: MouseEvent<HTMLElement>) => void;
    onMouseOver?: (e: MouseEvent<HTMLElement>) => void;
    onMouseOut?: (e: MouseEvent<HTMLElement>) => void;
  };
}

function renderMasterNode(params: RenderNodeParams) {
  const {
    node, component, components, overrides, breakpoint,
    tokens, isPreviewMode, parentLayout, visitedCompIds, isRoot, rootProps,
  } = params;
  if (node.hidden) return null;

  const bpStyles = resolveBreakpointStyles(node, breakpoint);
  const baseStyle = resolveStyles(node, breakpoint, tokens, {
    parentLayout,
    useCssVars: true,
    previewState: isRoot ? rootProps?.previewState : 'default',
  });
  const style: CSSProperties = isRoot && rootProps?.motionStyle
    ? { ...baseStyle, ...rootProps.motionStyle }
    : baseStyle;

  const extraProps = isRoot
    ? {
        ref: rootProps?.ref,
        ...(rootProps?.dataAttrs ?? {}),
        className: rootProps?.motionClassName || undefined,
        onClick: rootProps?.onClick,
        onMouseOver: rootProps?.onMouseOver,
        onMouseOut: rootProps?.onMouseOut,
      }
    : {};

  const childParentLayout: ParentLayoutContext = {
    display: bpStyles.display,
    flexDirection: bpStyles.flexDirection,
  };

  switch (node.type) {
    case 'frame':
    case 'stack': {
      const Tag = (node.props.tag ?? 'div') as ElementType;
      return (
        <Tag key={node.id} {...extraProps} style={style}>
          {node.childrenIds.map((childId) => {
            const child = component.nodes[childId];
            if (!child) return null;
            return renderMasterNode({
              ...params,
              node: child,
              parentLayout: childParentLayout,
              isRoot: false,
              rootProps: undefined,
            });
          })}
        </Tag>
      );
    }

    case 'text': {
      const Tag = (node.props.tag ?? 'p') as ElementType;
      const content = getOverriddenProp(
        component, overrides, node.id, 'content', node.props.content,
      );
      const textStyle =
        content.includes('\n') && !style.whiteSpace
          ? { ...style, whiteSpace: 'pre-wrap' as const }
          : style;
      return (
        <Tag key={node.id} {...extraProps} style={textStyle}>
          {content}
        </Tag>
      );
    }

    case 'image': {
      const src = getOverriddenProp(component, overrides, node.id, 'src', node.props.src);
      const alt = getOverriddenProp(component, overrides, node.id, 'alt', node.props.alt);
      return <img key={node.id} {...extraProps} src={src} alt={alt} draggable={false} style={style} />;
    }

    case 'button': {
      const label = getOverriddenProp(component, overrides, node.id, 'label', node.props.label);
      return <button key={node.id} {...extraProps} type="button" style={style}>{label}</button>;
    }

    case 'link': {
      const label = getOverriddenProp(component, overrides, node.id, 'label', node.props.label);
      const href = getOverriddenProp(component, overrides, node.id, 'href', node.props.href);
      return (
        <a
          key={node.id}
          {...extraProps}
          href={href}
          target={isPreviewMode ? node.props.target : undefined}
          style={style}
          onClick={(e) => {
            if (!isPreviewMode) e.preventDefault();
            rootProps?.onClick?.(e);
          }}
        >
          {label}
        </a>
      );
    }

    case 'icon': {
      const IconComp = ICON_REGISTRY[node.props.name] ?? Sparkles;
      return (
        <span key={node.id} {...extraProps} style={style}>
          <IconComp
            size={node.props.size ?? 20}
            strokeWidth={node.props.strokeWidth ?? 2}
            style={{ pointerEvents: 'none', flexShrink: 0 }}
          />
        </span>
      );
    }

    case 'componentInstance': {
      const nestedComp = components[node.props.componentId];
      if (!nestedComp || visitedCompIds.has(nestedComp.id)) return null;
      const nestedRoot = nestedComp.nodes[nestedComp.rootNodeId];
      if (!nestedRoot) return null;
      const nextVisited = new Set(visitedCompIds);
      nextVisited.add(nestedComp.id);
      return renderMasterNode({
        ...params,
        node: mergeInstanceRootNode(nestedRoot, node),
        component: nestedComp,
        overrides: node.props.propOverrides ?? {},
        visitedCompIds: nextVisited,
        isRoot: false,
        rootProps: undefined,
      });
    }

    case 'embed':
      return (
        <div key={node.id} {...extraProps} style={style}>
          {node.props.title ?? 'Embedded Content'}
        </div>
      );
  }
}

export interface ComponentInstanceRendererProps {
  node: BuilderNodeOfType<'componentInstance'>;
  breakpoint: Breakpoint;
  parentLayout?: ParentLayoutContext;
  previewState: InteractiveState;
  onClick: (e: MouseEvent<HTMLElement>) => void;
  onMouseOver: (e: MouseEvent<HTMLElement>) => void;
  onMouseOut: (e: MouseEvent<HTMLElement>) => void;
}

export function ComponentInstanceRenderer({
  node, breakpoint, parentLayout, previewState, onClick, onMouseOver, onMouseOut,
}: ComponentInstanceRendererProps) {
  const components = useBuilderStore((s) => s.components);
  const tokens = useBuilderStore((s) => s.tokens);
  const isPreviewMode = useEditorUIStore((s) => s.isPreviewMode);
  const rootRef = useRef<HTMLElement | null>(null);

  const component = components[node.props.componentId];
  const masterRoot = component?.nodes[component.rootNodeId];
  const mergedRoot = masterRoot ? mergeInstanceRootNode(masterRoot, node) : undefined;

  const { motionClassName, motionStyle } = useNodeMotion({
    nodeId: node.id,
    animation: mergedRoot?.animation,
    isPreviewMode,
    elementRef: rootRef,
  });

  if (!component || !mergedRoot) {
    return (
      <div
        data-node-id={node.id}
        data-artboard-bp={breakpoint}
        onClick={onClick}
        onMouseOver={onMouseOver}
        onMouseOut={onMouseOut}
        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-purple-500/50 bg-purple-500/10 px-3 py-2 text-xs text-purple-300"
      >
        <Component className="h-3.5 w-3.5" />
        <span>Missing Component</span>
      </div>
    );
  }

  return renderMasterNode({
    node: mergedRoot,
    component,
    components,
    overrides: node.props.propOverrides ?? {},
    breakpoint,
    tokens,
    isPreviewMode,
    parentLayout,
    visitedCompIds: new Set([component.id]),
    isRoot: true,
    rootProps: {
      ref: (el) => { rootRef.current = el; },
      dataAttrs: { 'data-node-id': node.id, 'data-artboard-bp': breakpoint },
      previewState,
      motionClassName,
      motionStyle,
      onClick,
      onMouseOver,
      onMouseOut,
    },
  });
}
