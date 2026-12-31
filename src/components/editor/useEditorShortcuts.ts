import { useEffect } from 'react';
import { useBuilderStore } from '../../store/useBuilderStore';
import { useEditorUIStore } from '../../store/useEditorUIStore';

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  ) {
    return true;
  }
  return Boolean(target.closest('dialog[open]'));
}

export function useEditorShortcuts(): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const uiState = useEditorUIStore.getState();
      if (uiState.editingNodeId !== null || uiState.canvasDrag !== null) {
        return;
      }
      if (isTypingTarget(event.target)) {
        return;
      }

      const isMod = event.metaKey || event.ctrlKey;
      const keyLower = event.key.toLowerCase();

      // Cmd/Ctrl + Z (Undo) & Cmd/Ctrl + Shift + Z / Ctrl + Y (Redo)
      if (isMod && keyLower === 'z') {
        event.preventDefault();
        const temporal = useBuilderStore.temporal.getState();
        if (event.shiftKey) {
          if (temporal.futureStates.length > 0) {
            temporal.redo();
          }
        } else if (temporal.pastStates.length > 0) {
          temporal.undo();
        }
        return;
      }

      if (event.ctrlKey && !event.metaKey && keyLower === 'y') {
        event.preventDefault();
        const temporal = useBuilderStore.temporal.getState();
        if (temporal.futureStates.length > 0) {
          temporal.redo();
        }
        return;
      }

      // Cmd/Ctrl + D (Duplicate selected non-root node)
      if (isMod && keyLower === 'd') {
        event.preventDefault();
        const { selectedNodeId, isPreviewMode } = useEditorUIStore.getState();
        if (isPreviewMode || !selectedNodeId) return;

        const builder = useBuilderStore.getState();
        const target = builder.nodes[selectedNodeId];
        if (target && target.parentId !== null) {
          builder.duplicateNode(selectedNodeId);
        }
        return;
      }

      // Backspace / Delete (Delete selected non-root, unlocked node)
      if (
        !isMod &&
        (event.key === 'Backspace' || event.key === 'Delete')
      ) {
        const { selectedNodeId, isPreviewMode } = useEditorUIStore.getState();
        if (isPreviewMode || !selectedNodeId) return;

        const builder = useBuilderStore.getState();
        const target = builder.nodes[selectedNodeId];
        if (target && target.parentId !== null && !target.locked) {
          event.preventDefault();
          builder.deleteNode(selectedNodeId);
        }
        return;
      }

      // Escape (Exit preview mode or clear selection)
      if (event.key === 'Escape') {
        const ui = useEditorUIStore.getState();
        if (ui.isPreviewMode) {
          event.preventDefault();
          ui.setPreviewMode(false);
          return;
        }
        if (ui.selectedNodeId !== null) {
          event.preventDefault();
          ui.selectNode(null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
}
