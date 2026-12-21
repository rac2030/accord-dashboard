import { ChevronDown, Clock, FileText, Trash2, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { RecentFileItem } from '../utils/fileBackend';
import { formatTimestamp } from '../utils/markdownHtml';

interface TopBarProps {
  onNewBoard: () => void;
  onOpenFile: () => void;
  onSaveFile: () => void;
  onSaveAsFile?: () => void;
  onOpenConfig: () => void;
  onNewTopic: () => void;
  hasUnsavedChanges: boolean;
  recentFiles: RecentFileItem[];
  activeFileId: string | null;
  onOpenRecent: (item: RecentFileItem) => void;
  onRemoveRecent: (item: RecentFileItem) => void;
  onClearRecents: () => void;
  version: string;
  onOpenChangelog: () => void;
  hasTopicDraft: boolean;
}

function formatParentDirectory(filePath?: string): string | null {
  if (!filePath) return null;
  const normalized = filePath.replace(/\\/g, '/');
  const idx = normalized.lastIndexOf('/');
  if (idx <= 0) return null;
  const dir = normalized.slice(0, idx);
  return dir.length > 44 ? `…${dir.slice(-43)}` : dir;
}

export const TopBar: React.FC<TopBarProps> = ({
  onNewBoard,
  onOpenFile,
  onSaveFile,
  onOpenConfig,
  onNewTopic,
  hasUnsavedChanges,
  recentFiles,
  activeFileId,
  onOpenRecent,
  onRemoveRecent,
  onClearRecents,
  version,
  onOpenChangelog,
  hasTopicDraft,
}) => {
  const [recentsOpen, setRecentsOpen] = useState(false);
  const recentsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!recentsOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (recentsRef.current && !recentsRef.current.contains(e.target as Node)) {
        setRecentsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRecentsOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [recentsOpen]);

  return (
    <header className="shrink-0 h-14 px-6 bg-white border-b border-[#E2E5EA] flex items-center justify-between gap-8 relative z-30">
      {/* Zone 1: Display wordmark with clickable current version */}
      <div className="flex items-baseline gap-2.5 shrink-0">
        <span className="font-[family-name:var(--font-display)] text-[19px] font-bold tracking-tight text-[#14181F] whitespace-nowrap shrink-0">
          Accord
        </span>
        <button
          type="button"
          onClick={onOpenChangelog}
          title="View changelog"
          aria-label={`Version ${version} — View changelog`}
          className="font-mono tabular-nums text-[12px] font-medium text-[#647082] hover:text-[#1F5E5B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5E5B] rounded"
        >
          v{version}
        </button>
      </div>

      {/* Zone 2: Concise single-line navigation / file actions (5 items) */}
      <nav
        aria-label="Workspace actions"
        className="flex items-center gap-6 text-[13.5px] font-medium text-[#4E5766]"
      >
        <button
          type="button"
          onClick={onNewBoard}
          className="hover:text-[#14181F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          New Board
        </button>

        <button
          type="button"
          onClick={onOpenFile}
          className="hover:text-[#14181F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Open File
        </button>

        {/* Recent Files Dropdown Menu */}
        <div className="relative shrink-0" ref={recentsRef}>
          <button
            type="button"
            onClick={() => setRecentsOpen((prev) => !prev)}
            aria-expanded={recentsOpen}
            aria-haspopup="menu"
            className={`inline-flex items-center gap-1 hover:text-[#14181F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              recentsOpen ? 'text-[#14181F]' : ''
            }`}
          >
            <span>Recent Files</span>
            <ChevronDown
              className={`w-3.5 h-3.5 opacity-70 transition-transform ${
                recentsOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {recentsOpen && (
            <div
              role="menu"
              aria-label="Recent Markdown files"
              className="absolute left-0 top-full mt-2.5 w-80 bg-white border border-[#DCE0E7] rounded-xl shadow-xl z-50 overflow-hidden"
            >
              <div className="px-3.5 py-2.5 border-b border-[#ECEFF4] flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#14181F]">
                  Recent Markdown Files
                </span>
                {recentFiles.length > 0 && (
                  <span className="font-mono tabular-nums text-[11px] text-[#6B7482]">
                    {recentFiles.length}
                  </span>
                )}
              </div>

              {recentFiles.length === 0 ? (
                <div className="px-4 py-6 text-center">
                  <Clock
                    className="w-5 h-5 text-[#9AA5B4] mx-auto mb-2"
                    aria-hidden="true"
                  />
                  <p className="text-[12.5px] text-[#5B6472]">
                    No recently opened files yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setRecentsOpen(false);
                      onOpenFile();
                    }}
                    className="mt-2.5 text-[12.5px] font-medium text-[#1F5E5B] hover:underline underline-offset-2 cursor-pointer"
                  >
                    Open a Markdown file…
                  </button>
                </div>
              ) : (
                <>
                  <div className="max-h-72 overflow-y-auto lane-scroll py-1">
                    {recentFiles.map((item) => {
                      const isActive = activeFileId === item.id;
                      const parentDir = formatParentDirectory(item.path);
                      return (
                        <div
                          key={item.id}
                          className={`group flex items-start gap-2 px-3 py-2 transition-colors ${
                            isActive ? 'bg-[#EAF2F1]/70' : 'hover:bg-[#F5F7FA]'
                          }`}
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setRecentsOpen(false);
                              onOpenRecent(item);
                            }}
                            className="flex-1 min-w-0 text-left flex items-start gap-2.5 cursor-pointer"
                          >
                            <FileText
                              className={`w-4 h-4 mt-0.5 shrink-0 ${
                                isActive ? 'text-[#1F5E5B]' : 'text-[#7A8494]'
                              }`}
                              aria-hidden="true"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className={`text-[13px] font-medium truncate ${
                                    isActive ? 'text-[#1F5E5B]' : 'text-[#14181F]'
                                  }`}
                                  title={item.path || item.name}
                                >
                                  {item.name}
                                </span>
                                {isActive && (
                                  <span className="text-[11px] font-medium text-[#1F5E5B] shrink-0">
                                    · Current
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#6B7482] min-w-0">
                                <span className="font-mono tabular-nums shrink-0">
                                  {formatTimestamp(item.openedAt, true)}
                                </span>
                                {parentDir && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono truncate" title={item.path}>
                                      {parentDir}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveRecent(item);
                            }}
                            title="Remove from recent files"
                            aria-label={`Remove ${item.name} from recent files`}
                            className="p-1 text-[#9AA5B4] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-[#B91C1C] rounded transition-all shrink-0 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="px-3 py-2 border-t border-[#ECEFF4] bg-[#FAFBFD] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setRecentsOpen(false);
                          onNewBoard();
                        }}
                        className="text-[12px] font-medium text-[#1F5E5B] hover:underline underline-offset-2 cursor-pointer"
                      >
                        New Board…
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRecentsOpen(false);
                          onOpenFile();
                        }}
                        className="text-[12px] font-medium text-[#4E5766] hover:text-[#14181F] hover:underline underline-offset-2 cursor-pointer"
                      >
                        Browse…
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClearRecents();
                        setRecentsOpen(false);
                      }}
                      className="inline-flex items-center gap-1 text-[12px] text-[#647082] hover:text-[#B91C1C] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onSaveFile}
          className={`hover:text-[#14181F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            hasUnsavedChanges ? 'text-[#1F5E5B] font-semibold' : ''
          }`}
        >
          Save
        </button>
        <button
          type="button"
          onClick={onOpenConfig}
          className="hover:text-[#14181F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Configure
        </button>
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onNewTopic}
          title={hasTopicDraft ? 'Resume your saved topic draft' : 'Create a new topic'}
          className="px-4 py-2 text-[13px] font-semibold text-white bg-[#1F5E5B] hover:bg-[#174A47] active:scale-[0.99] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          {hasTopicDraft ? 'Resume Draft' : 'New Topic'}
        </button>
      </div>
    </header>
  );
};
