import { useMemo, useState } from 'react';
import {
  EyeOff,
  Monitor,
  RotateCcw,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { compilePageHtml } from '../../compiler/exportHtml';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';

type PreviewViewport = 'desktop' | 'tablet' | 'mobile';

const VIEWPORTS: readonly {
  id: PreviewViewport;
  label: string;
  width: string;
  pxLabel: string;
  Icon: typeof Monitor;
}[] = [
  { id: 'desktop', label: 'Desktop', width: '100%', pxLabel: '1440', Icon: Monitor },
  { id: 'tablet', label: 'Tablet', width: '768px', pxLabel: '768', Icon: Tablet },
  { id: 'mobile', label: 'Mobile', width: '390px', pxLabel: '390', Icon: Smartphone },
] as const;

export function PreviewOverlay() {
  const projectName = useBuilderStore((s) => s.projectName);
  const pages = useBuilderStore((s) => s.pages);
  const activePageId = useBuilderStore((s) => s.activePageId);
  const nodes = useBuilderStore((s) => s.nodes);
  const tokens = useBuilderStore((s) => s.tokens);
  const components = useBuilderStore((s) => s.components);
  const exportDocument = useBuilderStore((s) => s.exportDocument);
  const setPreviewMode = useEditorUIStore((s) => s.setPreviewMode);

  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [previewPageId, setPreviewPageId] = useState(activePageId);
  const [replayNonce, setReplayNonce] = useState(0);

  const pageList = Object.values(pages);
  const resolvedPageId = pages[previewPageId] ? previewPageId : activePageId;

  const compiled = useMemo(() => {
    const doc = exportDocument();
    return compilePageHtml(doc, resolvedPageId);
  }, [exportDocument, resolvedPageId, pages, nodes, tokens, components, projectName]);

  const activeVp = VIEWPORTS.find((v) => v.id === viewport) ?? VIEWPORTS[0]!;

  return (
    <div
      role="region"
      aria-label="Isolated site preview"
      className="fixed inset-0 z-50 flex flex-col bg-neutral-950"
    >
      {/* Floating Top Toolbar */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-neutral-800 bg-neutral-950/95 px-4 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          <span className="truncate text-xs font-semibold text-neutral-100">
            {projectName}
          </span>
          {pageList.length > 1 && (
            <select
              value={resolvedPageId}
              onChange={(e) => {
                setPreviewPageId(e.target.value);
                setReplayNonce((n) => n + 1);
              }}
              aria-label="Preview page"
              className="h-7 rounded-md border border-neutral-800 bg-neutral-900 px-2 text-xs text-neutral-200 outline-none focus:border-indigo-500 cursor-pointer"
            >
              {pageList.map((page) => (
                <option key={page.id} value={page.id}>
                  {page.name} ({page.slug})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Viewport Switcher */}
        <div
          role="group"
          aria-label="Preview viewport"
          className="flex items-center rounded-lg bg-neutral-900 p-0.5 ring-1 ring-neutral-800"
        >
          {VIEWPORTS.map(({ id, label, pxLabel, Icon }) => {
            const active = viewport === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setViewport(id)}
                className={`inline-flex h-6 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span className="hidden sm:inline">{label}</span>
                <span className={`font-mono text-[10px] ${active ? 'text-indigo-100' : 'text-neutral-500'}`}>
                  {pxLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Replay & Exit */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setReplayNonce((n) => n + 1)}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 text-xs font-medium text-neutral-200 hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span className="hidden sm:inline">Replay Animations</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode(false)}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-emerald-500/20 px-2.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/40 hover:bg-emerald-500/30 transition-colors cursor-pointer"
          >
            <EyeOff className="h-3.5 w-3.5" />
            <span>Exit Preview</span>
          </button>
        </div>
      </header>

      {/* Isolated Iframe Viewport */}
      <div className="flex flex-1 min-h-0 items-stretch justify-center overflow-auto bg-neutral-900/90 p-0 sm:p-4">
        <div
          style={{ width: activeVp.width, maxWidth: '100%' }}
          className={`flex flex-col bg-neutral-950 transition-[width] duration-200 ${
            viewport !== 'desktop'
              ? 'rounded-xl ring-1 ring-neutral-700/80 shadow-2xl overflow-hidden'
              : 'w-full h-full'
          }`}
        >
          <iframe
            key={`${resolvedPageId}-${replayNonce}`}
            title="Live site preview"
            srcDoc={compiled.fullHtml}
            sandbox="allow-scripts allow-popups"
            className="h-full w-full flex-1 border-0 bg-neutral-950"
          />
        </div>
      </div>
    </div>
  );
}
