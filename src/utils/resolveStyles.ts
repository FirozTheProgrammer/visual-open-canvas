import type { CSSProperties } from 'react';
import type {
  BorderRadiusValue,
  BorderValue,
  BoxSpacing,
  Breakpoint,
  BuilderNode,
  DesignTokens,
  FillValue,
  InteractiveState,
  SizeValue,
  StyleProps,
} from '../types/builder';
import { resolveColorToken, resolveTextStyleToken } from './tokenResolver';

export interface ParentLayoutContext {
  display?: StyleProps['display'];
  flexDirection?: StyleProps['flexDirection'];
}

export interface ResolveCssOptions {
  parentLayout?: ParentLayoutContext;
  useCssVars?: boolean;
  /** Optional interactive state to merge onto resolved styles for live canvas preview */
  previewState?: InteractiveState;
}

/**
 * Desktop-down breakpoint style inheritance:
 * - desktop -> desktop
 * - tablet  -> desktop + tablet overrides
 * - mobile  -> desktop + tablet overrides + mobile overrides
 */
export function resolveBreakpointStyles(
  node: BuilderNode,
  breakpoint: Breakpoint,
): StyleProps {
  const { desktop, tablet, mobile } = node.styles;
  if (breakpoint === 'desktop') {
    return { ...desktop };
  }
  if (breakpoint === 'tablet') {
    return { ...desktop, ...tablet };
  }
  return { ...desktop, ...tablet, ...mobile };
}

function formatSpacing(spacing: BoxSpacing): string {
  return `${spacing.top}px ${spacing.right}px ${spacing.bottom}px ${spacing.left}px`;
}

function formatBorder(
  border: BorderValue,
  tokens: DesignTokens,
  useCssVars: boolean,
): string {
  if (border.style === 'none' || border.width <= 0) {
    return 'none';
  }
  const color =
    resolveColorToken(border.color, tokens, { asCssVar: useCssVars }) ??
    'transparent';
  return `${border.width}px ${border.style} ${color}`;
}

function formatBorderRadius(radius: BorderRadiusValue): string {
  if (typeof radius === 'number') {
    return `${radius}px`;
  }
  return `${radius.topLeft}px ${radius.topRight}px ${radius.bottomRight}px ${radius.bottomLeft}px`;
}

function resolveSimpleSize(size: SizeValue): string {
  switch (size.mode) {
    case 'fixed':
      return `${size.value}${size.unit ?? 'px'}`;
    case 'fill':
      return '100%';
    case 'hug':
      return 'fit-content';
    case 'relative':
      return `${size.value}${size.unit}`;
  }
}

function applyAxisSizing(
  css: CSSProperties,
  axis: 'width' | 'height',
  size: SizeValue | undefined,
  parentLayout: ParentLayoutContext | undefined,
  isPositionedOutOfFlow: boolean,
): void {
  if (!size) return;

  if (size.mode === 'fixed') {
    css[axis] = `${size.value}${size.unit ?? 'px'}`;
    return;
  }

  if (size.mode === 'hug') {
    css[axis] = 'fit-content';
    return;
  }

  if (size.mode === 'relative') {
    if (size.unit === 'fr') {
      if (parentLayout?.display === 'flex' && !isPositionedOutOfFlow) {
        const isRow =
          !parentLayout.flexDirection ||
          parentLayout.flexDirection === 'row' ||
          parentLayout.flexDirection === 'row-reverse';
        const matchesMainAxis = (isRow && axis === 'width') || (!isRow && axis === 'height');
        if (matchesMainAxis) {
          css.flex = `${size.value} 0 0px`;
          return;
        }
      }
      css[axis] = '100%';
      return;
    }
    css[axis] = `${size.value}${size.unit}`;
    return;
  }

  // mode === 'fill'
  if (parentLayout?.display === 'flex' && !isPositionedOutOfFlow) {
    const isRow =
      !parentLayout.flexDirection ||
      parentLayout.flexDirection === 'row' ||
      parentLayout.flexDirection === 'row-reverse';
    const isMainAxis = (isRow && axis === 'width') || (!isRow && axis === 'height');

    if (isMainAxis) {
      css.flex = '1 0 0px';
      if (axis === 'width') {
        css.minWidth = css.minWidth ?? '0px';
      } else {
        css.minHeight = css.minHeight ?? '0px';
      }
      return;
    }

    css[axis] = '100%';
    return;
  }

  css[axis] = '100%';
}

