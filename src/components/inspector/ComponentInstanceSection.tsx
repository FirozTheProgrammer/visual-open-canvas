import { Component, RotateCcw, Unlink2 } from 'lucide-react';
import type { BuilderNodeOfType } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';
import { INSPECTOR_INPUT_CLASS, INSPECTOR_LABEL_CLASS } from './inspectorHelpers';
import { InspectorSection } from './InspectorPrimitives';

export function ComponentInstanceSection({
  node,
}: {
  node: BuilderNodeOfType<'componentInstance'>;
}) {
  const component = useBuilderStore(
    (s) => s.components[node.props.componentId],
  );
  const updateOverride = useBuilderStore(
    (s) => s.updateComponentInstanceOverride,
  );
  const detachInstance = useBuilderStore((s) => s.detachComponentInstance);

  if (!component) {
    return (
      <InspectorSection title="Component Instance" defaultOpen>
        <p className="text-[11px] text-amber-300">
          Master component definition was removed or missing.
        </p>
      </InspectorSection>
    );
  }

  const overrides = node.props.propOverrides ?? {};

  return (
    <InspectorSection
      title="Component Instance"
      defaultOpen
      badge={
        <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[9px] font-medium text-purple-300">
          {component.name}
        </span>
      }
    >
      <div className="flex items-center justify-between gap-2 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-2">
        <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-purple-200">
          <Component className="h-3.5 w-3.5 shrink-0 text-purple-400" />
          <span className="truncate font-medium">{component.name}</span>
        </div>
        <button
          type="button"
          onClick={() => detachInstance(node.id)}
          title="Detach into editable local nodes"
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-purple-400/30 bg-neutral-950/70 px-2 py-1 text-[10px] font-medium text-purple-200 hover:bg-purple-500/20 transition-colors cursor-pointer"
        >
          <Unlink2 className="h-3 w-3" />
          <span>Detach</span>
        </button>
      </div>

      {/* Exposed Instance Overrides */}
      {component.exposedProps.length === 0 ? (
        <p className="text-[10px] text-neutral-500">
          No overridable text, image, or link props found inside this component.
        </p>
      ) : (
        <div className="space-y-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
            Instance Overrides
          </div>
          {component.exposedProps.map((prop) => {
            const hasOverride = overrides[prop.key] !== undefined;
            const value = overrides[prop.key] ?? prop.defaultValue;

            return (
              <div key={prop.key} className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className={`${INSPECTOR_LABEL_CLASS} truncate`}>
                      {prop.label}
                    </span>
                    {hasOverride && (
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-purple-400"
                        title="Overridden on this instance"
                      />
                    )}
                  </div>
                  {hasOverride && (
                    <button
                      type="button"
                      onClick={() => updateOverride(node.id, prop.key, undefined)}
                      title="Reset to master default"
                      aria-label={`Reset ${prop.label}`}
                      className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-neutral-500 hover:bg-neutral-800 hover:text-purple-300 cursor-pointer"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                    </button>
                  )}
                </div>

                {prop.kind === 'image' ? (
                  <div className="flex items-center gap-1.5">
                    {value && (
                      <img
                        src={value}
                        alt=""
                        className="h-7 w-7 shrink-0 rounded border border-neutral-800 object-cover bg-neutral-900"
                      />
                    )}
                    <input
                      type="text"
                      value={value}
                      placeholder="https://..."
                      onChange={(e) =>
                        updateOverride(node.id, prop.key, e.target.value)
                      }
                      aria-label={prop.label}
                      className={INSPECTOR_INPUT_CLASS}
                    />
                  </div>
                ) : prop.field === 'content' ? (
                  <textarea
                    rows={2}
                    value={value}
                    onChange={(e) =>
                      updateOverride(node.id, prop.key, e.target.value)
                    }
                    aria-label={prop.label}
                    className="editor-scroll w-full rounded-md border border-neutral-800/90 bg-neutral-900 px-2 py-1 text-[11px] leading-relaxed text-neutral-100 outline-none focus:border-purple-500 resize-y"
                  />
                ) : (
                  <input
                    type="text"
                    value={value}
                    onChange={(e) =>
                      updateOverride(node.id, prop.key, e.target.value)
                    }
                    aria-label={prop.label}
                    className={`${INSPECTOR_INPUT_CLASS} ${
                      prop.kind === 'href' ? 'font-mono' : ''
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </InspectorSection>
  );
}
