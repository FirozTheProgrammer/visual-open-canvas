import { useState } from 'react';
import { Copy, FileText, Globe, Plus, Trash2 } from 'lucide-react';
import { useBuilderStore } from '../../store/useBuilderStore';
import {
  INSPECTOR_INPUT_CLASS,
  INSPECTOR_LABEL_CLASS,
} from '../inspector/inspectorHelpers';

export function PagesPanel() {
  const pages = useBuilderStore((s) => s.pages);
  const activePageId = useBuilderStore((s) => s.activePageId);
  const addPage = useBuilderStore((s) => s.addPage);
  const duplicatePage = useBuilderStore((s) => s.duplicatePage);
  const deletePage = useBuilderStore((s) => s.deletePage);
  const switchPage = useBuilderStore((s) => s.switchPage);
  const updatePageMeta = useBuilderStore((s) => s.updatePageMeta);

  const [isAdding, setIsAdding] = useState(false);
  const [newPageName, setNewPageName] = useState('');

  const pageList = Object.values(pages);
  const activePage = pages[activePageId];
  const canDelete = pageList.length > 1;

  const handleCreate = () => {
    const trimmed = newPageName.trim();
    if (!trimmed) return;
    addPage(trimmed);
    setNewPageName('');
    setIsAdding(false);
  };

  return (
    <div className="p-3 space-y-5">
      {/* Page List */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            Pages ({pageList.length})
          </h3>
          <button
            type="button"
            onClick={() => setIsAdding((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/15 transition-colors cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>New</span>
          </button>
        </div>

        {isAdding && (
          <div className="flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-neutral-900 p-2">
            <input
              type="text"
              placeholder="e.g. Pricing"
              value={newPageName}
              onChange={(e) => setNewPageName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreate();
                if (e.key === 'Escape') setIsAdding(false);
              }}
              autoFocus
              aria-label="New page name"
              className="h-7 min-w-0 flex-1 rounded-md border border-neutral-800 bg-neutral-950 px-2 text-xs text-neutral-100 outline-none focus:border-indigo-500"
            />
            <button
              type="button"
              onClick={handleCreate}
              className="h-7 rounded-md bg-indigo-600 px-2.5 text-[11px] font-semibold text-white hover:bg-indigo-500 cursor-pointer"
            >
              Add
            </button>
          </div>
        )}

        <div className="space-y-1">
          {pageList.map((page) => {
            const isActive = page.id === activePageId;
            return (
              <div
                key={page.id}
                className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 transition-colors ${
                  isActive
                    ? 'bg-indigo-500/20 text-indigo-100 ring-1 ring-indigo-500/35'
                    : 'text-neutral-300 hover:bg-neutral-900'
                }`}
              >
                <button
                  type="button"
                  onClick={() => switchPage(page.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                >
                  <FileText
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isActive ? 'text-indigo-300' : 'text-neutral-500'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium">
                      {page.name}
                    </div>
                    <div className="truncate font-mono text-[10px] text-neutral-500">
                      {page.slug}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => duplicatePage(page.id)}
                  title="Duplicate page"
                  aria-label={`Duplicate ${page.name}`}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-neutral-500 opacity-0 group-hover:opacity-100 hover:bg-neutral-800 hover:text-neutral-100 transition-all cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                </button>

                <button
                  type="button"
                  disabled={!canDelete}
                  onClick={() => deletePage(page.id)}
                  title={canDelete ? 'Delete page' : 'Cannot delete last page'}
                  aria-label={`Delete ${page.name}`}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-neutral-500 opacity-0 group-hover:opacity-100 hover:bg-red-500/15 hover:text-red-400 disabled:opacity-20 disabled:pointer-events-none transition-all cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Page & SEO Settings */}
      {activePage && (
        <section className="space-y-2.5 border-t border-neutral-800/80 pt-4">
          <div className="flex items-center gap-1.5 px-0.5">
            <Globe className="h-3.5 w-3.5 text-indigo-400" />
            <h3 className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Page &amp; SEO Settings
            </h3>
          </div>

          <div className="space-y-2">
            <div className="space-y-1">
              <label className={INSPECTOR_LABEL_CLASS} htmlFor="page-name">
                Page Name
              </label>
              <input
                id="page-name"
                type="text"
                value={activePage.name}
                onChange={(e) =>
                  updatePageMeta(activePage.id, { name: e.target.value })
                }
                className={INSPECTOR_INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label className={INSPECTOR_LABEL_CLASS} htmlFor="page-slug">
                URL Slug
              </label>
              <input
                id="page-slug"
                type="text"
                value={activePage.slug}
                onChange={(e) =>
                  updatePageMeta(activePage.id, { slug: e.target.value })
                }
                className={`${INSPECTOR_INPUT_CLASS} font-mono`}
              />
            </div>

            <div className="space-y-1">
              <label className={INSPECTOR_LABEL_CLASS} htmlFor="seo-title">
                SEO Title
              </label>
              <input
                id="seo-title"
                type="text"
                value={activePage.meta.title}
                onChange={(e) =>
                  updatePageMeta(activePage.id, { title: e.target.value })
                }
                className={INSPECTOR_INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label className={INSPECTOR_LABEL_CLASS} htmlFor="seo-desc">
                Meta Description
              </label>
              <textarea
                id="seo-desc"
                rows={3}
                value={activePage.meta.description ?? ''}
                placeholder="Brief summary for search results and social previews…"
                onChange={(e) =>
                  updatePageMeta(activePage.id, { description: e.target.value })
                }
                className="editor-scroll w-full rounded-md border border-neutral-800/90 bg-neutral-900 px-2 py-1.5 text-[11px] leading-relaxed text-neutral-100 outline-none focus:border-indigo-500 resize-y"
              />
            </div>

            <div className="space-y-1">
              <label className={INSPECTOR_LABEL_CLASS} htmlFor="seo-og">
                OG Image URL
              </label>
              <input
                id="seo-og"
                type="text"
                placeholder="https://example.com/og-image.png"
                value={activePage.meta.ogImage ?? ''}
                onChange={(e) =>
                  updatePageMeta(activePage.id, { ogImage: e.target.value })
                }
                className={INSPECTOR_INPUT_CLASS}
              />
              {activePage.meta.ogImage && (
                <img
                  src={activePage.meta.ogImage}
                  alt="Open Graph preview"
                  className="mt-1 h-24 w-full rounded-md border border-neutral-800 object-cover bg-neutral-900"
                />
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
