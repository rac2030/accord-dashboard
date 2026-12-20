import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen, UnlistenFn } from '@tauri-apps/api/event';

const STORAGE_MD_KEY = 'accord_dashboard_markdown_v1';
const STORAGE_FILENAME_KEY = 'accord_dashboard_filename_v1';
const STORAGE_RECENTS_KEY = 'accord_recent_files_v1';
const STORAGE_LAST_RECENT_KEY = 'accord_last_opened_id_v1';
const MAX_RECENT_FILES = 10;

export interface RecentFileItem {
  id: string;
  name: string;
  path?: string;
  openedAt: string;
  content?: string;
}

export interface TauriRecentFileEntry {
  path: string;
  name: string;
  openedAt: string;
}

export interface TauriRecentFilesState {
  lastOpenedPath: string | null;
  recents: TauriRecentFileEntry[];
}

export interface TauriOpenedMarkdownFile {
  path: string;
  name: string;
  content: string;
  state: TauriRecentFilesState;
}

// Minimal typing for the browser File System Access API
export interface FileSystemFileHandleLike {
  name: string;
  getFile: () => Promise<File>;
  createWritable: () => Promise<{
    write: (data: string) => Promise<void>;
    close: () => Promise<void>;
  }>;
}

interface WindowWithFS extends Window {
  showOpenFilePicker?: (options?: {
    multiple?: boolean;
    types?: Array<{
      description?: string;
      accept: Record<string, string[]>;
    }>;
  }) => Promise<FileSystemFileHandleLike[]>;
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: Array<{
      description?: string;
      accept: Record<string, string[]>;
    }>;
  }) => Promise<FileSystemFileHandleLike>;
}

export function isDesktopTauri(): boolean {
  try {
    return isTauri();
  } catch {
    return false;
  }
}

export function mapTauriRecents(recents: TauriRecentFileEntry[]): RecentFileItem[] {
  return recents.map((entry) => ({
    id: entry.path,
    name: entry.name,
    path: entry.path,
    openedAt: entry.openedAt,
  }));
}

// ---------------------------------------------------------------------------
// Tauri Desktop IPC Backend (persisted recents + last opened file on disk)
// ---------------------------------------------------------------------------

export async function tauriGetRecentState(): Promise<TauriRecentFilesState> {
  return invoke<TauriRecentFilesState>('get_recent_state');
}

export async function tauriReadMarkdownFile(path: string): Promise<TauriOpenedMarkdownFile> {
  return invoke<TauriOpenedMarkdownFile>('read_markdown_file', {
    path,
    openedAt: new Date().toISOString(),
  });
}

export async function tauriWriteMarkdownFile(
  path: string,
  content: string
): Promise<TauriRecentFilesState> {
  return invoke<TauriRecentFilesState>('write_markdown_file', {
    path,
    content,
    openedAt: new Date().toISOString(),
  });
}

export async function tauriPickOpenMarkdownFile(): Promise<TauriOpenedMarkdownFile | null> {
  return invoke<TauriOpenedMarkdownFile | null>('pick_open_markdown_file', {
    openedAt: new Date().toISOString(),
  });
}

export async function tauriPickSaveMarkdownFile(
  suggestedName: string,
  content: string
): Promise<TauriOpenedMarkdownFile | null> {
  return invoke<TauriOpenedMarkdownFile | null>('pick_save_markdown_file', {
    suggestedName,
    content,
    openedAt: new Date().toISOString(),
  });
}

export async function tauriRemoveRecentFile(path: string): Promise<TauriRecentFilesState> {
  return invoke<TauriRecentFilesState>('remove_recent_file', { path });
}

export async function tauriClearRecentFiles(): Promise<TauriRecentFilesState> {
  return invoke<TauriRecentFilesState>('clear_recent_files');
}

export async function subscribeToTauriMenuEvents(handlers: {
  onNewBoard: () => void;
  onOpen: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onOpenRecent: (path: string) => void;
  onRecentsUpdated: (state: TauriRecentFilesState) => void;
}): Promise<() => void> {
  if (!isDesktopTauri()) {
    return () => {};
  }

  const unlisteners: UnlistenFn[] = await Promise.all([
    listen('menu-file-new-board', () => handlers.onNewBoard()),
    listen('menu-file-open', () => handlers.onOpen()),
    listen('menu-file-save', () => handlers.onSave()),
    listen('menu-file-save-as', () => handlers.onSaveAs()),
    listen<string>('menu-open-recent', (event) => {
      if (event.payload) handlers.onOpenRecent(event.payload);
    }),
    listen<TauriRecentFilesState>('menu-recents-updated', (event) => {
      if (event.payload) handlers.onRecentsUpdated(event.payload);
    }),
  ]);

  return () => {
    for (const unlisten of unlisteners) {
      unlisten();
    }
  };
}

// ---------------------------------------------------------------------------
// Browser Fallback & Local Recents Persistence
// ---------------------------------------------------------------------------

export function loadCachedMarkdown(): { markdown: string; fileName: string } | null {
  try {
    const markdown = localStorage.getItem(STORAGE_MD_KEY);
    if (!markdown) return null;
    const fileName = localStorage.getItem(STORAGE_FILENAME_KEY) || 'relationship-dashboard.md';
    return { markdown, fileName };
  } catch {
    return null;
  }
}

