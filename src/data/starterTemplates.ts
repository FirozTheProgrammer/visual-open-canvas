import {
  DEFAULT_BREAKPOINTS,
  type BuilderNode,
  type DesignTokens,
  type Page,
  type ProjectDocument,
} from '../types/builder';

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
