import { useEffect, useRef, useState, type ChangeEvent, type MouseEvent } from 'react';
import { Copy, FileJson, FolderOpen, LayoutTemplate, Plus, Trash2, Upload, X } from 'lucide-react';
import { downloadProjectJson } from '../../compiler/exportZip';
import {
  STARTER_TEMPLATES,
  createBlankProject,
  createProjectFromTemplate,
  type StarterTemplateId,
} from '../../data/templateBuilders';
import {
  deleteProject,
  duplicateSavedProject,
  listProjects,
  saveProject,
  validateImportedProject,
  type StoredProjectRecord,
} from '../../storage/db';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

export function ProjectsModal() {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isOpen = useEditorUIStore((s) => s.isProjectsModalOpen);
  const setOpen = useEditorUIStore((s) => s.setProjectsModalOpen);
  const currentProjectId = useBuilderStore((s) => s.projectId);
  const loadDocument = useBuilderStore((s) => s.loadDocument);
  const exportDocument = useBuilderStore((s) => s.exportDocument);

  const [records, setRecords] = useState<StoredProjectRecord[]>([]);
  const [importError, setImportError] = useState<string | null>(null);

  const refresh = async () => {
    try {
      setRecords(await listProjects());
    } catch {
      setRecords([]);
    }
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
      setImportError(null);
      refresh();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const openDoc = async (doc: StoredProjectRecord['document']) => {
    await saveProject(doc);
    loadDocument(doc);
    useBuilderStore.temporal.getState().clear();
    useEditorUIStore.getState().setSaveStatus('saved');
    setOpen(false);
  };

  const handleDuplicate = async (id: string) => {
    await duplicateSavedProject(id);
    await refresh();
  };

  const handleDelete = async (id: string) => {
    await deleteProject(id);
    const next = await listProjects();
    setRecords(next);
    if (id === currentProjectId) {
      if (next[0]?.document) loadDocument(next[0].document);
      else await openDoc(createBlankProject());
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    try {
      const result = validateImportedProject(JSON.parse(await file.text()));
      if (!result.ok) {
        setImportError(result.error);
        return;
      }
      await openDoc(result.document);
    } catch {
      setImportError('Invalid JSON file. Please select a valid Visual Open Canvas project export.');
    }
  };

  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype || event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    const inside = r.top <= event.clientY && event.clientY <= r.bottom && r.left <= event.clientX && event.clientX <= r.right;
    if (!inside) dialog.close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="projects-modal-title"
      onClose={() => setOpen(false)}
      onClick={handleDialogClick}
      {...({ closedby: 'any' } as Record<string, unknown>)}
      className="m-auto w-full max-w-3xl rounded-2xl border border-neutral-800 bg-neutral-900 p-0 text-neutral-100 shadow-2xl open:flex open:flex-col max-h-[86vh]"
    >
      <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-3.5 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
            <FolderOpen className="h-4 w-4" />
          </div>
          <div>
            <h1 id="projects-modal-title" className="text-sm font-semibold text-neutral-100">
              Projects &amp; Templates
            </h1>
            <p className="text-xs text-neutral-400">
              Local-first storage powered by IndexedDB — your work stays in your browser.
            </p>
          </div>
        </div>
        <form method="dialog">
          <button
            type="submit"
            aria-label="Close projects modal"
            autoFocus
            className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </form>
      </div>

      <div className="editor-scroll flex-1 overflow-y-auto p-5 space-y-6">
        {importError && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            {importError}
          </div>
        )}

        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Start New Project
            </h2>
            <button
              type="button"
              onClick={() => openDoc(createBlankProject())}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-800 px-2.5 text-xs font-medium text-neutral-100 hover:bg-neutral-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Blank Project</span>
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {STARTER_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => openDoc(createProjectFromTemplate(tpl.id as StarterTemplateId))}
                className="group flex flex-col items-start gap-2 rounded-xl border border-neutral-800 bg-neutral-950/70 p-3.5 text-left hover:border-indigo-500/60 hover:bg-neutral-950 transition-all cursor-pointer"
              >
                <div className="flex w-full items-center justify-between">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${tpl.accent}22`, color: tpl.accent }}
                  >
                    <LayoutTemplate className="h-4 w-4" />
                  </div>
                  <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] text-neutral-400">
                    {tpl.badge}
                  </span>
                </div>
                <div>
                  <div className="text-xs font-semibold text-neutral-100">{tpl.name}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-neutral-400">{tpl.description}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            Saved Locally ({records.length})
          </h2>
          {records.length === 0 ? (
            <p className="rounded-xl border border-dashed border-neutral-800 p-4 text-center text-xs text-neutral-500">
              No saved projects yet. Create one above or import a JSON file.
            </p>
          ) : (
            <div className="space-y-1.5">
              {records.map((rec) => {
                const isCurrent = rec.id === currentProjectId;
                return (
                  <div
                    key={rec.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                      isCurrent ? 'border-indigo-500/40 bg-indigo-500/10' : 'border-neutral-800 bg-neutral-950/60'
                    }`}
                  >
                    <button type="button" onClick={() => openDoc(rec.document)} className="min-w-0 flex-1 text-left cursor-pointer">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-semibold text-neutral-100">{rec.name}</span>
                        {isCurrent && (
                          <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-indigo-300">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-neutral-500">
                        Updated {formatRelativeTime(rec.updatedAt)} · {Object.keys(rec.document.pages).length} page(s)
                      </div>
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDuplicate(rec.id)}
                        title="Duplicate project"
                        aria-label={`Duplicate ${rec.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(rec.id)}
                        title="Delete project"
                        aria-label={`Delete ${rec.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-800 px-5 py-3 shrink-0">
        <div className="flex items-center gap-2">
          <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-800 px-3 text-xs font-medium text-neutral-200 hover:bg-neutral-700 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import .json</span>
          </button>
          <button
            type="button"
            onClick={() => downloadProjectJson(exportDocument())}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-800 px-3 text-xs font-medium text-neutral-200 hover:bg-neutral-700 cursor-pointer"
          >
            <FileJson className="h-3.5 w-3.5" />
            <span>Export Current .json</span>
          </button>
        </div>
        <form method="dialog">
          <button type="submit" className="h-8 rounded-lg bg-neutral-800 px-3.5 text-xs font-medium text-neutral-300 hover:bg-neutral-700 cursor-pointer">
            Close
          </button>
        </form>
      </div>
    </dialog>
  );
}
