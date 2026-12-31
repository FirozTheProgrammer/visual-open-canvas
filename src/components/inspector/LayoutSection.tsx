import { useState } from 'react';
import { Columns, Rows } from 'lucide-react';
import type { BuilderNode, StyleProps } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { resolveBreakpointStyles } from '../../utils/resolveStyles';
import { ALIGN_OPTIONS, FlexAlignControls } from './FlexAlignControls';
import {
  INSPECTOR_LABEL_CLASS,
  INSPECTOR_SELECT_CLASS,
  SEGMENT_BTN_ACTIVE,
  SEGMENT_BTN_BASE,
  SEGMENT_BTN_IDLE,
  SEGMENT_GROUP_CLASS,
  isStyleOverridden,
  parseGridColumns,
} from './inspectorHelpers';
import { InspectorSection, OverrideDot, ScrubNumberInput } from './InspectorPrimitives';

const LAYOUT_RESET_KEYS: (keyof StyleProps)[] = [
  'position', 'top', 'right', 'bottom', 'left', 'zIndex',
  'display', 'flexDirection', 'flexWrap', 'justifyContent',
  'alignItems', 'justifyItems', 'gap', 'rowGap', 'columnGap',
  'gridColumns', 'gridTemplateColumns',
];

const INSET_SIDES = [
  { key: 'top', label: 'T' },
  { key: 'right', label: 'R' },
  { key: 'bottom', label: 'B' },
  { key: 'left', label: 'L' },
] as const;

function sizeToNumber(size: StyleProps['top']): number | undefined {
  if (!size) return undefined;
  return size.mode === 'fixed' || size.mode === 'relative' ? size.value : undefined;
}

