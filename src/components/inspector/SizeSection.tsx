import type {
  BuilderNode,
  OverflowValue,
  RelativeSizeUnit,
  SizeMode,
  SizeUnit,
  SizeValue,
  StyleProps,
} from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { resolveBreakpointStyles } from '../../utils/resolveStyles';
import {
  INSPECTOR_LABEL_CLASS,
  INSPECTOR_SELECT_CLASS,
  SEGMENT_BTN_ACTIVE,
  SEGMENT_BTN_BASE,
  SEGMENT_BTN_IDLE,
  SEGMENT_GROUP_CLASS,
  isStyleOverridden,
} from './inspectorHelpers';
import {
  InspectorSection,
  OverrideDot,
  ScrubNumberInput,
} from './InspectorPrimitives';

const SIZE_UNITS: readonly SizeUnit[] = ['px', '%', 'vw', 'vh', 'fr'] as const;

const SIZE_RESET_KEYS: (keyof StyleProps)[] = [
  'width',
  'height',
  'minWidth',
  'maxWidth',
  'minHeight',
  'maxHeight',
  'overflow',
];

function getSizeValueNumber(size?: SizeValue): number | undefined {
  if (!size) return undefined;
  if (size.mode === 'fixed' || size.mode === 'relative') return size.value;
  return undefined;
}

function getSizeUnit(size?: SizeValue): SizeUnit {
  if (!size) return 'px';
  if (size.mode === 'relative') return size.unit;
  return 'px';
}

interface AxisSizeRowProps {
  axis: 'width' | 'height';
  label: string;
  nodeId: string;
  size: SizeValue | undefined;
  onChange: (next: SizeValue) => void;
}

function AxisSizeRow({ axis, label, nodeId, size, onChange }: AxisSizeRowProps) {
  const mode: SizeMode = size?.mode ?? 'hug';
  const unit = getSizeUnit(size);
  const numericVal = getSizeValueNumber(size);
  const isNumericEditable = mode === 'fixed' || mode === 'relative';

  const handleModeChange = (nextMode: SizeMode) => {
    if (nextMode === 'fill') {
      onChange({ mode: 'fill' });
    } else if (nextMode === 'hug') {
      onChange({ mode: 'hug' });
    } else if (nextMode === 'fixed') {
      onChange({
        mode: 'fixed',
        value: numericVal ?? (axis === 'width' ? 320 : 120),
        unit: 'px',
      });
    } else {
      const relUnit: RelativeSizeUnit =
        size?.mode === 'relative' ? size.unit : '%';
      onChange({
        mode: 'relative',
        value: numericVal ?? (relUnit === 'fr' ? 1 : 100),
        unit: relUnit,
      });
    }
  };

  const handleUnitChange = (nextUnit: SizeUnit) => {
    if (nextUnit === 'px') {
      onChange({
        mode: 'fixed',
        value: numericVal ?? (axis === 'width' ? 320 : 120),
        unit: 'px',
      });
    } else {
      onChange({
        mode: 'relative',
        value: numericVal ?? (nextUnit === 'fr' ? 1 : 100),
        unit: nextUnit,
      });
    }
  };

  const handleNumberChange = (val: number) => {
    if (mode === 'relative') {
      onChange({ mode: 'relative', value: val, unit: unit === 'px' ? '%' : unit });
    } else {
      onChange({ mode: 'fixed', value: val, unit: 'px' });
    }
  };

  return (
    <div className="grid grid-cols-[1fr_68px_46px] gap-1 items-center">
      {isNumericEditable ? (
        <ScrubNumberInput
          label={label}
          value={numericVal ?? 0}
          min={0}
          step={unit === 'fr' ? 0.5 : 1}
          overrideDot={
            <OverrideDot nodeId={nodeId} prop={axis} label={axis} />
          }
          onChange={handleNumberChange}
        />
      ) : (
        <div className="flex h-7 items-center justify-between rounded-md border border-neutral-800/70 bg-neutral-900/60 px-1.5">
          <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-neutral-400">
            <span>{label}</span>
            <OverrideDot nodeId={nodeId} prop={axis} label={axis} />
          </span>
          <span className="font-mono text-[10px] text-neutral-500">
            {mode === 'fill' ? '100%' : 'Hug'}
          </span>
        </div>
      )}

      <select
        value={mode}
        onChange={(e) => handleModeChange(e.target.value as SizeMode)}
        aria-label={`${axis} mode`}
        className={INSPECTOR_SELECT_CLASS}
      >
        <option value="fixed">Fixed</option>
        <option value="fill">Fill</option>
        <option value="hug">Hug</option>
        <option value="relative">Rel</option>
      </select>

      <select
        value={unit}
        disabled={!isNumericEditable}
        onChange={(e) => handleUnitChange(e.target.value as SizeUnit)}
        aria-label={`${axis} unit`}
        className={`${INSPECTOR_SELECT_CLASS} font-mono text-[10px]`}
      >
        {SIZE_UNITS.map((u) => (
          <option key={u} value={u}>
            {u}
          </option>
        ))}
      </select>
    </div>
  );
}

