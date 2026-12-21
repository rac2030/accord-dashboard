import {
  CheckCircle2,
  CornerDownRight,
  HelpCircle,
  Lightbulb,
  MessageSquare,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import {
  EntryKind,
  Lane,
  Priority,
  ProblemItem,
  QuestionState,
  STATUS_TONE_STYLES,
  StatusOption,
  ThreadEntry,
} from '../types/dashboard';
import { loadThreadDraft, saveThreadDraft } from '../utils/draftStorage';
import { normalizeTag } from '../utils/markdownCodec';
import { formatTimestamp } from '../utils/markdownHtml';
import { MarkdownViewer } from './MarkdownViewer';
import { WysiwygMarkdownEditor } from './WysiwygMarkdownEditor';

interface ProblemDetailDrawerProps {
  problem: ProblemItem;
  lanes: Lane[];
  statuses: StatusOption[];
  authors: string[];
  allTags: string[];
  onClose: () => void;
  onUpdateProblem: (
    problemId: string,
    patch: Partial<
      Pick<
        ProblemItem,
        'title' | 'laneId' | 'statusId' | 'priority' | 'author' | 'tags' | 'statement'
      >
    >,
    touchUpdated?: boolean
  ) => void;
  onDeleteProblem: (problemId: string) => void;
  onAddEntry: (
    problemId: string,
    kind: EntryKind,
    content: string,
    parentId: string | null,
    author?: string
  ) => void;
  onUpdateEntry: (
    problemId: string,
    entryId: string,
    content: string,
    kind: EntryKind,
    questionState?: QuestionState
  ) => void;
  onToggleQuestionState: (problemId: string, entryId: string) => void;
  onDeleteEntry: (problemId: string, entryId: string) => void;
}

export const ProblemDetailDrawer: React.FC<ProblemDetailDrawerProps> = ({
  problem,
  lanes,
  statuses,
  authors,
  allTags,
  onClose,
  onUpdateProblem,
  onDeleteProblem,
  onAddEntry,
  onUpdateEntry,
  onToggleQuestionState,
  onDeleteEntry,
}) => {
  const [titleDraft, setTitleDraft] = useState(problem.title);
  const [editingStatement, setEditingStatement] = useState(false);
  const [statementDraft, setStatementDraft] = useState(problem.statement);

  const [tagInput, setTagInput] = useState('');
  const [confirmDeleteTopic, setConfirmDeleteTopic] = useState(false);

  const initialThreadDraft = loadThreadDraft(problem.id);
  const defaultAuthor = authors[0] ?? '';

  // Bottom top-level composer state (restored from draft if present)
  const [composerKind, setComposerKind] = useState<EntryKind>(
    initialThreadDraft?.composerKind ?? 'comment'
  );
  const [composerContent, setComposerContent] = useState(
    initialThreadDraft?.composerContent ?? ''
  );
  const [composerAuthor, setComposerAuthor] = useState(
    initialThreadDraft?.composerAuthor !== undefined
      ? initialThreadDraft.composerAuthor
      : defaultAuthor
  );

  // Inline reply state (restored from draft if present)
  const [replyingToId, setReplyingToId] = useState<string | null>(
    initialThreadDraft?.replyingToId ?? null
  );
  const [replyKind, setReplyKind] = useState<EntryKind>(
    initialThreadDraft?.replyKind ?? 'comment'
  );
  const [replyContent, setReplyContent] = useState(
    initialThreadDraft?.replyContent ?? ''
  );
  const [replyAuthor, setReplyAuthor] = useState(
    initialThreadDraft?.replyAuthor !== undefined
      ? initialThreadDraft.replyAuthor
      : defaultAuthor
  );

  // Inline edit entry state
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editingEntryDraft, setEditingEntryDraft] = useState('');
  const [editingEntryKind, setEditingEntryKind] = useState<EntryKind>('comment');
  const [editingEntryQuestionState, setEditingEntryQuestionState] =
    useState<QuestionState>('open');
  const [confirmDeleteEntryId, setConfirmDeleteEntryId] = useState<string | null>(null);

  // Restore saved comment/reply drafts when switching to a different problem
  useEffect(() => {
    const saved = loadThreadDraft(problem.id);
    setTitleDraft(problem.title);
    setStatementDraft(problem.statement);
    setEditingStatement(false);
    setConfirmDeleteTopic(false);
    setEditingEntryId(null);
    setConfirmDeleteEntryId(null);
    setComposerKind(saved?.composerKind ?? 'comment');
    setComposerContent(saved?.composerContent ?? '');
    setComposerAuthor(
      saved?.composerAuthor !== undefined ? saved.composerAuthor : defaultAuthor
    );
    setReplyingToId(saved?.replyingToId ?? null);
    setReplyKind(saved?.replyKind ?? 'comment');
    setReplyContent(saved?.replyContent ?? '');
    setReplyAuthor(
      saved?.replyAuthor !== undefined ? saved.replyAuthor : defaultAuthor
    );
  }, [problem.id]);

  // Continuously save in-progress comment/reply drafts for this topic
  useEffect(() => {
    saveThreadDraft(problem.id, {
      composerKind,
      composerContent,
      composerAuthor,
      replyingToId,
      replyKind,
      replyContent,
      replyAuthor,
    });
  }, [
    problem.id,
    composerKind,
    composerContent,
    composerAuthor,
    replyingToId,
    replyKind,
    replyContent,
    replyAuthor,
  ]);

  // Keep synced if problem statement updates externally
  useEffect(() => {
    if (!editingStatement) {
      setStatementDraft(problem.statement);
    }
  }, [problem.statement, editingStatement]);

  useEffect(() => {
    setTitleDraft(problem.title);
  }, [problem.title]);

  // Close on Escape when not inside an input/editor
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const tag = (e.target as HTMLElement)?.tagName;
        const isEditable = (e.target as HTMLElement)?.isContentEditable;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && !isEditable) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== problem.title) {
      onUpdateProblem(problem.id, { title: trimmed }, true);
    } else {
      setTitleDraft(problem.title);
    }
  };

  const commitStatement = () => {
    onUpdateProblem(problem.id, { statement: statementDraft.trim() }, true);
    setEditingStatement(false);
  };

  const handleAddTag = (raw: string) => {
    const cleaned = normalizeTag(raw);
    if (!cleaned) return;
    if (!problem.tags.includes(cleaned)) {
      onUpdateProblem(problem.id, { tags: [...problem.tags, cleaned] }, false);
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    onUpdateProblem(
      problem.id,
      { tags: problem.tags.filter((t) => t !== tagToRemove) },
      false
    );
  };

  const handleSubmitTopLevel = () => {
    if (!composerContent.trim()) return;
    onAddEntry(
      problem.id,
      composerKind,
      composerContent.trim(),
      null,
      composerAuthor.trim() || undefined
    );
    setComposerContent('');
  };

  const handleSubmitReply = (parentId: string) => {
    if (!replyContent.trim()) return;
    onAddEntry(
      problem.id,
      replyKind,
      replyContent.trim(),
      parentId,
      replyAuthor.trim() || undefined
    );
    setReplyContent('');
    setReplyingToId(null);
  };

  const handleSaveEntryEdit = (entryId: string) => {
    if (!editingEntryDraft.trim()) return;
    onUpdateEntry(
      problem.id,
      entryId,
      editingEntryDraft.trim(),
      editingEntryKind,
      editingEntryKind === 'question' ? editingEntryQuestionState : undefined
    );
    setEditingEntryId(null);
  };

  // Build parent -> children thread tree
  const { rootEntries, childrenByParent } = useMemo(() => {
    const existingIds = new Set(problem.entries.map((e) => e.id));
    const roots: ThreadEntry[] = [];
    const childMap = new Map<string, ThreadEntry[]>();

    for (const entry of problem.entries) {
      if (!entry.parentId || !existingIds.has(entry.parentId)) {
        roots.push(entry);
      } else {
        const list = childMap.get(entry.parentId) ?? [];
        list.push(entry);
        childMap.set(entry.parentId, list);
      }
    }

    return { rootEntries: roots, childrenByParent: childMap };
  }, [problem.entries]);

  const suggestedTags = useMemo(() => {
    const q = normalizeTag(tagInput);
    return allTags
      .filter((t) => !problem.tags.includes(t) && (!q || t.includes(q)))
      .slice(0, 5);
  }, [allTags, problem.tags, tagInput]);

  const currentStatus = statuses.find((s) => s.id === problem.statusId);
  const statusTone = currentStatus
    ? STATUS_TONE_STYLES[currentStatus.tone]
    : STATUS_TONE_STYLES.slate;

  const topicAuthorOptions = useMemo(() => {
    if (problem.author && !authors.includes(problem.author)) {
      return [problem.author, ...authors];
    }
    return authors;
  }, [authors, problem.author]);

  const composerAuthorOptions = useMemo(() => {
    if (composerAuthor && !authors.includes(composerAuthor)) {
      return [composerAuthor, ...authors];
    }
    return authors;
  }, [authors, composerAuthor]);

  const replyAuthorOptions = useMemo(() => {
    if (replyAuthor && !authors.includes(replyAuthor)) {
      return [replyAuthor, ...authors];
    }
    return authors;
  }, [authors, replyAuthor]);

  const openQuestionCount = useMemo(
    () =>
      problem.entries.filter(
        (e) => e.kind === 'question' && (e.questionState ?? 'open') === 'open'
      ).length,
    [problem.entries]
  );

  const renderEntryNode = (entry: ThreadEntry, depth: number) => {
    const replies = childrenByParent.get(entry.id) ?? [];
    const isEditing = editingEntryId === entry.id;
    const isReplying = replyingToId === entry.id;
    const isConfirmingDelete = confirmDeleteEntryId === entry.id;
    const isQuestion = entry.kind === 'question';
    const isQuestionOpen = isQuestion && (entry.questionState ?? 'open') === 'open';

    return (
      <div key={entry.id} className={depth > 0 ? 'relative pl-4 mt-3' : 'mt-4 first:mt-0'}>
        {depth > 0 && (
          <div
            className="absolute left-0 top-1 bottom-1 w-px bg-[#DCE1E8]"
            aria-hidden="true"
          />
        )}

        <article
          className={`rounded-lg border px-4 py-3 transition-colors ${
            isQuestionOpen
              ? 'border-[#E9C48A] bg-[#FFFDF7]'
              : 'border-[#E5E8EE] bg-white'
          }`}
        >
          {/* Entry Header: Kind · Question State · Author · Exact Timestamp · Actions */}
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[12px]">
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  entry.kind === 'idea'
                    ? 'text-[#1F5E5B]'
                    : isQuestion
                    ? isQuestionOpen
                      ? 'text-[#B45309]'
                      : 'text-[#15803D]'
                    : 'text-[#344054]'
                }`}
              >
                {entry.kind === 'idea' ? (
                  <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                ) : isQuestion ? (
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {entry.kind === 'idea'
                  ? 'Idea'
                  : isQuestion
                  ? 'Question'
                  : 'Comment'}
              </span>
              {isQuestion && (
                <>
                  <span className="text-[#B8C0CC]" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      isQuestionOpen
                        ? 'font-semibold text-[#B45309]'
                        : 'font-medium text-[#15803D]'
                    }`}
                  >
                    {!isQuestionOpen && (
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    )}
                    {isQuestionOpen ? 'Open' : 'Closed'}
                  </span>
                </>
              )}
              {entry.author && (
                <>
                  <span className="text-[#B8C0CC]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-medium text-[#2B3340]">{entry.author}</span>
                </>
              )}
              <span className="text-[#B8C0CC]" aria-hidden="true">
                ·
              </span>
              <time
                dateTime={entry.createdAt}
                className="font-mono tabular-nums text-[11.5px] text-[#5B6472]"
              >
                {formatTimestamp(entry.createdAt)}
              </time>
              {entry.updatedAt && (
                <>
                  <span className="text-[#B8C0CC]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-[#7A8494]">
                    edited {formatTimestamp(entry.updatedAt, true)}
                  </span>
                </>
              )}
            </div>

            {!isEditing && (
              <div className="flex items-center gap-2 text-[12px] text-[#647082] shrink-0">
                {isQuestion && (
                  <button
                    type="button"
                    onClick={() => onToggleQuestionState(problem.id, entry.id)}
                    title={
                      isQuestionOpen
                        ? 'Mark this question as closed'
                        : 'Reopen this question'
                    }
                    className={`transition-colors cursor-pointer ${
                      isQuestionOpen
                        ? 'font-medium text-[#1F5E5B] hover:underline'
                        : 'text-[#647082] hover:text-[#B45309]'
                    }`}
                  >
                    {isQuestionOpen ? 'Close' : 'Reopen'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (isReplying) {
                      setReplyingToId(null);
                    } else {
                      setReplyingToId(entry.id);
                      setReplyKind('comment');
                      setReplyContent('');
                    }
                  }}
                  className="inline-flex items-center gap-1 hover:text-[#1F5E5B] transition-colors cursor-pointer"
                >
                  <CornerDownRight className="w-3 h-3" aria-hidden="true" />
                  <span>Reply</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingEntryId(entry.id);
                    setEditingEntryDraft(entry.content);
                    setEditingEntryKind(entry.kind);
                    setEditingEntryQuestionState(entry.questionState ?? 'open');
                    setConfirmDeleteEntryId(null);
                  }}
                  className="hover:text-[#14181F] transition-colors cursor-pointer"
                >
                  Edit
                </button>
                {isConfirmingDelete ? (
                  <span className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteEntry(problem.id, entry.id);
                        setConfirmDeleteEntryId(null);
                      }}
                      className="text-[#B91C1C] font-semibold hover:underline cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteEntryId(null)}
                      className="text-[#647082] hover:text-[#14181F] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteEntryId(entry.id)}
                    className="hover:text-[#B91C1C] transition-colors cursor-pointer"
                  >
                    Delete
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Entry Body or Inline WYSIWYG Editor */}
          {isEditing ? (
            <div className="space-y-2.5 mt-2">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex items-center p-0.5 bg-[#EFF1F4] rounded-md border border-[#E2E5EA]">
                  {(['comment', 'idea', 'question'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setEditingEntryKind(k)}
                      className={`px-2.5 py-0.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                        editingEntryKind === k
                          ? k === 'question'
                            ? 'bg-white text-[#B45309] shadow-xs'
                            : k === 'idea'
                            ? 'bg-white text-[#1F5E5B] shadow-xs'
                            : 'bg-white text-[#14181F] shadow-xs'
                          : 'text-[#5B6472] hover:text-[#14181F]'
                      }`}
                    >
                      {k === 'comment'
                        ? 'Comment'
                        : k === 'idea'
                        ? 'Idea'
                        : 'Question'}
                    </button>
                  ))}
                </div>
                {editingEntryKind === 'question' && (
                  <div
                    role="group"
                    aria-label="Question state"
                    className="inline-flex items-center p-0.5 bg-[#EFF1F4] rounded-md border border-[#E2E5EA]"
                  >
                    {(['open', 'closed'] as const).map((stateOption) => (
                      <button
                        key={stateOption}
                        type="button"
                        onClick={() => setEditingEntryQuestionState(stateOption)}
                        className={`px-2.5 py-0.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                          editingEntryQuestionState === stateOption
                            ? stateOption === 'open'
                              ? 'bg-white text-[#B45309] shadow-xs'
                              : 'bg-white text-[#15803D] shadow-xs'
                            : 'text-[#5B6472] hover:text-[#14181F]'
                        }`}
                      >
                        {stateOption === 'open' ? 'Open' : 'Closed'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <WysiwygMarkdownEditor
                value={editingEntryDraft}
                onChange={setEditingEntryDraft}
                minHeightClass="min-h-[80px]"
                autoFocus
                onSubmitShortcut={() => handleSaveEntryEdit(entry.id)}
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingEntryId(null)}
                  className="px-3 py-1.5 text-xs font-medium text-[#5B6472] hover:text-[#14181F] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveEntryEdit(entry.id)}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1F5E5B] hover:bg-[#174A47] rounded-md cursor-pointer"
                >
                  Save Entry
                </button>
              </div>
            </div>
          ) : (
            <MarkdownViewer content={entry.content} />
          )}
        </article>

        {/* Inline Nested Reply Composer */}
        {isReplying && (
          <div className="relative pl-4 mt-2.5">
            <div
              className="absolute left-0 top-1 bottom-1 w-px bg-[#1F5E5B]/45"
              aria-hidden="true"
            />
            <div className="rounded-lg border border-[#CFD6E0] bg-[#FAFBFD] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="inline-flex items-center p-0.5 bg-[#EFF1F4] rounded-md border border-[#E2E5EA]">
                    {(['comment', 'idea', 'question'] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setReplyKind(k)}
                        className={`px-2.5 py-0.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                          replyKind === k
                            ? k === 'question'
                              ? 'bg-white text-[#B45309] shadow-xs'
                              : k === 'idea'
                              ? 'bg-white text-[#1F5E5B] shadow-xs'
                              : 'bg-white text-[#14181F] shadow-xs'
                            : 'text-[#5B6472] hover:text-[#14181F]'
                        }`}
                      >
                        {k === 'comment'
                          ? 'Comment'
                          : k === 'idea'
                          ? 'Idea'
                          : 'Question'}
                      </button>
                    ))}
                  </div>
                  {replyAuthorOptions.length > 0 && (
                    <select
                      value={replyAuthor}
                      onChange={(e) => setReplyAuthor(e.target.value)}
                      aria-label="Reply author"
                      className="h-7 px-2 text-xs font-medium bg-white border border-[#DFE3E9] rounded-md text-[#14181F] focus:border-[#1F5E5B] focus:outline-none cursor-pointer"
                    >
                      {replyAuthorOptions.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                      <option value="">Unassigned</option>
                    </select>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setReplyingToId(null)}
                  aria-label="Close reply box"
                  className="p-1 text-[#647082] hover:text-[#14181F] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <WysiwygMarkdownEditor
                value={replyContent}
                onChange={setReplyContent}
                placeholder={
                  replyKind === 'question'
                    ? 'Ask a follow-up question…'
                    : replyKind === 'idea'
                    ? 'Propose an idea in reply…'
                    : 'Write a threaded reply…'
                }
                minHeightClass="min-h-[76px]"
                autoFocus
                onSubmitShortcut={() => handleSubmitReply(entry.id)}
              />
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#7A8494]">
                  {replyKind === 'question'
                    ? 'Created as an open question'
                    : 'Timestamp recorded automatically'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReplyingToId(null)}
                    className="px-2.5 py-1.5 text-xs font-medium text-[#5B6472] hover:text-[#14181F] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!replyContent.trim()}
                    onClick={() => handleSubmitReply(entry.id)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1F5E5B] hover:bg-[#174A47] disabled:opacity-45 rounded-md transition-colors cursor-pointer"
                  >
                    {replyKind === 'question' ? 'Ask Question' : 'Post Reply'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Recursively render nested child replies */}
        {replies.length > 0 && (
          <div>{replies.map((child) => renderEntryNode(child, Math.min(depth + 1, 4)))}</div>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#14181F]/25"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        aria-label="Topic detail and thread"
        className="w-full max-w-[680px] h-full bg-white border-l border-[#DFE3E9] shadow-2xl flex flex-col"
      >
        {/* Pinned Drawer Header */}
        <div className="shrink-0 px-6 py-4 border-b border-[#E2E5EA] flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <input
              type="text"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
              aria-label="Topic title"
              className="w-full font-[family-name:var(--font-display)] text-[19px] font-semibold text-[#14181F] leading-snug bg-transparent border border-transparent hover:border-[#E2E5EA] focus:border-[#1F5E5B] focus:bg-[#FAFBFD] rounded-md px-2 py-1 -mx-2 focus:outline-none transition-colors"
            />
            <div className="mt-1 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[12px] text-[#5B6472]">
              <span>Created</span>
              <time
                dateTime={problem.createdAt}
                className="font-mono tabular-nums text-[#2B3340]"
              >
                {formatTimestamp(problem.createdAt)}
              </time>
              {problem.updatedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Updated</span>
                  <time
                    dateTime={problem.updatedAt}
                    className="font-mono tabular-nums text-[#5B6472]"
                  >
                    {formatTimestamp(problem.updatedAt)}
                  </time>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {confirmDeleteTopic ? (
              <div className="flex items-center gap-2 text-xs mr-1">
                <button
                  type="button"
                  onClick={() => onDeleteProblem(problem.id)}
                  className="px-2.5 py-1 font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-md cursor-pointer"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteTopic(false)}
                  className="px-2 py-1 text-[#5B6472] hover:text-[#14181F] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteTopic(true)}
                title="Delete topic"
                aria-label="Delete topic"
                className="p-2 text-[#647082] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close topic panel"
              className="p-2 text-[#647082] hover:text-[#14181F] hover:bg-[#EFF1F4] rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Region */}
        <div className="flex-1 min-h-0 overflow-y-auto lane-scroll px-6 py-5 space-y-6">
          {/* Structured Properties Row: Lane, Status, Priority, Author */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="detail-lane"
                className="block text-[11.5px] font-medium text-[#5B6472] mb-1"
              >
                Lane
              </label>
              <select
                id="detail-lane"
                value={problem.laneId}
                onChange={(e) =>
                  onUpdateProblem(problem.id, { laneId: e.target.value }, true)
                }
                className="w-full h-9 px-2.5 text-[13px] font-medium bg-[#FAFBFD] border border-[#DFE3E9] rounded-lg text-[#14181F] focus:bg-white focus:border-[#1F5E5B] focus:outline-none cursor-pointer"
              >
                {lanes.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="detail-status"
                className="block text-[11.5px] font-medium text-[#5B6472] mb-1"
              >
                Status
              </label>
              <select
                id="detail-status"
                value={problem.statusId}
                onChange={(e) =>
                  onUpdateProblem(problem.id, { statusId: e.target.value }, true)
                }
                className={`w-full h-9 px-2.5 text-[13px] font-medium bg-[#FAFBFD] border border-[#DFE3E9] rounded-lg focus:bg-white focus:border-[#1F5E5B] focus:outline-none cursor-pointer ${statusTone.textClass}`}
              >
                {statuses.map((s) => (
                  <option key={s.id} value={s.id} className="text-[#14181F]">
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="detail-priority"
                className="block text-[11.5px] font-medium text-[#5B6472] mb-1"
              >
                Priority
              </label>
              <select
                id="detail-priority"
                value={problem.priority}
                onChange={(e) =>
                  onUpdateProblem(
                    problem.id,
                    { priority: e.target.value as Priority },
                    true
                  )
                }
                className="w-full h-9 px-2.5 text-[13px] font-medium bg-[#FAFBFD] border border-[#DFE3E9] rounded-lg text-[#14181F] focus:bg-white focus:border-[#1F5E5B] focus:outline-none cursor-pointer"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="detail-author"
                className="block text-[11.5px] font-medium text-[#5B6472] mb-1"
              >
                Author
              </label>
              <select
                id="detail-author"
                value={problem.author ?? ''}
                onChange={(e) =>
                  onUpdateProblem(
                    problem.id,
                    { author: e.target.value || undefined },
                    true
                  )
                }
                className="w-full h-9 px-2.5 text-[13px] font-medium bg-[#FAFBFD] border border-[#DFE3E9] rounded-lg text-[#14181F] focus:bg-white focus:border-[#1F5E5B] focus:outline-none cursor-pointer"
              >
                {topicAuthorOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
                <option value="">Unassigned</option>
              </select>
            </div>
          </div>

          {/* Tags Editor */}
          <div>
            <div className="text-[11.5px] font-medium text-[#5B6472] mb-1.5">Tags</div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {problem.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 font-mono text-[12.5px] text-[#2B3340]"
                >
                  <span>#{tag}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    aria-label={`Remove tag ${tag}`}
                    className="text-[#8A94A3] hover:text-[#B91C1C] transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              <div className="inline-flex items-center gap-1">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      handleAddTag(tagInput);
                    }
                  }}
                  placeholder="Add tag…"
                  aria-label="Add tag"
                  className="w-28 h-7 px-2 text-xs font-mono bg-[#F6F7F8] border border-[#DFE3E9] rounded-md text-[#14181F] placeholder:text-[#8A94A3] focus:bg-white focus:border-[#1F5E5B] focus:outline-none"
                />
                {tagInput.trim() && (
                  <button
                    type="button"
                    onClick={() => handleAddTag(tagInput)}
                    aria-label="Confirm add tag"
                    className="p-1 text-[#1F5E5B] hover:bg-[#EAF2F1] rounded cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {suggestedTags.length > 0 && (
              <div className="mt-2 flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[11.5px] text-[#7A8494]">
                <span>Existing:</span>
                {suggestedTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleAddTag(tag)}
                    className="font-mono text-[#5B6472] hover:text-[#1F5E5B] transition-colors cursor-pointer"
                  >
                    +#{tag}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Initial Problem Statement with Exact Timestamp & WYSIWYG Editing */}
          <section className="pt-5 border-t border-[#E8EBF0]">
            <div className="flex items-center justify-between gap-3 mb-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold text-[#14181F]">
                  Problem Statement
                </h3>
                {problem.author && (
                  <>
                    <span className="text-[#B8C0CC]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[12px] font-medium text-[#344054]">
                      by {problem.author}
                    </span>
                  </>
                )}
                <span className="text-[#B8C0CC]" aria-hidden="true">
                  ·
                </span>
                <time
                  dateTime={problem.createdAt}
                  className="font-mono tabular-nums text-[11.5px] text-[#647082]"
                >
                  Added {formatTimestamp(problem.createdAt)}
                </time>
              </div>
              {!editingStatement && (
                <button
                  type="button"
                  onClick={() => {
                    setStatementDraft(problem.statement);
                    setEditingStatement(true);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#5B6472] hover:text-[#1F5E5B] transition-colors cursor-pointer"
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  <span>Edit</span>
                </button>
              )}
            </div>

            {editingStatement ? (
              <div className="space-y-2.5">
                <WysiwygMarkdownEditor
                  value={statementDraft}
                  onChange={setStatementDraft}
                  placeholder="Describe the situation, how it feels, and what matters here…"
                  minHeightClass="min-h-[130px]"
                  autoFocus
                  onSubmitShortcut={commitStatement}
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStatementDraft(problem.statement);
                      setEditingStatement(false);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-[#5B6472] hover:text-[#14181F] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={commitStatement}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1F5E5B] hover:bg-[#174A47] rounded-md cursor-pointer"
                  >
                    Save Statement
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-[#F8F9FB] border border-[#E6E9EF] px-4 py-3.5">
                <MarkdownViewer
                  content={problem.statement}
                  emptyFallback="No problem statement written yet. Click Edit to add context."
                />
              </div>
            )}
          </section>

          {/* Threaded Comments, Ideas & Questions */}
          <section className="pt-5 border-t border-[#E8EBF0]">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold text-[#14181F]">
                Discussion Thread
              </h3>
              <div className="flex items-center gap-2 text-[12px]">
                {openQuestionCount > 0 && (
                  <>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#B45309]">
                      <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      {openQuestionCount} open{' '}
                      {openQuestionCount === 1 ? 'question' : 'questions'}
                    </span>
                    <span className="text-[#B8C0CC]" aria-hidden="true">
                      ·
                    </span>
                  </>
                )}
                <span className="font-mono tabular-nums text-[#647082]">
                  {problem.entries.length}{' '}
                  {problem.entries.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>
            </div>

            {rootEntries.length === 0 ? (
              <div className="py-8 px-4 text-center rounded-lg border border-dashed border-[#D8DEE6]">
                <p className="text-[13px] text-[#647082]">
                  No comments, ideas, or questions logged yet. Add a reflection, suggestion, or question below.
                </p>
              </div>
            ) : (
              <div>{rootEntries.map((entry) => renderEntryNode(entry, 0))}</div>
            )}
          </section>
        </div>

        {/* Sticky Bottom WYSIWYG Composer for New Comment / Idea / Question */}
        <div className="shrink-0 border-t border-[#E2E5EA] bg-[#FAFBFD] px-6 py-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div
                role="group"
                aria-label="Entry type"
                className="inline-flex items-center p-0.5 bg-[#EFF1F4] rounded-md border border-[#E2E5EA]"
              >
                <button
                  type="button"
                  onClick={() => setComposerKind('comment')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    composerKind === 'comment'
                      ? 'bg-white text-[#14181F] shadow-xs'
                      : 'text-[#5B6472] hover:text-[#14181F]'
                  }`}
                >
                  Comment
                </button>
                <button
                  type="button"
                  onClick={() => setComposerKind('idea')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    composerKind === 'idea'
                      ? 'bg-white text-[#1F5E5B] shadow-xs'
                      : 'text-[#5B6472] hover:text-[#14181F]'
                  }`}
                >
                  Idea
                </button>
                <button
                  type="button"
                  onClick={() => setComposerKind('question')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    composerKind === 'question'
                      ? 'bg-white text-[#B45309] shadow-xs'
                      : 'text-[#5B6472] hover:text-[#14181F]'
                  }`}
                >
                  Question
                </button>
              </div>
              {composerAuthorOptions.length > 0 && (
                <select
                  value={composerAuthor}
                  onChange={(e) => setComposerAuthor(e.target.value)}
                  aria-label="Entry author"
                  className="h-7 px-2 text-xs font-medium bg-white border border-[#DFE3E9] rounded-md text-[#14181F] focus:border-[#1F5E5B] focus:outline-none cursor-pointer"
                >
                  {composerAuthorOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                  <option value="">Unassigned</option>
                </select>
              )}
            </div>
            <span className="text-[11px] font-mono text-[#7A8494]">
              Ctrl/Cmd + Enter to post
            </span>
          </div>

          <WysiwygMarkdownEditor
            value={composerContent}
            onChange={setComposerContent}
            placeholder={
              composerKind === 'question'
                ? 'Ask an open question to resolve together…'
                : composerKind === 'idea'
                ? 'Propose an experiment, habit, or way forward…'
                : 'Add a timestamped reflection or update…'
            }
            minHeightClass="min-h-[76px]"
            onSubmitShortcut={handleSubmitTopLevel}
          />

          <div className="flex items-center justify-end">
            <button
              type="button"
              disabled={!composerContent.trim()}
              onClick={handleSubmitTopLevel}
              className="px-4 py-2 text-[13px] font-semibold text-white bg-[#1F5E5B] hover:bg-[#174A47] disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
            >
              {composerKind === 'question'
                ? 'Ask Question'
                : composerKind === 'idea'
                ? 'Add Idea'
                : 'Add Comment'}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
