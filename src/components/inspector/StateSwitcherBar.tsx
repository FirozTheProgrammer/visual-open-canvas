import { RotateCcw } from 'lucide-react';
import type {
  BuilderNode,
  InteractiveState,
  StyleProps,
  TransitionEasing,
} from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { TRANSITION_EASINGS } from '../../utils/motionStyles';
import {
  INSPECTOR_SELECT_CLASS,
  SEGMENT_BTN_BASE,
  SEGMENT_BTN_IDLE,
  SEGMENT_GROUP_CLASS,
} from './inspectorHelpers';
import { ScrubNumberInput } from './InspectorPrimitives';

const STATE_OPTIONS: {
  id: InteractiveState;
  label: string;
  activeClass: string;
  dotClass?: string;
}[] = [
  {
    id: 'default',
    label: 'Default',
    activeClass: 'bg-neutral-700/90 text-white shadow-sm',
  },
  {
    id: 'hover',
    label: 'Hover',
    activeClass: 'bg-purple-600/90 text-white shadow-sm',
    dotClass: 'bg-purple-400',
  },
  {
    id: 'active',
    label: 'Active',
    activeClass: 'bg-amber-600/90 text-white shadow-sm',
    dotClass: 'bg-amber-400',
  },
];

export function StateSwitcherBar({ node }: { node: BuilderNode }) {
  const activeState = useEditorUIStore((s) => s.activeState);
  const setActiveState = useEditorUIStore((s) => s.setActiveState);
  const updateNodeTransition = useBuilderStore((s) => s.updateNodeTransition);
  const resetNodeStateStyleProp = useBuilderStore(
    (s) => s.resetNodeStateStyleProp,
  );

  const hoverCount = Object.keys(node.states?.hover ?? {}).length;
  const activeCount = Object.keys(node.states?.active ?? {}).length;
  const currentKeys =
    activeState === 'default'
      ? []
      : (Object.keys(node.states?.[activeState] ?? {}) as (keyof StyleProps)[]);
  const durationMs = node.states?.transitionDurationMs ?? 200;
  const easing: TransitionEasing = node.states?.transitionEasing ?? 'ease';

  const isHover = activeState === 'hover';
  const bannerClasses = isHover
    ? 'border-purple-500/30 bg-purple-500/10 text-purple-200'
    : 'border-amber-500/30 bg-amber-500/10 text-amber-200';
  const dotClasses = isHover ? 'bg-purple-400' : 'bg-amber-400';

  return (
    <div className="border-b border-neutral-800/80 px-3 py-2 space-y-2">
      {/* Default | Hover | Active pill */}
      <div
        role="group"
        aria-label="Interactive state selector"
        className={SEGMENT_GROUP_CLASS}
      >
        {STATE_OPTIONS.map(({ id, label, activeClass, dotClass }) => {
          const isSelected = activeState === id;
          const hasOverrides =
            id === 'hover' ? hoverCount > 0 : id === 'active' ? activeCount > 0 : false;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveState(id)}
              className={`${SEGMENT_BTN_BASE} gap-1.5 ${
                isSelected ? activeClass : SEGMENT_BTN_IDLE
              }`}
            >
              <span>{label}</span>
              {hasOverrides && dotClass && (
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isSelected ? 'bg-white/90' : dotClass
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* State editing banner + Transition controls */}
      {activeState !== 'default' && (
        <div className={`rounded-lg border p-2 space-y-2 ${bannerClasses}`}>
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className={`h-1.5 w-1.5 rounded-full ${dotClasses}`} />
              Editing {isHover ? 'Hover' : 'Active'} state
              {currentKeys.length > 0 ? ` (${currentKeys.length})` : ''}
            </span>
            {currentKeys.length > 0 && !node.locked && (
              <button
                type="button"
                onClick={() =>
                  resetNodeStateStyleProp(node.id, activeState, currentKeys)
                }
                className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-[10px] hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-[78px_1fr] gap-1.5">
            <ScrubNumberInput
              label="Dur"
              value={durationMs}
              min={0}
              max={2000}
              step={10}
              unit="ms"
              ariaLabel="Transition duration"
              onChange={(ms) => updateNodeTransition(node.id, ms, easing)}
            />
            <select
              value={easing}
              onChange={(e) =>
                updateNodeTransition(
                  node.id,
                  durationMs,
                  e.target.value as TransitionEasing,
                )
              }
              aria-label="Transition easing"
              className={INSPECTOR_SELECT_CLASS}
            >
              {TRANSITION_EASINGS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
