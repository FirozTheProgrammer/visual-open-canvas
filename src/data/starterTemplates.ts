import {
  DEFAULT_BREAKPOINTS,
  type BuilderNode,
  type DesignTokens,
  type NodeType,
  type Page,
  type ProjectDocument,
} from '../types/builder';
import type { AddNodeInput } from '../store/useBuilderStore';
import { generateNodeId } from '../utils/treeOps';

/**
 * Creates a realistic default SaaS Hero starter project using:
 * - Normalized flat node map (`nodes: Record<string, BuilderNode>`)
 * - Auto-layout first Flexbox containers (`stack` / `frame`)
 * - Design-tool sizing semantics (`fixed`, `fill`, `hug`, `relative`)
 * - Token references (`token:color:*` and `token:text:*`)
 * - Sparse `tablet` (768px) and `mobile` (390px) overrides inheriting from `desktop` (1440px)
 */
export function createStarterProject(): ProjectDocument {
  const timestamp = new Date().toISOString();

  const tokens: DesignTokens = {
    colors: {
      bg: {
        id: 'bg',
        name: 'Canvas Background',
        value: '#09090B',
      },
      surface: {
        id: 'surface',
        name: 'Elevated Surface',
        value: '#18181B',
      },
      border: {
        id: 'border',
        name: 'Subtle Border',
        value: '#27272A',
      },
      'text-primary': {
        id: 'text-primary',
        name: 'Primary Text',
        value: '#FAFAFA',
      },
      'text-muted': {
        id: 'text-muted',
        name: 'Muted Text',
        value: '#A1A1AA',
      },
      accent: {
        id: 'accent',
        name: 'Brand Indigo',
        value: '#6366F1',
      },
      'accent-soft': {
        id: 'accent-soft',
        name: 'Brand Indigo Tint',
        value: 'rgba(99, 102, 241, 0.14)',
      },
    },
    textStyles: {
      display: {
        id: 'display',
        name: 'Hero Display',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        fontSize: 64,
        fontWeight: 700,
        lineHeight: 1.08,
        letterSpacing: -2,
      },
      'body-lg': {
        id: 'body-lg',
        name: 'Lead Body',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        fontSize: 18,
        fontWeight: 400,
        lineHeight: 1.6,
        letterSpacing: -0.2,
      },
      badge: {
        id: 'badge',
        name: 'Badge Label',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        fontSize: 13,
        fontWeight: 500,
        lineHeight: 1.2,
      },
      button: {
        id: 'button',
        name: 'Button Label',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        fontSize: 15,
        fontWeight: 600,
        lineHeight: 1.2,
      },
    },
  };

  const nodes: Record<string, BuilderNode> = {
    'node-page-root': {
      id: 'node-page-root',
      name: 'Page Root',
      type: 'frame',
      parentId: null,
      childrenIds: ['node-hero-section'],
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
          background: {
            type: 'solid',
            color: 'token:color:bg',
          },
          overflowX: 'hidden',
        },
      },
      locked: false,
      hidden: false,
    },

    'node-hero-section': {
      id: 'node-hero-section',
      name: 'Hero Section',
      type: 'frame',
      parentId: 'node-page-root',
      childrenIds: ['node-hero-content', 'node-hero-media'],
      props: { tag: 'section' },
      styles: {
        desktop: {
          display: 'flex',
          position: 'relative',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 56,
          width: { mode: 'fill' },
          maxWidth: { mode: 'fixed', value: 1200 },
          height: { mode: 'hug' },
          padding: { top: 120, right: 48, bottom: 96, left: 48 },
        },
        tablet: {
          gap: 44,
          padding: { top: 88, right: 32, bottom: 72, left: 32 },
        },
        mobile: {
          gap: 32,
          padding: { top: 64, right: 20, bottom: 56, left: 20 },
        },
      },
      locked: false,
      hidden: false,
    },

    'node-hero-content': {
      id: 'node-hero-content',
      name: 'Hero Content Stack',
      type: 'stack',
      parentId: 'node-hero-section',
      childrenIds: [
        'node-hero-badge',
        'node-hero-headline',
        'node-hero-subheadline',
        'node-hero-cta-row',
      ],
      props: { tag: 'div' },
      styles: {
        desktop: {
          display: 'flex',
          position: 'relative',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-start',
          gap: 24,
          width: { mode: 'fill' },
          maxWidth: { mode: 'fixed', value: 820 },
          height: { mode: 'hug' },
        },
        mobile: {
          gap: 20,
        },
      },
      locked: false,
      hidden: false,
    },

    'node-hero-badge': {
      id: 'node-hero-badge',
      name: 'Announcement Pill',
      type: 'stack',
      parentId: 'node-hero-content',
      childrenIds: ['node-hero-badge-icon', 'node-hero-badge-text'],
      props: { tag: 'div' },
      styles: {
        desktop: {
          display: 'inline-flex',
          position: 'relative',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          width: { mode: 'hug' },
          height: { mode: 'hug' },
          padding: { top: 6, right: 14, bottom: 6, left: 12 },
          borderRadius: 9999,
          background: {
            type: 'solid',
            color: 'token:color:accent-soft',
          },
          border: {
            width: 1,
            style: 'solid',
            color: 'rgba(99, 102, 241, 0.35)',
          },
        },
      },
      locked: false,
      hidden: false,
    },

    'node-hero-badge-icon': {
      id: 'node-hero-badge-icon',
      name: 'Sparkles Icon',
      type: 'icon',
      parentId: 'node-hero-badge',
      childrenIds: [],
      props: {
        name: 'Sparkles',
        size: 14,
        strokeWidth: 2,
      },
      styles: {
        desktop: {
          display: 'inline-flex',
          position: 'relative',
          alignItems: 'center',
          justifyContent: 'center',
          width: { mode: 'fixed', value: 14 },
          height: { mode: 'fixed', value: 14 },
          color: 'token:color:accent',
        },
      },
      locked: false,
      hidden: false,
    },

    'node-hero-badge-text': {
      id: 'node-hero-badge-text',
      name: 'Badge Text',
      type: 'text',
      parentId: 'node-hero-badge',
      childrenIds: [],
      props: {
        content: 'Introducing Jervese 1.0 — Open-Source Visual Web Builder',
        tag: 'span',
      },
      styles: {
        desktop: {
          position: 'relative',
          width: { mode: 'hug' },
          height: { mode: 'hug' },
          textStyle: 'token:text:badge',
          color: '#C7D2FE',
        },
      },
      locked: false,
      hidden: false,
    },

    'node-hero-headline': {
      id: 'node-hero-headline',
      name: 'Hero Headline',
      type: 'text',
      parentId: 'node-hero-content',
      childrenIds: [],
      props: {
        content: 'Design and ship responsive websites at the speed of thought.',
        tag: 'h1',
      },
      styles: {
        desktop: {
          position: 'relative',
          width: { mode: 'fill' },
          height: { mode: 'hug' },
          textStyle: 'token:text:display',
          fontSize: 64,
          textAlign: 'center',
          color: 'token:color:text-primary',
        },
        tablet: {
          fontSize: 48,
          letterSpacing: -1.4,
        },
        mobile: {
          fontSize: 36,
          lineHeight: 1.12,
          letterSpacing: -1,
        },
      },
      locked: false,
      hidden: false,
    },

    'node-hero-subheadline': {
      id: 'node-hero-subheadline',
      name: 'Hero Subheadline',
      type: 'text',
      parentId: 'node-hero-content',
      childrenIds: [],
      props: {
        content:
          'Auto-layout first, breakpoint-aware, and backed by a clean normalized AST engine. Craft pixel-accurate experiences without sacrificing semantic code.',
        tag: 'p',
      },
      styles: {
        desktop: {
          position: 'relative',
          width: { mode: 'fill' },
          maxWidth: { mode: 'fixed', value: 640 },
          height: { mode: 'hug' },
          textStyle: 'token:text:body-lg',
          fontSize: 18,
          textAlign: 'center',
          color: 'token:color:text-muted',
        },
        mobile: {
          fontSize: 16,
        },
      },
      locked: false,
      hidden: false,
    },

    'node-hero-cta-row': {
      id: 'node-hero-cta-row',
      name: 'CTA Button Row',
      type: 'stack',
      parentId: 'node-hero-content',
      childrenIds: ['node-hero-cta-primary', 'node-hero-cta-secondary'],
      props: { tag: 'div' },
      styles: {
        desktop: {
          display: 'flex',
          position: 'relative',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          width: { mode: 'hug' },
          height: { mode: 'hug' },
          margin: { top: 8, right: 0, bottom: 0, left: 0 },
        },
        mobile: {
          flexDirection: 'column',
          width: { mode: 'fill' },
          gap: 12,
        },
      },
      locked: false,
      hidden: false,
    },

    'node-hero-cta-primary': {
      id: 'node-hero-cta-primary',
      name: 'Primary CTA Button',
      type: 'button',
      parentId: 'node-hero-cta-row',
      childrenIds: [],
      props: {
        label: 'Start Building Free',
        href: '#get-started',
        target: '_self',
        variant: 'primary',
      },
      styles: {
        desktop: {
          display: 'inline-flex',
          position: 'relative',
          alignItems: 'center',
          justifyContent: 'center',
          width: { mode: 'hug' },
          height: { mode: 'hug' },
          padding: { top: 14, right: 26, bottom: 14, left: 26 },
          borderRadius: 12,
          background: {
            type: 'solid',
            color: 'token:color:accent',
          },
          textStyle: 'token:text:button',
          color: '#FFFFFF',
          effects: {
            shadows: [
              {
                id: 'shadow-primary-cta',
                type: 'drop',
                x: 0,
                y: 10,
                blur: 30,
                spread: -6,
                color: 'rgba(99, 102, 241, 0.55)',
                enabled: true,
              },
            ],
          },
          cursor: 'pointer',
        },
        mobile: {
          width: { mode: 'fill' },
        },
      },
      locked: false,
      hidden: false,
    },

    'node-hero-cta-secondary': {
      id: 'node-hero-cta-secondary',
      name: 'Secondary CTA Button',
      type: 'button',
      parentId: 'node-hero-cta-row',
      childrenIds: [],
      props: {
        label: 'Explore Architecture',
        href: '#architecture',
        target: '_self',
        variant: 'outline',
      },
      styles: {
        desktop: {
          display: 'inline-flex',
          position: 'relative',
          alignItems: 'center',
          justifyContent: 'center',
          width: { mode: 'hug' },
          height: { mode: 'hug' },
          padding: { top: 14, right: 26, bottom: 14, left: 26 },
          borderRadius: 12,
          background: {
            type: 'solid',
            color: 'token:color:surface',
          },
          border: {
            width: 1,
            style: 'solid',
            color: 'token:color:border',
          },
          textStyle: 'token:text:button',
          color: 'token:color:text-primary',
          cursor: 'pointer',
        },
        mobile: {
          width: { mode: 'fill' },
        },
      },
      locked: false,
      hidden: false,
    },

    'node-hero-media': {
      id: 'node-hero-media',
      name: 'Hero Preview Frame',
      type: 'frame',
      parentId: 'node-hero-section',
      childrenIds: ['node-hero-image'],
      props: { tag: 'div' },
      styles: {
        desktop: {
          display: 'flex',
          position: 'relative',
          flexDirection: 'column',
          alignItems: 'stretch',
          justifyContent: 'center',
          width: { mode: 'fill' },
          maxWidth: { mode: 'fixed', value: 1040 },
          height: { mode: 'hug' },
          padding: { top: 10, right: 10, bottom: 10, left: 10 },
          borderRadius: 20,
          background: {
            type: 'linear-gradient',
            angle: 145,
            stops: [
              { color: 'rgba(99, 102, 241, 0.22)', position: 0 },
              { color: 'rgba(24, 24, 27, 0.9)', position: 55 },
              { color: 'rgba(39, 39, 42, 0.7)', position: 100 },
            ],
          },
          border: {
            width: 1,
            style: 'solid',
            color: 'token:color:border',
          },
          effects: {
            shadows: [
              {
                id: 'shadow-hero-media',
                type: 'drop',
                x: 0,
                y: 32,
                blur: 80,
                spread: -20,
                color: 'rgba(0, 0, 0, 0.7)',
                enabled: true,
              },
            ],
          },
          overflow: 'hidden',
        },
        mobile: {
          padding: { top: 6, right: 6, bottom: 6, left: 6 },
          borderRadius: 14,
        },
      },
      locked: false,
      hidden: false,
    },

    'node-hero-image': {
      id: 'node-hero-image',
      name: 'Hero Preview Image',
      type: 'image',
      parentId: 'node-hero-media',
      childrenIds: [],
      props: {
        src: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1600&q=85',
        alt: 'Visual canvas preview of Project Jervese web builder',
        loading: 'eager',
      },
      styles: {
        desktop: {
          position: 'relative',
          width: { mode: 'fill' },
          height: { mode: 'hug' },
          aspectRatio: '16 / 9',
          borderRadius: 12,
          objectFit: 'cover',
          overflow: 'hidden',
        },
        mobile: {
          aspectRatio: '4 / 3',
          borderRadius: 10,
        },
      },
      locked: false,
      hidden: false,
    },
  };

  const homePage: Page = {
    id: 'page-home',
    name: 'Home',
    slug: '/',
    rootId: 'node-page-root',
    meta: {
      title: 'Jervese — Visual Web Builder',
      description: 'Open-source, auto-layout first visual web builder.',
    },
  };

  return {
    id: 'project-jervese-starter',
    name: 'Project Jervese',
    version: '0.1.0',
    createdAt: timestamp,
    updatedAt: timestamp,
    activePageId: homePage.id,
    breakpoints: { ...DEFAULT_BREAKPOINTS },
    tokens,
    pages: {
      [homePage.id]: homePage,
    },
    nodes,
  };
}

