const ALLOWED_TAGS = new Set([
  'div',
  'span',
  'p',
  'a',
  'strong',
  'em',
  'b',
  'i',
  'u',
  's',
  'br',
  'hr',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'pre',
  'code',
  'img',
  'figure',
  'figcaption',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'svg',
  'path',
  'circle',
  'rect',
  'line',
  'polyline',
  'polygon',
  'g',
  'defs',
  'lineargradient',
  'stop',
  'video',
  'audio',
  'source',
]);

const SVG_TAGS = new Set([
  'svg',
  'path',
  'circle',
  'rect',
  'line',
  'polyline',
  'polygon',
  'g',
  'defs',
  'lineargradient',
  'stop',
]);

const ALLOWED_ATTRS = new Set([
  'class',
  'id',
  'title',
  'alt',
  'src',
  'href',
  'target',
  'rel',
  'width',
  'height',
  'loading',
  'decoding',
  'controls',
  'muted',
  'loop',
  'playsinline',
  'poster',
  'type',
  'colspan',
  'rowspan',
  'viewbox',
  'fill',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'd',
  'cx',
  'cy',
  'r',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'rx',
  'ry',
  'points',
  'offset',
  'stop-color',
  'stop-opacity',
  'transform',
  'opacity',
  'xmlns',
]);

const URL_ATTRS = new Set(['href', 'src', 'poster']);

function isSafeUrl(raw: string): boolean {
  const normalized = raw.replace(/[\u0000-\u0020]+/g, '').toLowerCase();
  if (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:text/html') ||
    normalized.startsWith('data:image/svg+xml')
  ) {
    return false;
  }
  return true;
}

function cloneSafeNode(node: Node): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return document.createTextNode(node.textContent ?? '');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as Element;
  const tagLower = el.tagName.toLowerCase();
  if (!ALLOWED_TAGS.has(tagLower)) {
    return null;
  }

  const safeEl = SVG_TAGS.has(tagLower)
    ? document.createElementNS('http://www.w3.org/2000/svg', el.tagName)
    : document.createElement(tagLower);

  for (const attr of Array.from(el.attributes)) {
    const nameLower = attr.name.toLowerCase();
    if (nameLower.startsWith('on')) continue;
    if (!ALLOWED_ATTRS.has(nameLower) && !nameLower.startsWith('aria-')) {
      continue;
    }
    if (URL_ATTRS.has(nameLower) && !isSafeUrl(attr.value)) {
      continue;
    }
    safeEl.setAttribute(attr.name, attr.value);
  }

  if (tagLower === 'a' && safeEl.getAttribute('target') === '_blank') {
    safeEl.setAttribute('rel', 'noopener noreferrer');
  }

  for (const child of Array.from(el.childNodes)) {
    const clonedChild = cloneSafeNode(child);
    if (clonedChild) {
      safeEl.appendChild(clonedChild);
    }
  }

  return safeEl;
}

type SanitizerCapableElement = HTMLElement & {
  setHTML?: (html: string) => void;
};

/**
 * Safely renders user-provided embed HTML using the native Sanitizer API
 * (`Element.prototype.setHTML`) when available, with a strict DOMParser
 * allowlist fallback that never touches `innerHTML`.
 */
export function renderSanitizedHtml(container: HTMLElement, html: string): void {
  if (!html.trim()) {
    container.replaceChildren();
    return;
  }

  const sanitizerEl = container as SanitizerCapableElement;
  if ('setHTML' in Element.prototype && typeof sanitizerEl.setHTML === 'function') {
    sanitizerEl.setHTML(html);
    return;
  }

  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const safeNodes: Node[] = [];
  for (const child of Array.from(parsed.body.childNodes)) {
    const cloned = cloneSafeNode(child);
    if (cloned) {
      safeNodes.push(cloned);
    }
  }
  container.replaceChildren(...safeNodes);
}
