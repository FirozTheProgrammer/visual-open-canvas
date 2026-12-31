import type {
  BuilderNode,
  NodeAnimation,
  ProjectDocument,
} from '../types/builder';
import { getMotionCssVars } from '../utils/motionStyles';
import {
  compileStylePropsToCss,
  resolveBreakpointStyles,
  type ParentLayoutContext,
} from '../utils/resolveStyles';
import { buildTokenCssVars } from '../utils/tokenResolver';
import {
  collectGoogleFontUrls,
  createClassNameMap,
  cssPropsToDeclarations,
  escapeHtml,
  materializePageNodes,
  pageFilenameFromSlug,
  sanitizeEmbedHtmlString,
} from './compilerShared';
import { renderInlineIconSvg } from './iconSvgPaths';

const BASE_RESET_CSS = `*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; padding: 0; min-height: 100%; }
body { font-family: Inter, system-ui, -apple-system, sans-serif; -webkit-font-smoothing: antialiased; }
h1, h2, h3, h4, h5, h6, p, ul, ol, figure { margin: 0; }
img, svg { display: block; max-width: 100%; }
button, input, textarea, select { font: inherit; }`;

const MOTION_CSS = `@keyframes voc-enter {
  from { opacity: var(--voc-enter-from-opacity, 0); transform: var(--voc-enter-from-transform, none); }
  to { opacity: 1; transform: none; }
}
[data-voc-anim] { opacity: var(--voc-enter-from-opacity, 0); transform: var(--voc-enter-from-transform, none); }
[data-voc-anim].voc-in {
  animation: voc-enter var(--voc-enter-duration, 550ms) var(--voc-enter-easing, cubic-bezier(0.22, 1, 0.36, 1)) var(--voc-enter-delay, 0ms) both;
}
@media (prefers-reduced-motion: reduce) {
  [data-voc-anim] { opacity: 1 !important; transform: none !important; animation: none !important; }
}`;

export const MOTION_JS = `(function () {
  var els = document.querySelectorAll('[data-voc-anim]');
  if (!els.length) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.forEach(function (el) { el.classList.add('voc-in'); });
    return;
  }
  var onLoad = [];
  var inView = [];
  els.forEach(function (el) {
    if (el.getAttribute('data-voc-anim') === 'onLoad') onLoad.push(el);
    else inView.push(el);
  });
  if (onLoad.length) {
    requestAnimationFrame(function () {
      onLoad.forEach(function (el) { el.classList.add('voc-in'); });
    });
  }
  if (inView.length) {
    if (!('IntersectionObserver' in window)) {
      inView.forEach(function (el) { el.classList.add('voc-in'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var once = entry.target.getAttribute('data-voc-once') !== 'false';
        if (entry.isIntersecting) {
          entry.target.classList.add('voc-in');
          if (once) observer.unobserve(entry.target);
        } else if (!once) {
          entry.target.classList.remove('voc-in');
        }
      });
    }, { threshold: 0.12 });
    inView.forEach(function (el) { observer.observe(el); });
  }
})();`;

function formatCssRule(selector: string, decls: string[], indent = ''): string {
  if (decls.length === 0) return '';
  return `${indent}${selector} {\n${decls.map((d) => `${indent}  ${d}`).join('\n')}\n${indent}}`;
}

function buildMotionAttr(anim?: NodeAnimation): string {
  if (!anim || anim.preset === 'none') return '';
  const vars = getMotionCssVars(anim);
  const inline = Object.entries(vars)
    .map(([k, v]) => `${k}: ${v}`)
    .join('; ');
  const onceAttr = anim.trigger === 'inView' && anim.once === false ? ' data-voc-once="false"' : '';
  return ` data-voc-anim="${anim.trigger}"${onceAttr} style="${escapeHtml(inline)}"`;
}