function applyBackground(
  css: CSSProperties,
  fill: FillValue | undefined,
  tokens: DesignTokens,
  useCssVars: boolean,
): void {
  if (!fill || fill.type === 'none') return;

  switch (fill.type) {
    case 'solid': {
      const color = resolveColorToken(fill.color, tokens, { asCssVar: useCssVars });
      if (color) {
        css.backgroundColor = color;
      }
      break;
    }
    case 'linear-gradient': {
      const stops = fill.stops
        .map((stop) => {
          const color =
            resolveColorToken(stop.color, tokens, { asCssVar: useCssVars }) ??
            'transparent';
          return `${color} ${stop.position}%`;
        })
        .join(', ');
      css.backgroundImage = `linear-gradient(${fill.angle}deg, ${stops})`;
      break;
    }
    case 'radial-gradient': {
      const stops = fill.stops
        .map((stop) => {
          const color =
            resolveColorToken(stop.color, tokens, { asCssVar: useCssVars }) ??
            'transparent';
          return `${color} ${stop.position}%`;
        })
        .join(', ');
      css.backgroundImage = `radial-gradient(circle, ${stops})`;
      break;
    }
    case 'image': {
      css.backgroundImage = `url("${fill.src}")`;
      css.backgroundSize = fill.size ?? 'cover';
      css.backgroundPosition = fill.position ?? 'center';
      css.backgroundRepeat = fill.repeat ?? 'no-repeat';
      break;
    }
  }
}

/**
 * Compiles a flat StyleProps object + DesignTokens into React.CSSProperties.
 * Shared by live node rendering and Preview Mode `:hover` / `:active` CSS generation.
 */