/* -------------------------------------------------------------------------- */
/*                     Quick-Insert Primitives & Blocks                       */
/* -------------------------------------------------------------------------- */

export type PrimitivePresetId =
  | 'frame'
  | 'hstack'
  | 'vstack'
  | 'grid'
  | 'text'
  | 'image'
  | 'button'
  | 'link';

export interface PrimitivePresetMeta {
  id: PrimitivePresetId;
  label: string;
  hint: string;
  nodeType: NodeType;
}

export const PRIMITIVE_PRESETS: readonly PrimitivePresetMeta[] = [
  { id: 'frame', label: 'Frame', hint: 'Auto-layout box', nodeType: 'frame' },
  { id: 'hstack', label: 'H-Stack', hint: 'Horizontal row', nodeType: 'stack' },
  { id: 'vstack', label: 'V-Stack', hint: 'Vertical column', nodeType: 'stack' },
  { id: 'grid', label: 'Grid', hint: '3-col CSS grid', nodeType: 'frame' },
  { id: 'text', label: 'Text', hint: 'Paragraph / copy', nodeType: 'text' },
  { id: 'image', label: 'Image', hint: 'Responsive media', nodeType: 'image' },
  { id: 'button', label: 'Button', hint: 'Action CTA', nodeType: 'button' },
  { id: 'link', label: 'Link', hint: 'Inline anchor', nodeType: 'link' },
] as const;

