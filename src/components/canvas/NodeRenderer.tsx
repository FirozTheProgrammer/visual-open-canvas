import type { CSSProperties, ElementType, MouseEvent } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  ChevronRight,
  Code,
  Cpu,
  ExternalLink,
  Globe,
  Heart,
  Layers,
  LayoutGrid,
  Menu,
  Palette,
  Play,
  Rocket,
  Search,
  Shield,
  Sparkles,
  Star,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Breakpoint } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import {
  resolveBreakpointStyles,
  resolveStyles,
  type ParentLayoutContext,
} from '../../utils/resolveStyles';

const ICON_REGISTRY: Record<string, LucideIcon> = {
  ArrowRight,
  Bell,
  Check,
  ChevronRight,
  Code,
  Cpu,
  ExternalLink,
  Globe,
  Heart,
  Layers,
  LayoutGrid,
  Menu,
  Palette,
  Play,
  Rocket,
  Search,
  Shield,
  Sparkles,
  Star,
  Zap,
};

export interface NodeRendererProps {
  nodeId: string;
  breakpoint: Breakpoint;
  parentLayout?: ParentLayoutContext;
}

export function NodeRenderer({
  nodeId,
  breakpoint,
  parentLayout,
}: NodeRendererProps) {
  const node = useBuilderStore((s) => s.nodes[nodeId]);
  const tokens = useBuilderStore((s) => s.tokens);
  const isPreviewMode = useEditorUIStore((s) => s.isPreviewMode);

  if (!node || node.hidden) {
    return null;
  }

  const bpStyles = resolveBreakpointStyles(node, breakpoint);
  const rawStyle = resolveStyles(node, breakpoint, tokens, {
    parentLayout,
    useCssVars: true,
  });

  // Ensure root page frame renders against a stable 900px artboard viewport baseline
  // rather than the host browser window's 100vh when scaled inside the infinite canvas.
  const style: CSSProperties =
    node.parentId === null && rawStyle.minHeight === '100vh'
      ? { ...rawStyle, minHeight: '900px' }
      : rawStyle;

  const childParentLayout: ParentLayoutContext = {
    display: bpStyles.display,
    flexDirection: bpStyles.flexDirection,
  };

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (isPreviewMode) return;
    event.stopPropagation();
    const ui = useEditorUIStore.getState();
    ui.selectNode(node.id);
    ui.setActiveBreakpoint(breakpoint);
  };

  const handleMouseOver = (event: MouseEvent<HTMLElement>) => {
    if (isPreviewMode) return;
    event.stopPropagation();
    const ui = useEditorUIStore.getState();
    if (ui.hoveredNodeId !== node.id) {
      ui.setHoveredNode(node.id);
    }
  };

  const handleMouseOut = (event: MouseEvent<HTMLElement>) => {
    if (isPreviewMode) return;
    event.stopPropagation();
    const ui = useEditorUIStore.getState();
    if (ui.hoveredNodeId === node.id) {
      ui.setHoveredNode(null);
    }
  };

  const dataAttrs = {
    'data-node-id': node.id,
    'data-artboard-bp': breakpoint,
  };

  switch (node.type) {
    case 'frame':
    case 'stack': {
      const Tag = (node.props.tag ?? 'div') as ElementType;
      return (
        <Tag
          {...dataAttrs}
          style={style}
          onClick={handleClick}
          onMouseOver={handleMouseOver}
          onMouseOut={handleMouseOut}
        >
          {node.childrenIds.map((childId) => (
            <NodeRenderer
              key={childId}
              nodeId={childId}
              breakpoint={breakpoint}
              parentLayout={childParentLayout}
            />
          ))}
        </Tag>
      );
    }

    case 'text': {
      const Tag = (node.props.tag ?? 'p') as ElementType;
      return (
        <Tag
          {...dataAttrs}
          style={style}
          onClick={handleClick}
          onMouseOver={handleMouseOver}
          onMouseOut={handleMouseOut}
        >
          {node.props.content}
        </Tag>
      );
    }

    case 'image': {
      return (
        <img
          {...dataAttrs}
          src={node.props.src}
          alt={node.props.alt}
          loading={node.props.loading ?? 'lazy'}
          draggable={false}
          style={style}
          onClick={handleClick}
          onMouseOver={handleMouseOver}
          onMouseOut={handleMouseOut}
        />
      );
    }

    case 'button': {
      return (
        <button
          {...dataAttrs}
          type="button"
          disabled={isPreviewMode ? Boolean(node.props.disabled) : false}
          style={style}
          onClick={handleClick}
          onMouseOver={handleMouseOver}
          onMouseOut={handleMouseOut}
        >
          {node.props.label}
        </button>
      );
    }

    case 'link': {
      return (
        <a
          {...dataAttrs}
          href={node.props.href}
          target={isPreviewMode ? node.props.target : undefined}
          rel={node.props.rel}
          style={style}
          onClick={(event) => {
            if (!isPreviewMode) {
              event.preventDefault();
              handleClick(event);
            }
          }}
          onMouseOver={handleMouseOver}
          onMouseOut={handleMouseOut}
        >
          {node.props.label}
        </a>
      );
    }

    case 'icon': {
      const IconComponent = ICON_REGISTRY[node.props.name] ?? Sparkles;
      return (
        <span
          {...dataAttrs}
          style={style}
          onClick={handleClick}
          onMouseOver={handleMouseOver}
          onMouseOut={handleMouseOut}
        >
          <IconComponent
            size={node.props.size ?? 20}
            strokeWidth={node.props.strokeWidth ?? 2}
            style={{ pointerEvents: 'none', flexShrink: 0 }}
          />
        </span>
      );
    }

    case 'embed': {
      return (
        <div
          {...dataAttrs}
          style={style}
          onClick={handleClick}
          onMouseOver={handleMouseOver}
          onMouseOut={handleMouseOut}
        >
          {node.props.url ? (
            <iframe
              src={node.props.url}
              title={node.props.title ?? 'Embedded Content'}
              style={{
                width: '100%',
                height: '100%',
                border: 0,
                pointerEvents: isPreviewMode ? 'auto' : 'none',
              }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.04)',
                color: '#a1a1aa',
                fontSize: '13px',
                fontFamily: 'Inter, system-ui, sans-serif',
              }}
            >
              {node.props.title ?? 'Embedded Content'}
            </div>
          )}
        </div>
      );
    }
  }
}
