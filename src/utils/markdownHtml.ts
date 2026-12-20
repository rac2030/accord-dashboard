import DOMPurify from 'dompurify';
import { marked } from 'marked';
import TurndownService from 'turndown';

marked.setOptions({
  breaks: true,
  gfm: true,
});

const turndown = new TurndownService({
  headingStyle: 'atx',
  bulletListMarker: '-',
  codeBlockStyle: 'fenced',
  emDelimiter: '*',
  strongDelimiter: '**',
});

// Preserve TipTap task list items as GFM checkboxes
turndown.addRule('tiptapTaskItem', {
  filter: (node) =>
    node.nodeName === 'LI' &&
    (node as HTMLElement).getAttribute('data-type') === 'taskItem',
  replacement: (content, node) => {
    const el = node as HTMLElement;
    const isChecked = el.getAttribute('data-checked') === 'true';
    const cleaned = content
      .replace(/^\n+/, '')
      .replace(/\n+$/, '')
      .replace(/\n/gm, '\n  ');
    return `- [${isChecked ? 'x' : ' '}] ${cleaned}\n`;
  },
});

turndown.addRule('tiptapTaskList', {
  filter: (node) =>
    node.nodeName === 'UL' &&
    (node as HTMLElement).getAttribute('data-type') === 'taskList',
  replacement: (content) => `\n${content.trim()}\n`,
});

// Strip empty checkbox inputs inside task items so they don't duplicate text
turndown.addRule('ignoreTaskCheckboxInput', {
  filter: (node) =>
    node.nodeName === 'INPUT' &&
    (node as HTMLInputElement).type === 'checkbox',
  replacement: () => '',
});

/**
 * Convert GFM checkbox HTML emitted by marked into TipTap-compatible taskList HTML
 */
function normalizeTaskListHtmlForTiptap(html: string): string {
  if (typeof window === 'undefined' || !html.includes('type="checkbox"')) {
    return html;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return html;

  const lists = Array.from(root.querySelectorAll('ul'));
  for (const ul of lists) {
    const items = Array.from(ul.children).filter((el) => el.tagName === 'LI');
    const hasCheckbox = items.some((li) =>
      li.querySelector('input[type="checkbox"]')
    );
    if (!hasCheckbox) continue;

    ul.setAttribute('data-type', 'taskList');
    for (const li of items) {
      const checkbox = li.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
      if (!checkbox) continue;
      const checked = checkbox.hasAttribute('checked') || checkbox.checked;
      li.setAttribute('data-type', 'taskItem');
      li.setAttribute('data-checked', checked ? 'true' : 'false');
      checkbox.remove();

      const label = doc.createElement('label');
      const input = doc.createElement('input');
      input.type = 'checkbox';
      if (checked) input.setAttribute('checked', 'checked');
      label.appendChild(input);

      const contentWrapper = doc.createElement('div');
      while (li.firstChild) {
        contentWrapper.appendChild(li.firstChild);
      }
      if (!contentWrapper.querySelector('p')) {
        const p = doc.createElement('p');
        p.innerHTML = contentWrapper.innerHTML.trim();
        contentWrapper.innerHTML = '';
        contentWrapper.appendChild(p);
      }

      li.appendChild(label);
      li.appendChild(contentWrapper);
    }
  }

  return root.innerHTML;
}

export function markdownToSafeHtml(markdown: string, forEditor = false): string {
  if (!markdown || !markdown.trim()) {
    return '';
  }
  const rawHtml = marked.parse(markdown, { async: false }) as string;
  const sanitized = DOMPurify.sanitize(rawHtml, {
    ADD_ATTR: ['data-type', 'data-checked', 'target', 'rel'],
  });
  return forEditor ? normalizeTaskListHtmlForTiptap(sanitized) : sanitized;
}

export function htmlToMarkdown(html: string): string {
  if (!html || html === '<p></p>') {
    return '';
  }
  const md = turndown.turndown(html);
  return md.replace(/\n{3,}/g, '\n\n').trim();
}

export function markdownToPlainText(markdown: string): string {
  if (!markdown) return '';
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s+/gm, '')
    .replace(/^[-*+]\s+\[[ xX]\]\s+/gm, '')
    .replace(/^[-*+]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/[*_~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatTimestamp(iso: string, compact = false): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[date.getMonth()];
  const day = String(date.getDate()).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  if (compact) {
    return `${month} ${day} · ${hours}:${minutes}`;
  }
  return `${month} ${day}, ${year} · ${hours}:${minutes}`;
}
