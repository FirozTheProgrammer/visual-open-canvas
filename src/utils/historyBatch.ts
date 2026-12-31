import {
  useBuilderStore,
  type TemporalDocumentSnapshot,
} from '../store/useBuilderStore';

export interface HistoryBatch {
  commit: () => void;
  cancel: () => void;
}

function captureSnapshot(): TemporalDocumentSnapshot {
  const s = useBuilderStore.getState();
  return {
    projectName: s.projectName,
    activePageId: s.activePageId,
    breakpoints: s.breakpoints,
    tokens: s.tokens,
    pages: s.pages,
    nodes: s.nodes,
    components: s.components,
  };
}

function snapshotsEqual(
  a: TemporalDocumentSnapshot,
  b: TemporalDocumentSnapshot,
): boolean {
  return (
    a.nodes === b.nodes &&
    a.components === b.components &&
    a.pages === b.pages &&
    a.activePageId === b.activePageId &&
    a.tokens === b.tokens &&
    a.breakpoints === b.breakpoints &&
    a.projectName === b.projectName
  );
}

/**
 * Groups rapid pointer-driven mutations (scrubbing, sliders, color drags)
 * into a single Zundo Undo/Redo snapshot on `commit()`, or reverts cleanly on `cancel()`.
 */
export function beginHistoryBatch(): HistoryBatch {
  const temporal = useBuilderStore.temporal.getState();
  const wasTracking = temporal.isTracking;
  const initialSnapshot = captureSnapshot();
  let finished = false;

  if (wasTracking) {
    temporal.pause();
  }

  return {
    commit: () => {
      if (finished) return;
      finished = true;

      const latestTemporal = useBuilderStore.temporal.getState();
      if (!wasTracking) return;

      const finalSnapshot = captureSnapshot();
      if (snapshotsEqual(initialSnapshot, finalSnapshot)) {
        latestTemporal.resume();
        return;
      }

      // Restore pre-drag state while paused, then resume and commit final state once
      useBuilderStore.setState(initialSnapshot);
      latestTemporal.resume();
      useBuilderStore.setState(finalSnapshot);
    },

    cancel: () => {
      if (finished) return;
      finished = true;

      const latestTemporal = useBuilderStore.temporal.getState();
      const currentSnapshot = captureSnapshot();
      if (!snapshotsEqual(initialSnapshot, currentSnapshot)) {
        useBuilderStore.setState(initialSnapshot);
      }
      if (wasTracking) {
        latestTemporal.resume();
      }
    },
  };
}