export function LayoutSection({ node }: { node: BuilderNode }) {
  const updateNodeStyle = useBuilderStore((s) => s.updateNodeStyle);
  const resetNodeStyleProp = useBuilderStore((s) => s.resetNodeStyleProp);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);

  const styles = resolveBreakpointStyles(node, activeBreakpoint);
  const position = styles.position ?? 'relative';
  const display = styles.display ?? 'block';
  const isFlex = display === 'flex' || display === 'inline-flex';
  const isGrid = display === 'grid';
  const gridCols = parseGridColumns(styles);

  const [splitGap, setSplitGap] = useState(
    styles.rowGap !== undefined || styles.columnGap !== undefined,
  );

  const patch = (next: Partial<StyleProps>) =>
    updateNodeStyle(node.id, next, activeBreakpoint);

  const handleDisplayChange = (next: 'flex' | 'grid' | 'block' | 'none') => {
    if (next === 'grid') {
      patch({
        display: 'grid',
        ...(styles.gridTemplateColumns || styles.gridColumns
          ? {}
          : { gridColumns: 3, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }),
      });
    } else if (next === 'flex') {
      patch({
        display: 'flex',
        ...(styles.flexDirection ? {} : { flexDirection: 'column' }),
      });
    } else {
      patch({ display: next });
    }
  };

  const setInset = (side: 'top' | 'right' | 'bottom' | 'left', val?: number) => {
    patch({ [side]: val === undefined ? undefined : { mode: 'fixed', value: val, unit: 'px' } });
  };

  return (
    <InspectorSection
      title="Layout"
      showReset={isStyleOverridden(node, activeBreakpoint, LAYOUT_RESET_KEYS)}
      onReset={() => resetNodeStyleProp(node.id, LAYOUT_RESET_KEYS, activeBreakpoint)}
    >
      {/* Position */}
      <div className="space-y-1">
        <div className="flex items-center gap-1.5">
          <span className={INSPECTOR_LABEL_CLASS}>Position</span>
          <OverrideDot nodeId={node.id} prop="position" label="Position" />
        </div>
        <div className={SEGMENT_GROUP_CLASS}>
          {(['relative', 'absolute', 'sticky'] as const).map((pos) => (
            <button
              key={pos}
              type="button"
              onClick={() => patch({ position: pos })}
              className={`${SEGMENT_BTN_BASE} ${position === pos ? SEGMENT_BTN_ACTIVE : SEGMENT_BTN_IDLE}`}
            >
              {pos.charAt(0).toUpperCase() + pos.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Offsets & Z-Index when non-relative */}
      {position !== 'relative' && (
        <div className="space-y-1.5 rounded-lg border border-neutral-800/80 bg-neutral-900/40 p-2">
          <div className="grid grid-cols-2 gap-1.5">
            {INSET_SIDES.map(({ key, label }) => (
              <ScrubNumberInput
                key={key}
                label={label}
                value={sizeToNumber(styles[key])}
                allowEmpty
                unit="px"
                overrideDot={<OverrideDot nodeId={node.id} prop={key} label={key} />}
                onChange={(v) => setInset(key, v)}
                onClear={() => setInset(key, undefined)}
              />
            ))}
          </div>
          <ScrubNumberInput
            label="Z-Index"
            value={styles.zIndex}
            allowEmpty
            overrideDot={<OverrideDot nodeId={node.id} prop="zIndex" label="Z-Index" />}
            onChange={(v) => patch({ zIndex: Math.round(v) })}
            onClear={() => patch({ zIndex: undefined })}
          />
        </div>
      )}

      {/* Display */}
      <div className="space-y-1">
        <div className="flex items-center gap-1.5">
          <span className={INSPECTOR_LABEL_CLASS}>Display</span>
          <OverrideDot nodeId={node.id} prop="display" label="Display" />
        </div>
        <div className={SEGMENT_GROUP_CLASS}>
          {(['flex', 'grid', 'block', 'none'] as const).map((mode) => {
            const active = mode === 'flex' ? isFlex : display === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => handleDisplayChange(mode)}
                className={`${SEGMENT_BTN_BASE} ${active ? SEGMENT_BTN_ACTIVE : SEGMENT_BTN_IDLE}`}
              >
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </button>
            );
          })}
        </div>
      </div>

      {isFlex && <FlexAlignControls nodeId={node.id} styles={styles} onPatch={patch} />}

      {isGrid && (
        <div className="space-y-2">
          <ScrubNumberInput
            label="Columns"
            value={gridCols}
            min={1}
            max={12}
            overrideDot={
              <OverrideDot
                nodeId={node.id}
                prop={['gridColumns', 'gridTemplateColumns']}
                label="Grid Columns"
              />
            }
            onChange={(n) => {
              const cols = Math.max(1, Math.min(12, Math.round(n)));
              patch({ gridColumns: cols, gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` });
            }}
          />
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={styles.justifyItems ?? 'stretch'}
              onChange={(e) => patch({ justifyItems: e.target.value as StyleProps['justifyItems'] })}
              aria-label="Justify items"
              className={INSPECTOR_SELECT_CLASS}
            >
              {(['start', 'center', 'end', 'stretch'] as const).map((v) => (
                <option key={v} value={v}>J: {v}</option>
              ))}
            </select>
            <select
              value={styles.alignItems ?? 'stretch'}
              onChange={(e) => patch({ alignItems: e.target.value as StyleProps['alignItems'] })}
              aria-label="Align items"
              className={INSPECTOR_SELECT_CLASS}
            >
              {ALIGN_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>A: {opt.label}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {(isFlex || isGrid) && (
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className={INSPECTOR_LABEL_CLASS}>Gap</span>
              <OverrideDot nodeId={node.id} prop={['gap', 'rowGap', 'columnGap']} label="Gap" />
            </div>
            <button
              type="button"
              onClick={() => setSplitGap((v) => !v)}
              title={splitGap ? 'Switch to unified gap' : 'Split row/column gap'}
              className={`inline-flex items-center gap-1 rounded px-1 py-0.5 text-[10px] transition-colors cursor-pointer ${
                splitGap ? 'bg-indigo-500/20 text-indigo-300' : 'text-neutral-500 hover:text-neutral-200'
              }`}
            >
              {splitGap ? <Columns className="h-3 w-3" /> : <Rows className="h-3 w-3" />}
              <span>{splitGap ? 'Split' : 'All'}</span>
            </button>
          </div>

          {splitGap ? (
            <div className="grid grid-cols-2 gap-1.5">
              <ScrubNumberInput
                label="Row"
                value={styles.rowGap ?? styles.gap ?? 0}
                min={0}
                unit="px"
                onChange={(v) => patch({ rowGap: v, columnGap: styles.columnGap ?? styles.gap ?? 0 })}
              />
              <ScrubNumberInput
                label="Col"
                value={styles.columnGap ?? styles.gap ?? 0}
                min={0}
                unit="px"
                onChange={(v) => patch({ columnGap: v, rowGap: styles.rowGap ?? styles.gap ?? 0 })}
              />
            </div>
          ) : (
            <ScrubNumberInput
              label="Gap"
              value={styles.gap ?? 0}
              min={0}
              unit="px"
              onChange={(v) => patch({ gap: v, rowGap: undefined, columnGap: undefined })}
            />
          )}
        </div>
      )}
    </InspectorSection>
  );
}