function renderNodeHtml(
  nodeId: string,
  nodes: Record<string, BuilderNode>,
  classMap: Map<string, string>,
  depth: number,
): string {
  const node = nodes[nodeId];
  if (!node || node.hidden) return '';
  const pad = '  '.repeat(depth);
  const cls = classMap.get(node.id) ?? 'el-node';
  const motion = buildMotionAttr(node.animation);

  switch (node.type) {
    case 'frame':
    case 'stack': {
      const tag = node.props.tag ?? 'div';
      const children = node.childrenIds
        .map((cid) => renderNodeHtml(cid, nodes, classMap, depth + 1))
        .filter(Boolean)
        .join('\n');
      return children
        ? `${pad}<${tag} class="${cls}"${motion}>\n${children}\n${pad}</${tag}>`
        : `${pad}<${tag} class="${cls}"${motion}></${tag}>`;
    }
    case 'text': {
      const tag = node.props.tag ?? 'p';
      const text = escapeHtml(node.props.content).replace(/\n/g, '<br />');
      return `${pad}<${tag} class="${cls}"${motion}>${text}</${tag}>`;
    }
    case 'image':
      return `${pad}<img class="${cls}"${motion} src="${escapeHtml(node.props.src)}" alt="${escapeHtml(node.props.alt)}" loading="${node.props.loading ?? 'lazy'}" />`;
    case 'button': {
      const label = escapeHtml(node.props.label);
      if (node.props.href) {
        const target = node.props.target === '_blank' ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `${pad}<a class="${cls}"${motion} href="${escapeHtml(node.props.href)}"${target}>${label}</a>`;
      }
      return `${pad}<button class="${cls}"${motion} type="button">${label}</button>`;
    }
    case 'link': {
      const target = node.props.target === '_blank' ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `${pad}<a class="${cls}"${motion} href="${escapeHtml(node.props.href)}"${target}>${escapeHtml(node.props.label)}</a>`;
    }
    case 'icon':
      return `${pad}<span class="${cls}"${motion}>${renderInlineIconSvg(node.props.name, node.props.size ?? 20, node.props.strokeWidth ?? 2)}</span>`;
    case 'embed': {
      const safe = node.props.html ? sanitizeEmbedHtmlString(node.props.html) : '';
      if (safe) return `${pad}<div class="${cls}"${motion}>${safe}</div>`;
      if (node.props.url) {
        return `${pad}<div class="${cls}"${motion}><iframe src="${escapeHtml(node.props.url)}" title="${escapeHtml(node.props.title ?? 'Embed')}" style="width:100%;height:100%;border:0;"></iframe></div>`;
      }
      return `${pad}<div class="${cls}"${motion}></div>`;
    }
    case 'componentInstance':
      return '';
  }
}

