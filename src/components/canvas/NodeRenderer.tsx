import {
  useEffect,
  useRef,
  type ClipboardEvent,
  type CSSProperties,
  type ElementType,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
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
import { renderSanitizedHtml } from '../../utils/sanitizeHtml';
import { ComponentInstanceRenderer } from './ComponentInstanceRenderer';
import { useNodeMotion } from './useNodeMotion';

function SanitizedEmbed({
  html,
  interactive,
}: {
  html: string;
  interactive: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    renderSanitizedHtml(el, html);
  }, [html]);

  return (
    <div
      ref={ref}
      style={{
        width: '100%',
        height: '100%',
        pointerEvents: interactive ? 'auto' : 'none',
      }}
    />
  );
}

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

interface InlineEditableNodeProps {
  as: ElementType;
  dataAttrs: {
    'data-node-id': string;
    'data-artboard-bp': Breakpoint;
  };
  style: CSSProperties;
  initialText: string;
  multiline: boolean;
  onCommit: (nextText: string) => void;
  onCancel: () => void;
}

function readEditableText(el: HTMLElement, multiline: boolean): string {
  if (el.textContent === '') return '';
  const normalized = el.innerText.replace(/\r\n/g, '\n');
  if (!multiline) {
    return normalized.replace(/\n+/g, ' ');
  }
  // Remove a single trailing newline that some browsers append for an empty last line
  return normalized.endsWith('\n') ? normalized.slice(0, -1) : normalized;
}

function InlineEditableNode({
  as: Component,
  dataAttrs,
  style,
  initialText,
  multiline,
  onCommit,
  onCancel,
}: InlineEditableNodeProps) {
  const elRef = useRef<HTMLElement | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    el.textContent = initialText;
    el.focus({ preventScroll: true });

    const selection = window.getSelection();
    if (selection) {
      const range = document.createRange();
      range.selectNodeContents(el);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }, [initialText]);

  const commit = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const el = elRef.current;
    onCommit(el ? readEditableText(el, multiline) : initialText);
  };

  const cancel = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (elRef.current) {
      elRef.current.textContent = initialText;
    }
    onCancel();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    event.stopPropagation();

    if (event.key === 'Enter') {
      // IME-safe enter commit (handles Safari out-of-order compositionend via keyCode 229)
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) {
        return;
      }
      if (multiline && event.shiftKey) {
        return;
      }
      event.preventDefault();
      commit();
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      cancel();
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLElement>) => {
    event.preventDefault();
    const rawText = event.clipboardData.getData('text/plain');
    const textToInsert = multiline ? rawText : rawText.replace(/\r?\n+/g, ' ');
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    range.deleteContents();
    const textNode = document.createTextNode(textToInsert);
    range.insertNode(textNode);
    range.setStartAfter(textNode);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
  };

  const stop = (event: MouseEvent<HTMLElement> | PointerEvent<HTMLElement>) => {
    event.stopPropagation();
  };

  const editableStyle: CSSProperties = {
    ...style,
    outline: 'none',
    cursor: 'text',
    userSelect: 'text',
    WebkitUserSelect: 'text',
    whiteSpace: multiline ? (style.whiteSpace ?? 'pre-wrap') : style.whiteSpace,
    minWidth: style.minWidth ?? '1ch',
    minHeight: style.minHeight ?? '1em',
  };

  return (
    <Component
      ref={elRef}
      {...dataAttrs}
      role="textbox"
      aria-multiline={multiline || undefined}
      contentEditable
      suppressContentEditableWarning
      style={editableStyle}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      onBlur={commit}
      onPointerDown={stop}
      onMouseDown={stop}
      onClick={stop}
      onDoubleClick={stop}
    />
  );
}

