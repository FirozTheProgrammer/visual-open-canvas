import {
  DEFAULT_BREAKPOINTS,
  type BuilderNode,
  type DesignTokens,
  type ProjectDocument,
} from '../types/builder';
import {
  createSectionBlockSubtree,
  createStarterProject,
} from './starterTemplates';

export type StarterTemplateId = 'saas-landing' | 'portfolio' | 'agency';

export interface StarterTemplateMeta {
  id: StarterTemplateId;
  name: string;
  description: string;
  accent: string;
  badge: string;
}

export const STARTER_TEMPLATES: readonly StarterTemplateMeta[] = [
  {
    id: 'saas-landing',
    name: 'SaaS Landing',
    description: 'Navbar, Hero, Feature Grid, Conversion CTA, and Footer.',
    accent: '#6366F1',
    badge: 'Product',
  },
  {
    id: 'portfolio',
    name: 'Developer / Designer Portfolio',
    description: 'Minimal Navbar, Bio Hero, Selected Work Grid, and Footer.',
    accent: '#10B981',
    badge: 'Personal',
  },
  {
    id: 'agency',
    name: 'Creative Agency',
    description: 'Bold Display Hero, Services Stack, CTA Banner, and Footer.',
    accent: '#F59E0B',
    badge: 'Studio',
  },
] as const;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function buildFooterNode(
  id: string,
  parentId: string,
  brandText: string,
): { nodes: BuilderNode[]; rootId: string } {
  const txtId = `${id}-txt`;
  return {
    rootId: id,
    nodes: [
      {
        id,
        name: 'Footer Section',
        type: 'frame',
        parentId,
        childrenIds: [txtId],
        props: { tag: 'footer' },
        styles: {
          desktop: {
            display: 'flex',
            position: 'relative',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            width: { mode: 'fill' },
            padding: { top: 32, right: 48, bottom: 32, left: 48 },
            borderTop: { width: 1, style: 'solid', color: 'token:color:border' },
          },
          mobile: { padding: { top: 24, right: 20, bottom: 24, left: 20 } },
        },
        locked: false,
        hidden: false,
      },
      {
        id: txtId,
        name: 'Footer Copy',
        type: 'text',
        parentId: id,
        childrenIds: [],
        props: { content: `© ${new Date().getFullYear()} ${brandText}. Built with Visual Open Canvas.`, tag: 'p' },
        styles: {
          desktop: {
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: 13,
            color: 'token:color:text-muted',
            textAlign: 'center',
          },
        },
        locked: false,
        hidden: false,
      },
    ],
  };
}

function makeBaseDoc(name: string, tokens: DesignTokens, rootNode: BuilderNode, extraNodes: BuilderNode[], metaTitle: string, metaDesc: string): ProjectDocument {
  const ts = new Date().toISOString();
  const nodes: Record<string, BuilderNode> = { [rootNode.id]: rootNode };
  for (const n of extraNodes) nodes[n.id] = n;
  return {
    id: makeId('proj'),
    name,
    version: '0.1.0',
    createdAt: ts,
    updatedAt: ts,
    activePageId: 'page-home',
    breakpoints: { ...DEFAULT_BREAKPOINTS },
    tokens,
    pages: {
      'page-home': {
        id: 'page-home',
        name: 'Home',
        slug: '/',
        rootId: rootNode.id,
        meta: { title: metaTitle, description: metaDesc },
      },
    },
    nodes,
    components: {},
  };
}

