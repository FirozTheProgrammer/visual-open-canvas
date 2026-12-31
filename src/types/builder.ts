/**
 * Visual Open Canvas — Single Source of Truth for All Builder Schemas
 *
 * Non-negotiable invariants (see ARCHITECTURE.md):
 * 1. Normalized AST flat map (`nodes: Record<string, BuilderNode>`), never nested JSON.
 * 2. Auto-layout first (Flexbox / Grid); absolute positioning is opt-in per node.
 * 3. Desktop-down responsive inheritance (`desktop` 1440px base; `tablet` 768px & `mobile` 390px sparse overrides).
 * 4. Design-tool sizing semantics (`fixed`, `fill`, `hug`, `relative`) compiled deterministically by `resolveStyles.ts`.
 * 5. Design tokens referenced via `token:color:*` and `token:text:*`.
 */

export type NodeType =
  | 'frame'
  | 'stack'
  | 'text'
  | 'image'
  | 'button'
  | 'link'
  | 'icon'
  | 'embed'
  | 'componentInstance';

export type ContainerNodeType = 'frame' | 'stack';

export type Breakpoint = 'desktop' | 'tablet' | 'mobile';

export const BREAKPOINT_ORDER: readonly Breakpoint[] = [
  'desktop',
  'tablet',
  'mobile',
] as const;

export const CONTAINER_NODE_TYPES: ReadonlySet<NodeType> = new Set<NodeType>([
  'frame',
  'stack',
]);

/* -------------------------------------------------------------------------- */
/*                               Token References                             */
/* -------------------------------------------------------------------------- */

export type ColorTokenRef = `token:color:${string}`;
export type TextStyleTokenRef = `token:text:${string}`;

/** Raw CSS color string (hex/rgb/hsl/transparent) OR a `token:color:*` reference */
export type ColorValue = ColorTokenRef | (string & {});

/* -------------------------------------------------------------------------- */
/*                                Style Values                                */
/* -------------------------------------------------------------------------- */

export type FixedSizeUnit = 'px';
export type RelativeSizeUnit = '%' | 'fr' | 'vw' | 'vh';
export type SizeUnit = FixedSizeUnit | RelativeSizeUnit;

export type SizeMode = 'fixed' | 'fill' | 'hug' | 'relative';

/**
 * Design-tool sizing semantics compiled deterministically into CSS by `src/utils/resolveStyles.ts`:
 * - `fixed`: explicit pixel value (e.g. `320px`)
 * - `fill`: expand to fill available container space (`100%` / `flex: 1 0 0px`)
 * - `hug`: shrink-wrap intrinsic content (`fit-content`)
 * - `relative`: percentage, grid fraction, or viewport unit (`%`, `fr`, `vw`, `vh`)
 */
export type SizeValue =
  | { mode: 'fixed'; value: number; unit?: FixedSizeUnit }
  | { mode: 'fill' }
  | { mode: 'hug' }
  | { mode: 'relative'; value: number; unit: RelativeSizeUnit };

export interface BoxSpacing {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface GradientStop {
  color: ColorValue;
  /** Stop position percentage (0 - 100) */
  position: number;
}

export type FillValue =
  | { type: 'none' }
  | { type: 'solid'; color: ColorValue }
  | {
      type: 'linear-gradient';
      /** Angle in degrees */
      angle: number;
      stops: GradientStop[];
    }
  | {
      type: 'radial-gradient';
      stops: GradientStop[];
    }
  | {
      type: 'image';
      src: string;
      size?: 'cover' | 'contain' | 'auto';
      position?: string;
      repeat?: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y';
    };

export interface BorderValue {
  width: number;
  style: 'none' | 'solid' | 'dashed' | 'dotted';
  color: ColorValue;
}

export type BorderRadiusValue =
  | number
  | {
      topLeft: number;
      topRight: number;
      bottomRight: number;
      bottomLeft: number;
    };

export interface ShadowEffect {
  id: string;
  type: 'drop' | 'inner';
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: ColorValue;
  enabled?: boolean;
}

export interface EffectsProps {
  shadows?: ShadowEffect[];
  /** Element filter blur in px */
  blur?: number;
  /** Backdrop filter blur in px */
  backdropBlur?: number;
}

export type FontWeight = 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;

export type OverflowValue = 'visible' | 'hidden' | 'scroll' | 'auto' | 'clip';

export interface StyleProps {
  /* Layout & Positioning (auto-layout first; absolute is opt-in) */
  display?: 'flex' | 'grid' | 'block' | 'inline-flex' | 'none';
  position?: 'relative' | 'absolute' | 'fixed' | 'sticky';
  top?: SizeValue;
  right?: SizeValue;
  bottom?: SizeValue;
  left?: SizeValue;
  zIndex?: number;

