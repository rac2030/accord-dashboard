import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  CheckSquare,
  Code,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Quote,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { htmlToMarkdown, markdownToSafeHtml } from '../utils/markdownHtml';

interface WysiwygMarkdownEditorProps {
  value: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
  minHeightClass?: string;
  autoFocus?: boolean;
  onSubmitShortcut?: () => void;
}

export const WysiwygMarkdownEditor: React.FC<WysiwygMarkdownEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write with Markdown shortcuts (**, -, 1., >, [ ]) or use the toolbar…',
  minHeightClass = 'min-h-[112px]',
  autoFocus = false,
  onSubmitShortcut,
}) => {
  const [rawMode, setRawMode] = useState(false);
  const lastEmittedRef = useRef<string>(value);
  const submitRef = useRef(onSubmitShortcut);
  submitRef.current = onSubmitShortcut;

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Placeholder.configure({
        placeholder,
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
    ],
    content: markdownToSafeHtml(value, true),
    autofocus: autoFocus ? 'end' : false,
    editorProps: {
      attributes: {
        class: `md-prose tiptap px-3.5 py-2.5 ${minHeightClass} focus:outline-none`,
      },
      handleKeyDown: (_view, event) => {
        if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
          if (submitRef.current) {
            event.preventDefault();
            submitRef.current();
            return true;
          }
        }
        return false;
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      const md = htmlToMarkdown(currentEditor.getHTML());
      lastEmittedRef.current = md;
      onChange(md);
    },
  });

  // Keep TipTap synced when value changes externally (e.g. clearing composer or switching topics)
  useEffect(() => {
    if (!editor || rawMode) return;
    if (value !== lastEmittedRef.current) {
      lastEmittedRef.current = value;
      const html = markdownToSafeHtml(value, true);
      editor.commands.setContent(html || '<p></p>', { emitUpdate: false });
    }
  }, [editor, value, rawMode]);

  const handleToggleMode = () => {
    if (rawMode && editor) {
      // Switching back from raw Markdown to WYSIWYG
      lastEmittedRef.current = value;
      editor.commands.setContent(markdownToSafeHtml(value, true) || '<p></p>', {
        emitUpdate: false,
      });
    }
    setRawMode((prev) => !prev);
  };

  const toolbarBtnClass = (active: boolean) =>
    `inline-flex items-center justify-center w-7 h-7 rounded transition-colors ${
      active
        ? 'bg-[#EAF2F1] text-[#1F5E5B]'
        : 'text-[#5B6472] hover:bg-[#EFF1F4] hover:text-[#14181F]'
    }`;

  return (
    <div className="border border-[#D5DAE2] rounded-lg bg-white focus-within:border-[#1F5E5B] focus-within:ring-2 focus-within:ring-[#1F5E5B]/15 transition-all overflow-hidden">
      {/* Compact Formatting Toolbar */}
      <div className="flex items-center justify-between gap-2 px-2 py-1.5 border-b border-[#E8EBF0] bg-[#FAFBFD]">
        <div className="flex items-center gap-0.5 flex-wrap">
          {!rawMode && editor && (
            <>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBold().run()}
                className={toolbarBtnClass(editor.isActive('bold'))}
                title="Bold (Ctrl+B)"
                aria-label="Bold"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleItalic().run()}
                className={toolbarBtnClass(editor.isActive('italic'))}
                title="Italic (Ctrl+I)"
                aria-label="Italic"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                className={toolbarBtnClass(editor.isActive('heading', { level: 2 }))}
                title="Heading"
                aria-label="Heading"
              >
                <Heading2 className="w-3.5 h-3.5" />
              </button>
              <span className="w-px h-4 bg-[#E2E5EA] mx-1" aria-hidden="true" />
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                className={toolbarBtnClass(editor.isActive('bulletList'))}
                title="Bullet list"
                aria-label="Bullet list"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                className={toolbarBtnClass(editor.isActive('orderedList'))}
                title="Numbered list"
                aria-label="Numbered list"
              >
                <ListOrdered className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleTaskList().run()}
                className={toolbarBtnClass(editor.isActive('taskList'))}
                title="Checklist"
                aria-label="Checklist"
              >
                <CheckSquare className="w-3.5 h-3.5" />
              </button>
              <span className="w-px h-4 bg-[#E2E5EA] mx-1" aria-hidden="true" />
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                className={toolbarBtnClass(editor.isActive('blockquote'))}
                title="Quote"
                aria-label="Quote"
              >
                <Quote className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleCode().run()}
                className={toolbarBtnClass(editor.isActive('code'))}
                title="Inline code"
                aria-label="Inline code"
              >
                <Code className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {rawMode && (
            <span className="text-xs font-mono text-[#5B6472] px-1.5">
              Raw Markdown
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleToggleMode}
          className="text-xs font-medium text-[#5B6472] hover:text-[#14181F] px-2 py-1 rounded hover:bg-[#EFF1F4] transition-colors whitespace-nowrap shrink-0"
        >
          {rawMode ? 'Visual Editor' : 'Markdown'}
        </button>
      </div>

      {/* Editor Surface */}
      {rawMode ? (
        <textarea
          value={value}
          onChange={(e) => {
            lastEmittedRef.current = e.target.value;
            onChange(e.target.value);
          }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && submitRef.current) {
              e.preventDefault();
              submitRef.current();
            }
          }}
          placeholder={placeholder}
          className={`w-full px-3.5 py-2.5 font-mono text-[13px] leading-relaxed text-[#14181F] placeholder:text-[#98A2B3] resize-y focus:outline-none ${minHeightClass}`}
        />
      ) : (
        <EditorContent editor={editor} />
      )}
    </div>
  );
};
