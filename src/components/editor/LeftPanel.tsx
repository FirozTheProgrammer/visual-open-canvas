import { FileText, Layers, Palette, PlusSquare } from 'lucide-react';
import {
  useEditorUIStore,
  type LeftPanelTab,
} from '../../store/useEditorUIStore';
import { InsertPanel } from './InsertPanel';
import { LayersTree } from './LayersTree';
import { PagesPanel } from './PagesPanel';
import { TokensPanel } from './TokensPanel';

const TABS: readonly {
  id: LeftPanelTab;
  label: string;
  Icon: typeof Layers;
}[] = [
  { id: 'pages', label: 'Pages', Icon: FileText },
  { id: 'layers', label: 'Layers', Icon: Layers },
  { id: 'insert', label: 'Insert', Icon: PlusSquare },
  { id: 'tokens', label: 'Tokens', Icon: Palette },
] as const;

export function LeftPanel() {
  const activeTab = useEditorUIStore((s) => s.activeLeftTab);
  const setActiveTab = useEditorUIStore((s) => s.setActiveLeftTab);

  return (
    <aside
      aria-label="Project sidebar"
      className="w-[260px] shrink-0 border-r border-neutral-800/90 bg-neutral-950 flex flex-col h-full z-20"
    >
      {/* Segmented Tab Switcher */}
      <div className="p-2 border-b border-neutral-800/90">
        <div
          role="tablist"
          aria-label="Left panel sections"
          className="grid grid-cols-4 gap-0.5 rounded-lg bg-neutral-900 p-0.5 ring-1 ring-neutral-800/90"
        >
          {TABS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={isActive}
                title={label}
                onClick={() => setActiveTab(id)}
                className={`inline-flex h-7 items-center justify-center gap-1 rounded-md px-1 text-[10px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-neutral-800 text-neutral-100 shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Tab Body */}
      <div className="editor-scroll flex-1 overflow-y-auto overflow-x-hidden">
        {activeTab === 'pages' && <PagesPanel />}
        {activeTab === 'layers' && <LayersTree />}
        {activeTab === 'insert' && <InsertPanel />}
        {activeTab === 'tokens' && <TokensPanel />}
      </div>
    </aside>
  );
}