function compilePageRules(
  doc: ProjectDocument,
  pageId: string,
  classMap: Map<string, string>,
  desktopRules: string[],
  tabletRules: string[],
  mobileRules: string[],
  stateRules: string[],
): { bodyHtml: string; nodes: Record<string, BuilderNode>; hasMotion: boolean } {
  const mat = materializePageNodes(doc, pageId);
  if (!mat) return { bodyHtml: '', nodes: {}, hasMotion: false };

  let hasMotion = false;
  const walkCss = (nodeId: string, parentLayout?: ParentLayoutContext) => {
    const node = mat.nodes[nodeId];
    if (!node || node.hidden) return;
    if (node.animation && node.animation.preset !== 'none') hasMotion = true;

    const cls = classMap.get(node.id) ?? 'el-node';
    const dCss = compileStylePropsToCss(node.styles.desktop, doc.tokens, {
      parentLayout,
      useCssVars: true,
    });
    const dDecls = cssPropsToDeclarations(dCss as Record<string, unknown>);
    if (node.states && (node.states.hover || node.states.active)) {
      const dur = node.states.transitionDurationMs ?? 200;
      const easing = node.states.transitionEasing ?? 'ease';
      dDecls.push(`transition: all ${dur}ms ${easing};`);
    }
    const dRule = formatCssRule(`.${cls}`, dDecls);
    if (dRule) desktopRules.push(dRule);

    if (node.states?.hover && Object.keys(node.states.hover).length > 0) {
      const hCss = compileStylePropsToCss(node.states.hover, doc.tokens, { useCssVars: true });
      const hRule = formatCssRule(`.${cls}:hover`, cssPropsToDeclarations(hCss as Record<string, unknown>));
      if (hRule) stateRules.push(hRule);
    }
    if (node.states?.active && Object.keys(node.states.active).length > 0) {
      const aCss = compileStylePropsToCss(node.states.active, doc.tokens, { useCssVars: true });
      const aRule = formatCssRule(`.${cls}:active`, cssPropsToDeclarations(aCss as Record<string, unknown>));
      if (aRule) stateRules.push(aRule);
    }

    if (node.styles.tablet && Object.keys(node.styles.tablet).length > 0) {
      const tCss = compileStylePropsToCss(node.styles.tablet, doc.tokens, { parentLayout, useCssVars: true });
      const tRule = formatCssRule(`.${cls}`, cssPropsToDeclarations(tCss as Record<string, unknown>), '  ');
      if (tRule) tabletRules.push(tRule);
    }
    if (node.styles.mobile && Object.keys(node.styles.mobile).length > 0) {
      const mCss = compileStylePropsToCss(node.styles.mobile, doc.tokens, { parentLayout, useCssVars: true });
      const mRule = formatCssRule(`.${cls}`, cssPropsToDeclarations(mCss as Record<string, unknown>), '  ');
      if (mRule) mobileRules.push(mRule);
    }

    const bp = resolveBreakpointStyles(node, 'desktop');
    const childParent: ParentLayoutContext = { display: bp.display, flexDirection: bp.flexDirection };
    for (const cid of node.childrenIds) walkCss(cid, childParent);
  };

  walkCss(mat.rootId);
  const bodyHtml = renderNodeHtml(mat.rootId, mat.nodes, classMap, 1);
  return { bodyHtml, nodes: mat.nodes, hasMotion };
}

function buildHeadMeta(doc: ProjectDocument, pageId: string, fontUrls: string[]): string {
  const page = doc.pages[pageId];
  const title = escapeHtml(page?.meta.title || doc.name);
  const desc = page?.meta.description ? escapeHtml(page.meta.description) : '';
  const ogImg = page?.meta.ogImage ? escapeHtml(page.meta.ogImage) : '';
  const lines = [
    '  <meta charset="UTF-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    `  <title>${title}</title>`,
    ...(desc ? [`  <meta name="description" content="${desc}" />`] : []),
    `  <meta property="og:title" content="${title}" />`,
    ...(desc ? [`  <meta property="og:description" content="${desc}" />`] : []),
    '  <meta property="og:type" content="website" />',
    ...(ogImg ? [`  <meta property="og:image" content="${ogImg}" />`] : []),
    ...fontUrls.flatMap((url) => [`  <link rel="preconnect" href="https://fonts.googleapis.com" />`, `  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />`, `  <link rel="stylesheet" href="${url}" />`]),
  ];
  // Deduplicate preconnect lines
  return Array.from(new Set(lines)).join('\n');
}

function assembleCss(doc: ProjectDocument, desktop: string[], states: string[], tablet: string[], mobile: string[], hasMotion: boolean): string {
  const vars = buildTokenCssVars(doc.tokens);
  const rootBlock = Object.keys(vars).length > 0 ? formatCssRule(':root', Object.entries(vars).map(([k, v]) => `${k}: ${v};`)) : '';
  return [
    BASE_RESET_CSS,
    rootBlock,
    desktop.join('\n\n'),
    states.join('\n\n'),
    tablet.length > 0 ? `@media (max-width: 1024px) {\n${tablet.join('\n\n')}\n}` : '',
    mobile.length > 0 ? `@media (max-width: 767px) {\n${mobile.join('\n\n')}\n}` : '',
    hasMotion ? MOTION_CSS : '',
  ].filter(Boolean).join('\n\n');
}

