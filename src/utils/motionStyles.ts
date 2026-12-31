import type { CSSProperties } from 'react';
import type {
  AnimationPreset,
  Breakpoint,
  BuilderNode,
  ComponentDefinition,
  DesignTokens,
  NodeAnimation,
  TransitionEasing,
} from '../types/builder';
import { mergeInstanceRootNode } from './componentOps';
import { compileStylePropsToCss } from './resolveStyles';

export const TRANSITION_EASINGS: readonly {
  value: TransitionEasing;
  label: string;
}[] = [
  { value: 'ease', label: 'Ease' },
  { value: 'ease-in', label: 'Ease In' },
  { value: 'ease-out', label: 'Ease Out' },
  { value: 'ease-in-out', label: 'Ease In-Out' },
  { value: 'linear', label: 'Linear' },
  { value: 'cubic-bezier(0.22, 1, 0.36, 1)', label: 'Smooth Out' },
] as const;

export const ANIMATION_PRESETS: readonly {
  value: AnimationPreset;
  label: string;
}[] = [
  { value: 'none', label: 'None' },
  { value: 'fade', label: 'Fade In' },
  { value: 'slideUp', label: 'Slide Up' },
  { value: 'slideDown', label: 'Slide Down' },
  { value: 'slideLeft', label: 'Slide Left' },
  { value: 'slideRight', label: 'Slide Right' },
  { value: 'scale', label: 'Scale In' },
] as const;

export const ANIMATION_EASINGS: readonly { value: string; label: string }[] = [
  { value: 'cubic-bezier(0.22, 1, 0.36, 1)', label: 'Smooth Out' },
  { value: 'ease-out', label: 'Ease Out' },
  { value: 'ease-in-out', label: 'Ease In-Out' },
  { value: 'ease', label: 'Ease' },
  { value: 'linear', label: 'Linear' },
] as const;

export const DEFAULT_NODE_ANIMATION: NodeAnimation = {
  trigger: 'onLoad',
  preset: 'none',
  durationMs: 550,
  delayMs: 0,
  distancePx: 24,
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  once: true,
};

export function getMotionCssVars(animation: NodeAnimation): CSSProperties {
  const distance = animation.distancePx ?? 24;
  let fromOpacity = '1';
  let fromTransform = 'none';

  switch (animation.preset) {
    case 'fade':
      fromOpacity = '0';
      fromTransform = 'none';
      break;
    case 'slideUp':
      fromOpacity = '0';
      fromTransform = `translate3d(0, ${distance}px, 0)`;
      break;
    case 'slideDown':
      fromOpacity = '0';
      fromTransform = `translate3d(0, -${distance}px, 0)`;
      break;
    case 'slideLeft':
      fromOpacity = '0';
      fromTransform = `translate3d(${distance}px, 0, 0)`;
      break;
    case 'slideRight':
      fromOpacity = '0';
      fromTransform = `translate3d(-${distance}px, 0, 0)`;
      break;
    case 'scale':
      fromOpacity = '0';
      fromTransform = 'scale(0.92)';
      break;
    case 'none':
      break;
  }

  return {
    '--voc-enter-from-opacity': fromOpacity,
    '--voc-enter-from-transform': fromTransform,
    '--voc-enter-duration': `${Math.max(50, animation.durationMs)}ms`,
    '--voc-enter-delay': `${Math.max(0, animation.delayMs)}ms`,
    '--voc-enter-easing': animation.easing || 'cubic-bezier(0.22, 1, 0.36, 1)',
  } as CSSProperties;
}

const UNITLESS_CSS_PROPS = new Set([
  'opacity',
  'zIndex',
  'fontWeight',
  'lineHeight',
  'flexGrow',
  'flexShrink',
]);

function camelToKebab(prop: string): string {
  return prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

function cssObjectToDeclarations(css: CSSProperties): string {
  const decls: string[] = [];
  for (const [key, rawValue] of Object.entries(css)) {
    if (rawValue === undefined || rawValue === null || rawValue === '') continue;
    const kebab = camelToKebab(key);
    const val =
      typeof rawValue === 'number' && !UNITLESS_CSS_PROPS.has(key)
        ? `${rawValue}px`
        : String(rawValue);
    decls.push(`${kebab}: ${val} !important;`);
  }
  return decls.join(' ');
}

function escapeAttrValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

/**
 * Compiles scoped CSS `:hover`, `:active`, and `transition` rules for Preview Mode
 * so native browser pointer states run with zero runtime JS overhead.
 */
export function buildPreviewStateCss(
  nodes: Record<string, BuilderNode>,
  components: Record<string, ComponentDefinition>,
  breakpoint: Breakpoint,
  tokens: DesignTokens,
): string {
  const rules: string[] = [];
  const reducedMotionSelectors: string[] = [];

  for (const node of Object.values(nodes)) {
    if (node.hidden) continue;

    let effectiveStates = node.states;
    if (node.type === 'componentInstance') {
      const comp = components[node.props.componentId];
      const masterRoot = comp?.nodes[comp.rootNodeId];
      if (masterRoot) {
        effectiveStates = mergeInstanceRootNode(masterRoot, node).states;
      }
    }

    if (!effectiveStates) continue;
    const hasHover =
      effectiveStates.hover && Object.keys(effectiveStates.hover).length > 0;
    const hasActive =
      effectiveStates.active && Object.keys(effectiveStates.active).length > 0;
    if (!hasHover && !hasActive) continue;

    const escapedId = escapeAttrValue(node.id);
    const selector = `[data-artboard-bp="${breakpoint}"][data-node-id="${escapedId}"]`;
    const duration = effectiveStates.transitionDurationMs ?? 200;
    const easing = effectiveStates.transitionEasing ?? 'ease';

    rules.push(`${selector} { transition: all ${duration}ms ${easing}; }`);
    reducedMotionSelectors.push(selector);

    if (hasHover && effectiveStates.hover) {
      const css = compileStylePropsToCss(effectiveStates.hover, tokens, {
        useCssVars: true,
      });
      const decls = cssObjectToDeclarations(css);
      if (decls) rules.push(`${selector}:hover { ${decls} }`);
    }

    if (hasActive && effectiveStates.active) {
      const css = compileStylePropsToCss(effectiveStates.active, tokens, {
        useCssVars: true,
      });
      const decls = cssObjectToDeclarations(css);
      if (decls) rules.push(`${selector}:active { ${decls} }`);
    }
  }

  if (reducedMotionSelectors.length > 0) {
    rules.push(
      `@media (prefers-reduced-motion: reduce) { ${reducedMotionSelectors.join(', ')} { transition: none !important; } }`,
    );
  }

  return rules.join('\n');
}