export function NodeRenderer({
  nodeId,
  breakpoint,
  parentLayout,
}: NodeRendererProps) {
  const node = useBuilderStore((s) => s.nodes[nodeId]);
  const tokens = useBuilderStore((s) => s.tokens);
  const isPreviewMode = useEditorUIStore((s) => s.isPreviewMode);
  const isEditing = useEditorUIStore(
    (s) => s.editingNodeId === nodeId && s.activeBreakpoint === breakpoint,
  );
  const previewState = useEditorUIStore((s) =>
    !s.isPreviewMode && s.selectedNodeId === nodeId ? s.activeState : 'default',
  );
  const nodeRef = useRef<HTMLElement | null>(null);
  const { motionClassName, motionStyle } = useNodeMotion({
    nodeId,
    animation: node?.animation,
    isPreviewMode,
    elementRef: nodeRef,
  });

  if (!node || node.hidden) {
    return null;
  }

  const bpStyles = resolveBreakpointStyles(node, breakpoint);
  const rawStyle = resolveStyles(node, breakpoint, tokens, {
    parentLayout,
    useCssVars: true,
    previewState,
  });

  // Ensure root page frame renders against a stable 900px artboard viewport baseline
  // rather than the host browser window's 100vh when scaled inside the infinite canvas.
  const baseStyle: CSSProperties =
    node.parentId === null && rawStyle.minHeight === '100vh'
      ? { ...rawStyle, minHeight: '900px' }
      : rawStyle;
  const style: CSSProperties = isEditing
    ? baseStyle
    : { ...baseStyle, ...motionStyle };
  const motionClass = !isEditing && motionClassName ? motionClassName : undefined;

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

  const handleDoubleClick = (event: MouseEvent<HTMLElement>) => {
    if (isPreviewMode || node.locked) return;
    if (node.type !== 'text' && node.type !== 'button' && node.type !== 'link') {
      return;
    }
    event.stopPropagation();
    event.preventDefault();
    const ui = useEditorUIStore.getState();
    ui.selectNode(node.id);
    ui.setActiveBreakpoint(breakpoint);
    ui.setEditingNodeId(node.id);
  };

  const dataAttrs = {
    'data-node-id': node.id,
    'data-artboard-bp': breakpoint,
  };
  const setNodeRef = (el: HTMLElement | null) => {
    nodeRef.current = el;
  };

  switch (node.type) {
    case 'componentInstance': {
      return (
        <ComponentInstanceRenderer
          node={node}
          breakpoint={breakpoint}
          parentLayout={parentLayout}
          previewState={previewState}
          onClick={handleClick}
          onMouseOver={handleMouseOver}
          onMouseOut={handleMouseOut}
        />
      );
    }

    case 'frame':
    case 'stack': {
      const Tag = (node.props.tag ?? 'div') as ElementType;
      return (
        <Tag
          ref={setNodeRef}
          {...dataAttrs}
          className={motionClass}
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
      if (isEditing && !isPreviewMode && !node.locked) {
        return (
          <InlineEditableNode
            as={Tag}
            dataAttrs={dataAttrs}
            style={style}
            initialText={node.props.content}
            multiline={true}
            onCommit={(nextText) => {
              if (nextText !== node.props.content) {
                useBuilderStore
                  .getState()
                  .updateNodeProps(node.id, { content: nextText });
              }
              useEditorUIStore.getState().setEditingNodeId(null);
            }}
            onCancel={() => {
              useEditorUIStore.getState().setEditingNodeId(null);
            }}
          />
        );
      }
      const textStyle: CSSProperties =
        node.props.content.includes('\n') && !style.whiteSpace
          ? { ...style, whiteSpace: 'pre-wrap' }
          : style;
      return (
        <Tag
          ref={setNodeRef}
          {...dataAttrs}
          className={motionClass}
          style={textStyle}
          onClick={handleClick}
          onDoubleClick={handleDoubleClick}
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
          ref={setNodeRef}
          {...dataAttrs}
          className={motionClass}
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
      if (isEditing && !isPreviewMode && !node.locked) {
        return (
          <InlineEditableNode
            as="div"
            dataAttrs={dataAttrs}
            style={style}
            initialText={node.props.label}
            multiline={false}
            onCommit={(nextLabel) => {
              if (nextLabel !== node.props.label) {
                useBuilderStore
                  .getState()
                  .updateNodeProps(node.id, { label: nextLabel });
              }
              useEditorUIStore.getState().setEditingNodeId(null);
            }}
            onCancel={() => {
              useEditorUIStore.getState().setEditingNodeId(null);
            }}
          />
        );
      }
      return (
        <button
          ref={setNodeRef}
          {...dataAttrs}
          className={motionClass}
          type="button"
          disabled={isPreviewMode ? Boolean(node.props.disabled) : false}
          style={style}
          onClick={handleClick}
          onDoubleClick={handleDoubleClick}
          onMouseOver={handleMouseOver}
          onMouseOut={handleMouseOut}
        >
          {node.props.label}
        </button>
      );
    }

    case 'link': {
      if (isEditing && !isPreviewMode && !node.locked) {
        return (
          <InlineEditableNode
            as="span"
            dataAttrs={dataAttrs}
            style={style}
            initialText={node.props.label}
            multiline={false}
            onCommit={(nextLabel) => {
              if (nextLabel !== node.props.label) {
                useBuilderStore
                  .getState()
                  .updateNodeProps(node.id, { label: nextLabel });
              }
              useEditorUIStore.getState().setEditingNodeId(null);
            }}
            onCancel={() => {
              useEditorUIStore.getState().setEditingNodeId(null);
            }}
          />
        );
      }
      return (
        <a
          ref={setNodeRef}
          {...dataAttrs}
          className={motionClass}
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
          onDoubleClick={handleDoubleClick}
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
          ref={setNodeRef}
          {...dataAttrs}
          className={motionClass}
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
      const hasHtml = Boolean(node.props.html && node.props.html.trim().length > 0);
      return (
        <div
          ref={setNodeRef}
          {...dataAttrs}
          className={motionClass}
          style={style}
          onClick={handleClick}
          onMouseOver={handleMouseOver}
          onMouseOut={handleMouseOut}
        >
          {hasHtml ? (
            <SanitizedEmbed
              html={node.props.html ?? ''}
              interactive={isPreviewMode}
            />
          ) : node.props.url ? (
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
