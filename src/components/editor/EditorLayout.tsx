import { useProjectPersistence } from '../../storage/db';
import { useEditorUIStore } from '../../store/useEditorUIStore';
import { useGoogleFontsSync } from '../../utils/googleFonts';
import { InfiniteCanvas } from '../canvas/InfiniteCanvas';
import { ExportModal } from './ExportModal';
import { LeftPanel } from './LeftPanel';
import { PreviewOverlay } from './PreviewOverlay';
import { ProjectsModal } from './ProjectsModal';
import { RightPanel } from './RightPanel';
import { TopBar } from './TopBar';
import { useEditorShortcuts } from './useEditorShortcuts';

export function EditorLayout() {
  useEditorShortcuts();
  useGoogleFontsSync();
  useProjectPersistence();
  const isPreviewMode = useEditorUIStore((s) => s.isPreviewMode);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-neutral-950 text-neutral-100">
      {isPreviewMode ? (
        <PreviewOverlay />
      ) : (
        <>
          <TopBar />
          <div className="flex flex-1 min-h-0 overflow-hidden">
            <LeftPanel />
            <main className="flex flex-1 min-w-0 min-h-0 overflow-hidden">
              <InfiniteCanvas />
            </main>
            <RightPanel />
          </div>
        </>
      )}
      <ExportModal />
      <ProjectsModal />
    </div>
  );
}
