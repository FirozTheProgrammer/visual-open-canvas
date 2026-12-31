import type { ReactNode } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ShadowEffect } from '../../types/builder';
import {
  INSPECTOR_LABEL_CLASS,
  SEGMENT_BTN_ACTIVE,
  SEGMENT_BTN_BASE,
  SEGMENT_BTN_IDLE,
  SEGMENT_GROUP_CLASS,
} from './inspectorHelpers';
import { ColorPickerControl, ScrubNumberInput } from './InspectorPrimitives';

export interface ShadowListControlProps {
  shadows: ShadowEffect[];
  overrideDot?: ReactNode;
  onChange: (next: ShadowEffect[]) => void;
}

export function ShadowListControl({
  shadows,
  overrideDot,
  onChange,
}: ShadowListControlProps) {
  const addShadow = () => {
    const next: ShadowEffect = {
      id: `shadow-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'drop',
      x: 0,
      y: 12,
      blur: 24,
      spread: 0,
      color: 'rgba(0, 0, 0, 0.35)',
      enabled: true,
    };
    onChange([...shadows, next]);
  };

  const updateShadow = (id: string, patch: Partial<ShadowEffect>) => {
    onChange(shadows.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeShadow = (id: string) => {
    onChange(shadows.filter((s) => s.id !== id));
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className={INSPECTOR_LABEL_CLASS}>Box Shadows</span>
          {overrideDot}
        </div>
        <button
          type="button"
          onClick={addShadow}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-indigo-300 hover:bg-indigo-500/15 transition-colors cursor-pointer"
        >
          <Plus className="h-3 w-3" />
          <span>Add</span>
        </button>
      </div>

      {shadows.length === 0 ? (
        <p className="rounded-md border border-dashed border-neutral-800/80 px-2 py-1.5 text-[10px] text-neutral-500">
          No shadows added.
        </p>
      ) : (
        <div className="space-y-2">
          {shadows.map((shadow) => (
            <div
              key={shadow.id}
              className="rounded-lg border border-neutral-800/80 bg-neutral-900/40 p-2 space-y-1.5"
            >
              <div className="flex items-center gap-1.5">
                <div className={`${SEGMENT_GROUP_CLASS} flex-1`}>
                  {(['drop', 'inner'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => updateShadow(shadow.id, { type })}
                      className={`${SEGMENT_BTN_BASE} ${
                        shadow.type === type
                          ? SEGMENT_BTN_ACTIVE
                          : SEGMENT_BTN_IDLE
                      }`}
                    >
                      {type === 'drop' ? 'Drop' : 'Inset'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => removeShadow(shadow.id)}
                  aria-label="Remove shadow"
                  title="Remove shadow"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-neutral-500 hover:bg-neutral-800 hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <ScrubNumberInput
                  label="X"
                  value={shadow.x}
                  onChange={(x) => updateShadow(shadow.id, { x })}
                />
                <ScrubNumberInput
                  label="Y"
                  value={shadow.y}
                  onChange={(y) => updateShadow(shadow.id, { y })}
                />
                <ScrubNumberInput
                  label="Blur"
                  value={shadow.blur}
                  min={0}
                  onChange={(blur) => updateShadow(shadow.id, { blur })}
                />
                <ScrubNumberInput
                  label="Sprd"
                  value={shadow.spread}
                  onChange={(spread) => updateShadow(shadow.id, { spread })}
                />
              </div>

              <ColorPickerControl
                value={shadow.color}
                onChange={(color) => updateShadow(shadow.id, { color })}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