export interface CompiledPageOutput {
  filename: string;
  html: string;
  css: string;
  motionJs: string;
  fullHtml: string;
}

export function compilePageHtml(doc: ProjectDocument, pageId?: string): CompiledPageOutput {
  const id = pageId ?? doc.activePageId;
  const page = doc.pages[id];
  const mat = materializePageNodes(doc, id);
  const classMap = mat ? createClassNameMap(mat.nodes) : new Map<string, string>();
  const desktop: string[] = [];
  const tablet: string[] = [];
  const mobile: string[] = [];
  const states: string[] = [];
  const compiled = compilePageRules(doc, id, classMap, desktop, tablet, mobile, states);
  const css = assembleCss(doc, desktop, states, tablet, mobile, compiled.hasMotion);
  const fontUrls = collectGoogleFontUrls(compiled.nodes, doc);
  const headMeta = buildHeadMeta(doc, id, fontUrls);
  const motionJs = compiled.hasMotion ? MOTION_JS : '';
  const allPages = Object.keys(doc.pages);
  const filename = pageFilenameFromSlug(page?.slug ?? '/', allPages[0] === id);

  const html = `<!doctype html>\n<html lang="en">\n<head>\n${headMeta}\n  <link rel="stylesheet" href="./styles.css" />\n</head>\n<body>\n${compiled.bodyHtml}\n${motionJs ? '  <script src="./motion.js" defer></script>\n' : ''}</body>\n</html>\n`;
  const fullHtml = `<!doctype html>\n<html lang="en">\n<head>\n${headMeta}\n  <style>\n${css}\n  </style>\n</head>\n<body>\n${compiled.bodyHtml}\n${motionJs ? `  <script>\n${motionJs}\n  </script>\n` : ''}</body>\n</html>\n`;
  return { filename, html, css, motionJs, fullHtml };
}

export interface CompiledSiteFiles {
  pages: { pageId: string; filename: string; html: string }[];
  css: string;
  motionJs: string;
}

export function compileSiteFiles(doc: ProjectDocument): CompiledSiteFiles {
  const pageList = Object.values(doc.pages);
  const desktop: string[] = [];
  const tablet: string[] = [];
  const mobile: string[] = [];
  const states: string[] = [];
  let hasMotion = false;
  const pagesOut: { pageId: string; filename: string; html: string }[] = [];

  for (let i = 0; i < pageList.length; i += 1) {
    const page = pageList[i]!;
    const mat = materializePageNodes(doc, page.id);
    if (!mat) continue;
    const prefix = pageList.length > 1 ? `p${i + 1}-` : '';
    const classMap = new Map<string, string>();
    for (const [nid, cls] of createClassNameMap(mat.nodes)) {
      classMap.set(nid, `${prefix}${cls}`);
    }
    const res = compilePageRules(doc, page.id, classMap, desktop, tablet, mobile, states);
    if (res.hasMotion) hasMotion = true;
    const fontUrls = collectGoogleFontUrls(res.nodes, doc);
    const headMeta = buildHeadMeta(doc, page.id, fontUrls);
    const filename = pageFilenameFromSlug(page.slug, i === 0);
    const html = `<!doctype html>\n<html lang="en">\n<head>\n${headMeta}\n  <link rel="stylesheet" href="./styles.css" />\n</head>\n<body>\n${res.bodyHtml}\n${res.hasMotion ? '  <script src="./motion.js" defer></script>\n' : ''}</body>\n</html>\n`;
    pagesOut.push({ pageId: page.id, filename, html });
  }

  return {
    pages: pagesOut,
    css: assembleCss(doc, desktop, states, tablet, mobile, hasMotion),
    motionJs: hasMotion ? MOTION_JS : '',
  };
}
