import {
  BoardData,
  EntryKind,
  Lane,
  Priority,
  ProblemItem,
  QuestionState,
  StatusOption,
  StatusTone,
  ThreadEntry,
} from '../types/dashboard';

const VALID_TONES: StatusTone[] = [
  'spruce',
  'amber',
  'crimson',
  'slate',
  'emerald',
  'indigo',
];

const VALID_PRIORITIES: Priority[] = ['high', 'medium', 'low'];

export function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36).slice(-4);
  return `${prefix}-${stamp}${rand}`;
}

export function normalizeTag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-_]/g, '');
}

function escapeYamlScalar(value: string): string {
  const cleaned = value.replace(/\r?\n/g, ' ').trim();
  if (/[:#[\]{}&*!|>'"%@`]/.test(cleaned) || cleaned === '') {
    return JSON.stringify(cleaned);
  }
  return cleaned;
}

function unquoteYamlScalar(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    try {
      if (trimmed.startsWith('"')) {
        return JSON.parse(trimmed);
      }
      return trimmed.slice(1, -1);
    } catch {
      return trimmed.slice(1, -1);
    }
  }
  return trimmed;
}

/**
 * Serialize the entire Relationship Dashboard into a single, human-readable Markdown document.
 */
export function serializeBoardToMarkdown(board: BoardData): string {
  const lines: string[] = [];

  lines.push('---');
  lines.push(`title: ${escapeYamlScalar(board.title || 'Relationship Dashboard')}`);
  lines.push(`updated: ${board.updatedAt || new Date().toISOString()}`);
  lines.push('lanes:');
  for (const lane of board.lanes) {
    lines.push(`  - id: ${escapeYamlScalar(lane.id)}`);
    lines.push(`    name: ${escapeYamlScalar(lane.name)}`);
  }
  lines.push('statuses:');
  for (const status of board.statuses) {
    lines.push(`  - id: ${escapeYamlScalar(status.id)}`);
    lines.push(`    name: ${escapeYamlScalar(status.name)}`);
    lines.push(`    tone: ${status.tone}`);
  }
  lines.push('authors:');
  for (const author of board.authors) {
    if (author.trim()) {
      lines.push(`  - ${escapeYamlScalar(author)}`);
    }
  }
  lines.push('---');
  lines.push('');
  lines.push(`# ${board.title || 'Relationship Dashboard'}`);
  lines.push('');

  const statusById = new Map(board.statuses.map((s) => [s.id, s]));

  for (const lane of board.lanes) {
    lines.push(`## Lane: ${lane.name}`);
    lines.push('');

    const laneProblems = board.problems.filter((p) => p.laneId === lane.id);
    if (laneProblems.length === 0) {
      lines.push('_No topics in this lane._');
      lines.push('');
      continue;
    }

    for (const problem of laneProblems) {
      const statusName = statusById.get(problem.statusId)?.name ?? board.statuses[0]?.name ?? 'Open';
      const tagsLine = problem.tags.map((t) => `#${normalizeTag(t)}`).filter((t) => t.length > 1).join(', ');

      lines.push(`### [id:${problem.id}] ${problem.title.replace(/\r?\n/g, ' ').trim()}`);
      lines.push(`- **Status**: ${statusName}`);
      lines.push(`- **Priority**: ${problem.priority}`);
      if (problem.author && problem.author.trim()) {
        lines.push(`- **Author**: ${problem.author.trim()}`);
      }
      lines.push(`- **Tags**: ${tagsLine || 'none'}`);
      lines.push(`- **Created**: ${problem.createdAt}`);
      if (problem.updatedAt) {
        lines.push(`- **Updated**: ${problem.updatedAt}`);
      }
      lines.push('');
      lines.push('#### Problem Statement');
      lines.push(problem.statement.trim() || '');
      lines.push('');

      if (problem.entries.length > 0) {
        lines.push('#### Thread');
        lines.push('');
        for (const entry of problem.entries) {
          const statePart =
            entry.kind === 'question'
              ? ` [state:${entry.questionState === 'closed' ? 'closed' : 'open'}]`
              : '';
          const parentPart = entry.parentId ? ` [parent:${entry.parentId}]` : '';
          const authorPart =
            entry.author && entry.author.trim()
              ? ` [author:${entry.author.replace(/[\]\r\n]/g, '').trim()}]`
              : '';
          const editedPart = entry.updatedAt ? ` [edited:${entry.updatedAt}]` : '';
          lines.push(
            `##### [id:${entry.id}] [type:${entry.kind}]${statePart}${parentPart}${authorPart} [time:${entry.createdAt}]${editedPart}`
          );
          lines.push(entry.content.trim());
          lines.push('');
        }
      }
    }
  }

  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}

