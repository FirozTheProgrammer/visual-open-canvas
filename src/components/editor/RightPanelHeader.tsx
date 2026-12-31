import { useEffect, useState } from 'react';
import {
  Component,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Monitor,
  Smartphone,
  Tablet,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { Breakpoint, BuilderNode } from '../../types/builder';
import { useBuilderStore } from '../../store/useBuilderStore';

const BP_LABELS: Record<
  Breakpoint,
  { label: string; Icon: typeof Monitor }
> = {
  desktop: { label: 'Desktop', Icon: Monitor },
  tablet: { label: 'Tablet', Icon: Tablet },
  mobile: { label: 'Mobile', Icon: Smartphone },
};

const COMPONENTIZABLE_TYPES = new Set(['frame', 'stack', 'button']);

export interface RightPanelHeaderProps {
  node: BuilderNode;
  activeBreakpoint: Breakpoint;
  breakpointWidth: number;
}

export function RightPanelHeader({
  node,
  activeBreakpoint,
  breakpointWidth,
}: RightPanelHeaderProps) {
  const renameNode = useBuilderStore((s) => s.renameNode);
  const duplicateNode = useBuilderStore((s) => s.duplicateNode);
  const deleteNode = useBuilderStore((s) => s.deleteNode);
  const toggleLock = useBuilderStore((s) => s.toggleLock);
  const toggleVisibility = useBuilderStore((s) => s.toggleVisibility);
  const createComponentFromNode = useBuilderStore(
    (s) => s.createComponentFromNode,
  );

  const [nameInput, setNameInput] = useState(node.name);
  const [isCreatingComp, setIsCreatingComp] = useState(false);
  const [compName, setCompName] = useState(node.name);

  useEffect(() => {
    setNameInput(node.name);
    setCompName(node.name);
    setIsCreatingComp(false);
  }, [node.id, node.name]);

  const isRoot = node.parentId === null;
  const isInstance = node.type === 'componentInstance';
  const canCreateComponent =
    !isRoot && !node.locked && COMPONENTIZABLE_TYPES.has(node.type);

  const bpInfo = BP_LABELS[activeBreakpoint];
  const BpIcon = bpInfo.Icon;

  const commitRename = () => {
    const trimmed = nameInput.trim();
    if (trimmed && trimmed !== node.name) {
      renameNode(node.id, trimmed);
    } else {
      setNameInput(node.name);
    }
  };

  const commitCreateComponent = () => {
    const trimmed = compName.trim() || node.name;
    createComponentFromNode(node.id, trimmed);
    setIsCreatingComp(false);
  };

  return (
    <div className="border-b border-neutral-800/90 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
            isInstance
              ? 'bg-purple-500/20 text-purple-300 ring-1 ring-purple-500/30'
              : 'bg-neutral-800/90 text-neutral-300'
          }`}
        >
          {isInstance && <Component className="h-2.5 w-2.5" />}
          {isInstance ? 'component' : node.type}
        </span>

        <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300 ring-1 ring-indigo-500/30">
          <BpIcon className="h-3 w-3" />
          <span>
            {bpInfo.label} · {breakpointWidth}
          </span>
        </span>
      </div>

      <input
        id="inspector-node-name"
        aria-label="Layer name"
        type="text"
        value={nameInput}
        onChange={(e) => setNameInput(e.target.value)}
        onBlur={commitRename}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') {
            setNameInput(node.name);
            e.currentTarget.blur();
          }
        }}
        className="h-7 w-full rounded-md border border-neutral-800 bg-neutral-900 px-2 text-xs font-medium text-neutral-100 outline-none focus:border-indigo-500 transition-colors"
      />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => toggleVisibility(node.id)}
            title={node.hidden ? 'Show node' : 'Hide node'}
            className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[10px] font-medium transition-colors cursor-pointer ${
              node.hidden
                ? 'bg-amber-500/15 text-amber-300'
                : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
            }`}
          >
            {node.hidden ? (
              <EyeOff className="h-3 w-3" />
            ) : (
              <Eye className="h-3 w-3" />
            )}
            <span>{node.hidden ? 'Hidden' : 'Visible'}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleLock(node.id)}
            title={node.locked ? 'Unlock node' : 'Lock node'}
            className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[10px] font-medium transition-colors cursor-pointer ${
              node.locked
                ? 'bg-amber-500/15 text-amber-300'
                : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
            }`}
          >
            {node.locked ? (
              <Lock className="h-3 w-3" />
            ) : (
              <Unlock className="h-3 w-3" />
            )}
            <span>{node.locked ? 'Locked' : 'Unlocked'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={isRoot}
            onClick={() => duplicateNode(node.id)}
            title="Duplicate (⌘D)"
            aria-label="Duplicate node"
            className="flex h-6 w-6 items-center justify-center rounded-md bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Copy className="h-3 w-3" />
          </button>
          <button
            type="button"
            disabled={isRoot || node.locked}
            onClick={() => deleteNode(node.id)}
            title="Delete (⌫)"
            aria-label="Delete node"
            className="flex h-6 w-6 items-center justify-center rounded-md bg-neutral-900 text-red-400 hover:bg-red-500/15 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {canCreateComponent &&
        (isCreatingComp ? (
          <div className="flex items-center gap-1.5 pt-0.5">
            <input
              type="text"
              value={compName}
              onChange={(e) => setCompName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitCreateComponent();
                if (e.key === 'Escape') setIsCreatingComp(false);
              }}
              placeholder="Component name"
              autoFocus
              aria-label="Component name"
              className="h-6 min-w-0 flex-1 rounded-md border border-purple-500/50 bg-neutral-900 px-2 text-[11px] text-neutral-100 outline-none focus:border-purple-400"
            />
            <button
              type="button"
              onClick={commitCreateComponent}
              className="h-6 rounded-md bg-purple-600 px-2 text-[10px] font-semibold text-white hover:bg-purple-500 cursor-pointer"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setIsCreatingComp(false)}
              className="h-6 rounded-md bg-neutral-800 px-1.5 text-[10px] text-neutral-300 hover:bg-neutral-700 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setCompName(node.name);
              setIsCreatingComp(true);
            }}
            className="flex h-6 w-full items-center justify-center gap-1.5 rounded-md border border-purple-500/30 bg-purple-500/10 text-[10px] font-medium text-purple-200 hover:bg-purple-500/20 transition-colors cursor-pointer"
          >
            <Component className="h-3 w-3 text-purple-400" />
            <span>Create Component</span>
          </button>
        ))}
    </div>
  );
}