export function createBlankProject(name = 'Untitled Project'): ProjectDocument {
  const tokens: DesignTokens = {
    colors: {
      bg: { id: 'bg', name: 'Canvas Background', value: '#09090B' },
      surface: { id: 'surface', name: 'Surface', value: '#18181B' },
      border: { id: 'border', name: 'Border', value: '#27272A' },
      'text-primary': { id: 'text-primary', name: 'Primary Text', value: '#FAFAFA' },
      'text-muted': { id: 'text-muted', name: 'Muted Text', value: '#A1A1AA' },
      accent: { id: 'accent', name: 'Accent', value: '#6366F1' },
    },
    textStyles: {
      display: { id: 'display', name: 'Display', fontFamily: 'Inter, system-ui, sans-serif', fontSize: 56, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1.6 },
      body: { id: 'body', name: 'Body', fontFamily: 'Inter, system-ui, sans-serif', fontSize: 16, fontWeight: 400, lineHeight: 1.6 },
    },
  };
  const rootId = 'node-page-root';
  const root: BuilderNode = {
    id: rootId,
    name: 'Page Root',
    type: 'frame',
    parentId: null,
    childrenIds: [],
    props: { tag: 'main' },
    styles: {
      desktop: {
        display: 'flex',
        position: 'relative',
        flexDirection: 'column',
        alignItems: 'center',
        width: { mode: 'fill' },
        minHeight: { mode: 'relative', value: 100, unit: 'vh' },
        background: { type: 'solid', color: 'token:color:bg' },
      },
    },
    locked: false,
    hidden: false,
  };
  return makeBaseDoc(name, tokens, root, [], name, 'Created with Visual Open Canvas.');
}

function buildSaasTemplate(): ProjectDocument {
  const doc = createStarterProject();
  doc.id = makeId('proj');
  doc.name = 'SaaS Landing';
  doc.components = {};
  const root = doc.nodes['node-page-root']!;
  const nav = createSectionBlockSubtree('navbar', root.id);
  const feat = createSectionBlockSubtree('feature-grid', root.id);
  const cta = createSectionBlockSubtree('cta-banner', root.id);
  const footer = buildFooterNode(makeId('footer'), root.id, 'Visual Open Canvas');
  for (const n of [...nav.nodes, ...feat.nodes, ...cta.nodes, ...footer.nodes]) {
    doc.nodes[n.id] = n;
  }
  root.childrenIds = [nav.rootId, 'node-hero-section', feat.rootId, cta.rootId, footer.rootId];
  const primary = doc.nodes['node-hero-cta-primary'];
  if (primary) {
    primary.states = {
      hover: { background: { type: 'solid', color: '#4F46E5' }, opacity: 0.96 },
      active: { opacity: 0.85 },
      transitionDurationMs: 180,
      transitionEasing: 'ease-out',
    };
  }
  const heroHeadline = doc.nodes['node-hero-headline'];
  if (heroHeadline) {
    heroHeadline.animation = { trigger: 'onLoad', preset: 'slideUp', durationMs: 600, delayMs: 0, distancePx: 24, once: true };
  }
  return doc;
}

