import type {
  ColorToken,
  ColorTokenRef,
  ColorValue,
  DesignTokens,
  TextStyleToken,
  TextStyleTokenRef,
} from '../types/builder';

const COLOR_TOKEN_PREFIX = 'token:color:';
const TEXT_TOKEN_PREFIX = 'token:text:';

export function isColorTokenRef(value: string): value is ColorTokenRef {
  return value.startsWith(COLOR_TOKEN_PREFIX);
}

export function isTextStyleTokenRef(value: string): value is TextStyleTokenRef {
  return value.startsWith(TEXT_TOKEN_PREFIX);
}

export function parseColorTokenId(ref: ColorTokenRef): string {
  return ref.slice(COLOR_TOKEN_PREFIX.length);
}

export function parseTextStyleTokenId(ref: TextStyleTokenRef): string {
  return ref.slice(TEXT_TOKEN_PREFIX.length);
}

export function toColorCssVarName(tokenId: string): string {
  return `--color-${tokenId}`;
}

export function resolveColorToken(
  color: ColorValue | undefined,
  tokens: DesignTokens,
  options?: { asCssVar?: boolean },
): string | undefined {
  if (!color) return undefined;
  if (!isColorTokenRef(color)) {
    return color;
  }

  const tokenId = parseColorTokenId(color);
  const token: ColorToken | undefined = tokens.colors[tokenId];
  if (!token) {
    return undefined;
  }

  if (options?.asCssVar) {
    return `var(${toColorCssVarName(token.id)}, ${token.value})`;
  }
  return token.value;
}

export function resolveTextStyleToken(
  ref: TextStyleTokenRef | undefined,
  tokens: DesignTokens,
): TextStyleToken | undefined {
  if (!ref || !isTextStyleTokenRef(ref)) {
    return undefined;
  }
  const tokenId = parseTextStyleTokenId(ref);
  return tokens.textStyles[tokenId];
}

/**
 * Generates CSS custom properties map for all color tokens (used in Canvas artboards and HTML export).
 */
export function buildTokenCssVars(tokens: DesignTokens): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const token of Object.values(tokens.colors)) {
    vars[toColorCssVarName(token.id)] = token.value;
  }
  return vars;
}