export function SizeSection({ node }: { node: BuilderNode }) {
  const updateNodeStyle = useBuilderStore((s) => s.updateNodeStyle);
  const resetNodeStyleProp = useBuilderStore((s) => s.resetNodeStyleProp);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);

  const styles = resolveBreakpointStyles(node, activeBreakpoint);
  const overflow = styles.overflow ?? 'visible';

  const patch = (next: Partial<StyleProps>) =>
    updateNodeStyle(node.id, next, activeBreakpoint);

  const hasSectionOverrides = isStyleOverridden(
    node,
    activeBreakpoint,
    SIZE_RESET_KEYS,
  );

  const setConstraint = (
    key: 'minWidth' | 'maxWidth' | 'minHeight' | 'maxHeight',
    val?: number,
  ) => {
    if (val === undefined) {
      patch({ [key]: undefined });
      return;
    }
    const existing = styles[key];
    if (existing?.mode === 'relative') {
      patch({ [key]: { mode: 'relative', value: val, unit: existing.unit } });
    } else {
      patch({ [key]: { mode: 'fixed', value: val, unit: 'px' } });
    }
  };

  return (
    <InspectorSection
      title="Size"
      showReset={hasSectionOverrides}
      onReset={() => resetNodeStyleProp(node.id, SIZE_RESET_KEYS, activeBreakpoint)}
    >
      <div className="space-y-1.5">
        <AxisSizeRow
          axis="width"
          label="W"
          nodeId={node.id}
          size={styles.width}
          onChange={(width) => patch({ width })}
        />
        <AxisSizeRow
          axis="height"
          label="H"
          nodeId={node.id}
          size={styles.height}
          onChange={(height) => patch({ height })}
        />
      </div>

      {/* Min / Max constraints */}
      <div className="grid grid-cols-2 gap-1.5">
        {(
          [
            { key: 'minWidth', label: 'Min W' },
            { key: 'maxWidth', label: 'Max W' },
            { key: 'minHeight', label: 'Min H' },
            { key: 'maxHeight', label: 'Max H' },
          ] as const
        ).map(({ key, label }) => {
          const existing = styles[key];
          const unit = existing?.mode === 'relative' ? existing.unit : 'px';
          return (
            <ScrubNumberInput
              key={key}
              label={label}
              value={getSizeValueNumber(existing)}
              min={0}
              allowEmpty
              unit={unit}
              overrideDot={
                <OverrideDot nodeId={node.id} prop={key} label={label} />
              }
              onChange={(v) => setConstraint(key, v)}
              onClear={() => setConstraint(key, undefined)}
            />
          );
        })}
      </div>

      {/* Overflow */}
      <div className="space-y-1">
        <div className="flex items-center gap-1.5">
          <span className={INSPECTOR_LABEL_CLASS}>Overflow</span>
          <OverrideDot nodeId={node.id} prop="overflow" label="Overflow" />
        </div>
        <div className={SEGMENT_GROUP_CLASS}>
          {(['visible', 'hidden', 'auto'] as OverflowValue[]).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => patch({ overflow: opt })}
              className={`${SEGMENT_BTN_BASE} ${
                overflow === opt ? SEGMENT_BTN_ACTIVE : SEGMENT_BTN_IDLE
              }`}
            >
              {opt.charAt(0).toUpperCase() + opt.slice(1)}
            </button>
          ))}
        </div>
      </div>
    </InspectorSection>
  );
}
