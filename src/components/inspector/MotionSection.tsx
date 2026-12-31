import { Play } from 'lucide-react';
import type {
  AnimationPreset,
  AnimationTrigger,
  BuilderNode,
  NodeAnimation,
} from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import {
  ANIMATION_EASINGS,
  ANIMATION_PRESETS,
  DEFAULT_NODE_ANIMATION,
} from '../../utils/motionStyles';
import {
  INSPECTOR_LABEL_CLASS,
  INSPECTOR_SELECT_CLASS,
  SEGMENT_BTN_ACTIVE,
  SEGMENT_BTN_BASE,
  SEGMENT_BTN_IDLE,
  SEGMENT_GROUP_CLASS,
} from './inspectorHelpers';
import { InspectorSection, ScrubNumberInput } from './InspectorPrimitives';

const SLIDE_PRESETS = new Set<AnimationPreset>([
  'slideUp',
  'slideDown',
  'slideLeft',
  'slideRight',
]);

export function MotionSection({ node }: { node: BuilderNode }) {
  const updateNodeAnimation = useBuilderStore((s) => s.updateNodeAnimation);
  const triggerAnimationPreview = useEditorUIStore(
    (s) => s.triggerAnimationPreview,
  );

  const anim: NodeAnimation = node.animation ?? DEFAULT_NODE_ANIMATION;
  const isEnabled = Boolean(node.animation && node.animation.preset !== 'none');
  const isSlide = SLIDE_PRESETS.has(anim.preset);

  const update = (patch: Partial<NodeAnimation>) => {
    const next: NodeAnimation = { ...anim, ...patch };
    if (next.preset === 'none') {
      updateNodeAnimation(node.id, undefined);
    } else {
      updateNodeAnimation(node.id, next);
    }
  };

  return (
    <InspectorSection
      title="Effects & Motion"
      defaultOpen={isEnabled}
      showReset={isEnabled}
      resetTitle="Clear animation"
      onReset={() => updateNodeAnimation(node.id, undefined)}
      badge={
        isEnabled ? (
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
        ) : undefined
      }
    >
      {/* Preset picker */}
      <div className="space-y-1">
        <span className={INSPECTOR_LABEL_CLASS}>Enter Preset</span>
        <select
          value={anim.preset}
          onChange={(e) => update({ preset: e.target.value as AnimationPreset })}
          aria-label="Animation preset"
          className={INSPECTOR_SELECT_CLASS}
        >
          {ANIMATION_PRESETS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {isEnabled && (
        <>
          {/* Trigger */}
          <div className="space-y-1">
            <span className={INSPECTOR_LABEL_CLASS}>Trigger</span>
            <div className={SEGMENT_GROUP_CLASS}>
              {(
                [
                  { id: 'onLoad', label: 'On Load' },
                  { id: 'inView', label: 'In View (Scroll)' },
                ] as const
              ).map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => update({ trigger: id as AnimationTrigger })}
                  className={`${SEGMENT_BTN_BASE} ${
                    anim.trigger === id ? SEGMENT_BTN_ACTIVE : SEGMENT_BTN_IDLE
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Duration & Delay */}
          <div className="grid grid-cols-2 gap-1.5">
            <ScrubNumberInput
              label="Dur"
              value={anim.durationMs}
              min={50}
              max={4000}
              step={25}
              unit="ms"
              ariaLabel="Animation duration"
              onChange={(durationMs) => update({ durationMs })}
            />
            <ScrubNumberInput
              label="Delay"
              value={anim.delayMs}
              min={0}
              max={4000}
              step={25}
              unit="ms"
              ariaLabel="Animation delay"
              onChange={(delayMs) => update({ delayMs })}
            />
          </div>

          {/* Distance (for slide presets) */}
          {isSlide && (
            <ScrubNumberInput
              label="Distance"
              value={anim.distancePx ?? 24}
              min={4}
              max={200}
              unit="px"
              ariaLabel="Slide distance"
              onChange={(distancePx) => update({ distancePx })}
            />
          )}

          {/* Easing */}
          <div className="space-y-1">
            <span className={INSPECTOR_LABEL_CLASS}>Easing</span>
            <select
              value={anim.easing ?? 'cubic-bezier(0.22, 1, 0.36, 1)'}
              onChange={(e) => update({ easing: e.target.value })}
              aria-label="Animation easing"
              className={INSPECTOR_SELECT_CLASS}
            >
              {ANIMATION_EASINGS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Animate Once toggle (inView) */}
          {anim.trigger === 'inView' && (
            <label className="flex cursor-pointer items-center justify-between rounded-md border border-neutral-800/80 bg-neutral-900/50 px-2 py-1.5 text-[11px] text-neutral-300">
              <span>Animate Once</span>
              <input
                type="checkbox"
                checked={anim.once !== false}
                onChange={(e) => update({ once: e.target.checked })}
                className="h-3.5 w-3.5 cursor-pointer accent-indigo-500"
              />
            </label>
          )}

          {/* Play Preview */}
          <button
            type="button"
            onClick={() => triggerAnimationPreview(node.id)}
            className="flex h-7 w-full items-center justify-center gap-1.5 rounded-md border border-indigo-500/40 bg-indigo-500/15 text-[11px] font-medium text-indigo-200 hover:bg-indigo-500/25 transition-colors cursor-pointer"
          >
            <Play className="h-3 w-3 fill-current" />
            <span>Play Preview</span>
          </button>
        </>
      )}
    </InspectorSection>
  );
}