interface ParsedFrontmatter {
  title: string;
  updatedAt: string;
  lanes: Lane[];
  statuses: StatusOption[];
  authors: string[];
  hasAuthorsKey: boolean;
  body: string;
}

function parseFrontmatter(markdown: string): ParsedFrontmatter {
  const normalized = markdown.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return {
      title: 'Relationship Dashboard',
      updatedAt: new Date().toISOString(),
      lanes: [],
      statuses: [],
      authors: [],
      hasAuthorsKey: false,
      body: normalized,
    };
  }

  const yamlBlock = match[1];
  const body = match[2];
  const yamlLines = yamlBlock.split('\n');

  let title = 'Relationship Dashboard';
  let updatedAt = new Date().toISOString();
  const lanes: Lane[] = [];
  const statuses: StatusOption[] = [];
  const authors: string[] = [];
  let hasAuthorsKey = false;

  let section: 'none' | 'lanes' | 'statuses' | 'authors' = 'none';
  let currentLane: Partial<Lane> | null = null;
  let currentStatus: Partial<StatusOption> | null = null;

  const flushLane = () => {
    if (currentLane && currentLane.name) {
      lanes.push({
        id: currentLane.id || createId('lane'),
        name: currentLane.name,
      });
    }
    currentLane = null;
  };

  const flushStatus = () => {
    if (currentStatus && currentStatus.name) {
      const tone = VALID_TONES.includes(currentStatus.tone as StatusTone)
        ? (currentStatus.tone as StatusTone)
        : 'slate';
      statuses.push({
        id: currentStatus.id || createId('status'),
        name: currentStatus.name,
        tone,
      });
    }
    currentStatus = null;
  };

  for (const line of yamlLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (/^title\s*:/.test(line)) {
      flushLane();
      flushStatus();
      section = 'none';
      title = unquoteYamlScalar(line.replace(/^title\s*:/, ''));
      continue;
    }

    if (/^updated\s*:/.test(line)) {
      flushLane();
      flushStatus();
      section = 'none';
      updatedAt = unquoteYamlScalar(line.replace(/^updated\s*:/, ''));
      continue;
    }

    if (/^lanes\s*:/.test(line)) {
      flushLane();
      flushStatus();
      section = 'lanes';
      continue;
    }

    if (/^statuses\s*:/.test(line)) {
      flushLane();
      flushStatus();
      section = 'statuses';
      continue;
    }

    if (/^authors\s*:/.test(line)) {
      flushLane();
      flushStatus();
      hasAuthorsKey = true;
      section = 'authors';
      continue;
    }

    if (section === 'lanes') {
      const itemStart = line.match(/^\s*-\s+([a-zA-Z]+)\s*:\s*(.*)$/);
      if (itemStart) {
        flushLane();
        currentLane = {};
        const [, key, val] = itemStart;
        if (key === 'id') currentLane.id = unquoteYamlScalar(val);
        if (key === 'name') currentLane.name = unquoteYamlScalar(val);
        continue;
      }
      const propMatch = line.match(/^\s+([a-zA-Z]+)\s*:\s*(.*)$/);
      if (propMatch && currentLane) {
        const [, key, val] = propMatch;
        if (key === 'id') currentLane.id = unquoteYamlScalar(val);
        if (key === 'name') currentLane.name = unquoteYamlScalar(val);
      }
    } else if (section === 'statuses') {
      const itemStart = line.match(/^\s*-\s+([a-zA-Z]+)\s*:\s*(.*)$/);
      if (itemStart) {
        flushStatus();
        currentStatus = {};
        const [, key, val] = itemStart;
        if (key === 'id') currentStatus.id = unquoteYamlScalar(val);
        if (key === 'name') currentStatus.name = unquoteYamlScalar(val);
        if (key === 'tone') currentStatus.tone = unquoteYamlScalar(val) as StatusTone;
        continue;
      }
      const propMatch = line.match(/^\s+([a-zA-Z]+)\s*:\s*(.*)$/);
      if (propMatch && currentStatus) {
        const [, key, val] = propMatch;
        if (key === 'id') currentStatus.id = unquoteYamlScalar(val);
        if (key === 'name') currentStatus.name = unquoteYamlScalar(val);
        if (key === 'tone') currentStatus.tone = unquoteYamlScalar(val) as StatusTone;
      }
    } else if (section === 'authors') {
      const authorMatch = line.match(/^\s*-\s+(.+)$/);
      if (authorMatch) {
        const name = unquoteYamlScalar(authorMatch[1]);
        if (name && !authors.includes(name)) {
          authors.push(name);
        }
      }
    }
  }

  flushLane();
  flushStatus();

  return { title, updatedAt, lanes, statuses, authors, hasAuthorsKey, body };
}

