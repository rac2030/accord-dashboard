import { Plus } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import changelogMarkdown from '../CHANGELOG.md?raw';
import { BoardConfigModal } from './components/BoardConfigModal';
import { ChangelogModal } from './components/ChangelogModal';
import { FilterToolbar } from './components/FilterToolbar';
import { LaneColumn } from './components/LaneColumn';
import { MarkdownSourceModal } from './components/MarkdownSourceModal';
import { NewBoardModal } from './components/NewBoardModal';
import { NewProblemModal } from './components/NewProblemModal';
import { ProblemDetailDrawer } from './components/ProblemDetailDrawer';
import { TopBar } from './components/TopBar';
import { createSeedBoard } from './data/seedBoard';
import {
  BoardData,
  EntryKind,
  Lane,
  Priority,
  ProblemItem,
  QuestionState,
  StatusOption,
} from './types/dashboard';
import {
  hasNewTopicDraftContent,
  loadNewTopicDraft,
  NewTopicDraft,
  saveNewTopicDraft,
} from './utils/draftStorage';
import {
  cacheMarkdownLocally,
  canUseNativeFilePicker,
  clearBrowserRecents,
  FileSystemFileHandleLike,
  isDesktopTauri,
  loadBrowserRecents,
  loadCachedMarkdown,
  mapTauriRecents,
  openMarkdownViaPicker,
  RecentFileItem,
  recordBrowserRecent,
  removeBrowserRecent,
  saveMarkdownFile,
  subscribeToTauriMenuEvents,
  tauriClearRecentFiles,
  tauriGetRecentState,
  tauriPickOpenMarkdownFile,
  tauriPickSaveMarkdownFile,
  tauriReadMarkdownFile,
  tauriRemoveRecentFile,
  tauriWriteMarkdownFile,
  updateBrowserRecentContent,
  writeToFileHandle,
} from './utils/fileBackend';
import {
  createId,
  normalizeTag,
  parseMarkdownToBoard,
  serializeBoardToMarkdown,
} from './utils/markdownCodec';
import { markdownToPlainText } from './utils/markdownHtml';

function initializeBoard(): {
  board: BoardData;
  fileName: string;
  recents: RecentFileItem[];
} {
  const { lastOpenedId, recents } = loadBrowserRecents();

  // In browser mode, restore the last opened recent file if available
  if (!isDesktopTauri() && lastOpenedId) {
    const lastRecent = recents.find((r) => r.id === lastOpenedId);
    if (lastRecent?.content) {
      try {
        const parsed = parseMarkdownToBoard(lastRecent.content);
        if (parsed.lanes.length > 0) {
          return { board: parsed, fileName: lastRecent.name, recents };
        }
      } catch {
        // Fall through to cached markdown
      }
    }
  }

  const cached = loadCachedMarkdown();
  if (cached) {
    try {
      const parsed = parseMarkdownToBoard(cached.markdown);
      if (parsed.lanes.length > 0) {
        return { board: parsed, fileName: cached.fileName, recents };
      }
    } catch {
      // Fall back to starter board if cached markdown is malformed
    }
  }
  return {
    board: createSeedBoard(),
    fileName: 'relationship-dashboard.md',
    recents,
  };
}

