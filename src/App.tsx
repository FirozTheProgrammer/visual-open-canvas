import { Layers } from 'lucide-react';
import { useBuilderStore } from './store/useBuilderStore';
import { useEditorUIStore } from './store/useEditorUIStore';

export default function App() {
  const projectName = useBuilderStore((s) => s.projectName);
  const activePageId = useBuilderStore((s) => s.activePageId);
  const nodeCount = useBuilderStore((s) => Object.keys(s.nodes).length);
  const activeBreakpoint = useEditorUIStore((s) => s.activeBreakpoint);

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 flex items-center justify-center p-8">
      <div className="max-w-md w-full rounded-xl border border-neutral-800 bg-neutral-900/70 p-6 space-y-3">
        <div className="flex items-center gap-2.5 text-neutral-100">
          <Layers className="w-5 h-5 text-indigo-400" />
          <h1 className="text-base font-semibold tracking-tight">{projectName}</h1>
        </div>
        <p className="text-sm text-neutral-400">
          Phase 1 Foundation &amp; Data Engine initialized. Editor UI will be built in subsequent phases.
        </p>
        <dl className="grid grid-cols-3 gap-2 pt-2 text-xs">
          <div className="rounded-lg bg-neutral-950 border border-neutral-800 p-2.5">
            <dt className="text-neutral-500">Page</dt>
            <dd className="font-mono text-neutral-200 mt-0.5 truncate">{activePageId}</dd>
          </div>
          <div className="rounded-lg bg-neutral-950 border border-neutral-800 p-2.5">
            <dt className="text-neutral-500">Nodes</dt>
            <dd className="font-mono text-neutral-200 mt-0.5">{nodeCount}</dd>
          </div>
          <div className="rounded-lg bg-neutral-950 border border-neutral-800 p-2.5">
            <dt className="text-neutral-500">Breakpoint</dt>
            <dd className="font-mono text-neutral-200 mt-0.5">{activeBreakpoint}</dd>
          </div>
        </dl>
      </div>
    </main>
  );
}
