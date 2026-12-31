import { useEffect, useRef, useState } from 'react';
import { Maximize2, Square } from 'lucide-react';
import type {
  BorderRadiusValue,
  BorderValue,
  BuilderNode,
  EffectsProps,
  StyleProps,
} from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { beginHistoryBatch, type HistoryBatch } from '../../utils/historyBatch';
import { resolveBreakpointStyles } from '../../utils/resolveStyles';
import {
  INSPECTOR_LABEL_CLASS,
  INSPECTOR_SELECT_CLASS,
  isStyleOverridden,
} from './inspectorHelpers';
import { FillControl } from './FillControl';
import {
  ColorPickerControl,
  InspectorSection,
  OverrideDot,
  ScrubNumberInput,
} from './InspectorPrimitives';
import { ShadowListControl } from './ShadowListControl';

const APPEARANCE_RESET_KEYS: (keyof StyleProps)[] = [
  'background',
  'opacity',
  'border',
  'borderRadius',
  'effects',
];

const RADIUS_CORNERS = [
  { key: 'topLeft', label: 'TL' },
  { key: 'topRight', label: 'TR' },
  { key: 'bottomLeft', label: 'BL' },
  { key: 'bottomRight', label: 'BR' },
] as const;

function getCornerRadius(radius: BorderRadiusValue | undefined) {
  if (typeof radius === 'number') {
    return { topLeft: radius, topRight: radius, bottomRight: radius, bottomLeft: radius };
  }
  return {
    topLeft: radius?.topLeft ?? 0,
    topRight: radius?.topRight ?? 0,
    bottomRight: radius?.bottomRight ?? 0,
    bottomLeft: radius?.bottomLeft ?? 0,
  };
}