export function buildPrimitiveNodeInput(
  presetId: PrimitivePresetId,
  parentId: string,
): AddNodeInput {
  switch (presetId) {
    case 'frame':
      return {
        type: 'frame',
        parentId,
        name: 'Frame',
        props: { tag: 'div' },
        styles: {
          desktop: {
            display: 'flex',
            position: 'relative',
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: 'flex-start',
            gap: 16,
            width: { mode: 'fill' },
            height: { mode: 'hug' },
            minHeight: { mode: 'fixed', value: 88 },
            padding: { top: 24, right: 24, bottom: 24, left: 24 },
            borderRadius: 14,
            background: { type: 'solid', color: 'token:color:surface' },
            border: { width: 1, style: 'solid', color: 'token:color:border' },
          },
        },
      };

    case 'hstack':
      return {
        type: 'stack',
        parentId,
        name: 'H-Stack',
        props: { tag: 'div' },
        styles: {
          desktop: {
            display: 'flex',
            position: 'relative',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'flex-start',
            gap: 16,
            width: { mode: 'fill' },
            height: { mode: 'hug' },
            minHeight: { mode: 'fixed', value: 64 },
            padding: { top: 16, right: 16, bottom: 16, left: 16 },
            borderRadius: 12,
            border: { width: 1, style: 'dashed', color: 'token:color:border' },
          },
          mobile: {
            flexWrap: 'wrap',
          },
        },
      };

    case 'vstack':
      return {
        type: 'stack',
        parentId,
        name: 'V-Stack',
        props: { tag: 'div' },
        styles: {
          desktop: {
            display: 'flex',
            position: 'relative',
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: 'flex-start',
            gap: 16,
            width: { mode: 'fill' },
            height: { mode: 'hug' },
            minHeight: { mode: 'fixed', value: 72 },
            padding: { top: 16, right: 16, bottom: 16, left: 16 },
            borderRadius: 12,
            border: { width: 1, style: 'dashed', color: 'token:color:border' },
          },
        },
      };

    case 'grid':
      return {
        type: 'frame',
        parentId,
        name: 'Grid',
        props: { tag: 'div' },
        styles: {
          desktop: {
            display: 'grid',
            position: 'relative',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 20,
            width: { mode: 'fill' },
            height: { mode: 'hug' },
            minHeight: { mode: 'fixed', value: 104 },
            padding: { top: 20, right: 20, bottom: 20, left: 20 },
            borderRadius: 14,
            border: { width: 1, style: 'dashed', color: 'token:color:border' },
          },
          tablet: {
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          },
          mobile: {
            gridTemplateColumns: 'repeat(1, minmax(0, 1fr))',
          },
        },
      };

    case 'text':
      return {
        type: 'text',
        parentId,
        name: 'Text',
        props: {
          content: 'Craft responsive interfaces with clean design tokens.',
          tag: 'p',
        },
        styles: {
          desktop: {
            position: 'relative',
            width: { mode: 'hug' },
            height: { mode: 'hug' },
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: 16,
            fontWeight: 400,
            lineHeight: 1.55,
            color: 'token:color:text-primary',
          },
        },
      };

    case 'image':
      return {
        type: 'image',
        parentId,
        name: 'Image',
        props: {
          src: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1200&q=80',
          alt: 'Abstract gradient artwork',
          loading: 'lazy',
        },
        styles: {
          desktop: {
            position: 'relative',
            width: { mode: 'fill' },
            height: { mode: 'fixed', value: 260 },
            borderRadius: 14,
            objectFit: 'cover',
            overflow: 'hidden',
          },
        },
      };

    case 'button':
      return {
        type: 'button',
        parentId,
        name: 'Button',
        props: {
          label: 'Get Started',
          variant: 'primary',
        },
      };

    case 'link':
      return {
        type: 'link',
        parentId,
        name: 'Link',
        props: {
          label: 'Read documentation →',
          href: '#docs',
          target: '_self',
        },
      };
  }
}