function buildPortfolioTemplate(): ProjectDocument {
  const tokens: DesignTokens = {
    colors: {
      bg: { id: 'bg', name: 'Canvas Background', value: '#0A0A0A' },
      surface: { id: 'surface', name: 'Card Surface', value: '#141416' },
      border: { id: 'border', name: 'Hairline Border', value: '#262626' },
      'text-primary': { id: 'text-primary', name: 'Primary Text', value: '#F5F5F5' },
      'text-muted': { id: 'text-muted', name: 'Muted Text', value: '#A3A3A3' },
      accent: { id: 'accent', name: 'Emerald Accent', value: '#10B981' },
    },
    textStyles: {
      display: { id: 'display', name: 'Portfolio Title', fontFamily: "'Space Grotesk', system-ui, sans-serif", fontSize: 60, fontWeight: 700, lineHeight: 1.08, letterSpacing: -2 },
      body: { id: 'body', name: 'Body', fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", fontSize: 17, fontWeight: 400, lineHeight: 1.6 },
    },
  };
  const rootId = 'pf-root';
  const nav = createSectionBlockSubtree('navbar', rootId);
  const footer = buildFooterNode('pf-footer', rootId, 'Maya Chen');
  const hero: BuilderNode = {
    id: 'pf-hero', name: 'Bio Hero', type: 'frame', parentId: rootId, childrenIds: ['pf-tag', 'pf-h1', 'pf-bio'],
    props: { tag: 'section' },
    styles: {
      desktop: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 20, width: { mode: 'fill' }, maxWidth: { mode: 'fixed', value: 1120 }, padding: { top: 96, right: 48, bottom: 64, left: 48 } },
      mobile: { padding: { top: 56, right: 20, bottom: 40, left: 20 } },
    },
    locked: false, hidden: false,
  };
  const workSec: BuilderNode = {
    id: 'pf-work', name: 'Selected Work', type: 'frame', parentId: rootId, childrenIds: ['pf-work-h2', 'pf-grid'],
    props: { tag: 'section' },
    styles: {
      desktop: { display: 'flex', flexDirection: 'column', gap: 28, width: { mode: 'fill' }, maxWidth: { mode: 'fixed', value: 1120 }, padding: { top: 32, right: 48, bottom: 88, left: 48 } },
      mobile: { padding: { top: 24, right: 20, bottom: 56, left: 20 } },
    },
    locked: false, hidden: false,
  };
  const workGrid: BuilderNode = {
    id: 'pf-grid', name: 'Projects Grid', type: 'frame', parentId: 'pf-work', childrenIds: ['pf-c1', 'pf-c2'],
    props: { tag: 'div' },
    styles: { desktop: { display: 'grid', gridColumns: 2, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 24, width: { mode: 'fill' } }, mobile: { gridColumns: 1, gridTemplateColumns: 'repeat(1, minmax(0, 1fr))' } },
    locked: false, hidden: false,
  };
  const makeCard = (id: string, title: string, desc: string, img: string): BuilderNode[] => [
    {
      id, name: title, type: 'stack', parentId: 'pf-grid', childrenIds: [`${id}-img`, `${id}-t`, `${id}-d`], props: { tag: 'article' },
      styles: { desktop: { display: 'flex', flexDirection: 'column', gap: 12, padding: { top: 16, right: 16, bottom: 20, left: 16 }, borderRadius: 16, background: { type: 'solid', color: 'token:color:surface' }, border: { width: 1, style: 'solid', color: 'token:color:border' } } },
      states: { hover: { border: { width: 1, style: 'solid', color: 'token:color:accent' } }, transitionDurationMs: 200, transitionEasing: 'ease-out' },
      animation: { trigger: 'inView', preset: 'slideUp', durationMs: 550, delayMs: 0, distancePx: 20, once: true },
      locked: false, hidden: false,
    },
    { id: `${id}-img`, name: `${title} Preview`, type: 'image', parentId: id, childrenIds: [], props: { src: img, alt: title, loading: 'lazy' }, styles: { desktop: { width: { mode: 'fill' }, height: { mode: 'fixed', value: 240 }, borderRadius: 10, objectFit: 'cover' } }, locked: false, hidden: false },
    { id: `${id}-t`, name: 'Project Title', type: 'text', parentId: id, childrenIds: [], props: { content: title, tag: 'h3' }, styles: { desktop: { fontFamily: "'Space Grotesk', system-ui, sans-serif", fontSize: 20, fontWeight: 600, color: 'token:color:text-primary' } }, locked: false, hidden: false },
    { id: `${id}-d`, name: 'Project Summary', type: 'text', parentId: id, childrenIds: [], props: { content: desc, tag: 'p' }, styles: { desktop: { fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", fontSize: 14, color: 'token:color:text-muted', lineHeight: 1.55 } }, locked: false, hidden: false },
  ];
  const root: BuilderNode = {
    id: rootId, name: 'Page Root', type: 'frame', parentId: null, childrenIds: [nav.rootId, 'pf-hero', 'pf-work', footer.rootId], props: { tag: 'main' },
    styles: { desktop: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: { mode: 'fill' }, minHeight: { mode: 'relative', value: 100, unit: 'vh' }, background: { type: 'solid', color: 'token:color:bg' }, overflowX: 'hidden' } },
    locked: false, hidden: false,
  };
  return makeBaseDoc('Developer Portfolio', tokens, root, [
    ...nav.nodes, hero,
    { id: 'pf-tag', name: 'Availability Badge', type: 'text', parentId: 'pf-hero', childrenIds: [], props: { content: 'AVAILABLE FOR FREELANCE · 2027', tag: 'span' }, styles: { desktop: { fontSize: 12, fontWeight: 600, letterSpacing: 1.2, color: 'token:color:accent' } }, locked: false, hidden: false },
    { id: 'pf-h1', name: 'Bio Headline', type: 'text', parentId: 'pf-hero', childrenIds: [], props: { content: 'Product engineer crafting calm, resilient web interfaces.', tag: 'h1' }, styles: { desktop: { textStyle: 'token:text:display', maxWidth: { mode: 'fixed', value: 820 }, color: 'token:color:text-primary' }, mobile: { fontSize: 36 } }, animation: { trigger: 'onLoad', preset: 'fade', durationMs: 650, delayMs: 0, once: true }, locked: false, hidden: false },
    { id: 'pf-bio', name: 'Bio Copy', type: 'text', parentId: 'pf-hero', childrenIds: [], props: { content: 'I partner with early-stage teams to design systems, ship fast React apps, and polish interaction details.', tag: 'p' }, styles: { desktop: { textStyle: 'token:text:body', maxWidth: { mode: 'fixed', value: 600 }, color: 'token:color:text-muted' } }, locked: false, hidden: false },
    workSec,
    { id: 'pf-work-h2', name: 'Section Heading', type: 'text', parentId: 'pf-work', childrenIds: [], props: { content: 'Selected Work', tag: 'h2' }, styles: { desktop: { fontFamily: "'Space Grotesk', system-ui, sans-serif", fontSize: 28, fontWeight: 700, color: 'token:color:text-primary' } }, locked: false, hidden: false },
    workGrid,
    ...makeCard('pf-c1', 'Pulse Design System', 'Multi-brand token pipeline and accessible React primitives.', 'https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1000&q=80'),
    ...makeCard('pf-c2', 'Chronicle Studio', 'Local-first collaborative publishing workspace on the web.', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80'),
    ...footer.nodes,
  ], 'Maya Chen — Portfolio', 'Selected product design and engineering work.');
}

function buildAgencyTemplate(): ProjectDocument {
  const tokens: DesignTokens = {
    colors: {
      bg: { id: 'bg', name: 'Studio Ink', value: '#0C0A09' },
      surface: { id: 'surface', name: 'Stone Surface', value: '#1C1917' },
      border: { id: 'border', name: 'Stone Border', value: '#292524' },
      'text-primary': { id: 'text-primary', name: 'Warm White', value: '#FAFAF9' },
      'text-muted': { id: 'text-muted', name: 'Warm Muted', value: '#A8A29E' },
      accent: { id: 'accent', name: 'Amber Gold', value: '#F59E0B' },
    },
    textStyles: {
      display: { id: 'display', name: 'Editorial Display', fontFamily: 'Syne, system-ui, sans-serif', fontSize: 68, fontWeight: 700, lineHeight: 1.02, letterSpacing: -2 },
      body: { id: 'body', name: 'Studio Body', fontFamily: 'Inter, system-ui, sans-serif', fontSize: 18, fontWeight: 400, lineHeight: 1.6 },
    },
  };
  const rootId = 'ag-root';
  const nav = createSectionBlockSubtree('navbar', rootId);
  const cta = createSectionBlockSubtree('cta-banner', rootId);
  const footer = buildFooterNode('ag-footer', rootId, 'Northstar Studio');
  const hero: BuilderNode = {
    id: 'ag-hero', name: 'Agency Hero', type: 'frame', parentId: rootId, childrenIds: ['ag-h1', 'ag-sub'], props: { tag: 'section' },
    styles: { desktop: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, width: { mode: 'fill' }, maxWidth: { mode: 'fixed', value: 1120 }, padding: { top: 112, right: 48, bottom: 72, left: 48 } }, mobile: { padding: { top: 64, right: 20, bottom: 48, left: 20 } } },
    locked: false, hidden: false,
  };
  const services: BuilderNode = {
    id: 'ag-services', name: 'Services Stack', type: 'stack', parentId: rootId, childrenIds: ['ag-s1', 'ag-s2', 'ag-s3'], props: { tag: 'section' },
    styles: { desktop: { display: 'flex', flexDirection: 'column', gap: 16, width: { mode: 'fill' }, maxWidth: { mode: 'fixed', value: 1120 }, padding: { top: 24, right: 48, bottom: 56, left: 48 } }, mobile: { padding: { top: 16, right: 20, bottom: 40, left: 20 } } },
    locked: false, hidden: false,
  };
  const makeRow = (id: string, num: string, title: string, desc: string): BuilderNode[] => [
    {
      id, name: title, type: 'stack', parentId: 'ag-services', childrenIds: [`${id}-n`, `${id}-t`, `${id}-d`], props: { tag: 'div' },
      styles: { desktop: { display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 24, width: { mode: 'fill' }, padding: { top: 28, right: 28, bottom: 28, left: 28 }, borderRadius: 16, background: { type: 'solid', color: 'token:color:surface' }, border: { width: 1, style: 'solid', color: 'token:color:border' } }, mobile: { flexDirection: 'column', alignItems: 'flex-start', gap: 10 } },
      states: { hover: { border: { width: 1, style: 'solid', color: 'token:color:accent' } }, transitionDurationMs: 200, transitionEasing: 'ease-out' },
      locked: false, hidden: false,
    },
    { id: `${id}-n`, name: 'Index', type: 'text', parentId: id, childrenIds: [], props: { content: num, tag: 'span' }, styles: { desktop: { fontFamily: "'JetBrains Mono', monospace", fontSize: 14, fontWeight: 600, color: 'token:color:accent' } }, locked: false, hidden: false },
    { id: `${id}-t`, name: 'Service Name', type: 'text', parentId: id, childrenIds: [], props: { content: title, tag: 'h3' }, styles: { desktop: { fontFamily: 'Syne, system-ui, sans-serif', fontSize: 24, fontWeight: 700, color: 'token:color:text-primary', width: { mode: 'relative', value: 35, unit: '%' } }, mobile: { width: { mode: 'fill' } } }, locked: false, hidden: false },
    { id: `${id}-d`, name: 'Service Copy', type: 'text', parentId: id, childrenIds: [], props: { content: desc, tag: 'p' }, styles: { desktop: { fontSize: 15, color: 'token:color:text-muted', lineHeight: 1.55, width: { mode: 'fill' } } }, locked: false, hidden: false },
  ];
  const root: BuilderNode = {
    id: rootId, name: 'Page Root', type: 'frame', parentId: null, childrenIds: [nav.rootId, 'ag-hero', 'ag-services', cta.rootId, footer.rootId], props: { tag: 'main' },
    styles: { desktop: { display: 'flex', flexDirection: 'column', alignItems: 'center', width: { mode: 'fill' }, minHeight: { mode: 'relative', value: 100, unit: 'vh' }, background: { type: 'solid', color: 'token:color:bg' }, overflowX: 'hidden' } },
    locked: false, hidden: false,
  };
  return makeBaseDoc('Creative Agency', tokens, root, [
    ...nav.nodes, hero,
    { id: 'ag-h1', name: 'Hero Display', type: 'text', parentId: 'ag-hero', childrenIds: [], props: { content: 'We shape digital brands that refuse to blend in.', tag: 'h1' }, styles: { desktop: { textStyle: 'token:text:display', textAlign: 'center', maxWidth: { mode: 'fixed', value: 960 }, color: 'token:color:text-primary' }, tablet: { fontSize: 48 }, mobile: { fontSize: 34 } }, animation: { trigger: 'onLoad', preset: 'slideUp', durationMs: 650, delayMs: 0, distancePx: 28, once: true }, locked: false, hidden: false },
    { id: 'ag-sub', name: 'Hero Lead', type: 'text', parentId: 'ag-hero', childrenIds: [], props: { content: 'Strategy, identity systems, and flagship web experiences crafted for ambitious launches.', tag: 'p' }, styles: { desktop: { textStyle: 'token:text:body', textAlign: 'center', maxWidth: { mode: 'fixed', value: 580 }, color: 'token:color:text-muted' } }, locked: false, hidden: false },
    services,
    ...makeRow('ag-s1', '01', 'Brand Identity', 'Distinct visual languages, typography, and design guidelines built to scale.'),
    ...makeRow('ag-s2', '02', 'Interactive Web', 'High-craft marketing sites with purposeful motion and crisp performance.'),
    ...makeRow('ag-s3', '03', 'Design Systems', 'Reusable component libraries and token pipelines engineered for product teams.'),
    ...cta.nodes, ...footer.nodes,
  ], 'Northstar — Creative Agency', 'Brand identity and flagship web experiences.');
}

export function createProjectFromTemplate(templateId: StarterTemplateId): ProjectDocument {
  switch (templateId) {
    case 'saas-landing':
      return buildSaasTemplate();
    case 'portfolio':
      return buildPortfolioTemplate();
    case 'agency':
      return buildAgencyTemplate();
  }
}
