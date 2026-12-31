import { useEffect, useRef, type MouseEvent } from 'react';
import { Code2, Download, FileCode2, Sparkles, X } from 'lucide-react';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';

export function ExportModal() {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const isOpen = useEditorUIStore((s) => s.isExportModalOpen);
  const setOpen = useEditorUIStore((s) => s.setExportModalOpen);

  const projectName = useBuilderStore((s) => s.projectName);
  const nodeCount = useBuilderStore((s) => Object.keys(s.nodes).length);
  const colorCount = useBuilderStore((s) => Object.keys(s.tokens.colors).length);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback light-dismiss for browsers without native `closedby="any"` support
  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
    if (event.target !== dialog) return;

    const rect = dialog.getBoundingClientRect();
    const insideContent =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;

    if (!insideContent) {
      dialog.close();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="export-modal-title"
      onClose={() => setOpen(false)}
      onClick={handleDialogClick}
      {...({ closedby: 'any' } as Record<string, unknown>)}
      className="m-auto w-full max-w-lg rounded-2xl border border-neutral-800 bg-neutral-900 p-0 text-neutral-100 shadow-2xl open:block"
    >
      <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
            <Download className="h-4 w-4" />
          </div>
          <div>
            <h1
              id="export-modal-title"
              className="text-sm font-semibold text-neutral-100"
            >
              Export Project
            </h1>
            <p className="text-xs text-neutral-400">
              {projectName} · {nodeCount} AST nodes · {colorCount} color tokens
            </p>
          </div>
        </div>
        <form method="dialog">
          <button
            type="submit"
            aria-label="Close export modal"
            autoFocus
            className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </form>
      </div>

      <div className="space-y-4 p-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-neutral-800 bg-neutral-950/80 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <FileCode2 className="h-4 w-4 text-indigo-400" />
              <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-medium text-indigo-300">
                Phase 5
              </span>
            </div>
            <div className="text-xs font-semibold text-neutral-100">
              Semantic HTML5 + CSS
            </div>
            <p className="text-[11px] leading-relaxed text-neutral-400">
              Zero-runtime static bundle with CSS custom properties and real{' '}
              <code className="text-neutral-300">@media</code> breakpoints.
            </p>
          </div>

          <div className="rounded-xl border border-neutral-800 bg-neutral-950/80 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <Code2 className="h-4 w-4 text-emerald-400" />
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                Phase 5
              </span>
            </div>
            <div className="text-xs font-semibold text-neutral-100">
              React + Tailwind JSX
            </div>
            <p className="text-[11px] leading-relaxed text-neutral-400">
              Clean component output compiled directly from the normalized AST
              dictionary.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3 text-xs text-indigo-200">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
          <p className="leading-relaxed">
            Code compilers (<code className="text-indigo-100">exportHtml.ts</code>{' '}
            &amp; <code className="text-indigo-100">exportReact.ts</code>) and
            JSZip bundling will be wired in Phase 5.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-neutral-800 px-5 py-3.5">
        <form method="dialog">
          <button
            type="submit"
            className="rounded-lg bg-neutral-800 px-3.5 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-700 transition-colors cursor-pointer"
          >
            Close
          </button>
        </form>
      </div>
    </dialog>
  );
}
