import type { ReactNode } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { FillValue, GradientStop } from '../../types/builder';
import {
  INSPECTOR_INPUT_CLASS,
  INSPECTOR_LABEL_CLASS,
  INSPECTOR_SELECT_CLASS,
  SEGMENT_BTN_ACTIVE,
  SEGMENT_BTN_BASE,
  SEGMENT_BTN_IDLE,
  SEGMENT_GROUP_CLASS,
} from './inspectorHelpers';
import { ColorPickerControl, ScrubNumberInput } from './InspectorPrimitives';

export interface FillControlProps {
  value: FillValue | undefined;
  overrideDot?: ReactNode;
  onChange: (next: FillValue) => void;
}

type FillMode = 'none' | 'solid' | 'linear-gradient' | 'image';

export function FillControl({ value, overrideDot, onChange }: FillControlProps) {
  const mode: FillMode =
    !value || value.type === 'none'
      ? 'none'
      : value.type === 'radial-gradient'
        ? 'linear-gradient'
        : value.type;

  const handleModeChange = (nextMode: FillMode) => {
    if (nextMode === 'none') {
      onChange({ type: 'none' });
    } else if (nextMode === 'solid') {
      onChange({
        type: 'solid',
        color:
          value?.type === 'solid'
            ? value.color
            : value?.type === 'linear-gradient' && value.stops[0]
              ? value.stops[0].color
              : '#18181B',
      });
    } else if (nextMode === 'linear-gradient') {
      onChange({
        type: 'linear-gradient',
        angle: value?.type === 'linear-gradient' ? value.angle : 135,
        stops:
          value?.type === 'linear-gradient' || value?.type === 'radial-gradient'
            ? value.stops
            : [
                { color: '#6366F1', position: 0 },
                { color: '#18181B', position: 100 },
              ],
      });
    } else {
      onChange({
        type: 'image',
        src: value?.type === 'image' ? value.src : '',
        size: value?.type === 'image' ? (value.size ?? 'cover') : 'cover',
        position: value?.type === 'image' ? (value.position ?? 'center') : 'center',
      });
    }
  };

  const updateStop = (index: number, patch: Partial<GradientStop>) => {
    if (value?.type !== 'linear-gradient' && value?.type !== 'radial-gradient') {
      return;
    }
    const stops = value.stops.map((stop, i) =>
      i === index ? { ...stop, ...patch } : stop,
    );
    onChange({
      type: 'linear-gradient',
      angle: value.type === 'linear-gradient' ? value.angle : 135,
      stops,
    });
  };

  const addStop = () => {
    if (value?.type !== 'linear-gradient' && value?.type !== 'radial-gradient') {
      return;
    }
    onChange({
      type: 'linear-gradient',
      angle: value.type === 'linear-gradient' ? value.angle : 135,
      stops: [...value.stops, { color: '#A855F7', position: 50 }],
    });
  };

  const removeStop = (index: number) => {
    if (
      (value?.type !== 'linear-gradient' && value?.type !== 'radial-gradient') ||
      value.stops.length <= 2
    ) {
      return;
    }
    onChange({
      type: 'linear-gradient',
      angle: value.type === 'linear-gradient' ? value.angle : 135,
      stops: value.stops.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <span className={INSPECTOR_LABEL_CLASS}>Fill</span>
        {overrideDot}
      </div>

      <div className={SEGMENT_GROUP_CLASS}>
        {(
          [
            { value: 'none', label: 'None' },
            { value: 'solid', label: 'Solid' },
            { value: 'linear-gradient', label: 'Grad' },
            { value: 'image', label: 'Image' },
          ] as const
        ).map(({ value: opt, label }) => (
          <button
            key={opt}
            type="button"
            onClick={() => handleModeChange(opt)}
            className={`${SEGMENT_BTN_BASE} ${
              mode === opt ? SEGMENT_BTN_ACTIVE : SEGMENT_BTN_IDLE
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {value?.type === 'solid' && (
        <ColorPickerControl
          value={value.color}
          onChange={(color) => onChange({ type: 'solid', color })}
        />
      )}

      {(value?.type === 'linear-gradient' || value?.type === 'radial-gradient') && (
        <div className="space-y-1.5 rounded-lg border border-neutral-800/80 bg-neutral-900/40 p-2">
          <div className="flex items-center justify-between gap-2">
            <ScrubNumberInput
              label="Angle"
              value={value.type === 'linear-gradient' ? value.angle : 135}
              min={0}
              max={360}
              unit="°"
              className="flex-1"
              onChange={(angle) =>
                onChange({
                  type: 'linear-gradient',
                  angle,
                  stops: value.stops,
                })
              }
            />
            <button
              type="button"
              onClick={addStop}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-neutral-800 bg-neutral-900 px-2 text-[10px] font-medium text-indigo-300 hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>Stop</span>
            </button>
          </div>

          <div className="space-y-1">
            {value.stops.map((stop, idx) => (
              <div key={idx} className="flex items-center gap-1">
                <ColorPickerControl
                  compact
                  value={stop.color}
                  onChange={(color) => updateStop(idx, { color })}
                />
                <ScrubNumberInput
                  value={stop.position}
                  min={0}
                  max={100}
                  unit="%"
                  ariaLabel={`Gradient stop ${idx + 1} position`}
                  className="w-[54px] shrink-0"
                  onChange={(position) => updateStop(idx, { position })}
                />
                {value.stops.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeStop(idx)}
                    aria-label={`Remove stop ${idx + 1}`}
                    className="flex h-7 w-6 shrink-0 items-center justify-center rounded text-neutral-500 hover:bg-neutral-800 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {value?.type === 'image' && (
        <div className="space-y-1.5 rounded-lg border border-neutral-800/80 bg-neutral-900/40 p-2">
          <input
            type="text"
            placeholder="https://example.com/bg.jpg"
            value={value.src}
            onChange={(e) => onChange({ ...value, src: e.target.value })}
            aria-label="Background image URL"
            className={INSPECTOR_INPUT_CLASS}
          />
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={value.size ?? 'cover'}
              onChange={(e) =>
                onChange({
                  ...value,
                  size: e.target.value as 'cover' | 'contain' | 'auto',
                })
              }
              aria-label="Background size"
              className={INSPECTOR_SELECT_CLASS}
            >
              <option value="cover">Cover</option>
              <option value="contain">Contain</option>
              <option value="auto">Auto</option>
            </select>
            <select
              value={value.position ?? 'center'}
              onChange={(e) => onChange({ ...value, position: e.target.value })}
              aria-label="Background position"
              className={INSPECTOR_SELECT_CLASS}
            >
              <option value="center">Center</option>
              <option value="top">Top</option>
              <option value="bottom">Bottom</option>
              <option value="left">Left</option>
              <option value="right">Right</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
