import {
  Box,
  Columns2,
  Image as ImageIcon,
  LayoutGrid,
  LayoutTemplate,
  Link2,
  MousePointerClick,
  Plus,
  Rows2,
  Type,
  type LucideIcon,
} from 'lucide-react';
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

const PRIMITIVE_ICONS: Record<PrimitivePresetId, LucideIcon> = {
  frame: Box,
  hstack: Columns2,
  vstack: Rows2,
  grid: LayoutGrid,
  text: Type,
  image: ImageIcon,
  button: MousePointerClick,
  link: Link2,
};

export function InsertPanel() {
  const nodes = useBuilderStore((s) => s.nodes);
  const pages = useBuilderStore((s) => s.pages);
  const activePageId = useBuilderStore((s) => s.activePageId);
  const addNode = useBuilderStore((s) => s.addNode);
  const insertSubtree = useBuilderStore((s) => s.insertSubtree);

  const selectedNodeId = useEditorUIStore((s) => s.selectedNodeId);

  const targetContainerId = resolveInsertTargetId(
    nodes,
    pages,
    activePageId,
    selectedNodeId,
  );
  const targetContainer = targetContainerId
    ? nodes[targetContainerId]
    : undefined;

  const handleInsertPrimitive = (presetId: PrimitivePresetId) => {
    if (!targetContainerId) return;
    addNode(buildPrimitiveNodeInput(presetId, targetContainerId));
  };

  const handleInsertSectionBlock = (blockId: SectionBlockId) => {
    if (!targetContainerId) return;
    const pageRootId = pages[activePageId]?.rootId;
    const subtree = createSectionBlockSubtree(blockId, targetContainerId);
    const insertIndex =
      blockId === 'navbar' && targetContainerId === pageRootId ? 0 : undefined;
    insertSubtree(
      targetContainerId,
      subtree.rootId,
      subtree.nodes,
      insertIndex,
    );
  };

  return (
    <div className="p-3 space-y-5">
      {/* Target Container Pill */}
      <div className="rounded-lg border border-neutral-800 bg-neutral-900/70 px-2.5 py-2 text-[11px] text-neutral-400">
        <span>Inserting into: </span>
        <span className="font-semibold text-indigo-300">
          {targetContainer ? targetContainer.name : 'None (locked)'}
        </span>
      </div>

      {/* Primitives Grid */}
      <section className="space-y-2">
        <h3 className="px-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
          Layout &amp; Elements
        </h3>
        <div className="grid grid-cols-2 gap-1.5">
          {PRIMITIVE_PRESETS.map((preset) => {
            const Icon = PRIMITIVE_ICONS[preset.id];
            return (
              <button
                key={preset.id}
                type="button"
                disabled={!targetContainerId}
                onClick={() => handleInsertPrimitive(preset.id)}
                className="group flex flex-col items-start gap-1.5 rounded-xl border border-neutral-800/90 bg-neutral-900/50 p-2.5 text-left hover:border-indigo-500/50 hover:bg-neutral-900 disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer"
              >
                <div className="flex w-full items-center justify-between">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-800/90 text-neutral-300 group-hover:bg-indigo-500/15 group-hover:text-indigo-300 transition-colors">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <Plus className="h-3 w-3 text-neutral-600 group-hover:text-indigo-400 transition-colors" />
                </div>
                <div>
                  <div className="text-xs font-medium text-neutral-100">
                    {preset.label}
                  </div>
                  <div className="text-[10px] text-neutral-500">
                    {preset.hint}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pre-built Section Blocks */}
      <section className="space-y-2">
        <h3 className="px-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
          Pre-Built Section Blocks
        </h3>
        <div className="space-y-2">
          {SECTION_BLOCKS.map((block) => (
            <button
              key={block.id}
              type="button"
              disabled={!targetContainerId}
              onClick={() => handleInsertSectionBlock(block.id)}
              className="group flex w-full flex-col gap-1.5 rounded-xl border border-neutral-800/90 bg-neutral-900/50 p-3 text-left hover:border-indigo-500/50 hover:bg-neutral-900 disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <LayoutTemplate className="h-3.5 w-3.5 text-indigo-400" />
                  <span className="text-xs font-semibold text-neutral-100">
                    {block.label}
                  </span>
                </div>
                <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] font-medium text-neutral-400 group-hover:bg-indigo-500/20 group-hover:text-indigo-300 transition-colors">
                  {block.badge}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-neutral-400">
                {block.description}
              </p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
