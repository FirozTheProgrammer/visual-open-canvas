import { useState } from 'react';
import { Maximize2, Square } from 'lucide-react';
import type { BoxSpacing, BuilderNode, StyleProps } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { resolveBreakpointStyles } from '../../utils/resolveStyles';
import {
  INSPECTOR_LABEL_CLASS,
  ensureBoxSpacing,
  isStyleOverridden,
} from './inspectorHelpers';
import {
  InspectorSection,
  OverrideDot,
  ScrubNumberInput,
  type ScrubModifiers,
} from './InspectorPrimitives';

type SideKey = keyof BoxSpacing;

const OPPOSITE_SIDE: Record<SideKey, SideKey> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

const SIDE_META: { key: SideKey; label: string; title: string }[] = [
  { key: 'top', label: 'T', title: 'Top (Alt: T+B, Shift: All)' },
  { key: 'right', label: 'R', title: 'Right (Alt: L+R, Shift: All)' },
  { key: 'bottom', label: 'B', title: 'Bottom (Alt: T+B, Shift: All)' },
  { key: 'left', label: 'L', title: 'Left (Alt: L+R, Shift: All)' },
];

interface BoxSpacingControlProps {
  nodeId: string;
  prop: 'padding' | 'margin';
  label: string;
  spacing: BoxSpacing;
  min?: number;
  onChange: (next: BoxSpacing) => void;
}

function BoxSpacingControl({
  nodeId,
  prop,
  label,
  spacing,
  min,
  onChange,
}: BoxSpacingControlProps) {
  const isUniform =
    spacing.top === spacing.right &&
    spacing.right === spacing.bottom &&
    spacing.bottom === spacing.left;
  const [isSplit, setIsSplit] = useState(!isUniform);

  const handleSideChange = (
    side: SideKey,
    value: number,
    modifiers: ScrubModifiers,
  ) => {
    if (modifiers.shiftKey) {
      onChange({ top: value, right: value, bottom: value, left: value });
      return;
    }
    if (modifiers.altKey) {
      onChange({
        ...spacing,
        [side]: value,
        [OPPOSITE_SIDE[side]]: value,
      });
      return;
    }
    onChange({
      ...spacing,
      [side]: value,
    });
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className={INSPECTOR_LABEL_CLASS}>{label}</span>
          <OverrideDot nodeId={nodeId} prop={prop} label={label} />
        </div>
        <button
          type="button"
          onClick={() => setIsSplit((v) => !v)}
          title={isSplit ? `Use unified ${label}` : `Split ${label} sides`}
          className={`inline-flex items-center gap-1 rounded px-1 py-0.5 text-[10px] transition-colors cursor-pointer ${
            isSplit
              ? 'bg-indigo-500/20 text-indigo-300'
              : 'text-neutral-500 hover:text-neutral-200'
          }`}
        >
          {isSplit ? (
            <Maximize2 className="h-2.5 w-2.5" />
          ) : (
            <Square className="h-2.5 w-2.5" />
          )}
          <span>{isSplit ? 'Split' : 'All'}</span>
        </button>
      </div>

      {isSplit ? (
        <div className="grid grid-cols-2 gap-1.5">
          {SIDE_META.map(({ key, label: sideLabel, title }) => (
            <ScrubNumberInput
              key={key}
              label={sideLabel}
              value={spacing[key]}
              min={min}
              unit="px"
              title={title}
              ariaLabel={`${label} ${key}`}
              disableShiftStep
              onChange={(val, mods) => handleSideChange(key, val, mods)}
            />
          ))}
        </div>
      ) : (
        <ScrubNumberInput
          label="All"
          value={spacing.top}
          min={min}
          unit="px"
          ariaLabel={`${label} all sides`}
          onChange={(val) =>
            onChange({ top: val, right: val, bottom: val, left: val })
          }
        />
      )}
    </div>
  );
}

const SPACING_RESET_KEYS: (keyof StyleProps)[] = ['padding', 'margin'];

export function SpacingSection({ node }: { node: BuilderNode }) {
  const updateNodeStyle = useBuilderStore((s) => s.updateNodeStyle);
  const resetNodeStyleProp = useBuilderStore((s) => s.resetNodeStyleProp);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);

  const styles = resolveBreakpointStyles(node, activeBreakpoint);
  const padding = ensureBoxSpacing(styles.padding);
  const margin = ensureBoxSpacing(styles.margin);

  const hasSectionOverrides = isStyleOverridden(
    node,
    activeBreakpoint,
    SPACING_RESET_KEYS,
  );

  return (
    <InspectorSection
      title="Spacing"
      showReset={hasSectionOverrides}
      onReset={() =>
        resetNodeStyleProp(node.id, SPACING_RESET_KEYS, activeBreakpoint)
      }
    >
      <BoxSpacingControl
        nodeId={node.id}
        prop="padding"
        label="Padding"
        spacing={padding}
        min={0}
        onChange={(next) =>
          updateNodeStyle(node.id, { padding: next }, activeBreakpoint)
        }
      />

      <BoxSpacingControl
        nodeId={node.id}
        prop="margin"
        label="Margin"
        spacing={margin}
        onChange={(next) =>
          updateNodeStyle(node.id, { margin: next }, activeBreakpoint)
        }
      />

      <p className="text-[10px] text-neutral-500">
        Tip: Hold <span className="text-neutral-400">Alt</span> for opposite
        pairs, <span className="text-neutral-400">Shift</span> for all 4 sides.
      </p>
    </InspectorSection>
  );
}
