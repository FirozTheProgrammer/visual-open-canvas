import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Strikethrough,
  Underline,
} from 'lucide-react';
import type { StyleProps } from '../../types/builder';
import {
  INSPECTOR_LABEL_CLASS,
  SEGMENT_BTN_ACTIVE,
  SEGMENT_BTN_BASE,
  SEGMENT_BTN_IDLE,
  SEGMENT_GROUP_CLASS,
} from './inspectorHelpers';
import { OverrideDot } from './InspectorPrimitives';

export interface TypographyAlignControlsProps {
  nodeId: string;
  align: NonNullable<StyleProps['textAlign']>;
  transform: NonNullable<StyleProps['textTransform']>;
  decoration: NonNullable<StyleProps['textDecoration']>;
  onPatch: (patch: Partial<StyleProps>) => void;
}

const ALIGN_ITEMS = [
  { value: 'left', Icon: AlignLeft },
  { value: 'center', Icon: AlignCenter },
  { value: 'right', Icon: AlignRight },
  { value: 'justify', Icon: AlignJustify },
] as const;

const TRANSFORM_ITEMS = [
  { value: 'none', label: '–' },
  { value: 'uppercase', label: 'TT' },
  { value: 'lowercase', label: 'tt' },
  { value: 'capitalize', label: 'Tt' },
] as const;

export function TypographyAlignControls({
  nodeId,
  align,
  transform,
  decoration,
  onPatch,
}: TypographyAlignControlsProps) {
  return (
    <>
      <div className="space-y-1">
        <div className="flex items-center gap-1.5">
          <span className={INSPECTOR_LABEL_CLASS}>Align</span>
          <OverrideDot nodeId={nodeId} prop="textAlign" label="Text Align" />
        </div>
        <div className={SEGMENT_GROUP_CLASS}>
          {ALIGN_ITEMS.map(({ value, Icon }) => (
            <button
              key={value}
              type="button"
              title={`Align ${value}`}
              aria-label={`Align ${value}`}
              onClick={() => onPatch({ textAlign: value })}
              className={`${SEGMENT_BTN_BASE} ${
                align === value ? SEGMENT_BTN_ACTIVE : SEGMENT_BTN_IDLE
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[1fr_76px] gap-1.5">
        <div className={SEGMENT_GROUP_CLASS}>
          {TRANSFORM_ITEMS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              title={`Transform: ${value}`}
              onClick={() => onPatch({ textTransform: value })}
              className={`${SEGMENT_BTN_BASE} ${
                transform === value ? SEGMENT_BTN_ACTIVE : SEGMENT_BTN_IDLE
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className={SEGMENT_GROUP_CLASS}>
          <button
            type="button"
            title="Underline"
            aria-label="Underline"
            onClick={() =>
              onPatch({
                textDecoration:
                  decoration === 'underline' ? 'none' : 'underline',
              })
            }
            className={`${SEGMENT_BTN_BASE} ${
              decoration === 'underline' ? SEGMENT_BTN_ACTIVE : SEGMENT_BTN_IDLE
            }`}
          >
            <Underline className="h-3 w-3" />
          </button>
          <button
            type="button"
            title="Strikethrough"
            aria-label="Strikethrough"
            onClick={() =>
              onPatch({
                textDecoration:
                  decoration === 'line-through' ? 'none' : 'line-through',
              })
            }
            className={`${SEGMENT_BTN_BASE} ${
              decoration === 'line-through'
                ? SEGMENT_BTN_ACTIVE
                : SEGMENT_BTN_IDLE
            }`}
          >
            <Strikethrough className="h-3 w-3" />
          </button>
        </div>
      </div>
    </>
  );
}
