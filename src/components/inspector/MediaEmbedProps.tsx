import type { BuilderNodeOfType } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { resolveBreakpointStyles } from '../../utils/resolveStyles';
import {
  INSPECTOR_INPUT_CLASS,
  INSPECTOR_LABEL_CLASS,
  INSPECTOR_SELECT_CLASS,
  SEGMENT_BTN_ACTIVE,
  SEGMENT_BTN_BASE,
  SEGMENT_BTN_IDLE,
  SEGMENT_GROUP_CLASS,
} from './inspectorHelpers';
import { OverrideDot, ScrubNumberInput } from './InspectorPrimitives';

const ICON_OPTIONS = [
  'Sparkles',
  'ArrowRight',
  'Bell',
  'Check',
  'ChevronRight',
  'Code',
  'Cpu',
  'ExternalLink',
  'Globe',
  'Heart',
  'Layers',
  'LayoutGrid',
  'Menu',
  'Palette',
  'Play',
  'Rocket',
  'Search',
  'Shield',
  'Star',
  'Zap',
] as const;

export function ImagePropsFields({
  node,
}: {
  node: BuilderNodeOfType<'image'>;
}) {
  const updateNodeProps = useBuilderStore((s) => s.updateNodeProps);
  const updateNodeStyle = useBuilderStore((s) => s.updateNodeStyle);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);
  const styles = resolveBreakpointStyles(node, activeBreakpoint);

  return (
    <>
      <div className="space-y-1">
        <label className={INSPECTOR_LABEL_CLASS} htmlFor="prop-img-src">
          Image URL
        </label>
        <input
          id="prop-img-src"
          type="text"
          placeholder="https://..."
          value={node.props.src}
          onChange={(e) =>
            updateNodeProps<'image'>(node.id, { src: e.target.value })
          }
          className={INSPECTOR_INPUT_CLASS}
        />
      </div>
      <div className="space-y-1">
        <label className={INSPECTOR_LABEL_CLASS} htmlFor="prop-img-alt">
          Alt Text
        </label>
        <input
          id="prop-img-alt"
          type="text"
          placeholder="Describe the image"
          value={node.props.alt}
          onChange={(e) =>
            updateNodeProps<'image'>(node.id, { alt: e.target.value })
          }
          className={INSPECTOR_INPUT_CLASS}
        />
      </div>
      <div className="space-y-1">
        <div className="flex items-center gap-1.5">
          <span className={INSPECTOR_LABEL_CLASS}>Object Fit</span>
          <OverrideDot nodeId={node.id} prop="objectFit" label="Object Fit" />
        </div>
        <div className={SEGMENT_GROUP_CLASS}>
          {(['cover', 'contain', 'fill'] as const).map((fit) => (
            <button
              key={fit}
              type="button"
              onClick={() =>
                updateNodeStyle(node.id, { objectFit: fit }, activeBreakpoint)
              }
              className={`${SEGMENT_BTN_BASE} ${
                (styles.objectFit ?? 'cover') === fit
                  ? SEGMENT_BTN_ACTIVE
                  : SEGMENT_BTN_IDLE
              }`}
            >
              {fit.charAt(0).toUpperCase() + fit.slice(1)}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

export function EmbedPropsFields({
  node,
}: {
  node: BuilderNodeOfType<'embed'>;
}) {
  const updateNodeProps = useBuilderStore((s) => s.updateNodeProps);

  return (
    <>
      <div className="space-y-1">
        <label className={INSPECTOR_LABEL_CLASS} htmlFor="prop-embed-html">
          Safe HTML Embed
        </label>
        <textarea
          id="prop-embed-html"
          rows={4}
          placeholder="<div>Custom safe markup…</div>"
          value={node.props.html ?? ''}
          onChange={(e) =>
            updateNodeProps<'embed'>(node.id, { html: e.target.value })
          }
          className="editor-scroll w-full rounded-md border border-neutral-800/90 bg-neutral-900 px-2 py-1.5 font-mono text-[10px] leading-relaxed text-neutral-100 outline-none focus:border-indigo-500 resize-y"
        />
        <p className="text-[10px] text-neutral-500">
          Sanitized automatically; scripts and inline event handlers are
          stripped.
        </p>
      </div>
      <div className="space-y-1">
        <label className={INSPECTOR_LABEL_CLASS} htmlFor="prop-embed-url">
          Iframe URL (optional)
        </label>
        <input
          id="prop-embed-url"
          type="text"
          placeholder="https://..."
          value={node.props.url ?? ''}
          onChange={(e) =>
            updateNodeProps<'embed'>(node.id, { url: e.target.value })
          }
          className={INSPECTOR_INPUT_CLASS}
        />
      </div>
      <div className="space-y-1">
        <label className={INSPECTOR_LABEL_CLASS} htmlFor="prop-embed-title">
          Title
        </label>
        <input
          id="prop-embed-title"
          type="text"
          value={node.props.title ?? ''}
          onChange={(e) =>
            updateNodeProps<'embed'>(node.id, { title: e.target.value })
          }
          className={INSPECTOR_INPUT_CLASS}
        />
      </div>
    </>
  );
}

export function IconPropsFields({
  node,
}: {
  node: BuilderNodeOfType<'icon'>;
}) {
  const updateNodeProps = useBuilderStore((s) => s.updateNodeProps);

  return (
    <div className="space-y-2">
      <select
        value={node.props.name}
        onChange={(e) =>
          updateNodeProps<'icon'>(node.id, { name: e.target.value })
        }
        aria-label="Icon name"
        className={INSPECTOR_SELECT_CLASS}
      >
        {ICON_OPTIONS.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-1.5">
        <ScrubNumberInput
          label="Size"
          value={node.props.size ?? 20}
          min={8}
          max={128}
          unit="px"
          onChange={(size) => updateNodeProps<'icon'>(node.id, { size })}
        />
        <ScrubNumberInput
          label="Stroke"
          value={node.props.strokeWidth ?? 2}
          min={0.5}
          max={4}
          step={0.25}
          onChange={(strokeWidth) =>
            updateNodeProps<'icon'>(node.id, { strokeWidth })
          }
        />
      </div>
    </div>
  );
}
