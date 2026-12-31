import type {
  BuilderNode,
  FrameNodeProps,
  StackNodeProps,
  TextNodeProps,
} from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import {
  INSPECTOR_INPUT_CLASS,
  INSPECTOR_LABEL_CLASS,
  INSPECTOR_SELECT_CLASS,
  SEGMENT_BTN_ACTIVE,
  SEGMENT_BTN_BASE,
  SEGMENT_BTN_IDLE,
  SEGMENT_GROUP_CLASS,
} from './inspectorHelpers';
import { InspectorSection } from './InspectorPrimitives';
import {
  EmbedPropsFields,
  IconPropsFields,
  ImagePropsFields,
} from './MediaEmbedProps';

const CONTAINER_TAGS = [
  'div',
  'section',
  'header',
  'footer',
  'nav',
  'main',
  'article',
] as const;

const TEXT_TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span'] as const;

export function PropsSection({ node }: { node: BuilderNode }) {
  const updateNodeProps = useBuilderStore((s) => s.updateNodeProps);

  return (
    <InspectorSection title="Properties" defaultOpen>
      {(node.type === 'frame' || node.type === 'stack') && (
        <div className="space-y-1">
          <label className={INSPECTOR_LABEL_CLASS} htmlFor="prop-html-tag">
            HTML Tag
          </label>
          <select
            id="prop-html-tag"
            value={node.props.tag ?? 'div'}
            onChange={(e) => {
              if (node.type === 'frame') {
                updateNodeProps<'frame'>(node.id, {
                  tag: e.target.value as FrameNodeProps['tag'],
                });
              } else {
                updateNodeProps<'stack'>(node.id, {
                  tag: e.target.value as StackNodeProps['tag'],
                });
              }
            }}
            className={`${INSPECTOR_SELECT_CLASS} font-mono`}
          >
            {CONTAINER_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                &lt;{tag}&gt;
              </option>
            ))}
            {node.props.tag &&
              !(CONTAINER_TAGS as readonly string[]).includes(node.props.tag) && (
                <option value={node.props.tag}>&lt;{node.props.tag}&gt;</option>
              )}
          </select>
        </div>
      )}

      {node.type === 'text' && (
        <>
          <div className="space-y-1">
            <label className={INSPECTOR_LABEL_CLASS} htmlFor="prop-text-tag">
              HTML Tag
            </label>
            <select
              id="prop-text-tag"
              value={node.props.tag ?? 'p'}
              onChange={(e) =>
                updateNodeProps<'text'>(node.id, {
                  tag: e.target.value as TextNodeProps['tag'],
                })
              }
              className={`${INSPECTOR_SELECT_CLASS} font-mono`}
            >
              {TEXT_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  &lt;{tag}&gt;
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label
              className={INSPECTOR_LABEL_CLASS}
              htmlFor="prop-text-content"
            >
              Content
            </label>
            <textarea
              id="prop-text-content"
              rows={3}
              value={node.props.content}
              onChange={(e) =>
                updateNodeProps<'text'>(node.id, { content: e.target.value })
              }
              className="editor-scroll w-full rounded-md border border-neutral-800/90 bg-neutral-900 px-2 py-1.5 text-[11px] leading-relaxed text-neutral-100 outline-none focus:border-indigo-500 resize-y"
            />
          </div>
        </>
      )}

      {node.type === 'image' && <ImagePropsFields node={node} />}

      {(node.type === 'button' || node.type === 'link') && (
        <>
          <div className="space-y-1">
            <label className={INSPECTOR_LABEL_CLASS} htmlFor="prop-btn-label">
              Label
            </label>
            <input
              id="prop-btn-label"
              type="text"
              value={node.props.label}
              onChange={(e) => {
                if (node.type === 'button') {
                  updateNodeProps<'button'>(node.id, { label: e.target.value });
                } else {
                  updateNodeProps<'link'>(node.id, { label: e.target.value });
                }
              }}
              className={INSPECTOR_INPUT_CLASS}
            />
          </div>
          <div className="space-y-1">
            <label className={INSPECTOR_LABEL_CLASS} htmlFor="prop-btn-href">
              Link URL (href)
            </label>
            <input
              id="prop-btn-href"
              type="text"
              placeholder="https:// or #section"
              value={node.props.href ?? ''}
              onChange={(e) => {
                if (node.type === 'button') {
                  updateNodeProps<'button'>(node.id, { href: e.target.value });
                } else {
                  updateNodeProps<'link'>(node.id, { href: e.target.value });
                }
              }}
              className={`${INSPECTOR_INPUT_CLASS} font-mono`}
            />
          </div>
          <div className="space-y-1">
            <span className={INSPECTOR_LABEL_CLASS}>Target</span>
            <div className={SEGMENT_GROUP_CLASS}>
              {(['_self', '_blank'] as const).map((target) => (
                <button
                  key={target}
                  type="button"
                  onClick={() => {
                    if (node.type === 'button') {
                      updateNodeProps<'button'>(node.id, { target });
                    } else {
                      updateNodeProps<'link'>(node.id, { target });
                    }
                  }}
                  className={`${SEGMENT_BTN_BASE} font-mono ${
                    (node.props.target ?? '_self') === target
                      ? SEGMENT_BTN_ACTIVE
                      : SEGMENT_BTN_IDLE
                  }`}
                >
                  {target === '_self' ? 'Same tab' : 'New tab'}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {node.type === 'embed' && <EmbedPropsFields node={node} />}
      {node.type === 'icon' && <IconPropsFields node={node} />}
    </InspectorSection>
  );
}
