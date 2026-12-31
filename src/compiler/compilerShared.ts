import type {
  BuilderNode,
  ComponentDefinition,
  ProjectDocument,
} from '../types/builder';
import { GOOGLE_FONTS, extractPrimaryFontName } from '../utils/googleFonts';
import { mergeInstanceRootNode } from '../utils/componentOps';
import { resolveTextStyleToken } from '../utils/tokenResolver';

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function slugifyName(name: string, fallback = 'item'): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || fallback
  );
}

export function pageFilenameFromSlug(slug: string, isFirst: boolean): string {
  const cleaned = slug.trim().replace(/^\/+|\/+$/g, '');
  if (!cleaned || cleaned === 'index' || cleaned === 'home' || isFirst) {
    return 'index.html';
  }
  return `${slugifyName(cleaned, 'page')}.html`;
}

export function sanitizeEmbedHtmlString(raw: string): string {
  return raw
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^>]*srcdoc=["'][^"']*["'][^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(
      /(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html):[^"']*\2/gi,
      '$1="#"',
    );
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

/**
 * Recursively materializes a page's AST including any `componentInstance` nodes
 * (applying `propOverrides` and merging root styles/states/motion) into a flat,
 * standalone node map with zero dependency on the component registry.
 */
export function materializePageNodes(
  doc: ProjectDocument,
  pageId: string,
): { rootId: string; nodes: Record<string, BuilderNode> } | null {
  const page = doc.pages[pageId];
  if (!page || !doc.nodes[page.rootId]) return null;

  const components: Record<string, ComponentDefinition> = doc.components ?? {};
  const result: Record<string, BuilderNode> = {};
  let seq = 1;

  const visit = (
    sourceNode: BuilderNode,
    sourceMap: Record<string, BuilderNode>,
    parentId: string | null,
    activeComp: ComponentDefinition | null,
    overrides: Record<string, string>,
    visitedComps: Set<string>,
    assignedId?: string,
  ): string | null => {
    if (sourceNode.hidden) return null;

    if (sourceNode.type === 'componentInstance') {
      const comp = components[sourceNode.props.componentId];
      if (!comp || visitedComps.has(comp.id)) return null;
      const masterRoot = comp.nodes[comp.rootNodeId];
      if (!masterRoot) return null;
      const mergedRoot = mergeInstanceRootNode(masterRoot, sourceNode);
      const nextVisited = new Set(visitedComps);
      nextVisited.add(comp.id);
      return visit(
        mergedRoot,
        comp.nodes,
        parentId,
        comp,
        sourceNode.props.propOverrides ?? {},
        nextVisited,
        assignedId ?? sourceNode.id,
      );
    }

    const outId = assignedId ?? `m-${seq++}-${sourceNode.id}`;
    const cloned = deepClone(sourceNode);
    cloned.id = outId;
    cloned.parentId = parentId;

    if (activeComp) {
      for (const prop of activeComp.exposedProps) {
        if (prop.nodeId !== sourceNode.id) continue;
        const val = overrides[prop.key];
        if (val !== undefined) {
          (cloned.props as Record<string, unknown>)[prop.field] = val;
        }
      }
    }

    const nextChildrenIds: string[] = [];
    for (const childId of sourceNode.childrenIds) {
      const child = sourceMap[childId];
      if (!child) continue;
      const materializedChildId = visit(
        child,
        sourceMap,
        outId,
        activeComp,
        overrides,
        visitedComps,
      );
      if (materializedChildId) nextChildrenIds.push(materializedChildId);
    }
    cloned.childrenIds = nextChildrenIds;
    result[outId] = cloned;
    return outId;
  };

  const rootNode = doc.nodes[page.rootId]!;
  const rootId = visit(rootNode, doc.nodes, null, null, {}, new Set(), rootNode.id);
  if (!rootId) return null;
  return { rootId, nodes: result };
}

/**
 * Collects Google Fonts `<link>` hrefs strictly for fonts used in the compiled nodes.
 */
export function collectGoogleFontUrls(
  nodes: Record<string, BuilderNode>,
  doc: ProjectDocument,
): string[] {
  const known = new Map(GOOGLE_FONTS.map((f) => [f.name.toLowerCase(), f.name]));
  const used = new Set<string>();

  const registerFamily = (family?: string) => {
    if (!family) return;
    const primary = extractPrimaryFontName(family).toLowerCase();
    const matched = known.get(primary);
    if (matched) used.add(matched);
  };

  for (const node of Object.values(nodes)) {
    const layers = [
      node.styles.desktop,
      node.styles.tablet,
      node.styles.mobile,
      node.states?.hover,
      node.states?.active,
    ];
    for (const layer of layers) {
      if (!layer) continue;
      registerFamily(layer.fontFamily);
      const token = resolveTextStyleToken(layer.textStyle, doc.tokens);
      if (token) registerFamily(token.fontFamily);
    }
  }

  return Array.from(used).map((name) => {
    const encoded = encodeURIComponent(name).replace(/%20/g, '+');
    return `https://fonts.googleapis.com/css2?family=${encoded}:wght@300;400;500;600;700;800&display=swap`;
  });
}

export function createClassNameMap(
  nodes: Record<string, BuilderNode>,
): Map<string, string> {
  const used = new Set<string>();
  const map = new Map<string, string>();
  for (const node of Object.values(nodes)) {
    const base = `el-${slugifyName(node.name, node.type).slice(0, 28)}`;
    let cls = base;
    let i = 2;
    while (used.has(cls)) {
      cls = `${base}-${i++}`;
    }
    used.add(cls);
    map.set(node.id, cls);
  }
  return map;
}

const UNITLESS_CSS = new Set([
  'opacity',
  'zIndex',
  'fontWeight',
  'lineHeight',
  'flexGrow',
  'flexShrink',
]);

export function cssPropsToDeclarations(css: Record<string, unknown>): string[] {
  const decls: string[] = [];
  for (const [key, raw] of Object.entries(css)) {
    if (raw === undefined || raw === null || raw === '') continue;
    const kebab = key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
    const val =
      typeof raw === 'number' && !UNITLESS_CSS.has(key)
        ? `${raw}px`
        : String(raw);
    decls.push(`${kebab}: ${val};`);
  }
  return decls;
}