  /* Flex & Grid */
  flexDirection?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  flexWrap?: 'nowrap' | 'wrap' | 'wrap-reverse';
  justifyContent?:
    | 'flex-start'
    | 'center'
    | 'flex-end'
    | 'space-between'
    | 'space-around'
    | 'space-evenly';
  alignItems?: 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline';
  alignSelf?: 'auto' | 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline';
  alignContent?:
    | 'flex-start'
    | 'center'
    | 'flex-end'
    | 'space-between'
    | 'space-around'
    | 'stretch';
  flexGrow?: number;
  flexShrink?: number;
  flexBasis?: SizeValue;
  gap?: number;
  rowGap?: number;
  columnGap?: number;
  gridColumns?: number;
  gridTemplateColumns?: string;
  gridTemplateRows?: string;
  gridAutoFlow?: 'row' | 'column' | 'dense' | 'row dense' | 'column dense';
  gridColumn?: string;
  gridRow?: string;
  justifyItems?: 'start' | 'center' | 'end' | 'stretch';

  /* Sizing (`fixed`, `fill`, `hug`, `relative`) */
  width?: SizeValue;
  height?: SizeValue;
  minWidth?: SizeValue;
  maxWidth?: SizeValue;
  minHeight?: SizeValue;
  maxHeight?: SizeValue;
  aspectRatio?: string;

  /* Spacing */
  padding?: BoxSpacing;
  margin?: BoxSpacing;

  /* Typography */
  textStyle?: TextStyleTokenRef;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: FontWeight;
  lineHeight?: number | string;
  letterSpacing?: number;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  textDecoration?: 'none' | 'underline' | 'line-through';
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  color?: ColorValue;
  whiteSpace?: 'normal' | 'nowrap' | 'pre-wrap';

  /* Fill */
  background?: FillValue;

  /* Border */
  border?: BorderValue;
  borderTop?: BorderValue;
  borderRight?: BorderValue;
  borderBottom?: BorderValue;
  borderLeft?: BorderValue;

  /* Radius */
  borderRadius?: BorderRadiusValue;

  /* Effects */
  effects?: EffectsProps;

