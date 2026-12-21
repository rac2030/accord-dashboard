import { EntryKind, Priority } from '../types/dashboard';

const NEW_TOPIC_DRAFT_KEY = 'accord_new_topic_draft_v1';
const THREAD_DRAFTS_KEY = 'accord_thread_drafts_v1';

export interface NewTopicDraft {
  title: string;
  laneId: string;
  statusId: string;
  priority: Priority;
  author: string;
  tags: string[];
  tagInput: string;
  statement: string;
}

export interface ThreadComposerDraft {
  composerKind: EntryKind;
  composerAuthor?: string;
  composerContent: string;
  replyingToId: string | null;
  replyKind: EntryKind;
  replyAuthor?: string;
  replyContent: string;
}

export function hasNewTopicDraftContent(draft: NewTopicDraft | null): boolean {
  if (!draft) return false;
  return Boolean(
    draft.title.trim() ||
      draft.statement.trim() ||
      draft.tags.length > 0 ||
      draft.tagInput.trim()
  );
}

export function loadNewTopicDraft(): NewTopicDraft | null {
  try {
    const raw = localStorage.getItem(NEW_TOPIC_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<NewTopicDraft>;
    const normalized: NewTopicDraft = {
      title: typeof parsed.title === 'string' ? parsed.title : '',
      laneId: typeof parsed.laneId === 'string' ? parsed.laneId : '',
      statusId: typeof parsed.statusId === 'string' ? parsed.statusId : '',
      priority:
        parsed.priority === 'high' ||
        parsed.priority === 'medium' ||
        parsed.priority === 'low'
          ? parsed.priority
          : 'medium',
      author: typeof parsed.author === 'string' ? parsed.author : '',
      tags: Array.isArray(parsed.tags)
        ? parsed.tags.filter((t): t is string => typeof t === 'string')
        : [],
      tagInput: typeof parsed.tagInput === 'string' ? parsed.tagInput : '',
      statement: typeof parsed.statement === 'string' ? parsed.statement : '',
    };
    return hasNewTopicDraftContent(normalized) ? normalized : null;
  } catch {
    return null;
  }
}

export function saveNewTopicDraft(draft: NewTopicDraft | null): void {
  try {
    if (!draft || !hasNewTopicDraftContent(draft)) {
      localStorage.removeItem(NEW_TOPIC_DRAFT_KEY);
      return;
    }
    localStorage.setItem(NEW_TOPIC_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota issues
  }
}

function readAllThreadDrafts(): Record<string, ThreadComposerDraft> {
  try {
    const raw = localStorage.getItem(THREAD_DRAFTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function loadThreadDraft(problemId: string): ThreadComposerDraft | null {
  const all = readAllThreadDrafts();
  const entry = all[problemId];
  if (!entry) return null;
  if (!entry.composerContent?.trim() && !entry.replyContent?.trim()) {
    return null;
  }
  return entry;
}

export function saveThreadDraft(
  problemId: string,
  draft: ThreadComposerDraft | null
): void {
  try {
    const all = readAllThreadDrafts();
    const hasContent = Boolean(
      draft && (draft.composerContent.trim() || draft.replyContent.trim())
    );
    if (!hasContent || !draft) {
      delete all[problemId];
    } else {
      all[problemId] = draft;
    }
    localStorage.setItem(THREAD_DRAFTS_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota issues
  }
}