export function compileStylePropsToCss(
  styles: StyleProps,
  tokens: DesignTokens,
  options?: ResolveCssOptions,
): CSSProperties {
  const useCssVars = options?.useCssVars ?? false;
  const css: CSSProperties = {};

  /* Layout & Positioning */
  if (styles.display) css.display = styles.display;
  if (styles.position) css.position = styles.position;
  if (styles.top) css.top = resolveSimpleSize(styles.top);
  if (styles.right) css.right = resolveSimpleSize(styles.right);
  if (styles.bottom) css.bottom = resolveSimpleSize(styles.bottom);
  if (styles.left) css.left = resolveSimpleSize(styles.left);
  if (styles.zIndex !== undefined) css.zIndex = styles.zIndex;

  /* Flex & Grid */
  if (styles.flexDirection) css.flexDirection = styles.flexDirection;
  if (styles.flexWrap) css.flexWrap = styles.flexWrap;
  if (styles.justifyContent) css.justifyContent = styles.justifyContent;
  if (styles.alignItems) css.alignItems = styles.alignItems;
  if (styles.alignSelf) css.alignSelf = styles.alignSelf;
  if (styles.alignContent) css.alignContent = styles.alignContent;
  if (styles.flexGrow !== undefined) css.flexGrow = styles.flexGrow;
  if (styles.flexShrink !== undefined) css.flexShrink = styles.flexShrink;
  if (styles.flexBasis) css.flexBasis = resolveSimpleSize(styles.flexBasis);
  if (styles.gap !== undefined) css.gap = `${styles.gap}px`;
  if (styles.rowGap !== undefined) css.rowGap = `${styles.rowGap}px`;
  if (styles.columnGap !== undefined) css.columnGap = `${styles.columnGap}px`;
  if (styles.gridTemplateColumns) {
    css.gridTemplateColumns = styles.gridTemplateColumns;
  } else if (styles.gridColumns !== undefined && styles.gridColumns > 0) {
    css.gridTemplateColumns = `repeat(${styles.gridColumns}, minmax(0, 1fr))`;
  }
  if (styles.gridTemplateRows) css.gridTemplateRows = styles.gridTemplateRows;
  if (styles.gridAutoFlow) css.gridAutoFlow = styles.gridAutoFlow;
  if (styles.gridColumn) css.gridColumn = styles.gridColumn;
  if (styles.gridRow) css.gridRow = styles.gridRow;
  if (styles.justifyItems) css.justifyItems = styles.justifyItems;

  /* Sizing */
  const isOutOfFlow = styles.position === 'absolute' || styles.position === 'fixed';
  applyAxisSizing(css, 'width', styles.width, options?.parentLayout, isOutOfFlow);
  applyAxisSizing(css, 'height', styles.height, options?.parentLayout, isOutOfFlow);
  if (styles.minWidth) css.minWidth = resolveSimpleSize(styles.minWidth);
  if (styles.maxWidth) css.maxWidth = resolveSimpleSize(styles.maxWidth);
  if (styles.minHeight) css.minHeight = resolveSimpleSize(styles.minHeight);
  if (styles.maxHeight) css.maxHeight = resolveSimpleSize(styles.maxHeight);
  if (styles.aspectRatio) css.aspectRatio = styles.aspectRatio;

  /* Spacing */
  if (styles.padding) css.padding = formatSpacing(styles.padding);
  if (styles.margin) css.margin = formatSpacing(styles.margin);

  /* Typography (token base + explicit overrides) */
  const textToken = resolveTextStyleToken(styles.textStyle, tokens);
  if (textToken) {
    css.fontFamily = textToken.fontFamily;
    css.fontSize = `${textToken.fontSize}px`;
    css.fontWeight = textToken.fontWeight;
    css.lineHeight = textToken.lineHeight;
    if (textToken.letterSpacing !== undefined) {
      css.letterSpacing = `${textToken.letterSpacing}px`;
    }
    if (textToken.textTransform) {
      css.textTransform = textToken.textTransform;
    }
  }
  if (styles.fontFamily) css.fontFamily = styles.fontFamily;
  if (styles.fontSize !== undefined) css.fontSize = `${styles.fontSize}px`;
  if (styles.fontWeight !== undefined) css.fontWeight = styles.fontWeight;
  if (styles.lineHeight !== undefined) css.lineHeight = styles.lineHeight;
  if (styles.letterSpacing !== undefined) css.letterSpacing = `${styles.letterSpacing}px`;
  if (styles.textAlign) css.textAlign = styles.textAlign;
  if (styles.textDecoration) css.textDecoration = styles.textDecoration;
  if (styles.textTransform) css.textTransform = styles.textTransform;
  if (styles.whiteSpace) css.whiteSpace = styles.whiteSpace;
  if (styles.color) {
    const color = resolveColorToken(styles.color, tokens, { asCssVar: useCssVars });
    if (color) css.color = color;
  }

  /* Fill */
  applyBackground(css, styles.background, tokens, useCssVars);

  /* Border */
  if (styles.border) css.border = formatBorder(styles.border, tokens, useCssVars);
  if (styles.borderTop) css.borderTop = formatBorder(styles.borderTop, tokens, useCssVars);
  if (styles.borderRight) {
    css.borderRight = formatBorder(styles.borderRight, tokens, useCssVars);
  }
  if (styles.borderBottom) {
    css.borderBottom = formatBorder(styles.borderBottom, tokens, useCssVars);
  }
  if (styles.borderLeft) {
    css.borderLeft = formatBorder(styles.borderLeft, tokens, useCssVars);
  }

  /* Radius */
  if (styles.borderRadius !== undefined) {
    css.borderRadius = formatBorderRadius(styles.borderRadius);
  }

  /* Effects */
  if (styles.effects) {
    const activeShadows = (styles.effects.shadows ?? []).filter(
      (shadow) => shadow.enabled !== false,
    );
    if (activeShadows.length > 0) {
      css.boxShadow = activeShadows
        .map((shadow) => {
          const inset = shadow.type === 'inner' ? 'inset ' : '';
          const color =
            resolveColorToken(shadow.color, tokens, { asCssVar: useCssVars }) ??
            'rgba(0, 0, 0, 0.25)';
          return `${inset}${shadow.x}px ${shadow.y}px ${shadow.blur}px ${shadow.spread}px ${color}`;
        })
        .join(', ');
    }
    if (styles.effects.blur !== undefined && styles.effects.blur > 0) {
      css.filter = `blur(${styles.effects.blur}px)`;
    }
    if (styles.effects.backdropBlur !== undefined && styles.effects.backdropBlur > 0) {
      css.backdropFilter = `blur(${styles.effects.backdropBlur}px)`;
    }
  }

  /* Opacity, Overflow & Misc */
  if (styles.opacity !== undefined) css.opacity = styles.opacity;
  if (styles.overflow) css.overflow = styles.overflow;
  if (styles.overflowX) css.overflowX = styles.overflowX;
  if (styles.overflowY) css.overflowY = styles.overflowY;
  if (styles.objectFit) css.objectFit = styles.objectFit;
  if (styles.cursor) css.cursor = styles.cursor;
  if (styles.pointerEvents) css.pointerEvents = styles.pointerEvents;

  return css;
}

/**
 * Deterministically compiles a BuilderNode's responsive StyleProps + DesignTokens
 * (plus optional interactive state preview) into React.CSSProperties.
 */
export function resolveStyles(
  node: BuilderNode,
  breakpoint: Breakpoint,
  tokens: DesignTokens,
  options?: ResolveCssOptions,
): CSSProperties {
  if (node.hidden) {
    return { display: 'none' };
  }

  let styles = resolveBreakpointStyles(node, breakpoint);
  const previewState = options?.previewState ?? 'default';
  if (previewState === 'hover' && node.states?.hover) {
    styles = { ...styles, ...node.states.hover };
  } else if (previewState === 'active' && node.states?.active) {
    styles = { ...styles, ...node.states.active };
  }

  const css = compileStylePropsToCss(styles, tokens, options);
  if (previewState !== 'default' && node.states) {
    const duration = node.states.transitionDurationMs ?? 200;
    const easing = node.states.transitionEasing ?? 'ease';
    css.transition = `all ${duration}ms ${easing}`;
  }

  return css;
}
