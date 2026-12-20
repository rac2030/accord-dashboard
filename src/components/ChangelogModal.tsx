import { X } from 'lucide-react';
import React, { useEffect } from 'react';
import { MarkdownViewer } from './MarkdownViewer';

interface ChangelogModalProps {
  version: string;
  changelogMarkdown: string;
  onClose: () => void;
}

export const ChangelogModal: React.FC<ChangelogModalProps> = ({
  version,
  changelogMarkdown,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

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
        aria-labelledby="changelog-heading"
        className="w-full max-w-[660px] max-h-[82vh] bg-white rounded-xl border border-[#DFE3E9] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 px-6 py-4 border-b border-[#E2E5EA] flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h2
              id="changelog-heading"
              className="font-[family-name:var(--font-display)] text-[17px] font-semibold text-[#14181F]"
            >
              Changelog
            </h2>
            <span className="text-[#B8C0CC]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-[12.5px] font-medium text-[#1F5E5B]">
              v{version}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close changelog"
            className="p-1.5 text-[#647082] hover:text-[#14181F] hover:bg-[#EFF1F4] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Rendered Changelog */}
        <div className="flex-1 min-h-0 overflow-y-auto lane-scroll px-6 py-5">
          <MarkdownViewer
            content={changelogMarkdown}
            emptyFallback="No changelog entries recorded yet."
          />
        </div>

        {/* Footer */}
        <div className="shrink-0 px-6 py-3 border-t border-[#E2E5EA] bg-[#FAFBFD] flex items-center justify-between gap-3">
          <span className="text-xs text-[#647082]">
            Semantic Versioning · Generated from Conventional Commits
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-[13px] font-medium text-[#2B3340] hover:text-[#14181F] bg-white border border-[#D5DAE2] hover:border-[#B8C0CC] rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