/**
 * Parse a single Markdown document back into a complete BoardData structure.
 */
export function parseMarkdownToBoard(markdown: string): BoardData {
  const fm = parseFrontmatter(markdown);

  const lanes: Lane[] = [...fm.lanes];
  const statuses: StatusOption[] =
    fm.statuses.length > 0
      ? [...fm.statuses]
      : [
          { id: 'status-open', name: 'Open', tone: 'amber' },
          { id: 'status-listening', name: 'Listening', tone: 'indigo' },
          { id: 'status-agreed', name: 'Agreed', tone: 'emerald' },
          { id: 'status-paused', name: 'Paused', tone: 'slate' },
          { id: 'status-needs-care', name: 'Needs Care', tone: 'crimson' },
        ];

  const authors: string[] = fm.hasAuthorsKey
    ? [...fm.authors]
    : ['Partner A', 'Partner B'];

  const ensureAuthor = (name: string): string => {
    const clean = name.trim();
    if (clean && !authors.includes(clean)) {
      authors.push(clean);
    }
    return clean;
  };

  const ensureLaneByName = (name: string): Lane => {
    const clean = name.trim();
    const existing = lanes.find((l) => l.name.toLowerCase() === clean.toLowerCase());
    if (existing) return existing;
    const created: Lane = { id: createId('lane'), name: clean };
    lanes.push(created);
    return created;
  };

  const ensureStatusByName = (name: string): StatusOption => {
    const clean = name.trim();
    const existing = statuses.find((s) => s.name.toLowerCase() === clean.toLowerCase());
    if (existing) return existing;
    const created: StatusOption = {
      id: createId('status'),
      name: clean,
      tone: 'slate',
    };
    statuses.push(created);
    return created;
  };

  const problems: ProblemItem[] = [];
  const bodyLines = fm.body.split('\n');

  let title = fm.title;
  let currentLane: Lane | null = null;
  let currentProblem: ProblemItem | null = null;
  let currentEntry: ThreadEntry | null = null;
  let mode: 'idle' | 'meta' | 'statement' | 'thread' | 'entry' = 'idle';
  let buffer: string[] = [];

  const flushEntry = () => {
    if (currentEntry && currentProblem) {
      currentEntry.content = buffer.join('\n').trim();
      currentProblem.entries.push(currentEntry);
    }
    currentEntry = null;
    buffer = [];
  };

  const flushStatement = () => {
    if (currentProblem && mode === 'statement') {
      currentProblem.statement = buffer.join('\n').trim();
      buffer = [];
    }
  };

  const flushProblem = () => {
    if (mode === 'statement') flushStatement();
    if (mode === 'entry') flushEntry();
    if (currentProblem) {
      problems.push(currentProblem);
    }
    currentProblem = null;
    mode = 'idle';
    buffer = [];
  };

  for (const line of bodyLines) {
    // Top-level H1 title (only before lanes start)
    if (!currentLane && !currentProblem && /^#\s+(.+)$/.test(line)) {
      const m = line.match(/^#\s+(.+)$/);
      if (m && !fm.title) {
        title = m[1].trim();
      }
      continue;
    }

    // Lane heading: "## Lane: Name"
    const laneMatch = line.match(/^##\s+Lane:\s+(.+)$/);
    if (laneMatch) {
      flushProblem();
      currentLane = ensureLaneByName(laneMatch[1]);
      continue;
    }

    // Structured Problem heading: "### [id:...] Title"
    const structuredProbMatch = line.match(/^###\s+\[id:([^\]]+)\]\s+(.+)$/);
    if (structuredProbMatch) {
      flushProblem();
      if (!currentLane) {
        currentLane = ensureLaneByName('Needs Discussion');
      }
      currentProblem = {
        id: structuredProbMatch[1].trim(),
        laneId: currentLane.id,
        title: structuredProbMatch[2].trim(),
        statement: '',
        statusId: statuses[0].id,
        priority: 'medium',
        tags: [],
        createdAt: new Date().toISOString(),
        entries: [],
      };
      mode = 'meta';
      buffer = [];
      continue;
    }

    // Problem Statement marker
    if (currentProblem && /^####\s+Problem Statement\s*$/.test(line)) {
      if (mode === 'entry') flushEntry();
      mode = 'statement';
      buffer = [];
      continue;
    }

    // Thread marker
    if (currentProblem && /^####\s+Thread\s*$/.test(line)) {
      if (mode === 'statement') flushStatement();
      mode = 'thread';
      buffer = [];
      continue;
    }

    // Thread Entry heading
    const entryMatch = line.match(
      /^#####\s+\[id:([^\]]+)\]\s+\[type:(comment|idea|question)\](?:\s+\[state:(open|closed)\])?(?:\s+\[parent:([^\]]+)\])?(?:\s+\[author:([^\]]+)\])?\s+\[time:([^\]]+)\](?:\s+\[edited:([^\]]+)\])?\s*$/
    );
    if (currentProblem && entryMatch) {
      if (mode === 'statement') flushStatement();
      if (mode === 'entry') flushEntry();
      const parsedKind = entryMatch[2] as EntryKind;
      const parsedState =
        parsedKind === 'question'
          ? ((entryMatch[3] as QuestionState | undefined) ?? 'open')
          : undefined;
      const parsedAuthor = entryMatch[5] ? ensureAuthor(entryMatch[5]) : undefined;
      currentEntry = {
        id: entryMatch[1].trim(),
        kind: parsedKind,
        ...(parsedState ? { questionState: parsedState } : {}),
        parentId: entryMatch[4] ? entryMatch[4].trim() : null,
        author: parsedAuthor || undefined,
        createdAt: entryMatch[6].trim(),
        updatedAt: entryMatch[7] ? entryMatch[7].trim() : undefined,
        content: '',
      };
      mode = 'entry';
      buffer = [];
      continue;
    }

    // Parse metadata lines right below the problem heading
    if (currentProblem && mode === 'meta') {
      const statusLine = line.match(/^-\s+\*\*Status\*\*:\s*(.+)$/);
      if (statusLine) {
        currentProblem.statusId = ensureStatusByName(statusLine[1]).id;
        continue;
      }
      const priorityLine = line.match(/^-\s+\*\*Priority\*\*:\s*(.+)$/);
      if (priorityLine) {
        const p = priorityLine[1].trim().toLowerCase() as Priority;
        currentProblem.priority = VALID_PRIORITIES.includes(p) ? p : 'medium';
        continue;
      }
      const authorLine = line.match(/^-\s+\*\*Author\*\*:\s*(.+)$/);
      if (authorLine) {
        const authorVal = ensureAuthor(authorLine[1]);
        if (authorVal) {
          currentProblem.author = authorVal;
        }
        continue;
      }
      const tagsLine = line.match(/^-\s+\*\*Tags\*\*:\s*(.+)$/);
      if (tagsLine) {
        const raw = tagsLine[1].trim();
        if (raw.toLowerCase() !== 'none') {
          currentProblem.tags = raw
            .split(/[,\s]+/)
            .map(normalizeTag)
            .filter(Boolean);
        }
        continue;
      }
      const createdLine = line.match(/^-\s+\*\*Created\*\*:\s*(.+)$/);
      if (createdLine) {
        currentProblem.createdAt = createdLine[1].trim();
        continue;
      }
      const updatedLine = line.match(/^-\s+\*\*Updated\*\*:\s*(.+)$/);
      if (updatedLine) {
        currentProblem.updatedAt = updatedLine[1].trim();
        continue;
      }
      continue;
    }

    // Accumulate statement or thread entry markdown content
    if (mode === 'statement' || mode === 'entry') {
      buffer.push(line);
    }
  }

  flushProblem();

  if (lanes.length === 0) {
    lanes.push(
      { id: 'lane-discuss', name: 'Needs Discussion' },
      { id: 'lane-working', name: 'Working Through' },
      { id: 'lane-habits', name: 'Shared Habits' },
      { id: 'lane-resolved', name: 'Resolved' }
    );
  }

  return {
    title: title || 'Relationship Dashboard',
    updatedAt: fm.updatedAt || new Date().toISOString(),
    lanes,
    statuses,
    authors,
    problems,
  };
}
