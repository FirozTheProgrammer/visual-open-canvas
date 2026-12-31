import type {
  BuilderNode,
  DesignTokens,
  ProjectDocument,
  StyleProps,
} from '../types/builder';
import { resolveColorToken, resolveTextStyleToken } from '../utils/tokenResolver';
import { escapeHtml, materializePageNodes } from './compilerShared';

function px(val: number): string {
  return `${val}px`;
}

function toTwColor(val: string | undefined, tokens: DesignTokens): string | undefined {
  const resolved = resolveColorToken(val, tokens);
  if (!resolved) return undefined;
  return resolved.replace(/\s+/g, '');
}

function styleToTailwindClasses(
  raw: StyleProps,
  tokens: DesignTokens,
  prefix = '',
): string[] {
  const cls: string[] = [];
  const add = (c: string) => cls.push(prefix ? `${prefix}${c}` : c);
  const textTok = resolveTextStyleToken(raw.textStyle, tokens);
  const s: StyleProps = textTok ? { ...textTok, ...raw } : raw;

  if (s.display === 'flex') add('flex');
  else if (s.display === 'inline-flex') add('inline-flex');
  else if (s.display === 'grid') add('grid');
  else if (s.display === 'block') add('block');
  else if (s.display === 'none') add('hidden');

  if (s.position) add(s.position);
  if (s.zIndex !== undefined) add(`z-[${s.zIndex}]`);
  if (s.flexDirection === 'row') add('flex-row');
  else if (s.flexDirection === 'column') add('flex-col');
  else if (s.flexDirection === 'row-reverse') add('flex-row-reverse');
  else if (s.flexDirection === 'column-reverse') add('flex-col-reverse');
  if (s.flexWrap === 'wrap') add('flex-wrap');
  else if (s.flexWrap === 'nowrap') add('flex-nowrap');

  const jcMap: Record<string, string> = {
    'flex-start': 'justify-start', center: 'justify-center', 'flex-end': 'justify-end',
    'space-between': 'justify-between', 'space-around': 'justify-around', 'space-evenly': 'justify-evenly',
  };
  if (s.justifyContent && jcMap[s.justifyContent]) add(jcMap[s.justifyContent]!);

  const aiMap: Record<string, string> = {
    'flex-start': 'items-start', center: 'items-center', 'flex-end': 'items-end',
    stretch: 'items-stretch', baseline: 'items-baseline',
  };
  if (s.alignItems && aiMap[s.alignItems]) add(aiMap[s.alignItems]!);

  if (s.gap !== undefined) add(`gap-[${px(s.gap)}]`);
  if (s.rowGap !== undefined) add(`gap-y-[${px(s.rowGap)}]`);
  if (s.columnGap !== undefined) add(`gap-x-[${px(s.columnGap)}]`);
  if (s.gridColumns) add(`grid-cols-${s.gridColumns}`);
  else if (s.gridTemplateColumns) {
    const m = s.gridTemplateColumns.match(/^repeat\((\d+),/i);
    add(m ? `grid-cols-${m[1]}` : `grid-cols-[${s.gridTemplateColumns.replace(/\s+/g, '_')}]`);
  }

  const sizeClass = (axis: 'w' | 'h' | 'min-w' | 'max-w' | 'min-h' | 'max-h', val: StyleProps['width']) => {
    if (!val) return;
    if (val.mode === 'fill') add(`${axis}-full`);
    else if (val.mode === 'hug') add(`${axis}-fit`);
    else if (val.mode === 'fixed') add(`${axis}-[${px(val.value)}]`);
    else if (val.mode === 'relative') add(`${axis}-[${val.value}${val.unit}]`);
  };
  sizeClass('w', s.width);
  sizeClass('h', s.height);
  sizeClass('min-w', s.minWidth);
  sizeClass('max-w', s.maxWidth);
  sizeClass('min-h', s.minHeight);
  sizeClass('max-h', s.maxHeight);
  if (s.aspectRatio) add(`aspect-[${s.aspectRatio.replace(/\s+/g, '')}]`);

  if (s.padding) {
    const { top, right, bottom, left } = s.padding;
    if (top === right && right === bottom && bottom === left) add(`p-[${px(top)}]`);
    else add(`pt-[${px(top)}] pr-[${px(right)}] pb-[${px(bottom)}] pl-[${px(left)}]`);
  }
  if (s.margin) {
    const { top, right, bottom, left } = s.margin;
    if (top === right && right === bottom && bottom === left) add(`m-[${px(top)}]`);
    else add(`mt-[${px(top)}] mr-[${px(right)}] mb-[${px(bottom)}] ml-[${px(left)}]`);
  }

  if (s.fontSize !== undefined) add(`text-[${px(s.fontSize)}]`);
  if (s.fontWeight !== undefined) add(`font-[${s.fontWeight}]`);
  if (s.lineHeight !== undefined) add(`leading-[${s.lineHeight}]`);
  if (s.letterSpacing !== undefined) add(`tracking-[${px(s.letterSpacing)}]`);
  if (s.textAlign) add(`text-${s.textAlign}`);
  if (s.textTransform === 'uppercase') add('uppercase');
  else if (s.textTransform === 'lowercase') add('lowercase');
  else if (s.textTransform === 'capitalize') add('capitalize');
  if (s.textDecoration === 'underline') add('underline');
  else if (s.textDecoration === 'line-through') add('line-through');
  else if (s.textDecoration === 'none') add('no-underline');

  const color = toTwColor(s.color, tokens);
  if (color) add(`text-[${color}]`);

  if (s.background?.type === 'solid') {
    const bg = toTwColor(s.background.color, tokens);
    if (bg) add(`bg-[${bg}]`);
  } else if (s.background?.type === 'linear-gradient') {
    const stops = s.background.stops
      .map((st) => `${toTwColor(st.color, tokens) ?? 'transparent'}_${st.position}%`)
      .join(',');
    add(`bg-[linear-gradient(${s.background.angle}deg,${stops})]`);
  } else if (s.background?.type === 'image' && s.background.src) {
    add(`bg-[${'url'}('${s.background.src}')]`);
    add(s.background.size === 'contain' ? 'bg-contain' : 'bg-cover');
    add('bg-center');
  }

  if (s.border && s.border.style !== 'none' && s.border.width > 0) {
    add(`border-[${px(s.border.width)}]`);
    add(`border-${s.border.style}`);
    const bc = toTwColor(s.border.color, tokens);
    if (bc) add(`border-[${bc}]`);
  }
  if (s.borderRadius !== undefined) {
    if (typeof s.borderRadius === 'number') {
      add(s.borderRadius >= 999 ? 'rounded-full' : `rounded-[${px(s.borderRadius)}]`);
    } else {
      const r = s.borderRadius;
      add(`rounded-tl-[${px(r.topLeft)}] rounded-tr-[${px(r.topRight)}] rounded-br-[${px(r.bottomRight)}] rounded-bl-[${px(r.bottomLeft)}]`);
    }
  }
  if (s.opacity !== undefined) add(`opacity-[${s.opacity}]`);
  if (s.overflow) add(`overflow-${s.overflow}`);
  if (s.objectFit) add(`object-${s.objectFit}`);
  if (s.cursor) add(`cursor-${s.cursor}`);
  if (s.effects?.backdropBlur) add(`backdrop-blur-[${px(s.effects.backdropBlur)}]`);
  if (s.effects?.shadows && s.effects.shadows.length > 0) {
    const sh = s.effects.shadows
      .filter((x) => x.enabled !== false)
      .map((x) => `${x.type === 'inner' ? 'inset_' : ''}${x.x}px_${x.y}px_${x.blur}px_${x.spread}px_${toTwColor(x.color, tokens) ?? 'rgba(0,0,0,0.25)'}`)
      .join(',');
    if (sh) add(`shadow-[${sh}]`);
  }
  return cls;
}

function buildClassName(node: BuilderNode, tokens: DesignTokens): string {
  const parts: string[] = [
    ...styleToTailwindClasses(node.styles.desktop, tokens),
    ...(node.styles.tablet ? styleToTailwindClasses(node.styles.tablet, tokens, 'max-lg:') : []),
    ...(node.styles.mobile ? styleToTailwindClasses(node.styles.mobile, tokens, 'max-md:') : []),
  ];
  if (node.states && (node.states.hover || node.states.active)) {
    parts.push('transition-all', `duration-[${node.states.transitionDurationMs ?? 200}ms]`);
    if (node.states.hover) parts.push(...styleToTailwindClasses(node.states.hover, tokens, 'hover:'));
    if (node.states.active) parts.push(...styleToTailwindClasses(node.states.active, tokens, 'active:'));
  }
  return parts.join(' ');
}

function renderNodeJsx(
  nodeId: string,
  nodes: Record<string, BuilderNode>,
  tokens: DesignTokens,
  depth: number,
): string {
  const node = nodes[nodeId];
  if (!node || node.hidden) return '';
  const pad = '  '.repeat(depth);
  const className = buildClassName(node, tokens);
  const clsAttr = className ? ` className="${className}"` : '';

  switch (node.type) {
    case 'frame':
    case 'stack': {
      const tag = node.props.tag ?? 'div';
      const children = node.childrenIds
        .map((cid) => renderNodeJsx(cid, nodes, tokens, depth + 1))
        .filter(Boolean)
        .join('\n');
      return children
        ? `${pad}<${tag}${clsAttr}>\n${children}\n${pad}</${tag}>`
        : `${pad}<${tag}${clsAttr} />`;
    }
    case 'text': {
      const tag = node.props.tag ?? 'p';
      return `${pad}<${tag}${clsAttr}>${escapeHtml(node.props.content)}</${tag}>`;
    }
    case 'image':
      return `${pad}<img${clsAttr} src="${escapeHtml(node.props.src)}" alt="${escapeHtml(node.props.alt)}" />`;
    case 'button':
      return `${pad}<button type="button"${clsAttr}>${escapeHtml(node.props.label)}</button>`;
    case 'link':
      return `${pad}<a href="${escapeHtml(node.props.href)}"${clsAttr}>${escapeHtml(node.props.label)}</a>`;
    case 'icon':
      return `${pad}<span${clsAttr} aria-hidden="true">{/* Icon: ${node.props.name} */}</span>`;
    case 'embed':
      return `${pad}<div${clsAttr}>{/* Embed: ${escapeHtml(node.props.title ?? 'Custom')} */}</div>`;
    case 'componentInstance':
      return '';
  }
}

export function compilePageReact(doc: ProjectDocument, pageId?: string): string {
  const id = pageId ?? doc.activePageId;
  const page = doc.pages[id];
  const mat = materializePageNodes(doc, id);
  if (!mat || !page) return '// Unable to compile page';

  const compBase = page.name
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('') || 'Home';

  const body = renderNodeJsx(mat.rootId, mat.nodes, doc.tokens, 2);
  return `export default function ${compBase}Page() {\n  return (\n${body}\n  );\n}\n`;
}