  /* Opacity, Overflow & Misc */
  opacity?: number;
  overflow?: OverflowValue;
  overflowX?: OverflowValue;
  overflowY?: OverflowValue;
  objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
  cursor?: 'auto' | 'default' | 'pointer' | 'text' | 'move' | 'not-allowed';
  pointerEvents?: 'auto' | 'none';
}

export interface ResponsiveStyles {
  desktop: StyleProps;
  tablet?: Partial<StyleProps>;
  mobile?: Partial<StyleProps>;
}

/* -------------------------------------------------------------------------- */
/*                       Interactive States & Motion                          */
/* -------------------------------------------------------------------------- */

export type InteractiveState = 'default' | 'hover' | 'active';
export type EditableInteractiveState = 'hover' | 'active';

export type TransitionEasing =
  | 'ease'
  | 'ease-in'
  | 'ease-out'
  | 'ease-in-out'
  | 'linear'
  | 'cubic-bezier(0.22, 1, 0.36, 1)';

export interface NodeInteractiveStates {
  hover?: Partial<StyleProps>;
  active?: Partial<StyleProps>;
  transitionDurationMs?: number;
  transitionEasing?: TransitionEasing;
}

export type AnimationTrigger = 'onLoad' | 'inView';

export type AnimationPreset =
  | 'none'
  | 'fade'
  | 'slideUp'
  | 'slideDown'
  | 'slideLeft'
  | 'slideRight'
  | 'scale';

export interface NodeAnimation {
  trigger: AnimationTrigger;
  preset: AnimationPreset;
  durationMs: number;
  delayMs: number;
  distancePx?: number;
  easing?: string;
  once?: boolean;
}

/* -------------------------------------------------------------------------- */
/*                           Reusable Components                              */
/* -------------------------------------------------------------------------- */

export type ExposedPropKind = 'text' | 'image' | 'href';

export interface ExposedComponentProp {
  key: string;
  label: string;
  kind: ExposedPropKind;
  nodeId: string;
  field: 'content' | 'label' | 'src' | 'alt' | 'href';
  defaultValue: string;
}

export interface ComponentDefinition {
  id: string;
  name: string;
  rootNodeId: string;
  nodes: Record<string, BuilderNode>;
  exposedProps: ExposedComponentProp[];
}

/* -------------------------------------------------------------------------- */
/*                                 Node Props                                 */
/* -------------------------------------------------------------------------- */

export interface FrameNodeProps {
  tag?: 'div' | 'section' | 'header' | 'footer' | 'main' | 'article' | 'aside' | 'nav';
}

export interface StackNodeProps {
  tag?:
    | 'div'
    | 'section'
    | 'header'
    | 'footer'
    | 'main'
    | 'article'
    | 'nav'
    | 'ul'
    | 'li';
}

export interface TextNodeProps {
  content: string;
  tag?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span' | 'label';
}

export interface ImageNodeProps {
  src: string;
  alt: string;
  loading?: 'lazy' | 'eager';
}

export interface ButtonNodeProps {
  label: string;
  href?: string;
  target?: '_self' | '_blank';
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  disabled?: boolean;
}

export interface LinkNodeProps {
  label: string;
  href: string;
  target?: '_self' | '_blank';
  rel?: string;
}

export interface IconNodeProps {
  /** Lucide icon name (e.g. 'Sparkles', 'ArrowRight') */
  name: string;
  size?: number;
  strokeWidth?: number;
}

export interface EmbedNodeProps {
  html?: string;
  url?: string;
  title?: string;
}

export interface ComponentInstanceNodeProps {
  componentId: string;
  propOverrides?: Record<string, string>;
}

export interface NodePropsMap {
  frame: FrameNodeProps;
  stack: StackNodeProps;
  text: TextNodeProps;
  image: ImageNodeProps;
  button: ButtonNodeProps;
  link: LinkNodeProps;
  icon: IconNodeProps;
  embed: EmbedNodeProps;
  componentInstance: ComponentInstanceNodeProps;
}

export type AnyNodeProps = NodePropsMap[NodeType];

export interface BaseBuilderNode<T extends NodeType> {
  id: string;
  name: string;
  type: T;
  parentId: string | null;
  childrenIds: string[];
  props: NodePropsMap[T];
  styles: ResponsiveStyles;
  states?: NodeInteractiveStates;
  animation?: NodeAnimation;
  locked: boolean;
  hidden: boolean;
}

export type BuilderNode = {
  [K in NodeType]: BaseBuilderNode<K>;
}[NodeType];

export type BuilderNodeOfType<T extends NodeType> = BaseBuilderNode<T>;

/* -------------------------------------------------------------------------- */
/*                               Design Tokens                                */
/* -------------------------------------------------------------------------- */

export interface ColorToken {
  /** Token slug key (referenced as `token:color:<id>`) */
  id: string;
  name: string;
  value: string;
  description?: string;
}

export interface TextStyleToken {
  /** Token slug key (referenced as `token:text:<id>`) */
  id: string;
  name: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: FontWeight;
  lineHeight: number | string;
  letterSpacing?: number;
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
}

export interface DesignTokens {
  colors: Record<string, ColorToken>;
  textStyles: Record<string, TextStyleToken>;
}

/* -------------------------------------------------------------------------- */
/*                         Page & ProjectDocument Schemas                     */
/* -------------------------------------------------------------------------- */

export interface BreakpointConfig {
  desktop: number;
  tablet: number;
  mobile: number;
}

export const DEFAULT_BREAKPOINTS: BreakpointConfig = {
  desktop: 1440,
  tablet: 768,
  mobile: 390,
};

export interface PageMeta {
  title: string;
  description?: string;
  ogImage?: string;
}

export interface Page {
  id: string;
  name: string;
  slug: string;
  /** Pointer to the root BuilderNode in ProjectDocument.nodes */
  rootId: string;
  meta: PageMeta;
}

export interface ProjectDocument {
  id: string;
  name: string;
  version: string;
  createdAt: string;
  updatedAt: string;
  activePageId: string;
  breakpoints: BreakpointConfig;
  tokens: DesignTokens;
  pages: Record<string, Page>;
  /** Single source of truth: normalized flat node map */
  nodes: Record<string, BuilderNode>;
  /** Reusable master component definitions (non-breaking optional extension) */
  components?: Record<string, ComponentDefinition>;
}

/** Alias preserved for ergonomics */
export type Project = ProjectDocument;
