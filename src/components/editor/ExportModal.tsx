import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FolderArchive,
  X,
} from 'lucide-react';
import { compilePageHtml } from '../../compiler/exportHtml';
import { compilePageReact } from '../../compiler/exportReact';
import { downloadProjectJson, exportSiteZip } from '../../compiler/exportZip';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';

type ExportTab = 'html' | 'react' | 'json';

export function ExportModal() {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const isOpen = useEditorUIStore((s) => s.isExportModalOpen);
  const setOpen = useEditorUIStore((s) => s.setExportModalOpen);

  const projectName = useBuilderStore((s) => s.projectName);
  const activePageId = useBuilderStore((s) => s.activePageId);
  const pages = useBuilderStore((s) => s.pages);
  const nodes = useBuilderStore((s) => s.nodes);
  const tokens = useBuilderStore((s) => s.tokens);
  const components = useBuilderStore((s) => s.components);
  const exportDocument = useBuilderStore((s) => s.exportDocument);

  const [activeTab, setActiveTab] = useState<ExportTab>('html');
  const [copied, setCopied] = useState(false);
  const [zipping, setZipping] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    else if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  const docSnapshot = useMemo(() => {
    if (!isOpen) return null;
    return exportDocument();
  }, [isOpen, exportDocument, projectName, activePageId, pages, nodes, tokens, components]);

  const previewCode = useMemo(() => {
    if (!docSnapshot) return '';
    if (activeTab === 'html') {
      const compiled = compilePageHtml(docSnapshot, docSnapshot.activePageId);
      return `<!-- ${compiled.filename} -->\n${compiled.html}\n/* styles.css */\n${compiled.css}${compiled.motionJs ? `\n\n// motion.js\n${compiled.motionJs}` : ''}`;
    }
    if (activeTab === 'react') {
      return compilePageReact(docSnapshot, docSnapshot.activePageId);
    }
    return JSON.stringify(docSnapshot, null, 2);
  }, [docSnapshot, activeTab]);

  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!inside) dialog.close();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(previewCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleDownloadZip = async () => {
    if (!docSnapshot || zipping) return;
    setZipping(true);
    try {
      await exportSiteZip(docSnapshot);
    } finally {
      setZipping(false);
    }
  };

  const pageCount = Object.keys(pages).length;
  const nodeCount = Object.keys(nodes).length;

  const tabs: { id: ExportTab; label: string; Icon: typeof Code2 }[] = [
    { id: 'html', label: 'HTML + CSS', Icon: FileCode2 },
    { id: 'react', label: 'React + Tailwind', Icon: Code2 },
    { id: 'json', label: 'Project JSON', Icon: FileJson },
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="export-modal-title"
      onClose={() => setOpen(false)}
      onClick={handleDialogClick}
      {...({ closedby: 'any' } as Record<string, unknown>)}
      className="m-auto w-full max-w-3xl rounded-2xl border border-neutral-800 bg-neutral-900 p-0 text-neutral-100 shadow-2xl open:flex open:flex-col max-h-[86vh]"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-3.5 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
            <Download className="h-4 w-4" />
          </div>
          <div>
            <h1
              id="export-modal-title"
              className="text-sm font-semibold text-neutral-100"
            >
              Export Studio
            </h1>
            <p className="text-xs text-neutral-400">
              {projectName} · {pageCount} page{pageCount === 1 ? '' : 's'} ·{' '}
              {nodeCount} nodes · Zero editor runtime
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

      {/* Tabs + Copy */}
      <div className="flex items-center justify-between gap-3 border-b border-neutral-800 px-5 py-2.5 shrink-0">
        <div
          role="tablist"
          aria-label="Export format"
          className="inline-flex items-center gap-1 rounded-lg bg-neutral-950 p-0.5 ring-1 ring-neutral-800"
        >
          {tabs.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(id);
                  setCopied(false);
                }}
                className={`inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-neutral-800 text-neutral-100 shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
            copied
              ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
              : 'bg-neutral-800 text-neutral-200 hover:bg-neutral-700'
          }`}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy Code</span>
            </>
          )}
        </button>
      </div>

      {/* Scrollable Code Preview */}
      <div className="editor-scroll flex-1 overflow-auto bg-neutral-950 p-4 min-h-[280px]">
        <pre className="font-mono text-[11px] leading-relaxed text-neutral-200 whitespace-pre select-text">
          <code>{previewCode}</code>
        </pre>
      </div>

      {/* Footer Downloads */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-800 px-5 py-3.5 shrink-0">
        <button
          type="button"
          onClick={() => docSnapshot && downloadProjectJson(docSnapshot)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-800 px-3 text-xs font-medium text-neutral-200 hover:bg-neutral-700 transition-colors cursor-pointer"
        >
          <FileJson className="h-3.5 w-3.5" />
          <span>Download .json</span>
        </button>

        <div className="flex items-center gap-2">
          <form method="dialog">
            <button
              type="submit"
              className="h-8 rounded-lg bg-neutral-800 px-3.5 text-xs font-medium text-neutral-300 hover:bg-neutral-700 transition-colors cursor-pointer"
            >
              Close
            </button>
          </form>
          <button
            type="button"
            disabled={zipping}
            onClick={handleDownloadZip}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <FolderArchive className="h-3.5 w-3.5" />
            <span>{zipping ? 'Packaging…' : 'Download Static ZIP'}</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
