import { Plus, Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Lane, Priority, StatusOption } from '../types/dashboard';
import { hasNewTopicDraftContent, NewTopicDraft } from '../utils/draftStorage';
import { normalizeTag } from '../utils/markdownCodec';
import { WysiwygMarkdownEditor } from './WysiwygMarkdownEditor';

interface NewProblemModalProps {
  lanes: Lane[];
  statuses: StatusOption[];
  authors: string[];
  defaultLaneId: string;
  allTags: string[];
  initialDraft: NewTopicDraft | null;
  onDraftChange: (draft: NewTopicDraft | null) => void;
  onDiscardDraft: () => void;
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    laneId: string;
    statusId: string;
    priority: Priority;
    author?: string;
    tags: string[];
    statement: string;
  }) => void;
}

export const NewProblemModal: React.FC<NewProblemModalProps> = ({
  lanes,
  statuses,
  authors,
  defaultLaneId,
  allTags,
  initialDraft,
  onDraftChange,
  onDiscardDraft,
  onClose,
  onCreate,
}) => {
  const resolveLaneId = () => {
    if (initialDraft?.laneId && lanes.some((l) => l.id === initialDraft.laneId)) {
      return initialDraft.laneId;
    }
    if (defaultLaneId && lanes.some((l) => l.id === defaultLaneId)) {
      return defaultLaneId;
    }
    return lanes[0]?.id || '';
  };

  const resolveStatusId = () => {
    if (
      initialDraft?.statusId &&
      statuses.some((s) => s.id === initialDraft.statusId)
    ) {
      return initialDraft.statusId;
    }
    return statuses[0]?.id || '';
  };

  const resolveAuthor = () => {
    if (initialDraft && typeof initialDraft.author === 'string') {
      return initialDraft.author;
    }
    return authors[0] ?? '';
  };

  const [title, setTitle] = useState(initialDraft?.title ?? '');
  const [laneId, setLaneId] = useState(resolveLaneId);
  const [statusId, setStatusId] = useState(resolveStatusId);
  const [priority, setPriority] = useState<Priority>(
    initialDraft?.priority ?? 'medium'
  );
  const [author, setAuthor] = useState<string>(resolveAuthor);
  const [tags, setTags] = useState<string[]>(initialDraft?.tags ?? []);
  const [tagInput, setTagInput] = useState(initialDraft?.tagInput ?? '');
  const [statement, setStatement] = useState(initialDraft?.statement ?? '');

  const currentDraft: NewTopicDraft = {
    title,
    laneId,
    statusId,
    priority,
    author,
    tags,
    tagInput,
    statement,
  };
  const hasDraft = hasNewTopicDraftContent(currentDraft);

  // Sync draft continuously so clicking outside or refreshing never loses input
  useEffect(() => {
    onDraftChange(hasDraft ? currentDraft : null);
  }, [
    title,
    laneId,
    statusId,
    priority,
    author,
    tags,
    tagInput,
    statement,
    hasDraft,
    onDraftChange,
  ]);

  // Close on Escape (preserving draft)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const addTag = (raw: string) => {
    const cleaned = normalizeTag(raw);
    if (cleaned && !tags.includes(cleaned)) {
      setTags((prev) => [...prev, cleaned]);
    }
    setTagInput('');
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const finalTags = [...tags];
    if (tagInput.trim()) {
      const extra = normalizeTag(tagInput);
      if (extra && !finalTags.includes(extra)) finalTags.push(extra);
    }

    onCreate({
      title: trimmedTitle,
      laneId: laneId || lanes[0].id,
      statusId: statusId || statuses[0].id,
      priority,
      author: author.trim() || undefined,
      tags: finalTags,
      statement: statement.trim(),
    });
  };

  const authorOptions =
    author && !authors.includes(author) ? [author, ...authors] : authors;

  const quickTags = allTags.filter((t) => !tags.includes(t)).slice(0, 6);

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
        aria-labelledby="new-topic-heading"
        className="w-full max-w-[600px] max-h-[90vh] bg-white rounded-xl border border-[#DFE3E9] shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="shrink-0 px-6 py-4 border-b border-[#E2E5EA] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h2
              id="new-topic-heading"
              className="font-[family-name:var(--font-display)] text-[17px] font-semibold text-[#14181F]"
            >
              New Topic
            </h2>
            {hasDraft && (
              <>
                <span className="text-[#B8C0CC]" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-medium text-[#1F5E5B]">
                  Draft saved
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal (keeps draft)"
            title={hasDraft ? 'Close and keep draft' : 'Close'}
            className="p-1.5 text-[#647082] hover:text-[#14181F] hover:bg-[#EFF1F4] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto lane-scroll px-6 py-5 space-y-4">
            <div>
              <label
                htmlFor="new-topic-title"
                className="block text-xs font-medium text-[#4E5766] mb-1.5"
              >
                Title
              </label>
              <input
                id="new-topic-title"
                type="text"
                required
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Navigating weekend family visits without burning out"
                className="w-full h-10 px-3 text-[14px] bg-white border border-[#D5DAE2] rounded-lg text-[#14181F] placeholder:text-[#98A2B3] focus:border-[#1F5E5B] focus:outline-none focus:ring-2 focus:ring-[#1F5E5B]/15"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label
                  htmlFor="new-topic-lane"
                  className="block text-xs font-medium text-[#4E5766] mb-1.5"
                >
                  Lane
                </label>
                <select
                  id="new-topic-lane"
                  value={laneId}
                  onChange={(e) => setLaneId(e.target.value)}
                  className="w-full h-9 px-2.5 text-[13px] bg-white border border-[#D5DAE2] rounded-lg text-[#14181F] focus:border-[#1F5E5B] focus:outline-none"
                >
                  {lanes.map((lane) => (
                    <option key={lane.id} value={lane.id}>
                      {lane.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="new-topic-status"
                  className="block text-xs font-medium text-[#4E5766] mb-1.5"
                >
                  Status
                </label>
                <select
                  id="new-topic-status"
                  value={statusId}
                  onChange={(e) => setStatusId(e.target.value)}
                  className="w-full h-9 px-2.5 text-[13px] bg-white border border-[#D5DAE2] rounded-lg text-[#14181F] focus:border-[#1F5E5B] focus:outline-none"
                >
                  {statuses.map((status) => (
                    <option key={status.id} value={status.id}>
                      {status.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="new-topic-priority"
                  className="block text-xs font-medium text-[#4E5766] mb-1.5"
                >
                  Priority
                </label>
                <select
                  id="new-topic-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className="w-full h-9 px-2.5 text-[13px] bg-white border border-[#D5DAE2] rounded-lg text-[#14181F] focus:border-[#1F5E5B] focus:outline-none"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="new-topic-author"
                  className="block text-xs font-medium text-[#4E5766] mb-1.5"
                >
                  Author
                </label>
                <select
                  id="new-topic-author"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full h-9 px-2.5 text-[13px] bg-white border border-[#D5DAE2] rounded-lg text-[#14181F] focus:border-[#1F5E5B] focus:outline-none"
                >
                  {authorOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                  <option value="">Unassigned</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="new-topic-tag"
                className="block text-xs font-medium text-[#4E5766] mb-1.5"
              >
                Tags
              </label>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mb-1.5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 font-mono text-xs text-[#2B3340]"
                  >
                    <span>#{tag}</span>
                    <button
                      type="button"
                      onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                      aria-label={`Remove ${tag}`}
                      className="text-[#8A94A3] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <div className="inline-flex items-center gap-1">
                  <input
                    id="new-topic-tag"
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        addTag(tagInput);
                      }
                    }}
                    placeholder="Type tag and press Enter…"
                    className="w-44 h-8 px-2.5 text-xs font-mono bg-[#F6F7F8] border border-[#DFE3E9] rounded-md text-[#14181F] placeholder:text-[#8A94A3] focus:bg-white focus:border-[#1F5E5B] focus:outline-none"
                  />
                  {tagInput.trim() && (
                    <button
                      type="button"
                      onClick={() => addTag(tagInput)}
                      className="p-1 text-[#1F5E5B] hover:bg-[#EAF2F1] rounded cursor-pointer"
                      aria-label="Add tag"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              {quickTags.length > 0 && (
                <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[11.5px] text-[#7A8494]">
                  <span>Quick add:</span>
                  {quickTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => addTag(tag)}
                      className="font-mono text-[#5B6472] hover:text-[#1F5E5B] cursor-pointer"
                    >
                      +#{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-[#4E5766]">
                  Initial Problem Statement
                </label>
                <span className="text-[11px] font-mono text-[#7A8494]">
                  Timestamp recorded on save
                </span>
              </div>
              <WysiwygMarkdownEditor
                value={statement}
                onChange={setStatement}
                placeholder="Write what is happening, how it affects you, and any context…"
                minHeightClass="min-h-[130px]"
                onSubmitShortcut={() => handleSubmit()}
              />
            </div>
          </div>

          <div className="shrink-0 px-6 py-3.5 border-t border-[#E2E5EA] bg-[#FAFBFD] flex items-center justify-between gap-2.5">
            <div>
              {hasDraft && (
                <button
                  type="button"
                  onClick={onDiscardDraft}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12.5px] font-medium text-[#647082] hover:text-[#B91C1C] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Discard Draft</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-[13px] font-medium text-[#5B6472] hover:text-[#14181F] cursor-pointer"
              >
                {hasDraft ? 'Keep as Draft' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={!title.trim()}
                className="px-4 py-2 text-[13px] font-semibold text-white bg-[#1F5E5B] hover:bg-[#174A47] disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
              >
                Create Topic
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
