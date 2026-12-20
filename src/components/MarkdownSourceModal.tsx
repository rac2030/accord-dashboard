import { Check, Copy, Download, Upload, X } from 'lucide-react';
import React, { useState } from 'react';

interface MarkdownSourceModalProps {
  markdown: string;
  fileName: string;
  onClose: () => void;
  onApplyMarkdown: (nextMarkdown: string) => void;
  onSaveFile: () => void;
  onOpenFile: () => void;
}

export const MarkdownSourceModal: React.FC<MarkdownSourceModalProps> = ({
  markdown,
  fileName,
  onClose,
  onApplyMarkdown,
  onSaveFile,
  onOpenFile,
}) => {
  const [draft, setDraft] = useState(markdown);
  const [copied, setCopied] = useState(false);

  const isModified = draft !== markdown;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored gracefully
    }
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
        aria-labelledby="md-source-heading"
        className="w-full max-w-[780px] h-[82vh] bg-white rounded-xl border border-[#DFE3E9] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 px-6 py-4 border-b border-[#E2E5EA] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="md-source-heading"
              className="font-[family-name:var(--font-display)] text-[17px] font-semibold text-[#14181F]"
            >
              Single-File Markdown Backend
            </h2>
            <p className="text-xs text-[#5B6472] mt-0.5 truncate">
              Everything on your dashboard is serialized in{' '}
              <span className="font-mono text-[#14181F]">{fileName}</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Markdown source"
            className="p-1.5 text-[#647082] hover:text-[#14181F] hover:bg-[#EFF1F4] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Strip */}
        <div className="shrink-0 px-6 py-2.5 border-b border-[#E8EBF0] bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenFile}
              className="px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#2B3340] bg-white border border-[#D5DAE2] hover:border-[#AEB8C7] rounded-md transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Load .md File</span>
            </button>
            <button
              type="button"
              onClick={onSaveFile}
              className="px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#2B3340] bg-white border border-[#D5DAE2] hover:border-[#AEB8C7] rounded-md transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save .md File</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#2B3340] bg-white border border-[#D5DAE2] hover:border-[#AEB8C7] rounded-md transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <span className="font-mono tabular-nums text-[11.5px] text-[#647082]">
            {draft.split('\n').length} lines
          </span>
        </div>

        {/* Editable Raw Markdown Area */}
        <div className="flex-1 min-h-0 p-4 bg-[#F6F7F8]">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            spellCheck={false}
            aria-label="Raw Markdown document"
            className="w-full h-full p-4 font-mono text-[12.5px] leading-relaxed text-[#14181F] bg-white border border-[#DFE3E9] rounded-lg resize-none focus:border-[#1F5E5B] focus:outline-none lane-scroll"
          />
        </div>

        {/* Footer */}
        <div className="shrink-0 px-6 py-3.5 border-t border-[#E2E5EA] bg-[#FAFBFD] flex items-center justify-between gap-3">
          <span className="text-xs text-[#647082]">
            {isModified
              ? 'Manual edits ready to parse into the board.'
              : 'You can edit or paste a saved dashboard Markdown file directly.'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-[13px] font-medium text-[#5B6472] hover:text-[#14181F] cursor-pointer"
            >
              Close
            </button>
            {isModified && (
              <button
                type="button"
                onClick={() => {
                  onApplyMarkdown(draft);
                  onClose();
                }}
                className="px-4 py-2 text-[13px] font-semibold text-white bg-[#1F5E5B] hover:bg-[#174A47] rounded-lg cursor-pointer"
              >
                Apply Markdown
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
