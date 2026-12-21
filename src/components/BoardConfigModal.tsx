import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import React, { useState } from 'react';
import {
  BoardData,
  Lane,
  STATUS_TONE_STYLES,
  StatusOption,
  StatusTone,
} from '../types/dashboard';
import { createId } from '../utils/markdownCodec';

interface BoardConfigModalProps {
  board: BoardData;
  onClose: () => void;
  onUpdateTitle: (title: string) => void;
  onSaveLanes: (lanes: Lane[], reassignMap: Record<string, string>) => void;
  onSaveStatuses: (statuses: StatusOption[], reassignMap: Record<string, string>) => void;
  onSaveAuthors: (authors: string[], renameMap: Record<string, string>) => void;
  onClearAllTopics: () => void;
}

interface EditableAuthor {
  key: string;
  originalName: string | null;
  name: string;
}

const TONE_KEYS: StatusTone[] = [
  'spruce',
  'emerald',
  'amber',
  'crimson',
  'indigo',
  'slate',
];

export const BoardConfigModal: React.FC<BoardConfigModalProps> = ({
  board,
  onClose,
  onUpdateTitle,
  onSaveLanes,
  onSaveStatuses,
  onSaveAuthors,
  onClearAllTopics,
}) => {
  const [tab, setTab] = useState<'lanes' | 'statuses' | 'authors' | 'general'>('lanes');

  // Local editable copies so users can reorder/rename/add/delete then click Apply
  const [lanes, setLanes] = useState<Lane[]>(() => [...board.lanes]);
  const [deletedLaneIds, setDeletedLaneIds] = useState<string[]>([]);
  const [newLaneName, setNewLaneName] = useState('');

  const [statuses, setStatuses] = useState<StatusOption[]>(() => [...board.statuses]);
  const [deletedStatusIds, setDeletedStatusIds] = useState<string[]>([]);
  const [newStatusName, setNewStatusName] = useState('');
  const [newStatusTone, setNewStatusTone] = useState<StatusTone>('spruce');

  const [authors, setAuthors] = useState<EditableAuthor[]>(() =>
    board.authors.map((name, idx) => ({
      key: `author-${idx}-${name}`,
      originalName: name,
      name,
    }))
  );
  const [newAuthorName, setNewAuthorName] = useState('');

  const [boardTitle, setBoardTitle] = useState(board.title);
  const [confirmClear, setConfirmClear] = useState(false);

  const laneTopicCount = (laneId: string) =>
    board.problems.filter((p) => p.laneId === laneId).length;

  const statusTopicCount = (statusId: string) =>
    board.problems.filter((p) => p.statusId === statusId).length;

  const authorTopicCount = (entry: EditableAuthor) => {
    const matchName = entry.originalName ?? entry.name.trim();
    if (!matchName) return 0;
    return board.problems.filter((p) => p.author === matchName).length;
  };

  const moveItem = <T,>(items: T[], index: number, delta: -1 | 1): T[] => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= items.length) return items;
    const copy = [...items];
    const [removed] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, removed);
    return copy;
  };

  const handleAddLane = () => {
    const name = newLaneName.trim();
    if (!name) return;
    setLanes((prev) => [...prev, { id: createId('lane'), name }]);
    setNewLaneName('');
  };

  const handleRemoveLane = (laneId: string) => {
    if (lanes.length <= 1) return;
    setLanes((prev) => prev.filter((l) => l.id !== laneId));
    setDeletedLaneIds((prev) => [...prev, laneId]);
  };

  const handleAddStatus = () => {
    const name = newStatusName.trim();
    if (!name) return;
    setStatuses((prev) => [
      ...prev,
      { id: createId('status'), name, tone: newStatusTone },
    ]);
    setNewStatusName('');
  };

  const handleRemoveStatus = (statusId: string) => {
    if (statuses.length <= 1) return;
    setStatuses((prev) => prev.filter((s) => s.id !== statusId));
    setDeletedStatusIds((prev) => [...prev, statusId]);
  };

  const isDuplicateNewAuthor = Boolean(
    newAuthorName.trim() &&
      authors.some(
        (a) => a.name.trim().toLowerCase() === newAuthorName.trim().toLowerCase()
      )
  );

  const handleAddAuthor = () => {
    const name = newAuthorName.trim();
    if (!name || isDuplicateNewAuthor) return;
    setAuthors((prev) => [
      ...prev,
      { key: createId('author'), originalName: null, name },
    ]);
    setNewAuthorName('');
  };

  const handleRemoveAuthor = (key: string) => {
    setAuthors((prev) => prev.filter((a) => a.key !== key));
  };

  const handleApply = () => {
    const cleanedLanes = lanes.map((l) => ({
      ...l,
      name: l.name.trim() || 'Untitled Lane',
    }));
    const fallbackLaneId = cleanedLanes[0].id;
    const laneReassign: Record<string, string> = {};
    for (const delId of deletedLaneIds) {
      laneReassign[delId] = fallbackLaneId;
    }

    const cleanedStatuses = statuses.map((s) => ({
      ...s,
      name: s.name.trim() || 'Open',
    }));
    const fallbackStatusId = cleanedStatuses[0].id;
    const statusReassign: Record<string, string> = {};
    for (const delId of deletedStatusIds) {
      statusReassign[delId] = fallbackStatusId;
    }

    const cleanedAuthors: string[] = [];
    const seenAuthors = new Set<string>();
    const authorRenameMap: Record<string, string> = {};
    for (const entry of authors) {
      const cleaned = entry.name.trim();
      if (!cleaned) continue;
      if (entry.originalName && entry.originalName !== cleaned) {
        authorRenameMap[entry.originalName] = cleaned;
      }
      const lower = cleaned.toLowerCase();
      if (!seenAuthors.has(lower)) {
        seenAuthors.add(lower);
        cleanedAuthors.push(cleaned);
      }
    }

    if (boardTitle.trim() && boardTitle.trim() !== board.title) {
      onUpdateTitle(boardTitle.trim());
    }
    onSaveLanes(cleanedLanes, laneReassign);
    onSaveStatuses(cleanedStatuses, statusReassign);
    onSaveAuthors(cleanedAuthors, authorRenameMap);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14181F]/35"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="config-board-heading"
        className="w-full max-w-[580px] max-h-[86vh] bg-white rounded-xl border border-[#DFE3E9] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 px-6 py-4 border-b border-[#E2E5EA] flex items-center justify-between">
          <h2
            id="config-board-heading"
            className="font-[family-name:var(--font-display)] text-[17px] font-semibold text-[#14181F]"
          >
            Configure Board
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close configuration"
            className="p-1.5 text-[#647082] hover:text-[#14181F] hover:bg-[#EFF1F4] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="shrink-0 px-6 pt-3 border-b border-[#E8EBF0] flex items-center gap-5 text-[13px] font-medium">
          {(
            [
              ['lanes', `Lanes (${lanes.length})`],
              ['statuses', `Statuses (${statuses.length})`],
              ['authors', `Authors (${authors.length})`],
              ['general', 'General'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`pb-2.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                tab === id
                  ? 'border-[#1F5E5B] text-[#14181F]'
                  : 'border-transparent text-[#647082] hover:text-[#14181F]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto lane-scroll px-6 py-5">
          {tab === 'lanes' && (
            <div className="space-y-4">
              <p className="text-[13px] text-[#5B6472]">
                Customize the columns on your board. If you delete a lane containing topics, they are moved automatically to the first remaining lane.
              </p>

              <div className="space-y-2">
                {lanes.map((lane, index) => (
                  <div
                    key={lane.id}
                    className="flex items-center gap-2 p-2 rounded-lg border border-[#E2E5EA] bg-[#FAFBFD]"
                  >
                    <input
                      type="text"
                      value={lane.name}
                      onChange={(e) =>
                        setLanes((prev) =>
                          prev.map((l) =>
                            l.id === lane.id ? { ...l, name: e.target.value } : l
                          )
                        )
                      }
                      aria-label={`Lane ${index + 1} name`}
                      className="flex-1 min-w-0 h-8 px-2.5 text-[13.5px] font-medium bg-white border border-[#DFE3E9] rounded-md text-[#14181F] focus:border-[#1F5E5B] focus:outline-none"
                    />
                    <span className="font-mono tabular-nums text-[11.5px] text-[#647082] px-1 whitespace-nowrap">
                      {laneTopicCount(lane.id)} topics
                    </span>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => setLanes((prev) => moveItem(prev, index, -1))}
                      title="Move lane left"
                      aria-label="Move lane left"
                      className="p-1.5 text-[#5B6472] hover:text-[#14181F] disabled:opacity-30 rounded cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === lanes.length - 1}
                      onClick={() => setLanes((prev) => moveItem(prev, index, 1))}
                      title="Move lane right"
                      aria-label="Move lane right"
                      className="p-1.5 text-[#5B6472] hover:text-[#14181F] disabled:opacity-30 rounded cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={lanes.length <= 1}
                      onClick={() => handleRemoveLane(lane.id)}
                      title="Remove lane"
                      aria-label="Remove lane"
                      className="p-1.5 text-[#647082] hover:text-[#B91C1C] disabled:opacity-30 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  value={newLaneName}
                  onChange={(e) => setNewLaneName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddLane();
                    }
                  }}
                  placeholder="New lane name (e.g. Check Back Later)…"
                  className="flex-1 h-9 px-3 text-[13px] bg-white border border-[#D5DAE2] rounded-lg text-[#14181F] placeholder:text-[#8A94A3] focus:border-[#1F5E5B] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddLane}
                  disabled={!newLaneName.trim()}
                  className="h-9 px-3.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1F5E5B] bg-[#EAF2F1] hover:bg-[#DCEAE8] disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Lane</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'statuses' && (
            <div className="space-y-4">
              <p className="text-[13px] text-[#5B6472]">
                Define the custom statuses available for any topic across your lanes. All statuses are saved directly in your Markdown file header.
              </p>

              <div className="space-y-2">
                {statuses.map((status, index) => (
                  <div
                    key={status.id}
                    className="flex items-center gap-2 p-2 rounded-lg border border-[#E2E5EA] bg-[#FAFBFD]"
                  >
                    <input
                      type="text"
                      value={status.name}
                      onChange={(e) =>
                        setStatuses((prev) =>
                          prev.map((s) =>
                            s.id === status.id ? { ...s, name: e.target.value } : s
                          )
                        )
                      }
                      aria-label={`Status ${index + 1} name`}
                      className="flex-1 min-w-0 h-8 px-2.5 text-[13.5px] font-medium bg-white border border-[#DFE3E9] rounded-md text-[#14181F] focus:border-[#1F5E5B] focus:outline-none"
                    />

                    <select
                      value={status.tone}
                      onChange={(e) =>
                        setStatuses((prev) =>
                          prev.map((s) =>
                            s.id === status.id
                              ? { ...s, tone: e.target.value as StatusTone }
                              : s
                          )
                        )
                      }
                      aria-label={`Status ${status.name} tone`}
                      className={`h-8 px-2 text-xs font-medium bg-white border border-[#DFE3E9] rounded-md focus:border-[#1F5E5B] focus:outline-none cursor-pointer ${
                        STATUS_TONE_STYLES[status.tone].textClass
                      }`}
                    >
                      {TONE_KEYS.map((toneKey) => (
                        <option
                          key={toneKey}
                          value={toneKey}
                          className="text-[#14181F]"
                        >
                          {STATUS_TONE_STYLES[toneKey].label}
                        </option>
                      ))}
                    </select>

                    <span className="font-mono tabular-nums text-[11.5px] text-[#647082] w-10 text-right shrink-0">
                      {statusTopicCount(status.id)}
                    </span>

                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => setStatuses((prev) => moveItem(prev, index, -1))}
                      aria-label="Move status up"
                      className="p-1.5 text-[#5B6472] hover:text-[#14181F] disabled:opacity-30 rounded cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === statuses.length - 1}
                      onClick={() => setStatuses((prev) => moveItem(prev, index, 1))}
                      aria-label="Move status down"
                      className="p-1.5 text-[#5B6472] hover:text-[#14181F] disabled:opacity-30 rounded cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={statuses.length <= 1}
                      onClick={() => handleRemoveStatus(status.id)}
                      aria-label="Remove status"
                      className="p-1.5 text-[#647082] hover:text-[#B91C1C] disabled:opacity-30 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  value={newStatusName}
                  onChange={(e) => setNewStatusName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddStatus();
                    }
                  }}
                  placeholder="New status label (e.g. Experimenting)…"
                  className="flex-1 h-9 px-3 text-[13px] bg-white border border-[#D5DAE2] rounded-lg text-[#14181F] placeholder:text-[#8A94A3] focus:border-[#1F5E5B] focus:outline-none"
                />
                <select
                  value={newStatusTone}
                  onChange={(e) => setNewStatusTone(e.target.value as StatusTone)}
                  aria-label="New status color tone"
                  className="h-9 px-2.5 text-xs font-medium bg-white border border-[#D5DAE2] rounded-lg text-[#14181F] focus:border-[#1F5E5B] focus:outline-none"
                >
                  {TONE_KEYS.map((toneKey) => (
                    <option key={toneKey} value={toneKey}>
                      {STATUS_TONE_STYLES[toneKey].label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddStatus}
                  disabled={!newStatusName.trim()}
                  className="h-9 px-3.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1F5E5B] bg-[#EAF2F1] hover:bg-[#DCEAE8] disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'authors' && (
            <div className="space-y-4">
              <p className="text-[13px] text-[#5B6472]">
                Configure the list of authors available when creating topics or posting notes. Renaming an author updates existing items automatically, and the list is saved in your Markdown file header.
              </p>

              {authors.length === 0 ? (
                <div className="py-6 px-4 text-center rounded-lg border border-dashed border-[#D8DEE6]">
                  <p className="text-[13px] text-[#647082]">
                    No authors configured yet. Add names below so you can pick who created each item.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {authors.map((entry, index) => {
                    const count = authorTopicCount(entry);
                    return (
                      <div
                        key={entry.key}
                        className="flex items-center gap-2 p-2 rounded-lg border border-[#E2E5EA] bg-[#FAFBFD]"
                      >
                        <input
                          type="text"
                          value={entry.name}
                          onChange={(e) =>
                            setAuthors((prev) =>
                              prev.map((a) =>
                                a.key === entry.key
                                  ? { ...a, name: e.target.value }
                                  : a
                              )
                            )
                          }
                          aria-label={`Author ${index + 1} name`}
                          className="flex-1 min-w-0 h-8 px-2.5 text-[13.5px] font-medium bg-white border border-[#DFE3E9] rounded-md text-[#14181F] focus:border-[#1F5E5B] focus:outline-none"
                        />
                        <span className="font-mono tabular-nums text-[11.5px] text-[#647082] px-1 whitespace-nowrap">
                          {count} {count === 1 ? 'topic' : 'topics'}
                        </span>
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() =>
                            setAuthors((prev) => moveItem(prev, index, -1))
                          }
                          title="Move author up"
                          aria-label="Move author up"
                          className="p-1.5 text-[#5B6472] hover:text-[#14181F] disabled:opacity-30 rounded cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === authors.length - 1}
                          onClick={() =>
                            setAuthors((prev) => moveItem(prev, index, 1))
                          }
                          title="Move author down"
                          aria-label="Move author down"
                          className="p-1.5 text-[#5B6472] hover:text-[#14181F] disabled:opacity-30 rounded cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveAuthor(entry.key)}
                          title="Remove author"
                          aria-label="Remove author"
                          className="p-1.5 text-[#647082] hover:text-[#B91C1C] rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-1.5 pt-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newAuthorName}
                    onChange={(e) => setNewAuthorName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddAuthor();
                      }
                    }}
                    placeholder="Add author name (e.g. Alex, Sam)…"
                    className="flex-1 h-9 px-3 text-[13px] bg-white border border-[#D5DAE2] rounded-lg text-[#14181F] placeholder:text-[#8A94A3] focus:border-[#1F5E5B] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddAuthor}
                    disabled={!newAuthorName.trim() || isDuplicateNewAuthor}
                    className="h-9 px-3.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1F5E5B] bg-[#EAF2F1] hover:bg-[#DCEAE8] disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Author</span>
                  </button>
                </div>
                {isDuplicateNewAuthor && (
                  <p className="text-[12px] text-[#B45309]">
                    That author is already in the list.
                  </p>
                )}
              </div>
            </div>
          )}

          {tab === 'general' && (
            <div className="space-y-6">
              <div>
                <label
                  htmlFor="board-title-input"
                  className="block text-xs font-medium text-[#4E5766] mb-1.5"
                >
                  Document Title (stored in Markdown header)
                </label>
                <input
                  id="board-title-input"
                  type="text"
                  value={boardTitle}
                  onChange={(e) => setBoardTitle(e.target.value)}
                  className="w-full h-9 px-3 text-[13.5px] bg-white border border-[#D5DAE2] rounded-lg text-[#14181F] focus:border-[#1F5E5B] focus:outline-none"
                />
              </div>

              <div className="pt-5 border-t border-[#E8EBF0]">
                <h3 className="text-[13.5px] font-semibold text-[#14181F]">
                  Start with an empty board
                </h3>
                <p className="mt-1 text-[13px] text-[#5B6472]">
                  Remove all current topics while keeping your configured lanes, statuses, and authors intact.
                </p>
                {confirmClear ? (
                  <div className="mt-3 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllTopics();
                        onClose();
                      }}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg cursor-pointer"
                    >
                      Yes, remove all topics
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-3 py-1.5 text-xs font-medium text-[#5B6472] hover:text-[#14181F] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="mt-3 px-3.5 py-1.5 text-xs font-medium text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] rounded-lg transition-colors cursor-pointer"
                  >
                    Clear All Topics
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-6 py-3.5 border-t border-[#E2E5EA] bg-[#FAFBFD] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[13px] font-medium text-[#5B6472] hover:text-[#14181F] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="px-4 py-2 text-[13px] font-semibold text-white bg-[#1F5E5B] hover:bg-[#174A47] rounded-lg transition-colors cursor-pointer"
          >
            Apply Configuration
          </button>
        </div>
      </div>
    </div>
  );
};
