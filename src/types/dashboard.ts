export type Priority = 'high' | 'medium' | 'low';

export type StatusTone = 'spruce' | 'amber' | 'crimson' | 'slate' | 'emerald' | 'indigo';

export type EntryKind = 'comment' | 'idea' | 'question';

export type QuestionState = 'open' | 'closed';

export interface Lane {
  id: string;
  name: string;
}

export interface StatusOption {
  id: string;
  name: string;
  tone: StatusTone;
}

export interface ThreadEntry {
  id: string;
  parentId: string | null;
  kind: EntryKind;
  questionState?: QuestionState;
  author?: string;
  content: string; // Pure Markdown
  createdAt: string; // ISO 8601 timestamp
  updatedAt?: string; // ISO 8601 timestamp
}

export interface ProblemItem {
  id: string;
  laneId: string;
  title: string;
  statement: string; // Pure Markdown
  statusId: string;
  priority: Priority;
  author?: string;
  tags: string[];
  createdAt: string; // ISO 8601 timestamp
  updatedAt?: string; // ISO 8601 timestamp
  entries: ThreadEntry[];
}

export interface BoardData {
  title: string;
  updatedAt: string;
  lanes: Lane[];
  statuses: StatusOption[];
  authors: string[];
  problems: ProblemItem[];
}

export const STATUS_TONE_STYLES: Record<
  StatusTone,
  { label: string; textClass: string; swatchClass: string }
> = {
  spruce: {
    label: 'Spruce',
    textClass: 'text-[#1F5E5B]',
    swatchClass: 'bg-[#1F5E5B]',
  },
  emerald: {
    label: 'Green',
    textClass: 'text-[#15803D]',
    swatchClass: 'bg-[#16A34A]',
  },
  amber: {
    label: 'Amber',
    textClass: 'text-[#B45309]',
    swatchClass: 'bg-[#D97706]',
  },
  crimson: {
    label: 'Crimson',
    textClass: 'text-[#B91C1C]',
    swatchClass: 'bg-[#DC2626]',
  },
  indigo: {
    label: 'Slate Blue',
    textClass: 'text-[#3730A3]',
    swatchClass: 'bg-[#4F46E5]',
  },
  slate: {
    label: 'Neutral Slate',
    textClass: 'text-[#525E70]',
    swatchClass: 'bg-[#64748B]',
  },
};

export const PRIORITY_META: Record<
  Priority,
  { label: string; textClass: string; rank: number }
> = {
  high: {
    label: 'High',
    textClass: 'text-[#B91C1C]',
    rank: 0,
  },
  medium: {
    label: 'Medium',
    textClass: 'text-[#B45309]',
    rank: 1,
  },
  low: {
    label: 'Low',
    textClass: 'text-[#5B6472]',
    rank: 2,
  },
};