export default function App() {
  const initial = useMemo(() => initializeBoard(), []);

  const [board, setBoard] = useState<BoardData>(initial.board);
  const [fileName, setFileName] = useState<string>(initial.fileName);
  const [currentFilePath, setCurrentFilePath] = useState<string | null>(null);
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandleLike | null>(null);
  const [recentFiles, setRecentFiles] = useState<RecentFileItem[]>(initial.recents);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // Active Drawers & Modals
  const [selectedProblemId, setSelectedProblemId] = useState<string | null>(null);
  const [newTopicLaneId, setNewTopicLaneId] = useState<string | null>(null);
  const [configOpen, setConfigOpen] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [newBoardOpen, setNewBoardOpen] = useState(false);
  const [newTopicDraft, setNewTopicDraft] = useState<NewTopicDraft | null>(() =>
    loadNewTopicDraft()
  );

  // Inline quick add lane at right end of board
  const [addingQuickLane, setAddingQuickLane] = useState(false);
  const [quickLaneName, setQuickLaneName] = useState('');

  // Drag & Drop state
  const [draggingProblemId, setDraggingProblemId] = useState<string | null>(null);
  const [dragOverLaneId, setDragOverLaneId] = useState<string | null>(null);
  const [dropBeforeProblemId, setDropBeforeProblemId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const suppressAutoSaveRef = useRef(false);

  const showNotice = useCallback((message: string) => {
    setStatusNotice(message);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setStatusNotice(null);
    }, 3000);
  }, []);

  // Always keep serialized Markdown up to date and cached locally
  const serializedMarkdown = useMemo(() => serializeBoardToMarkdown(board), [board]);

  useEffect(() => {
    cacheMarkdownLocally(serializedMarkdown, fileName);
    if (!isDesktopTauri()) {
      setRecentFiles((prev) => {
        if (!prev.some((r) => r.id === fileName)) return prev;
        return updateBrowserRecentContent(fileName, serializedMarkdown);
      });
    }
  }, [serializedMarkdown, fileName]);

  // Apply parsed Markdown from any source (Tauri file, recent file, or browser upload)
  const applyLoadedFile = useCallback(
    (
      content: string,
      loadedName: string,
      options: {
        path?: string | null;
        handle?: FileSystemFileHandleLike | null;
        nextRecents?: RecentFileItem[];
        notice?: string;
      } = {}
    ) => {
      suppressAutoSaveRef.current = true;
      const parsed = parseMarkdownToBoard(content);
      setBoard(parsed);
      setFileName(loadedName);
      setCurrentFilePath(options.path ?? null);
      setFileHandle(options.handle ?? null);
      setHasUnsavedChanges(false);
      setSelectedProblemId(null);
      setSelectedTags([]);
      setSearchQuery('');
      setPriorityFilter('all');

      if (options.nextRecents) {
        setRecentFiles(options.nextRecents);
      } else if (!isDesktopTauri()) {
        setRecentFiles(recordBrowserRecent(loadedName, content));
      }

      if (options.notice) {
        showNotice(options.notice);
      }
    },
    [showNotice]
  );

  // Desktop Tauri startup: remember and automatically reopen the last opened Markdown file
  useEffect(() => {
    if (!isDesktopTauri()) return;
    let cancelled = false;

    (async () => {
      try {
        const state = await tauriGetRecentState();
        if (cancelled) return;
        setRecentFiles(mapTauriRecents(state.recents));

        if (state.lastOpenedPath) {
          try {
            const opened = await tauriReadMarkdownFile(state.lastOpenedPath);
            if (cancelled) return;
            applyLoadedFile(opened.content, opened.name, {
              path: opened.path,
              nextRecents: mapTauriRecents(opened.state.recents),
              notice: `Reopened ${opened.name}`,
            });
          } catch {
            if (!cancelled) {
              const fallbackName = state.lastOpenedPath.split(/[\\/]/).pop() || 'last file';
              showNotice(`Could not reopen ${fallbackName}`);
            }
          }
        }
      } catch {
        // Ignore IPC startup error gracefully
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [applyLoadedFile, showNotice]);

  // Auto-write to linked local file (Tauri filesystem path or Browser FileSystemFileHandle)
  const isFirstRenderRef = useRef(true);
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    if (suppressAutoSaveRef.current) {
      suppressAutoSaveRef.current = false;
      return;
    }

    if (isDesktopTauri() && currentFilePath) {
      const timer = window.setTimeout(() => {
        tauriWriteMarkdownFile(currentFilePath, serializedMarkdown)
          .then((nextState) => {
            setRecentFiles(mapTauriRecents(nextState.recents));
            setHasUnsavedChanges(false);
          })
          .catch(() => {
            // Keep unsaved flag if disk write fails
          });
      }, 450);
      return () => window.clearTimeout(timer);
    }

    if (!fileHandle) return;
    let cancelled = false;
    writeToFileHandle(fileHandle, serializedMarkdown).then((ok) => {
      if (!cancelled && ok) {
        setHasUnsavedChanges(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [serializedMarkdown, currentFilePath, fileHandle]);

  const updateBoard = useCallback((updater: (prev: BoardData) => BoardData) => {
    setBoard((prev) => {
      const next = updater(prev);
      return {
        ...next,
        updatedAt: new Date().toISOString(),
      };
    });
    setHasUnsavedChanges(true);
  }, []);

  const handleSaveAsFile = useCallback(async () => {
    if (isDesktopTauri()) {
      try {
        const saved = await tauriPickSaveMarkdownFile(fileName, serializedMarkdown);
        if (saved) {
          setFileName(saved.name);
          setCurrentFilePath(saved.path);
          setRecentFiles(mapTauriRecents(saved.state.recents));
          setHasUnsavedChanges(false);
          showNotice(`Saved ${saved.name}`);
        }
      } catch {
        showNotice('Could not save Markdown file');
      }
      return;
    }

    const result = await saveMarkdownFile(serializedMarkdown, fileName, null);
    if (result.saved) {
      setFileName(result.fileName);
      setFileHandle(result.handle);
      setRecentFiles(recordBrowserRecent(result.fileName, serializedMarkdown));
      setHasUnsavedChanges(false);
      showNotice(
        result.method === 'download'
          ? `Downloaded ${result.fileName}`
          : `Saved ${result.fileName}`
      );
    }
  }, [serializedMarkdown, fileName, showNotice]);

  const handleSaveFile = useCallback(async () => {
    if (isDesktopTauri()) {
      if (currentFilePath) {
        try {
          const nextState = await tauriWriteMarkdownFile(currentFilePath, serializedMarkdown);
          setRecentFiles(mapTauriRecents(nextState.recents));
          setHasUnsavedChanges(false);
          showNotice(`Saved ${fileName}`);
        } catch {
          showNotice(`Could not write ${fileName}`);
        }
      } else {
        await handleSaveAsFile();
      }
      return;
    }

    const result = await saveMarkdownFile(serializedMarkdown, fileName, fileHandle);
    if (result.saved) {
      setFileName(result.fileName);
      setFileHandle(result.handle);
      setRecentFiles(recordBrowserRecent(result.fileName, serializedMarkdown));
      setHasUnsavedChanges(false);
      showNotice(
        result.method === 'download'
          ? `Downloaded ${result.fileName}`
          : `Saved ${result.fileName}`
      );
    }
  }, [serializedMarkdown, fileName, currentFilePath, fileHandle, handleSaveAsFile, showNotice]);

  const handleOpenFile = useCallback(async () => {
    if (isDesktopTauri()) {
      try {
        const opened = await tauriPickOpenMarkdownFile();
        if (opened) {
          applyLoadedFile(opened.content, opened.name, {
            path: opened.path,
            nextRecents: mapTauriRecents(opened.state.recents),
            notice: `Loaded ${opened.name}`,
          });
        }
      } catch {
        showNotice('Could not open Markdown file');
      }
      return;
    }

    if (canUseNativeFilePicker()) {
      const picked = await openMarkdownViaPicker();
      if (picked) {
        applyLoadedFile(picked.content, picked.fileName, {
          handle: picked.handle,
          notice: `Loaded ${picked.fileName}`,
        });
        return;
      }
    }
    fileInputRef.current?.click();
  }, [applyLoadedFile, showNotice]);

  const handleOpenRecentPath = useCallback(
    async (path: string) => {
      try {
        const opened = await tauriReadMarkdownFile(path);
        applyLoadedFile(opened.content, opened.name, {
          path: opened.path,
          nextRecents: mapTauriRecents(opened.state.recents),
          notice: `Loaded ${opened.name}`,
        });
      } catch {
        const missingName = path.split(/[\\/]/).pop() || path;
        showNotice(`File not found: ${missingName}`);
      }
    },
    [applyLoadedFile, showNotice]
  );

  const handleOpenRecentItem = useCallback(
    async (item: RecentFileItem) => {
      if (isDesktopTauri() && item.path) {
        await handleOpenRecentPath(item.path);
        return;
      }
      if (item.content !== undefined) {
        applyLoadedFile(item.content, item.name, {
          notice: `Loaded ${item.name}`,
        });
      }
    },
    [handleOpenRecentPath, applyLoadedFile]
  );

  const handleRemoveRecentItem = useCallback(async (item: RecentFileItem) => {
    if (isDesktopTauri() && item.path) {
      try {
        const nextState = await tauriRemoveRecentFile(item.path);
        setRecentFiles(mapTauriRecents(nextState.recents));
      } catch {
        // Ignore error
      }
      return;
    }
    setRecentFiles(removeBrowserRecent(item.id));
  }, []);

  const handleClearRecents = useCallback(async () => {
    if (isDesktopTauri()) {
      try {
        const nextState = await tauriClearRecentFiles();
        setRecentFiles(mapTauriRecents(nextState.recents));
      } catch {
        // Ignore error
      }
      return;
    }
    setRecentFiles(clearBrowserRecents());
  }, []);

  // Wire native Tauri OS menu events (File -> New Board, Open, Open Recent, Save, Save As)
  const menuHandlersRef = useRef({
    onNewBoard: () => {},
    onOpen: () => {},
    onSave: () => {},
    onSaveAs: () => {},
    onOpenRecent: (_path: string) => {},
  });
  menuHandlersRef.current = {
    onNewBoard: () => setNewBoardOpen(true),
    onOpen: () => void handleOpenFile(),
    onSave: () => void handleSaveFile(),
    onSaveAs: () => void handleSaveAsFile(),
    onOpenRecent: (path: string) => void handleOpenRecentPath(path),
  };

  useEffect(() => {
    if (!isDesktopTauri()) return;
    let cleanup: (() => void) | null = null;
    let cancelled = false;

    subscribeToTauriMenuEvents({
      onNewBoard: () => menuHandlersRef.current.onNewBoard(),
      onOpen: () => menuHandlersRef.current.onOpen(),
      onSave: () => menuHandlersRef.current.onSave(),
      onSaveAs: () => menuHandlersRef.current.onSaveAs(),
      onOpenRecent: (path) => menuHandlersRef.current.onOpenRecent(path),
      onRecentsUpdated: (nextState) => {
        setRecentFiles(mapTauriRecents(nextState.recents));
      },
    }).then((unlisten) => {
      if (cancelled) {
        unlisten();
      } else {
        cleanup = unlisten;
      }
    });

    return () => {
      cancelled = true;
      if (cleanup) cleanup();
    };
  }, []);

  // Keyboard shortcuts (Ctrl/Cmd+S to save, Ctrl/Cmd+Shift+S to Save As, Ctrl/Cmd+O to Open)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const key = e.key.toLowerCase();
      if (key === 's') {
        e.preventDefault();
        if (e.shiftKey) {
          void handleSaveAsFile();
        } else {
          void handleSaveFile();
        }
      } else if (key === 'o') {
        e.preventDefault();
        void handleOpenFile();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSaveFile, handleSaveAsFile, handleOpenFile]);

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    applyLoadedFile(text, file.name, {
      handle: null,
      notice: `Loaded ${file.name}`,
    });
    e.target.value = '';
  };

  const handleCreateBoard = useCallback(
    (nextBoard: BoardData, nextFileName: string) => {
      suppressAutoSaveRef.current = true;
      setBoard(nextBoard);
      setFileName(nextFileName);
      setCurrentFilePath(null);
      setFileHandle(null);
      setHasUnsavedChanges(true);
      setSelectedProblemId(null);
      setSelectedTags([]);
      setSearchQuery('');
      setPriorityFilter('all');
      setNewBoardOpen(false);

      if (!isDesktopTauri()) {
        const md = serializeBoardToMarkdown(nextBoard);
        setRecentFiles(recordBrowserRecent(nextFileName, md));
      }

      showNotice(`Created ${nextBoard.title}`);
    },
    [showNotice]
  );

  // Lookups
  const statusesById = useMemo(
    () => new Map(board.statuses.map((s) => [s.id, s])),
    [board.statuses]
  );

  const lanesById = useMemo(
    () => new Map(board.lanes.map((l) => [l.id, l])),
    [board.lanes]
  );

  // Aggregate tag counts across all topics
  const allTagsWithCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of board.problems) {
      for (const raw of p.tags) {
        const t = normalizeTag(raw);
        if (!t) continue;
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }, [board.problems]);

  const allTagNames = useMemo(
    () => allTagsWithCounts.map((t) => t.tag),
    [allTagsWithCounts]
  );

  // Filter logic: free text + #tag search + priority filter + selected tags filter
  const filteredProblems = useMemo(() => {
    const tokens = searchQuery.trim().split(/\s+/).filter(Boolean);
    const hashTagQueries: string[] = [];
    const textTokens: string[] = [];

    for (const token of tokens) {
      if (token.startsWith('#') && token.length > 1) {
        const cleaned = normalizeTag(token);
        if (cleaned) hashTagQueries.push(cleaned);
      } else {
        textTokens.push(token.toLowerCase());
      }
    }

    return board.problems.filter((problem) => {
      if (priorityFilter !== 'all' && problem.priority !== priorityFilter) {
        return false;
      }

      if (selectedTags.length > 0) {
        const pTags = new Set(problem.tags.map(normalizeTag));
        for (const reqTag of selectedTags) {
          if (!pTags.has(reqTag)) return false;
        }
      }

      if (hashTagQueries.length > 0) {
        const pTags = problem.tags.map(normalizeTag);
        for (const hq of hashTagQueries) {
          if (!pTags.some((t) => t.includes(hq))) return false;
        }
      }

      if (textTokens.length > 0) {
        const statusName = statusesById.get(problem.statusId)?.name ?? '';
        const laneName = lanesById.get(problem.laneId)?.name ?? '';
        const threadText = problem.entries
          .map(
            (e) =>
              `${e.author ?? ''} ${
                e.kind === 'question'
                  ? `question ${e.questionState ?? 'open'}`
                  : e.kind
              } ${markdownToPlainText(e.content)}`
          )
          .join(' ');
        const haystack = [
          problem.title,
          problem.author ?? '',
          markdownToPlainText(problem.statement),
          threadText,
          problem.tags.join(' '),
          statusName,
          laneName,
          problem.priority,
        ]
          .join(' ')
          .toLowerCase();

        for (const t of textTokens) {
          if (!haystack.includes(t)) return false;
        }
      }

      return true;
    });
  }, [board.problems, priorityFilter, selectedTags, searchQuery, statusesById, lanesById]);

  const toggleTagFilter = useCallback((tag: string) => {
    const clean = normalizeTag(tag);
    if (!clean) return;
    setSelectedTags((prev) =>
      prev.includes(clean) ? prev.filter((t) => t !== clean) : [...prev, clean]
    );
  }, []);

  const clearAllFilters = () => {
    setSearchQuery('');
    setPriorityFilter('all');
    setSelectedTags([]);
  };

  // Topic CRUD
  const handleCreateProblem = (payload: {
    title: string;
    laneId: string;
    statusId: string;
    priority: Priority;
    author?: string;
    tags: string[];
    statement: string;
  }) => {
    const now = new Date().toISOString();
    const author = payload.author?.trim() || undefined;
    const created: ProblemItem = {
      id: createId('prob'),
      laneId: payload.laneId,
      title: payload.title,
      statement: payload.statement,
      statusId: payload.statusId,
      priority: payload.priority,
      ...(author ? { author } : {}),
      tags: payload.tags,
      createdAt: now,
      entries: [],
    };
    updateBoard((prev) => ({
      ...prev,
      problems: [created, ...prev.problems],
    }));
    setNewTopicDraft(null);
    saveNewTopicDraft(null);
    setNewTopicLaneId(null);
    setSelectedProblemId(created.id);
  };

  const handleNewTopicDraftChange = useCallback((draft: NewTopicDraft | null) => {
    setNewTopicDraft(draft);
    saveNewTopicDraft(draft);
  }, []);

  const handleCloseNewTopicModal = useCallback(() => {
    setNewTopicLaneId(null);
    if (hasNewTopicDraftContent(newTopicDraft)) {
      showNotice('Draft saved');
    }
  }, [newTopicDraft, showNotice]);

  const handleDiscardNewTopicDraft = useCallback(() => {
    setNewTopicDraft(null);
    saveNewTopicDraft(null);
    setNewTopicLaneId(null);
    showNotice('Draft discarded');
  }, [showNotice]);

  const handleUpdateProblem = (
    problemId: string,
    patch: Partial<
      Pick<
        ProblemItem,
        'title' | 'laneId' | 'statusId' | 'priority' | 'author' | 'tags' | 'statement'
      >
    >,
    touchUpdated = false
  ) => {
    updateBoard((prev) => ({
      ...prev,
      problems: prev.problems.map((p) =>
        p.id === problemId
          ? {
              ...p,
              ...patch,
              ...(touchUpdated ? { updatedAt: new Date().toISOString() } : {}),
            }
          : p
      ),
    }));
  };

  const handleDeleteProblem = (problemId: string) => {
    updateBoard((prev) => ({
      ...prev,
      problems: prev.problems.filter((p) => p.id !== problemId),
    }));
    setSelectedProblemId(null);
  };

  // Thread entry CRUD
  const handleAddEntry = (
    problemId: string,
    kind: EntryKind,
    content: string,
    parentId: string | null,
    author?: string
  ) => {
    const now = new Date().toISOString();
    const cleanedAuthor = author?.trim() || undefined;
    updateBoard((prev) => ({
      ...prev,
      problems: prev.problems.map((p) =>
        p.id === problemId
          ? {
              ...p,
              entries: [
                ...p.entries,
                {
                  id: createId('entry'),
                  parentId,
                  kind,
                  ...(kind === 'question'
                    ? { questionState: 'open' as QuestionState }
                    : {}),
                  content,
                  ...(cleanedAuthor ? { author: cleanedAuthor } : {}),
                  createdAt: now,
                },
              ],
            }
          : p
      ),
    }));
  };

  const handleUpdateEntry = (
    problemId: string,
    entryId: string,
    content: string,
    kind: EntryKind,
    questionState?: QuestionState
  ) => {
    const now = new Date().toISOString();
    updateBoard((prev) => ({
      ...prev,
      problems: prev.problems.map((p) =>
        p.id === problemId
          ? {
              ...p,
              entries: p.entries.map((entry) => {
                if (entry.id !== entryId) return entry;
                const nextEntry = {
                  ...entry,
                  content,
                  kind,
                  updatedAt: now,
                };
                if (kind === 'question') {
                  nextEntry.questionState =
                    questionState ?? entry.questionState ?? 'open';
                } else {
                  delete nextEntry.questionState;
                }
                return nextEntry;
              }),
            }
          : p
      ),
    }));
  };

  const handleToggleQuestionState = (problemId: string, entryId: string) => {
    const now = new Date().toISOString();
    updateBoard((prev) => ({
      ...prev,
      problems: prev.problems.map((p) =>
        p.id === problemId
          ? {
              ...p,
              entries: p.entries.map((entry) => {
                if (entry.id !== entryId || entry.kind !== 'question') return entry;
                const nextState: QuestionState =
                  (entry.questionState ?? 'open') === 'open' ? 'closed' : 'open';
                return {
                  ...entry,
                  questionState: nextState,
                  updatedAt: now,
                };
              }),
            }
          : p
      ),
    }));
  };

  const handleDeleteEntry = (problemId: string, entryId: string) => {
    updateBoard((prev) => ({
      ...prev,
      problems: prev.problems.map((p) => {
        if (p.id !== problemId) return p;
        const target = p.entries.find((e) => e.id === entryId);
        const fallbackParent = target?.parentId ?? null;
        return {
          ...p,
          entries: p.entries
            .filter((e) => e.id !== entryId)
            .map((e) =>
              e.parentId === entryId ? { ...e, parentId: fallbackParent } : e
            ),
        };
      }),
    }));
  };

  // Lane & Status configuration handlers
  const handleRenameLane = (laneId: string, newName: string) => {
    updateBoard((prev) => ({
      ...prev,
      lanes: prev.lanes.map((l) => (l.id === laneId ? { ...l, name: newName } : l)),
    }));
  };

  const handleQuickAddLane = () => {
    const trimmed = quickLaneName.trim();
    if (!trimmed) return;
    updateBoard((prev) => ({
      ...prev,
      lanes: [...prev.lanes, { id: createId('lane'), name: trimmed }],
    }));
    setQuickLaneName('');
    setAddingQuickLane(false);
  };

  const handleSaveLanesConfig = (
    nextLanes: Lane[],
    reassignMap: Record<string, string>
  ) => {
    updateBoard((prev) => ({
      ...prev,
      lanes: nextLanes,
      problems: prev.problems.map((p) =>
        reassignMap[p.laneId] ? { ...p, laneId: reassignMap[p.laneId] } : p
      ),
    }));
  };

  const handleSaveStatusesConfig = (
    nextStatuses: StatusOption[],
    reassignMap: Record<string, string>
  ) => {
    updateBoard((prev) => ({
      ...prev,
      statuses: nextStatuses,
      problems: prev.problems.map((p) =>
        reassignMap[p.statusId] ? { ...p, statusId: reassignMap[p.statusId] } : p
      ),
    }));
  };

  const handleSaveAuthorsConfig = (
    nextAuthors: string[],
    renameMap: Record<string, string>
  ) => {
    const hasRenames = Object.keys(renameMap).length > 0;
    updateBoard((prev) => ({
      ...prev,
      authors: nextAuthors,
      problems: hasRenames
        ? prev.problems.map((p) => ({
            ...p,
            author:
              p.author && renameMap[p.author] ? renameMap[p.author] : p.author,
            entries: p.entries.map((entry) =>
              entry.author && renameMap[entry.author]
                ? { ...entry, author: renameMap[entry.author] }
                : entry
            ),
          }))
        : prev.problems,
    }));
  };

  // Drag & Drop handlers
  const moveProblemToLane = (
    problemId: string,
    targetLaneId: string,
    beforeProblemId: string | null
  ) => {
    updateBoard((prev) => {
      const moving = prev.problems.find((p) => p.id === problemId);
      if (!moving) return prev;
      if (beforeProblemId === problemId) return prev;

      const updatedItem: ProblemItem = {
        ...moving,
        laneId: targetLaneId,
        ...(moving.laneId !== targetLaneId
          ? { updatedAt: new Date().toISOString() }
          : {}),
      };

      const remaining = prev.problems.filter((p) => p.id !== problemId);

      if (beforeProblemId) {
        const targetIndex = remaining.findIndex((p) => p.id === beforeProblemId);
        if (targetIndex !== -1) {
          remaining.splice(targetIndex, 0, updatedItem);
          return { ...prev, problems: remaining };
        }
      }

      let insertIndex = remaining.length;
      for (let i = remaining.length - 1; i >= 0; i--) {
        if (remaining[i].laneId === targetLaneId) {
          insertIndex = i + 1;
          break;
        }
      }
      remaining.splice(insertIndex, 0, updatedItem);
      return { ...prev, problems: remaining };
    });
  };

  const handleDragStartCard = (
    e: React.DragEvent<HTMLDivElement>,
    problemId: string
  ) => {
    setDraggingProblemId(problemId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', problemId);
  };

  const handleDragEndCard = () => {
    setDraggingProblemId(null);
    setDragOverLaneId(null);
    setDropBeforeProblemId(null);
  };

  const handleDragOverLane = (
    e: React.DragEvent<HTMLElement>,
    laneId: string
  ) => {
    if (!draggingProblemId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverLaneId !== laneId) {
      setDragOverLaneId(laneId);
      setDropBeforeProblemId(null);
    }
  };

  const handleDragOverCard = (
    e: React.DragEvent<HTMLDivElement>,
    laneId: string,
    targetProblemId: string
  ) => {
    if (!draggingProblemId) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    setDragOverLaneId(laneId);
    setDropBeforeProblemId(targetProblemId);
  };

  const handleDropOnCard = (
    e: React.DragEvent<HTMLDivElement>,
    laneId: string,
    targetProblemId: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const draggedId = draggingProblemId || e.dataTransfer.getData('text/plain');
    if (draggedId) {
      moveProblemToLane(draggedId, laneId, targetProblemId);
    }
    handleDragEndCard();
  };

  const handleDropInLane = (
    e: React.DragEvent<HTMLElement>,
    laneId: string
  ) => {
    e.preventDefault();
    const draggedId = draggingProblemId || e.dataTransfer.getData('text/plain');
    if (draggedId) {
      moveProblemToLane(draggedId, laneId, null);
    }
    handleDragEndCard();
  };

  const selectedProblem = useMemo(
    () => board.problems.find((p) => p.id === selectedProblemId) ?? null,
    [board.problems, selectedProblemId]
  );

  const activeFileId = isDesktopTauri() ? currentFilePath : fileName;

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#F6F7F8]">
      {/* Hidden file input for universal browser .md file loading */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".md,.markdown,.txt,text/markdown"
        onChange={handleFileInputChange}
        className="hidden"
        aria-hidden="true"
      />

      {/* Always-visible Fixed Top Header with Recent Files Menu */}
      <TopBar
        onNewBoard={() => setNewBoardOpen(true)}
        onOpenFile={() => void handleOpenFile()}
        onSaveFile={() => void handleSaveFile()}
        onSaveAsFile={() => void handleSaveAsFile()}
        onOpenConfig={() => setConfigOpen(true)}
        onNewTopic={() => setNewTopicLaneId(board.lanes[0]?.id ?? '')}
        hasUnsavedChanges={hasUnsavedChanges}
        recentFiles={recentFiles}
        activeFileId={activeFileId}
        onOpenRecent={(item) => void handleOpenRecentItem(item)}
        onRemoveRecent={(item) => void handleRemoveRecentItem(item)}
        onClearRecents={() => void handleClearRecents()}
        version={__APP_VERSION__}
        onOpenChangelog={() => setChangelogOpen(true)}
        hasTopicDraft={hasNewTopicDraftContent(newTopicDraft)}
      />

      {/* Always-visible Search & Filter Toolbar */}
      <FilterToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        priorityFilter={priorityFilter}
        onPriorityChange={setPriorityFilter}
        selectedTags={selectedTags}
        onToggleTag={toggleTagFilter}
        allTags={allTagsWithCounts}
        onClearFilters={clearAllFilters}
        visibleCount={filteredProblems.length}
        totalCount={board.problems.length}
        fileName={fileName}
        hasUnsavedChanges={hasUnsavedChanges}
        fileLinked={currentFilePath !== null || fileHandle !== null}
        statusNotice={statusNotice}
        onOpenSource={() => setSourceOpen(true)}
      />

      {/* Main Board Area — horizontal overflow only; vertical scroll lives strictly inside each lane */}
      <main className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden lane-scroll px-6 py-5">
        <div className="h-full flex items-stretch gap-4 w-max min-w-full">
          {board.lanes.map((lane) => {
            const laneFiltered = filteredProblems.filter((p) => p.laneId === lane.id);
            const laneTotal = board.problems.filter((p) => p.laneId === lane.id).length;

            return (
              <LaneColumn
                key={lane.id}
                lane={lane}
                problems={laneFiltered}
                totalLaneProblems={laneTotal}
                statusesById={statusesById}
                selectedProblemId={selectedProblemId}
                draggingProblemId={draggingProblemId}
                isDragOverLane={dragOverLaneId === lane.id}
                dropBeforeProblemId={dropBeforeProblemId}
                selectedFilterTags={selectedTags}
                onSelectProblem={(id) => setSelectedProblemId(id)}
                onAddProblemInLane={(laneId) => setNewTopicLaneId(laneId)}
                onRenameLane={handleRenameLane}
                onTagClick={toggleTagFilter}
                onDragStartCard={handleDragStartCard}
                onDragEndCard={handleDragEndCard}
                onDragOverLane={handleDragOverLane}
                onDropInLane={handleDropInLane}
                onDragOverCard={handleDragOverCard}
                onDropOnCard={handleDropOnCard}
              />
            );
          })}

          {/* Quick Add Lane Column */}
          <div className="w-[260px] shrink-0">
            {addingQuickLane ? (
              <div className="rounded-xl bg-white border border-[#DFE3E9] p-3.5 space-y-2.5">
                <input
                  type="text"
                  autoFocus
                  value={quickLaneName}
                  onChange={(e) => setQuickLaneName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleQuickAddLane();
                    if (e.key === 'Escape') {
                      setQuickLaneName('');
                      setAddingQuickLane(false);
                    }
                  }}
                  placeholder="Lane name…"
                  aria-label="New lane name"
                  className="w-full h-9 px-2.5 text-[13.5px] bg-[#FAFBFD] border border-[#1F5E5B] rounded-lg text-[#14181F] placeholder:text-[#8A94A3] focus:bg-white focus:outline-none"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickLaneName('');
                      setAddingQuickLane(false);
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium text-[#5B6472] hover:text-[#14181F] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!quickLaneName.trim()}
                    onClick={handleQuickAddLane}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1F5E5B] hover:bg-[#174A47] disabled:opacity-45 rounded-md cursor-pointer"
                  >
                    Add Lane
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAddingQuickLane(true)}
                className="w-full py-3.5 px-4 rounded-xl border border-dashed border-[#CBD2DC] hover:border-[#1F5E5B] text-[13px] font-medium text-[#5B6472] hover:text-[#1F5E5B] hover:bg-white/70 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add Lane</span>
              </button>
            )}
          </div>
        </div>
      </main>

      {/* Threaded Problem Detail Slide-Over Drawer */}
      {selectedProblem && (
        <ProblemDetailDrawer
          key={selectedProblem.id}
          problem={selectedProblem}
          lanes={board.lanes}
          statuses={board.statuses}
          authors={board.authors}
          allTags={allTagNames}
          onClose={() => setSelectedProblemId(null)}
          onUpdateProblem={handleUpdateProblem}
          onDeleteProblem={handleDeleteProblem}
          onAddEntry={handleAddEntry}
          onUpdateEntry={handleUpdateEntry}
          onToggleQuestionState={handleToggleQuestionState}
          onDeleteEntry={handleDeleteEntry}
        />
      )}

      {/* New Problem Modal */}
      {newTopicLaneId !== null && (
        <NewProblemModal
          lanes={board.lanes}
          statuses={board.statuses}
          authors={board.authors}
          defaultLaneId={newTopicLaneId}
          allTags={allTagNames}
          initialDraft={newTopicDraft}
          onDraftChange={handleNewTopicDraftChange}
          onDiscardDraft={handleDiscardNewTopicDraft}
          onClose={handleCloseNewTopicModal}
          onCreate={handleCreateProblem}
        />
      )}

      {/* Board Configuration Modal (Lanes, Statuses & Authors) */}
      {configOpen && (
        <BoardConfigModal
          board={board}
          onClose={() => setConfigOpen(false)}
          onUpdateTitle={(title) => updateBoard((prev) => ({ ...prev, title }))}
          onSaveLanes={handleSaveLanesConfig}
          onSaveStatuses={handleSaveStatusesConfig}
          onSaveAuthors={handleSaveAuthorsConfig}
          onClearAllTopics={() => {
            updateBoard((prev) => ({ ...prev, problems: [] }));
            setSelectedProblemId(null);
          }}
        />
      )}

      {/* Raw Single-File Markdown Inspector / Editor Modal */}
      {sourceOpen && (
        <MarkdownSourceModal
          markdown={serializedMarkdown}
          fileName={fileName}
          onClose={() => setSourceOpen(false)}
          onApplyMarkdown={(nextMd) => {
            const parsed = parseMarkdownToBoard(nextMd);
            setBoard(parsed);
            setHasUnsavedChanges(true);
            setSelectedProblemId(null);
            showNotice('Applied Markdown changes');
          }}
          onSaveFile={() => void handleSaveFile()}
          onOpenFile={() => {
            setSourceOpen(false);
            void handleOpenFile();
          }}
        />
      )}

      {/* Changelog Overlay Modal */}
      {changelogOpen && (
        <ChangelogModal
          version={__APP_VERSION__}
          changelogMarkdown={changelogMarkdown}
          onClose={() => setChangelogOpen(false)}
        />
      )}

      {/* Create New Board & Template Picker Modal */}
      {newBoardOpen && (
        <NewBoardModal
          hasUnsavedChanges={hasUnsavedChanges}
          onSaveCurrentFirst={() => void handleSaveFile()}
          onClose={() => setNewBoardOpen(false)}
          onCreateBoard={handleCreateBoard}
        />
      )}
    </div>
  );
}
