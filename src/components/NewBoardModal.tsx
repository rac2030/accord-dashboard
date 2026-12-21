import {
  CalendarHeart,
  FilePlus2,
  Hammer,
  HeartHandshake,
  Home,
  Wallet,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { BOARD_TEMPLATES, BoardTemplate, BoardTemplateId } from '../data/boardTemplates';
import { BoardData } from '../types/dashboard';

interface NewBoardModalProps {
  hasUnsavedChanges: boolean;
  onSaveCurrentFirst: () => void;
  onClose: () => void;
  onCreateBoard: (board: BoardData, fileName: string) => void;
}

const TEMPLATE_ICONS: Record<BoardTemplateId, React.ComponentType<{ className?: string }>> = {
  empty: FilePlus2,
  'relationship-topics': HeartHandshake,
  'household-chores': Home,
  'shared-finances': Wallet,
  'date-nights-trips': CalendarHeart,
  'home-projects': Hammer,
};

function ensureMarkdownExtension(raw: string, fallback: string): string {
  const cleaned = raw.trim().replace(/[\\/]/g, '-');
  if (!cleaned) return fallback;
  return cleaned.toLowerCase().endsWith('.md') ? cleaned : `${cleaned}.md`;
}

export const NewBoardModal: React.FC<NewBoardModalProps> = ({
  hasUnsavedChanges,
  onSaveCurrentFirst,
  onClose,
  onCreateBoard,
}) => {
  const [selectedId, setSelectedId] = useState<BoardTemplateId>('empty');
  const [customTitle, setCustomTitle] = useState(BOARD_TEMPLATES[0].defaultTitle);
  const [customFileName, setCustomFileName] = useState(BOARD_TEMPLATES[0].suggestedFileName);
  const [titleEditedManually, setTitleEditedManually] = useState(false);
  const [fileEditedManually, setFileEditedManually] = useState(false);
  const [includeSamples, setIncludeSamples] = useState(false);

  const selectedTemplate: BoardTemplate =
    BOARD_TEMPLATES.find((t) => t.id === selectedId) ?? BOARD_TEMPLATES[0];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSelectTemplate = (template: BoardTemplate) => {
    setSelectedId(template.id);
    if (!titleEditedManually) {
      setCustomTitle(template.defaultTitle);
    }
    if (!fileEditedManually) {
      setCustomFileName(template.suggestedFileName);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const board = selectedTemplate.build({
      title: customTitle.trim() || selectedTemplate.defaultTitle,
      includeSamples: selectedTemplate.id === 'empty' ? false : includeSamples,
    });
    const finalFileName = ensureMarkdownExtension(
      customFileName,
      selectedTemplate.suggestedFileName
    );
    onCreateBoard(board, finalFileName);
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
        aria-labelledby="new-board-heading"
        className="w-full max-w-[780px] max-h-[88vh] bg-white rounded-xl border border-[#DFE3E9] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 px-6 py-4 border-b border-[#E2E5EA] flex items-center justify-between gap-4">
          <div>
            <h2
              id="new-board-heading"
              className="font-[family-name:var(--font-display)] text-[17px] font-semibold text-[#14181F]"
            >
              Create New Board
            </h2>
            <p className="text-xs text-[#5B6472] mt-0.5">
              Start with an empty workspace or pick a tailored template for your household.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new board dialog"
            className="p-1.5 text-[#647082] hover:text-[#14181F] hover:bg-[#EFF1F4] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto lane-scroll px-6 py-5 space-y-5">
            {hasUnsavedChanges && (
              <div className="rounded-lg border border-[#F3D7A5] bg-[#FFFBF2] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-[#7A4B0C]">
                <span>
                  Your active board has unsaved changes. Save first if you want to keep them before switching.
                </span>
                <button
                  type="button"
                  onClick={onSaveCurrentFirst}
                  className="font-semibold text-[#1F5E5B] hover:underline underline-offset-2 whitespace-nowrap cursor-pointer"
                >
                  Save current board
                </button>
              </div>
            )}

            {/* Template Selector Grid */}
            <div
              role="radiogroup"
              aria-label="Board templates"
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {BOARD_TEMPLATES.map((template) => {
                const Icon = TEMPLATE_ICONS[template.id];
                const isSelected = template.id === selectedId;
                return (
                  <button
                    key={template.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectTemplate(template)}
                    className={`text-left rounded-lg border p-3.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5E5B] ${
                      isSelected
                        ? 'border-[#1F5E5B] bg-[#EAF2F1]/55 ring-1 ring-[#1F5E5B]/20'
                        : 'border-[#DFE3E9] bg-white hover:border-[#BCC4D0]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? 'text-[#1F5E5B]' : 'text-[#5B6472]'
                          }`}
                        />
                        <span className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold text-[#14181F] truncate">
                          {template.name}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-[11px] text-[#647082] whitespace-nowrap shrink-0">
                        {template.lanes.length} lanes
                      </span>
                    </div>

                    <p className="mt-1.5 text-[12.5px] text-[#4E5766] leading-relaxed">
                      {template.tagline}
                    </p>

                    <div className="mt-2.5 pt-2 border-t border-[#E8EBF0] text-[11px] text-[#647082] truncate">
                      {template.lanes.map((l) => l.name).join(' · ')}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Board Title, Suggested Filename, and Starter Content Option */}
            <div className="pt-4 border-t border-[#E8EBF0] space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="new-board-title"
                    className="block text-xs font-medium text-[#4E5766] mb-1.5"
                  >
                    Board Title
                  </label>
                  <input
                    id="new-board-title"
                    type="text"
                    value={customTitle}
                    onChange={(e) => {
                      setCustomTitle(e.target.value);
                      setTitleEditedManually(true);
                    }}
                    placeholder={selectedTemplate.defaultTitle}
                    className="w-full h-9 px-3 text-[13.5px] bg-white border border-[#D5DAE2] rounded-lg text-[#14181F] placeholder:text-[#98A2B3] focus:border-[#1F5E5B] focus:outline-none focus:ring-2 focus:ring-[#1F5E5B]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-board-filename"
                    className="block text-xs font-medium text-[#4E5766] mb-1.5"
                  >
                    Markdown File Name
                  </label>
                  <input
                    id="new-board-filename"
                    type="text"
                    value={customFileName}
                    onChange={(e) => {
                      setCustomFileName(e.target.value);
                      setFileEditedManually(true);
                    }}
                    placeholder={selectedTemplate.suggestedFileName}
                    className="w-full h-9 px-3 text-[13px] font-mono bg-white border border-[#D5DAE2] rounded-lg text-[#14181F] placeholder:text-[#98A2B3] focus:border-[#1F5E5B] focus:outline-none focus:ring-2 focus:ring-[#1F5E5B]/15"
                  />
                </div>
              </div>

              {selectedTemplate.id !== 'empty' && (
                <label className="inline-flex items-center gap-2.5 text-[13px] text-[#2B3340] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeSamples}
                    onChange={(e) => setIncludeSamples(e.target.checked)}
                    className="w-4 h-4 accent-[#1F5E5B] rounded cursor-pointer"
                  />
                  <span>
                    Fill with {selectedTemplate.sampleCount} demo items (leave unchecked for empty lanes only)
                  </span>
                </label>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="shrink-0 px-6 py-3.5 border-t border-[#E2E5EA] bg-[#FAFBFD] flex items-center justify-between gap-3">
            <span className="text-xs text-[#647082] truncate font-mono tabular-nums">
              {selectedTemplate.lanes.length} lanes · {selectedTemplate.statuses.length} statuses ·{' '}
              {selectedTemplate.id !== 'empty' && includeSamples
                ? `${selectedTemplate.sampleCount} demo items`
                : 'Empty lanes'}
            </span>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-[13px] font-medium text-[#5B6472] hover:text-[#14181F] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-[13px] font-semibold text-white bg-[#1F5E5B] hover:bg-[#174A47] rounded-lg transition-colors cursor-pointer"
              >
                Create Board
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
