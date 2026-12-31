import { useEffect, useRef } from 'react';
import Dexie, { type Table } from 'dexie';
import type { ProjectDocument } from '../types/builder';
import { createStarterProject } from '../data/starterTemplates';
import { useBuilderStore } from '../store/useBuilderStore';
import { useEditorUIStore } from '../store/useEditorUIStore';

export interface StoredProjectRecord {
  id: string;
  name: string;
  updatedAt: string;
  document: ProjectDocument;
}

class VisualOpenCanvasDB extends Dexie {
  projects!: Table<StoredProjectRecord, string>;

  constructor() {
    super('visual-open-canvas-db');
    this.version(1).stores({
      projects: 'id, name, updatedAt',
    });
  }
}

export const db = new VisualOpenCanvasDB();

const LAST_PROJECT_KEY = 'visual-open-canvas:last-project-id';

export async function listProjects(): Promise<StoredProjectRecord[]> {
  return db.projects.orderBy('updatedAt').reverse().toArray();
}

export async function getProject(id: string): Promise<ProjectDocument | null> {
  const record = await db.projects.get(id);
  return record?.document ?? null;
}

export async function saveProject(doc: ProjectDocument): Promise<void> {
  const now = new Date().toISOString();
  const normalized: ProjectDocument = { ...doc, updatedAt: now };
  await db.projects.put({
    id: normalized.id,
    name: normalized.name,
    updatedAt: now,
    document: normalized,
  });
  try {
    localStorage.setItem(LAST_PROJECT_KEY, normalized.id);
  } catch {
    // Ignore storage quota errors
  }
}

export async function deleteProject(id: string): Promise<void> {
  await db.projects.delete(id);
  try {
    if (localStorage.getItem(LAST_PROJECT_KEY) === id) {
      localStorage.removeItem(LAST_PROJECT_KEY);
    }
  } catch {
    // Ignore
  }
}

export async function duplicateSavedProject(
  id: string,
): Promise<ProjectDocument | null> {
  const existing = await getProject(id);
  if (!existing) return null;
  const now = new Date().toISOString();
  const copy: ProjectDocument = {
    ...(JSON.parse(JSON.stringify(existing)) as ProjectDocument),
    id: `proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: `${existing.name} Copy`,
    createdAt: now,
    updatedAt: now,
  };
  await saveProject(copy);
  return copy;
}

export async function loadInitialProject(): Promise<ProjectDocument> {
  try {
    const lastId = localStorage.getItem(LAST_PROJECT_KEY);
    if (lastId) {
      const found = await getProject(lastId);
      if (found) return found;
    }
  } catch {
    // Ignore
  }
  const all = await listProjects();
  if (all[0]?.document) {
    return all[0].document;
  }
  const starter = createStarterProject();
  starter.components = starter.components ?? {};
  await saveProject(starter);
  return starter;
}

export function validateImportedProject(
  raw: unknown,
): { ok: true; document: ProjectDocument } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'File does not contain a valid JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || typeof obj.name !== 'string') {
    return { ok: false, error: 'Missing required project "id" or "name" fields.' };
  }
  if (!obj.pages || typeof obj.pages !== 'object' || Object.keys(obj.pages).length === 0) {
    return { ok: false, error: 'Project must contain at least one page.' };
  }
  if (!obj.nodes || typeof obj.nodes !== 'object' || Object.keys(obj.nodes).length === 0) {
    return { ok: false, error: 'Project must contain a valid "nodes" dictionary.' };
  }
  if (!obj.tokens || typeof obj.tokens !== 'object') {
    return { ok: false, error: 'Project is missing its "tokens" definition.' };
  }
  const activePageId =
    typeof obj.activePageId === 'string' && obj.activePageId in (obj.pages as Record<string, unknown>)
      ? obj.activePageId
      : Object.keys(obj.pages as Record<string, unknown>)[0]!;

  const doc: ProjectDocument = {
    ...(obj as unknown as ProjectDocument),
    activePageId,
    components: (obj.components as ProjectDocument['components']) ?? {},
    updatedAt: new Date().toISOString(),
  };
  return { ok: true, document: doc };
}

/**
 * Loads the last opened project from IndexedDB on startup and debounced auto-saves
 * all document mutations (~600ms) while updating TopBar's `saveStatus` indicator.
 */
export function useProjectPersistence(): void {
  const hydratedRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    loadInitialProject()
      .then((doc) => {
        if (!active) return;
        hydratedRef.current = true;
        useBuilderStore.getState().loadDocument(doc);
        useBuilderStore.temporal.getState().clear();
        useEditorUIStore.getState().setSaveStatus('saved');
      })
      .catch(() => {
        hydratedRef.current = true;
      });

    const unsubscribe = useBuilderStore.subscribe((state, prevState) => {
      if (!hydratedRef.current) return;
      if (
        state.nodes === prevState.nodes &&
        state.pages === prevState.pages &&
        state.tokens === prevState.tokens &&
        state.components === prevState.components &&
        state.projectName === prevState.projectName &&
        state.activePageId === prevState.activePageId
      ) {
        return;
      }

      useEditorUIStore.getState().setSaveStatus('saving');
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        const snapshot = useBuilderStore.getState().exportDocument();
        saveProject(snapshot)
          .then(() => {
            useEditorUIStore.getState().setSaveStatus('saved');
          })
          .catch(() => {
            useEditorUIStore.getState().setSaveStatus('unsaved');
          });
      }, 600);
    });

    return () => {
      active = false;
      unsubscribe();
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);
}