export function cacheMarkdownLocally(markdown: string, fileName: string): void {
  try {
    localStorage.setItem(STORAGE_MD_KEY, markdown);
    localStorage.setItem(STORAGE_FILENAME_KEY, fileName);
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function loadBrowserRecents(): {
  lastOpenedId: string | null;
  recents: RecentFileItem[];
} {
  try {
    const raw = localStorage.getItem(STORAGE_RECENTS_KEY);
    const lastOpenedId = localStorage.getItem(STORAGE_LAST_RECENT_KEY);
    if (!raw) return { lastOpenedId, recents: [] };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { lastOpenedId, recents: [] };
    return {
      lastOpenedId,
      recents: parsed.filter(
        (item): item is RecentFileItem =>
          Boolean(item && typeof item.id === 'string' && typeof item.name === 'string')
      ),
    };
  } catch {
    return { lastOpenedId: null, recents: [] };
  }
}

function persistBrowserRecents(recents: RecentFileItem[], lastOpenedId: string | null): void {
  try {
    localStorage.setItem(STORAGE_RECENTS_KEY, JSON.stringify(recents));
    if (lastOpenedId) {
      localStorage.setItem(STORAGE_LAST_RECENT_KEY, lastOpenedId);
    } else {
      localStorage.removeItem(STORAGE_LAST_RECENT_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function recordBrowserRecent(name: string, content: string): RecentFileItem[] {
  const { recents } = loadBrowserRecents();
  const id = name.trim() || 'relationship-dashboard.md';
  const nextEntry: RecentFileItem = {
    id,
    name: id,
    openedAt: new Date().toISOString(),
    content,
  };
  const next = [nextEntry, ...recents.filter((r) => r.id !== id)].slice(0, MAX_RECENT_FILES);
  persistBrowserRecents(next, id);
  return next;
}

export function updateBrowserRecentContent(name: string, content: string): RecentFileItem[] {
  const { recents, lastOpenedId } = loadBrowserRecents();
  const existing = recents.find((r) => r.id === name);
  if (!existing) return recents;
  const next = recents.map((r) => (r.id === name ? { ...r, content } : r));
  persistBrowserRecents(next, lastOpenedId);
  return next;
}

export function removeBrowserRecent(id: string): RecentFileItem[] {
  const { recents, lastOpenedId } = loadBrowserRecents();
  const next = recents.filter((r) => r.id !== id);
  const nextLast = lastOpenedId === id ? next[0]?.id ?? null : lastOpenedId;
  persistBrowserRecents(next, nextLast);
  return next;
}

export function clearBrowserRecents(): RecentFileItem[] {
  persistBrowserRecents([], null);
  return [];
}

export function canUseNativeFilePicker(): boolean {
  const w = window as unknown as WindowWithFS;
  return typeof w.showOpenFilePicker === 'function' && window.self === window.top;
}

export async function openMarkdownViaPicker(): Promise<{
  content: string;
  fileName: string;
  handle: FileSystemFileHandleLike | null;
} | null> {
  const w = window as unknown as WindowWithFS;
  if (typeof w.showOpenFilePicker === 'function') {
    try {
      const [handle] = await w.showOpenFilePicker({
        multiple: false,
        types: [
          {
            description: 'Markdown files',
            accept: { 'text/markdown': ['.md', '.markdown', '.txt'] },
          },
        ],
      });
      if (!handle) return null;
      const file = await handle.getFile();
      const content = await file.text();
      return { content, fileName: file.name, handle };
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') {
        return null;
      }
      // Fall through to input fallback when blocked inside an iframe
    }
  }
  return null;
}

export async function writeToFileHandle(
  handle: FileSystemFileHandleLike,
  content: string
): Promise<boolean> {
  try {
    const writable = await handle.createWritable();
    await writable.write(content);
    await writable.close();
    return true;
  } catch {
    return false;
  }
}

export async function saveMarkdownFile(
  content: string,
  suggestedName: string,
  existingHandle: FileSystemFileHandleLike | null
): Promise<{
  saved: boolean;
  fileName: string;
  handle: FileSystemFileHandleLike | null;
  method: 'handle' | 'picker' | 'download';
}> {
  if (existingHandle) {
    const ok = await writeToFileHandle(existingHandle, content);
    if (ok) {
      return {
        saved: true,
        fileName: existingHandle.name,
        handle: existingHandle,
        method: 'handle',
      };
    }
  }

  const w = window as unknown as WindowWithFS;
  if (typeof w.showSaveFilePicker === 'function' && window.self === window.top) {
    try {
      const handle = await w.showSaveFilePicker({
        suggestedName: suggestedName.endsWith('.md') ? suggestedName : `${suggestedName}.md`,
        types: [
          {
            description: 'Markdown file',
            accept: { 'text/markdown': ['.md'] },
          },
        ],
      });
      const ok = await writeToFileHandle(handle, content);
      if (ok) {
        return {
          saved: true,
          fileName: handle.name,
          handle,
          method: 'picker',
        };
      }
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') {
        return { saved: false, fileName: suggestedName, handle: existingHandle, method: 'picker' };
      }
      // Fall back to direct file download
    }
  }

  // Universal fallback: trigger browser download of the single .md file
  const safeName = suggestedName.endsWith('.md') ? suggestedName : `${suggestedName}.md`;
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = safeName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return {
    saved: true,
    fileName: safeName,
    handle: existingHandle,
    method: 'download',
  };
}