export function AppearanceSection({ node }: { node: BuilderNode }) {
  const updateNodeStyle = useBuilderStore((s) => s.updateNodeStyle);
  const resetNodeStyleProp = useBuilderStore((s) => s.resetNodeStyleProp);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);

  const styles = resolveBreakpointStyles(node, activeBreakpoint);
  const opacityPct = Math.round((styles.opacity ?? 1) * 100);
  const border: BorderValue = styles.border ?? { width: 0, style: 'none', color: '#27272A' };
  const corners = getCornerRadius(styles.borderRadius);
  const isUniformRadius =
    typeof styles.borderRadius === 'number' ||
    styles.borderRadius === undefined ||
    (corners.topLeft === corners.topRight &&
      corners.topRight === corners.bottomRight &&
      corners.bottomRight === corners.bottomLeft);
  const [splitRadius, setSplitRadius] = useState(!isUniformRadius);
  const batchRef = useRef<HistoryBatch | null>(null);

  useEffect(() => {
    return () => {
      batchRef.current?.cancel();
      batchRef.current = null;
    };
  }, []);

  const patch = (next: Partial<StyleProps>) =>
    updateNodeStyle(node.id, next, activeBreakpoint);

  const patchEffects = (next: Partial<EffectsProps>) =>
    patch({ effects: { ...(styles.effects ?? {}), ...next } });

  const hasSectionOverrides = isStyleOverridden(
    node,
    activeBreakpoint,
    APPEARANCE_RESET_KEYS,
  );

  return (
    <InspectorSection
      title="Appearance"
      showReset={hasSectionOverrides}
      onReset={() =>
        resetNodeStyleProp(node.id, APPEARANCE_RESET_KEYS, activeBreakpoint)
      }
    >
      <FillControl
        value={styles.background}
        overrideDot={<OverrideDot nodeId={node.id} prop="background" label="Fill" />}
        onChange={(background) => patch({ background })}
      />

      {/* Opacity */}
      <div className="space-y-1">
        <div className="flex items-center gap-1.5">
          <span className={INSPECTOR_LABEL_CLASS}>Opacity</span>
          <OverrideDot nodeId={node.id} prop="opacity" label="Opacity" />
        </div>
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={0}
            max={100}
            value={opacityPct}
            onPointerDown={() => {
              if (!batchRef.current) batchRef.current = beginHistoryBatch();
            }}
            onPointerUp={() => {
              batchRef.current?.commit();
              batchRef.current = null;
            }}
            onPointerCancel={() => {
              batchRef.current?.cancel();
              batchRef.current = null;
            }}
            onChange={(e) => patch({ opacity: Number(e.target.value) / 100 })}
            aria-label="Opacity slider"
            className="h-1.5 flex-1 cursor-pointer accent-indigo-500"
          />
          <ScrubNumberInput
            value={opacityPct}
            min={0}
            max={100}
            unit="%"
            ariaLabel="Opacity percentage"
            className="w-[58px] shrink-0"
            onChange={(v) => patch({ opacity: v / 100 })}
          />
        </div>
      </div>

      {/* Border */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5">
          <span className={INSPECTOR_LABEL_CLASS}>Border</span>
          <OverrideDot nodeId={node.id} prop="border" label="Border" />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <ScrubNumberInput
            label="W"
            value={border.width}
            min={0}
            unit="px"
            ariaLabel="Border width"
            onChange={(width) =>
              patch({
                border: {
                  ...border,
                  width,
                  style: width > 0 && border.style === 'none' ? 'solid' : border.style,
                },
              })
            }
          />
          <select
            value={border.style}
            onChange={(e) =>
              patch({
                border: {
                  ...border,
                  style: e.target.value as BorderValue['style'],
                  width: e.target.value !== 'none' && border.width === 0 ? 1 : border.width,
                },
              })
            }
            aria-label="Border style"
            className={INSPECTOR_SELECT_CLASS}
          >
            <option value="none">None</option>
            <option value="solid">Solid</option>
            <option value="dashed">Dashed</option>
            <option value="dotted">Dotted</option>
          </select>
        </div>
        <ColorPickerControl
          value={border.color}
          onChange={(color) => patch({ border: { ...border, color } })}
        />
      </div>

      {/* Border Radius */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className={INSPECTOR_LABEL_CLASS}>Radius</span>
            <OverrideDot nodeId={node.id} prop="borderRadius" label="Border Radius" />
          </div>
          <button
            type="button"
            onClick={() => setSplitRadius((v) => !v)}
            title={splitRadius ? 'Uniform radius' : 'Split 4 corners'}
            className={`inline-flex items-center gap-1 rounded px-1 py-0.5 text-[10px] transition-colors cursor-pointer ${
              splitRadius ? 'bg-indigo-500/20 text-indigo-300' : 'text-neutral-500 hover:text-neutral-200'
            }`}
          >
            {splitRadius ? <Maximize2 className="h-2.5 w-2.5" /> : <Square className="h-2.5 w-2.5" />}
            <span>{splitRadius ? '4 corners' : 'All'}</span>
          </button>
        </div>
        {splitRadius ? (
          <div className="grid grid-cols-2 gap-1.5">
            {RADIUS_CORNERS.map(({ key, label }) => (
              <ScrubNumberInput
                key={key}
                label={label}
                value={corners[key]}
                min={0}
                unit="px"
                ariaLabel={`Radius ${label}`}
                onChange={(val) => patch({ borderRadius: { ...corners, [key]: val } })}
              />
            ))}
          </div>
        ) : (
          <ScrubNumberInput
            label="R"
            value={corners.topLeft}
            min={0}
            unit="px"
            ariaLabel="Border radius"
            onChange={(val) => patch({ borderRadius: val })}
          />
        )}
      </div>

      <ShadowListControl
        shadows={styles.effects?.shadows ?? []}
        overrideDot={<OverrideDot nodeId={node.id} prop="effects" label="Effects" />}
        onChange={(shadows) => patchEffects({ shadows })}
      />

      <ScrubNumberInput
        label="Backdrop Blur"
        value={styles.effects?.backdropBlur ?? 0}
        min={0}
        unit="px"
        overrideDot={<OverrideDot nodeId={node.id} prop="effects" label="Backdrop Blur" />}
        onChange={(backdropBlur) => patchEffects({ backdropBlur })}
      />
    </InspectorSection>
  );
}
