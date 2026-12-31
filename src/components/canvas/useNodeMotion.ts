import { useEffect, useState, type CSSProperties, type RefObject } from 'react';
import type { NodeAnimation } from '../../types/builder';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { getMotionCssVars } from '../../utils/motionStyles';

type MotionPhase = 'idle' | 'hidden' | 'playing';

export interface UseNodeMotionParams {
  nodeId: string;
  animation: NodeAnimation | undefined;
  isPreviewMode: boolean;
  elementRef: RefObject<HTMLElement | null>;
}

export interface UseNodeMotionResult {
  motionClassName: string;
  motionStyle: CSSProperties;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Pure CSS + native IntersectionObserver motion hook.
 * Disabled during normal editing/dragging/resizing for 60fps crisp canvas interaction,
 * active only when `isPreviewMode` is true or when triggered by "Play Preview".
 */
export function useNodeMotion({
  nodeId,
  animation,
  isPreviewMode,
  elementRef,
}: UseNodeMotionParams): UseNodeMotionResult {
  const previewNonce = useEditorUIStore(
    (s) => s.previewAnimationNonce[nodeId] ?? 0,
  );
  const [phase, setPhase] = useState<MotionPhase>('idle');

  const hasAnimation = Boolean(animation && animation.preset !== 'none');

  // Preview Mode playback (onLoad / IntersectionObserver inView)
  useEffect(() => {
    if (!isPreviewMode || !hasAnimation || !animation || prefersReducedMotion()) {
      setPhase('idle');
      return;
    }

    if (animation.trigger === 'onLoad') {
      setPhase('hidden');
      const raf = window.requestAnimationFrame(() => {
        setPhase('playing');
      });
      return () => window.cancelAnimationFrame(raf);
    }

    // trigger === 'inView'
    const el = elementRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setPhase('playing');
      return;
    }

    setPhase('hidden');
    const once = animation.once !== false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setPhase('playing');
            if (once) {
              observer.disconnect();
            }
          } else if (!once) {
            setPhase('hidden');
          }
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isPreviewMode, hasAnimation, animation, elementRef]);

  // One-shot "Play Preview" replay triggered from MotionSection
  useEffect(() => {
    if (previewNonce === 0 || !hasAnimation || !animation || prefersReducedMotion()) {
      return;
    }

    setPhase('hidden');
    const raf = window.requestAnimationFrame(() => {
      setPhase('playing');
    });
    const totalMs =
      Math.max(50, animation.durationMs) +
      Math.max(0, animation.delayMs) +
      100;
    const timer = window.setTimeout(() => {
      setPhase((current) => (current === 'playing' && !isPreviewMode ? 'idle' : current));
    }, totalMs);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [previewNonce, hasAnimation, animation, isPreviewMode]);

  if (!hasAnimation || !animation || phase === 'idle') {
    return { motionClassName: '', motionStyle: {} };
  }

  return {
    motionClassName: phase === 'hidden' ? 'voc-anim-hidden' : 'voc-anim-playing',
    motionStyle: getMotionCssVars(animation),
  };
}