export type SectionBlockId = 'navbar' | 'feature-grid' | 'cta-banner';

export interface SectionBlockMeta {
  id: SectionBlockId;
  label: string;
  description: string;
  badge: string;
}

export const SECTION_BLOCKS: readonly SectionBlockMeta[] = [
  {
    id: 'navbar',
    label: 'Navbar',
    description: 'Brand logo, navigation links, and primary sign-up CTA.',
    badge: 'Header',
  },
  {
    id: 'feature-grid',
    label: 'Feature Grid',
    description: '3-column responsive feature cards with icons & copy.',
    badge: '3 Cards',
  },
  {
    id: 'cta-banner',
    label: 'CTA Banner',
    description: 'Gradient callout card with headline and dual actions.',
    badge: 'Conversion',
  },
] as const;

export function createSectionBlockSubtree(
  blockId: SectionBlockId,
  parentId: string,
): { rootId: string; nodes: BuilderNode[] } {
  switch (blockId) {
    case 'navbar':
      return buildNavbarBlock(parentId);
    case 'feature-grid':
      return buildFeatureGridBlock(parentId);
    case 'cta-banner':
      return buildCtaBannerBlock(parentId);
  }
}

function buildNavbarBlock(parentId: string): {
  rootId: string;
  nodes: BuilderNode[];
} {
  const navId = generateNodeId('frame');
  const innerId = generateNodeId('stack');
  const brandId = generateNodeId('stack');
  const brandIconId = generateNodeId('icon');
  const brandTextId = generateNodeId('text');
  const linksId = generateNodeId('stack');
  const link1Id = generateNodeId('link');
  const link2Id = generateNodeId('link');
  const link3Id = generateNodeId('link');
  const ctaId = generateNodeId('button');

  const nodes: BuilderNode[] = [
    {
      id: navId,
      name: 'Navbar Section',
      type: 'frame',
      parentId,
      childrenIds: [innerId],
      props: { tag: 'header' },
      styles: {
        desktop: {
          display: 'flex',
          position: 'relative',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          width: { mode: 'fill' },
          height: { mode: 'hug' },
          padding: { top: 18, right: 48, bottom: 18, left: 48 },
          borderBottom: {
            width: 1,
            style: 'solid',
            color: 'token:color:border',
          },
          background: { type: 'solid', color: 'token:color:bg' },
        },
        tablet: {
          padding: { top: 16, right: 32, bottom: 16, left: 32 },
        },
        mobile: {
          padding: { top: 14, right: 20, bottom: 14, left: 20 },
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: innerId,
      name: 'Navbar Container',
      type: 'stack',
      parentId: navId,
      childrenIds: [brandId, linksId, ctaId],
      props: { tag: 'nav' },
      styles: {
        desktop: {
          display: 'flex',
          position: 'relative',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
          width: { mode: 'fill' },
          maxWidth: { mode: 'fixed', value: 1120 },
          height: { mode: 'hug' },
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: brandId,
      name: 'Brand Lockup',
      type: 'stack',
      parentId: innerId,
      childrenIds: [brandIconId, brandTextId],
      props: { tag: 'div' },
      styles: {
        desktop: {
          display: 'inline-flex',
          position: 'relative',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          width: { mode: 'hug' },
          height: { mode: 'hug' },
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: brandIconId,
      name: 'Brand Icon',
      type: 'icon',
      parentId: brandId,
      childrenIds: [],
      props: { name: 'Layers', size: 18, strokeWidth: 2.2 },
      styles: {
        desktop: {
          display: 'inline-flex',
          position: 'relative',
          alignItems: 'center',
          justifyContent: 'center',
          width: { mode: 'fixed', value: 18 },
          height: { mode: 'fixed', value: 18 },
          color: 'token:color:accent',
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: brandTextId,
      name: 'Brand Name',
      type: 'text',
      parentId: brandId,
      childrenIds: [],
      props: { content: 'Jervese', tag: 'span' },
      styles: {
        desktop: {
          position: 'relative',
          width: { mode: 'hug' },
          height: { mode: 'hug' },
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 16,
          fontWeight: 700,
          letterSpacing: -0.4,
          color: 'token:color:text-primary',
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: linksId,
      name: 'Nav Links',
      type: 'stack',
      parentId: innerId,
      childrenIds: [link1Id, link2Id, link3Id],
      props: { tag: 'div' },
      styles: {
        desktop: {
          display: 'flex',
          position: 'relative',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 28,
          width: { mode: 'hug' },
          height: { mode: 'hug' },
        },
        mobile: {
          display: 'none',
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: link1Id,
      name: 'Nav Link — Features',
      type: 'link',
      parentId: linksId,
      childrenIds: [],
      props: { label: 'Features', href: '#features', target: '_self' },
      styles: {
        desktop: {
          position: 'relative',
          width: { mode: 'hug' },
          height: { mode: 'hug' },
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 14,
          fontWeight: 500,
          color: 'token:color:text-muted',
          textDecoration: 'none',
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: link2Id,
      name: 'Nav Link — Tokens',
      type: 'link',
      parentId: linksId,
      childrenIds: [],
      props: { label: 'Tokens', href: '#tokens', target: '_self' },
      styles: {
        desktop: {
          position: 'relative',
          width: { mode: 'hug' },
          height: { mode: 'hug' },
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 14,
          fontWeight: 500,
          color: 'token:color:text-muted',
          textDecoration: 'none',
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: link3Id,
      name: 'Nav Link — Docs',
      type: 'link',
      parentId: linksId,
      childrenIds: [],
      props: { label: 'Docs', href: '#docs', target: '_self' },
      styles: {
        desktop: {
          position: 'relative',
          width: { mode: 'hug' },
          height: { mode: 'hug' },
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 14,
          fontWeight: 500,
          color: 'token:color:text-muted',
          textDecoration: 'none',
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: ctaId,
      name: 'Navbar CTA',
      type: 'button',
      parentId: innerId,
      childrenIds: [],
      props: { label: 'Get Started', variant: 'primary' },
      styles: {
        desktop: {
          display: 'inline-flex',
          position: 'relative',
          alignItems: 'center',
          justifyContent: 'center',
          width: { mode: 'hug' },
          height: { mode: 'hug' },
          padding: { top: 9, right: 16, bottom: 9, left: 16 },
          borderRadius: 10,
          background: { type: 'solid', color: 'token:color:accent' },
          color: '#FFFFFF',
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 13,
          fontWeight: 600,
          lineHeight: 1.2,
          cursor: 'pointer',
        },
      },
      locked: false,
      hidden: false,
    },
  ];

  return { rootId: navId, nodes };
}

function buildFeatureGridBlock(parentId: string): {
  rootId: string;
  nodes: BuilderNode[];
} {
  const sectionId = generateNodeId('frame');
  const headerId = generateNodeId('stack');
  const headingId = generateNodeId('text');
  const subheadingId = generateNodeId('text');
  const gridId = generateNodeId('frame');

  const cardSpecs = [
    {
      icon: 'Zap',
      title: 'Normalized AST Engine',
      body: 'Zero raw HTML string mutations. Every node lives in an O(1) dictionary with deterministic undo and redo.',
    },
    {
      icon: 'LayoutGrid',
      title: 'Auto-Layout Native',
      body: 'Design with Fixed, Fill, Hug, and Fractional sizing modes compiled cleanly to modern Flexbox and CSS Grid.',
    },
    {
      icon: 'Palette',
      title: 'Live Design Tokens',
      body: 'Bind colors and typography once. Updating any token cascades across Desktop, Tablet, and Mobile instantly.',
    },
  ] as const;

  const cardRootIds: string[] = [];
  const cardNodes: BuilderNode[] = [];

  for (const [idx, spec] of cardSpecs.entries()) {
    const cardId = generateNodeId('stack');
    const iconBadgeId = generateNodeId('frame');
    const iconId = generateNodeId('icon');
    const titleId = generateNodeId('text');
    const bodyId = generateNodeId('text');

    cardRootIds.push(cardId);
    cardNodes.push(
      {
        id: cardId,
        name: `Feature Card ${idx + 1}`,
        type: 'stack',
        parentId: gridId,
        childrenIds: [iconBadgeId, titleId, bodyId],
        props: { tag: 'div' },
        styles: {
          desktop: {
            display: 'flex',
            position: 'relative',
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: 'flex-start',
            gap: 14,
            width: { mode: 'fill' },
            height: { mode: 'hug' },
            padding: { top: 28, right: 26, bottom: 28, left: 26 },
            borderRadius: 16,
            background: { type: 'solid', color: 'token:color:surface' },
            border: { width: 1, style: 'solid', color: 'token:color:border' },
          },
        },
        locked: false,
        hidden: false,
      },
      {
        id: iconBadgeId,
        name: 'Icon Badge',
        type: 'frame',
        parentId: cardId,
        childrenIds: [iconId],
        props: { tag: 'div' },
        styles: {
          desktop: {
            display: 'inline-flex',
            position: 'relative',
            alignItems: 'center',
            justifyContent: 'center',
            width: { mode: 'fixed', value: 40 },
            height: { mode: 'fixed', value: 40 },
            borderRadius: 10,
            background: { type: 'solid', color: 'token:color:accent-soft' },
          },
        },
        locked: false,
        hidden: false,
      },
      {
        id: iconId,
        name: `${spec.icon} Icon`,
        type: 'icon',
        parentId: iconBadgeId,
        childrenIds: [],
        props: { name: spec.icon, size: 18, strokeWidth: 2 },
        styles: {
          desktop: {
            display: 'inline-flex',
            position: 'relative',
            alignItems: 'center',
            justifyContent: 'center',
            width: { mode: 'fixed', value: 18 },
            height: { mode: 'fixed', value: 18 },
            color: 'token:color:accent',
          },
        },
        locked: false,
        hidden: false,
      },
      {
        id: titleId,
        name: 'Card Title',
        type: 'text',
        parentId: cardId,
        childrenIds: [],
        props: { content: spec.title, tag: 'h3' },
        styles: {
          desktop: {
            position: 'relative',
            width: { mode: 'fill' },
            height: { mode: 'hug' },
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: 19,
            fontWeight: 600,
            lineHeight: 1.3,
            letterSpacing: -0.3,
            color: 'token:color:text-primary',
          },
        },
        locked: false,
        hidden: false,
      },
      {
        id: bodyId,
        name: 'Card Description',
        type: 'text',
        parentId: cardId,
        childrenIds: [],
        props: { content: spec.body, tag: 'p' },
        styles: {
          desktop: {
            position: 'relative',
            width: { mode: 'fill' },
            height: { mode: 'hug' },
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: 14,
            fontWeight: 400,
            lineHeight: 1.6,
            color: 'token:color:text-muted',
          },
        },
        locked: false,
        hidden: false,
      },
    );
  }

  const nodes: BuilderNode[] = [
    {
      id: sectionId,
      name: 'Feature Grid Section',
      type: 'frame',
      parentId,
      childrenIds: [headerId, gridId],
      props: { tag: 'section' },
      styles: {
        desktop: {
          display: 'flex',
          position: 'relative',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-start',
          gap: 48,
          width: { mode: 'fill' },
          maxWidth: { mode: 'fixed', value: 1200 },
          height: { mode: 'hug' },
          padding: { top: 80, right: 48, bottom: 80, left: 48 },
        },
        tablet: {
          gap: 36,
          padding: { top: 64, right: 32, bottom: 64, left: 32 },
        },
        mobile: {
          gap: 28,
          padding: { top: 48, right: 20, bottom: 48, left: 20 },
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: headerId,
      name: 'Section Header',
      type: 'stack',
      parentId: sectionId,
      childrenIds: [headingId, subheadingId],
      props: { tag: 'div' },
      styles: {
        desktop: {
          display: 'flex',
          position: 'relative',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
          width: { mode: 'fill' },
          maxWidth: { mode: 'fixed', value: 680 },
          height: { mode: 'hug' },
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: headingId,
      name: 'Features Heading',
      type: 'text',
      parentId: headerId,
      childrenIds: [],
      props: {
        content: 'Engineered for responsive precision',
        tag: 'h2',
      },
      styles: {
        desktop: {
          position: 'relative',
          width: { mode: 'fill' },
          height: { mode: 'hug' },
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 40,
          fontWeight: 700,
          lineHeight: 1.15,
          letterSpacing: -1.2,
          textAlign: 'center',
          color: 'token:color:text-primary',
        },
        tablet: {
          fontSize: 32,
        },
        mobile: {
          fontSize: 26,
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: subheadingId,
      name: 'Features Subheading',
      type: 'text',
      parentId: headerId,
      childrenIds: [],
      props: {
        content:
          'Every layout primitive compiles directly into clean, production-grade semantic markup.',
        tag: 'p',
      },
      styles: {
        desktop: {
          position: 'relative',
          width: { mode: 'fill' },
          height: { mode: 'hug' },
          textStyle: 'token:text:body-lg',
          fontSize: 17,
          textAlign: 'center',
          color: 'token:color:text-muted',
        },
        mobile: {
          fontSize: 15,
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: gridId,
      name: 'Feature Cards Grid',
      type: 'frame',
      parentId: sectionId,
      childrenIds: cardRootIds,
      props: { tag: 'div' },
      styles: {
        desktop: {
          display: 'grid',
          position: 'relative',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 24,
          width: { mode: 'fill' },
          height: { mode: 'hug' },
        },
        tablet: {
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 20,
        },
        mobile: {
          gridTemplateColumns: 'repeat(1, minmax(0, 1fr))',
          gap: 16,
        },
      },
      locked: false,
      hidden: false,
    },
    ...cardNodes,
  ];

  return { rootId: sectionId, nodes };
}

function buildCtaBannerBlock(parentId: string): {
  rootId: string;
  nodes: BuilderNode[];
} {
  const sectionId = generateNodeId('frame');
  const cardId = generateNodeId('stack');
  const titleId = generateNodeId('text');
  const subtitleId = generateNodeId('text');
  const actionsId = generateNodeId('stack');
  const primaryBtnId = generateNodeId('button');
  const secondaryBtnId = generateNodeId('button');

  const nodes: BuilderNode[] = [
    {
      id: sectionId,
      name: 'CTA Banner Section',
      type: 'frame',
      parentId,
      childrenIds: [cardId],
      props: { tag: 'section' },
      styles: {
        desktop: {
          display: 'flex',
          position: 'relative',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: { mode: 'fill' },
          maxWidth: { mode: 'fixed', value: 1200 },
          height: { mode: 'hug' },
          padding: { top: 56, right: 48, bottom: 88, left: 48 },
        },
        tablet: {
          padding: { top: 44, right: 32, bottom: 72, left: 32 },
        },
        mobile: {
          padding: { top: 36, right: 20, bottom: 56, left: 20 },
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: cardId,
      name: 'CTA Banner Card',
      type: 'stack',
      parentId: sectionId,
      childrenIds: [titleId, subtitleId, actionsId],
      props: { tag: 'div' },
      styles: {
        desktop: {
          display: 'flex',
          position: 'relative',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 20,
          width: { mode: 'fill' },
          height: { mode: 'hug' },
          padding: { top: 56, right: 48, bottom: 56, left: 48 },
          borderRadius: 24,
          background: {
            type: 'linear-gradient',
            angle: 135,
            stops: [
              { color: 'rgba(99, 102, 241, 0.22)', position: 0 },
              { color: 'rgba(24, 24, 27, 0.96)', position: 65 },
            ],
          },
          border: {
            width: 1,
            style: 'solid',
            color: 'token:color:border',
          },
        },
        mobile: {
          padding: { top: 36, right: 24, bottom: 36, left: 24 },
          borderRadius: 18,
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: titleId,
      name: 'CTA Title',
      type: 'text',
      parentId: cardId,
      childrenIds: [],
      props: {
        content: 'Ready to launch your next responsive site?',
        tag: 'h2',
      },
      styles: {
        desktop: {
          position: 'relative',
          width: { mode: 'fill' },
          maxWidth: { mode: 'fixed', value: 620 },
          height: { mode: 'hug' },
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 36,
          fontWeight: 700,
          lineHeight: 1.15,
          letterSpacing: -1,
          textAlign: 'center',
          color: 'token:color:text-primary',
        },
        mobile: {
          fontSize: 26,
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: subtitleId,
      name: 'CTA Subtitle',
      type: 'text',
      parentId: cardId,
      childrenIds: [],
      props: {
        content:
          'Export zero-dependency semantic HTML5 + CSS or React + Tailwind in a single click.',
        tag: 'p',
      },
      styles: {
        desktop: {
          position: 'relative',
          width: { mode: 'fill' },
          maxWidth: { mode: 'fixed', value: 520 },
          height: { mode: 'hug' },
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 16,
          fontWeight: 400,
          lineHeight: 1.6,
          textAlign: 'center',
          color: 'token:color:text-muted',
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: actionsId,
      name: 'CTA Actions',
      type: 'stack',
      parentId: cardId,
      childrenIds: [primaryBtnId, secondaryBtnId],
      props: { tag: 'div' },
      styles: {
        desktop: {
          display: 'flex',
          position: 'relative',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          width: { mode: 'hug' },
          height: { mode: 'hug' },
          margin: { top: 8, right: 0, bottom: 0, left: 0 },
        },
        mobile: {
          flexDirection: 'column',
          width: { mode: 'fill' },
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: primaryBtnId,
      name: 'CTA Primary Button',
      type: 'button',
      parentId: actionsId,
      childrenIds: [],
      props: { label: 'Start Free Project', variant: 'primary' },
      styles: {
        desktop: {
          display: 'inline-flex',
          position: 'relative',
          alignItems: 'center',
          justifyContent: 'center',
          width: { mode: 'hug' },
          height: { mode: 'hug' },
          padding: { top: 13, right: 24, bottom: 13, left: 24 },
          borderRadius: 12,
          background: { type: 'solid', color: 'token:color:accent' },
          textStyle: 'token:text:button',
          color: '#FFFFFF',
          cursor: 'pointer',
        },
        mobile: {
          width: { mode: 'fill' },
        },
      },
      locked: false,
      hidden: false,
    },
    {
      id: secondaryBtnId,
      name: 'CTA Secondary Button',
      type: 'button',
      parentId: actionsId,
      childrenIds: [],
      props: { label: 'View GitHub', variant: 'outline' },
      styles: {
        desktop: {
          display: 'inline-flex',
          position: 'relative',
          alignItems: 'center',
          justifyContent: 'center',
          width: { mode: 'hug' },
          height: { mode: 'hug' },
          padding: { top: 13, right: 24, bottom: 13, left: 24 },
          borderRadius: 12,
          background: { type: 'solid', color: 'token:color:surface' },
          border: { width: 1, style: 'solid', color: 'token:color:border' },
          textStyle: 'token:text:button',
          color: 'token:color:text-primary',
          cursor: 'pointer',
        },
        mobile: {
          width: { mode: 'fill' },
        },
      },
      locked: false,
      hidden: false,
    },
  ];

  return { rootId: sectionId, nodes };
}
