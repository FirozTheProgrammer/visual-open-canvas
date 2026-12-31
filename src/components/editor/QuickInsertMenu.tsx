import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  PRIMITIVE_PRESETS,
  SECTION_BLOCKS,
  buildPrimitiveNodeInput,
  createSectionBlockSubtree,
  type PrimitivePresetId,
  type SectionBlockId,
} from '../../data/starterTemplates';
import {
  resolveInsertTargetId,
  useBuilderStore,
} from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';

export function QuickInsertMenu() {
  const addNode = useBuilderStore((s) => s.addNode);
  const insertSubtree = useBuilderStore((s) => s.insertSubtree);

  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handlePrimitive = (presetId: PrimitivePresetId) => {
    const state = useBuilderStore.getState();
    const targetId = resolveInsertTargetId(
      state.nodes,
      state.pages,
      state.activePageId,
      useEditorUIStore.getState().selectedNodeId,
    );
    if (!targetId) return;
    addNode(buildPrimitiveNodeInput(presetId, targetId));
    setIsOpen(false);
  };

  const handleBlock = (blockId: SectionBlockId) => {
    const state = useBuilderStore.getState();
    const targetId = resolveInsertTargetId(
      state.nodes,
      state.pages,
      state.activePageId,
      useEditorUIStore.getState().selectedNodeId,
    );
    if (!targetId) return;
    const pageRootId = state.pages[state.activePageId]?.rootId;
    const subtree = createSectionBlockSubtree(blockId, targetId);
    const insertIndex =
      blockId === 'navbar' && targetId === pageRootId ? 0 : undefined;
    insertSubtree(targetId, subtree.rootId, subtree.nodes, insertIndex);
    setIsOpen(false);
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        title="Quick Insert"
        className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors cursor-pointer ${
          isOpen
            ? 'bg-indigo-600 text-white'
            : 'bg-neutral-900 text-neutral-200 ring-1 ring-neutral-800 hover:bg-neutral-800'
        }`}
      >
        <Plus className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Insert</span>
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 w-64 rounded-xl border border-neutral-800 bg-neutral-900 p-2 shadow-2xl z-50">
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
            Primitives
          </div>
          <div className="grid grid-cols-2 gap-1">
            {PRIMITIVE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePrimitive(preset.id)}
                className="flex flex-col items-start rounded-lg px-2.5 py-1.5 text-left hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <span className="text-xs font-medium text-neutral-100">
                  {preset.label}
                </span>
                <span className="text-[10px] text-neutral-500">
                  {preset.hint}
                </span>
              </button>
            ))}
          </div>

          <div className="my-1.5 h-px bg-neutral-800" />

          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
            Section Blocks
          </div>
          <div className="space-y-0.5">
            {SECTION_BLOCKS.map((block) => (
              <button
                key={block.id}
                type="button"
                onClick={() => handleBlock(block.id)}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <span className="text-xs font-medium text-neutral-100">
                  {block.label}
                </span>
                <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] text-neutral-400">
                  {block.badge}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
