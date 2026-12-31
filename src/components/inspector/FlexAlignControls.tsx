import { ArrowDown, ArrowRight } from 'lucide-react';
import type { StyleProps } from '../../types/builder';
import {
  INSPECTOR_LABEL_CLASS,
  INSPECTOR_SELECT_CLASS,
  SEGMENT_BTN_ACTIVE,
  SEGMENT_BTN_BASE,
  SEGMENT_BTN_IDLE,
  SEGMENT_GROUP_CLASS,
} from './inspectorHelpers';
import { OverrideDot } from './InspectorPrimitives';

const MATRIX_VALUES = ['flex-start', 'center', 'flex-end'] as const;

export const JUSTIFY_OPTIONS: {
  value: NonNullable<StyleProps['justifyContent']>;
  label: string;
}[] = [
  { value: 'flex-start', label: 'Start' },
  { value: 'center', label: 'Center' },
  { value: 'flex-end', label: 'End' },
  { value: 'space-between', label: 'Space Between' },
  { value: 'space-around', label: 'Space Around' },
  { value: 'space-evenly', label: 'Space Evenly' },
];

export const ALIGN_OPTIONS: {
  value: NonNullable<StyleProps['alignItems']>;
  label: string;
}[] = [
  { value: 'flex-start', label: 'Start' },
  { value: 'center', label: 'Center' },
  { value: 'flex-end', label: 'End' },
  { value: 'stretch', label: 'Stretch' },
  { value: 'baseline', label: 'Baseline' },
];

export interface FlexAlignControlsProps {
  nodeId: string;
  styles: StyleProps;
  onPatch: (patch: Partial<StyleProps>) => void;
}

export function FlexAlignControls({
  nodeId,
  styles,
  onPatch,
}: FlexAlignControlsProps) {
  const flexDirection = styles.flexDirection ?? 'row';
  const isRow = flexDirection === 'row' || flexDirection === 'row-reverse';

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1.5">
        <div className="space-y-1">
          <div className="flex items-center gap-1">
            <span className={INSPECTOR_LABEL_CLASS}>Direction</span>
            <OverrideDot nodeId={nodeId} prop="flexDirection" label="Direction" />
          </div>
          <div className={SEGMENT_GROUP_CLASS}>
            <button
              type="button"
              title="Row (Horizontal)"
              onClick={() => onPatch({ flexDirection: 'row' })}
              className={`${SEGMENT_BTN_BASE} ${isRow ? SEGMENT_BTN_ACTIVE : SEGMENT_BTN_IDLE}`}
            >
              <ArrowRight className="h-3 w-3" />
            </button>
            <button
              type="button"
              title="Column (Vertical)"
              onClick={() => onPatch({ flexDirection: 'column' })}
              className={`${SEGMENT_BTN_BASE} ${!isRow ? SEGMENT_BTN_ACTIVE : SEGMENT_BTN_IDLE}`}
            >
              <ArrowDown className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-1">
            <span className={INSPECTOR_LABEL_CLASS}>Wrap</span>
            <OverrideDot nodeId={nodeId} prop="flexWrap" label="Wrap" />
          </div>
          <div className={SEGMENT_GROUP_CLASS}>
            <button
              type="button"
              onClick={() => onPatch({ flexWrap: 'nowrap' })}
              className={`${SEGMENT_BTN_BASE} ${
                (styles.flexWrap ?? 'nowrap') === 'nowrap'
                  ? SEGMENT_BTN_ACTIVE
                  : SEGMENT_BTN_IDLE
              }`}
            >
              No
            </button>
            <button
              type="button"
              onClick={() => onPatch({ flexWrap: 'wrap' })}
              className={`${SEGMENT_BTN_BASE} ${
                styles.flexWrap === 'wrap'
                  ? SEGMENT_BTN_ACTIVE
                  : SEGMENT_BTN_IDLE
              }`}
            >
              Wrap
            </button>
          </div>
        </div>
      </div>

      {/* Visual 9-dot Align / Justify Matrix + Selects */}
      <div className="flex items-start gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-1">
            <span className={INSPECTOR_LABEL_CLASS}>Align</span>
            <OverrideDot
              nodeId={nodeId}
              prop={['justifyContent', 'alignItems']}
              label="Alignment"
            />
          </div>
          <div className="grid h-[58px] w-[58px] shrink-0 grid-cols-3 grid-rows-3 gap-0.5 rounded-md border border-neutral-800/90 bg-neutral-900 p-1">
            {MATRIX_VALUES.map((rowVal) =>
              MATRIX_VALUES.map((colVal) => {
                const nextJustify = isRow ? colVal : rowVal;
                const nextAlign = isRow ? rowVal : colVal;
                const isActive =
                  (styles.justifyContent ?? 'flex-start') === nextJustify &&
                  (styles.alignItems ?? 'flex-start') === nextAlign;
                return (
                  <button
                    key={`${rowVal}-${colVal}`}
                    type="button"
                    onClick={() =>
                      onPatch({
                        justifyContent: nextJustify,
                        alignItems: nextAlign,
                      })
                    }
                    title={`Justify: ${nextJustify}, Align: ${nextAlign}`}
                    className="flex items-center justify-center rounded-[3px] hover:bg-neutral-800 cursor-pointer"
                  >
                    <span
                      className={`rounded-full transition-all ${
                        isActive
                          ? 'h-2 w-2 bg-indigo-400 shadow-sm shadow-indigo-500/60'
                          : 'h-1 w-1 bg-neutral-600'
                      }`}
                    />
                  </button>
                );
              }),
            )}
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5 pt-[18px]">
          <select
            value={styles.justifyContent ?? 'flex-start'}
            onChange={(e) =>
              onPatch({
                justifyContent: e.target.value as StyleProps['justifyContent'],
              })
            }
            aria-label="Justify content"
            className={INSPECTOR_SELECT_CLASS}
          >
            {JUSTIFY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <select
            value={styles.alignItems ?? 'flex-start'}
            onChange={(e) =>
              onPatch({
                alignItems: e.target.value as StyleProps['alignItems'],
              })
            }
            aria-label="Align items"
            className={INSPECTOR_SELECT_CLASS}
          >
            {ALIGN_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
