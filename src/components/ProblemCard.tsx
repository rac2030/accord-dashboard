import { GripVertical, HelpCircle } from 'lucide-react';
import React, { useMemo } from 'react';
import {
  PRIORITY_META,
  ProblemItem,
  STATUS_TONE_STYLES,
  StatusOption,
} from '../types/dashboard';
import { formatTimestamp, markdownToPlainText } from '../utils/markdownHtml';

interface ProblemCardProps {
  problem: ProblemItem;
  status: StatusOption | undefined;
  isSelected: boolean;
  isDragging: boolean;
  isDropTargetBefore: boolean;
  selectedFilterTags: string[];
  onSelect: (problemId: string) => void;
  onTagClick: (tag: string) => void;
  onDragStart: (e: React.DragEvent<HTMLDivElement>, problemId: string) => void;
  onDragEnd: () => void;
  onDragOverCard: (e: React.DragEvent<HTMLDivElement>, problemId: string) => void;
  onDropOnCard: (e: React.DragEvent<HTMLDivElement>, problemId: string) => void;
}

export const ProblemCard: React.FC<ProblemCardProps> = ({
  problem,
  status,
  isSelected,
  isDragging,
  isDropTargetBefore,
  selectedFilterTags,
  onSelect,
  onTagClick,
  onDragStart,
  onDragEnd,
  onDragOverCard,
  onDropOnCard,
}) => {
  const priorityMeta = PRIORITY_META[problem.priority];
  const statusTone = status ? STATUS_TONE_STYLES[status.tone] : STATUS_TONE_STYLES.slate;

  const excerpt = useMemo(
    () => markdownToPlainText(problem.statement),
    [problem.statement]
  );

  const entryCount = problem.entries.length;
  const ideaCount = problem.entries.filter((e) => e.kind === 'idea').length;
  const openQuestions = useMemo(
    () =>
      problem.entries.filter(
        (e) => e.kind === 'question' && (e.questionState ?? 'open') === 'open'
      ),
    [problem.entries]
  );
  const openQuestionCount = openQuestions.length;
  const hasOpenQuestion = openQuestionCount > 0;
  const latestOpenQuestionPreview = useMemo(() => {
    if (openQuestions.length === 0) return '';
    return markdownToPlainText(openQuestions[openQuestions.length - 1].content);
  }, [openQuestions]);

  return (
    <div className="relative">
      {isDropTargetBefore && (
        <div
          className="h-0.5 bg-[#1F5E5B] rounded-full mb-2 -mt-0.5"
          aria-hidden="true"
        />
      )}
      <div
        draggable
        onDragStart={(e) => onDragStart(e, problem.id)}
        onDragEnd={onDragEnd}
        onDragOver={(e) => onDragOverCard(e, problem.id)}
        onDrop={(e) => onDropOnCard(e, problem.id)}
        onClick={() => onSelect(problem.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(problem.id);
          }
        }}
        className={`group rounded-lg border p-3.5 transition-all cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5E5B] ${
          hasOpenQuestion ? 'bg-[#FFFDF7]' : 'bg-white'
        } ${isDragging ? 'opacity-40 scale-[0.98]' : 'opacity-100'} ${
          isSelected
            ? 'border-[#1F5E5B] ring-1 ring-[#1F5E5B]/25'
            : hasOpenQuestion
            ? 'border-[#E5BC7A] hover:border-[#D49E48]'
            : 'border-[#DFE3E9] hover:border-[#BCC4D0]'
        }`}
      >
        {/* Title row with subtle drag affordance */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[14.5px] font-semibold text-[#14181F] leading-snug line-clamp-2">
            {problem.title}
          </h3>
          <span
            className="text-[#9AA5B4] opacity-40 group-hover:opacity-100 transition-opacity shrink-0 mt-0.5 cursor-grab active:cursor-grabbing"
            title="Drag to move lane"
            aria-hidden="true"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </span>
        </div>

        {/* Clean unboxed metadata row: Priority · Status · Author · Timestamp */}
        <div className="mt-1.5 flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[12px]">
          <span className={`font-semibold ${priorityMeta.textClass}`}>
            {priorityMeta.label}
          </span>
          <span className="text-[#B8C0CC]" aria-hidden="true">
            ·
          </span>
          <span className={`font-medium ${statusTone.textClass}`}>
            {status?.name ?? 'Open'}
          </span>
          {problem.author && (
            <>
              <span className="text-[#B8C0CC]" aria-hidden="true">
                ·
              </span>
              <span
                className="font-medium text-[#344054] truncate max-w-[120px]"
                title={`Author: ${problem.author}`}
              >
                {problem.author}
              </span>
            </>
          )}
          <span className="text-[#B8C0CC]" aria-hidden="true">
            ·
          </span>
          <span className="font-mono tabular-nums text-[11px] text-[#6B7482]">
            {formatTimestamp(problem.createdAt, true)}
          </span>
        </div>

        {/* Problem statement plain-text preview */}
        {excerpt && (
          <p className="mt-2 text-[13px] text-[#4E5766] leading-relaxed line-clamp-2">
            {excerpt}
          </p>
        )}

        {/* Open question highlight row */}
        {hasOpenQuestion && (
          <div
            className="mt-2.5 px-2.5 py-1.5 rounded-md bg-[#FEF3DC]/80 border border-[#F2D59F] flex items-center gap-1.5 text-[12px] text-[#92400E] min-w-0"
            title={
              latestOpenQuestionPreview
                ? `Open question: ${latestOpenQuestionPreview}`
                : 'Has an open question'
            }
          >
            <HelpCircle
              className="w-3.5 h-3.5 shrink-0 text-[#B45309]"
              aria-hidden="true"
            />
            <span className="font-semibold whitespace-nowrap shrink-0">
              {openQuestionCount === 1
                ? 'Open question'
                : `${openQuestionCount} open questions`}
            </span>
            {latestOpenQuestionPreview && (
              <span className="text-[#9A5B13] truncate min-w-0">
                — {latestOpenQuestionPreview}
              </span>
            )}
          </div>
        )}

        {/* Footer: unboxed clickable #tags + tabular thread count */}
        <div
          className={`mt-3 pt-2.5 border-t flex items-center justify-between gap-2 text-[11.5px] ${
            hasOpenQuestion ? 'border-[#F3E2BE]' : 'border-[#EFF1F4]'
          }`}
        >
          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 min-w-0">
            {problem.tags.length > 0 ? (
              problem.tags.slice(0, 4).map((tag) => {
                const isFiltered = selectedFilterTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTagClick(tag);
                    }}
                    className={`font-mono transition-colors cursor-pointer ${
                      isFiltered
                        ? 'text-[#1F5E5B] font-semibold underline underline-offset-2'
                        : 'text-[#647082] hover:text-[#1F5E5B]'
                    }`}
                    title={`Filter by #${tag}`}
                  >
                    #{tag}
                  </button>
                );
              })
            ) : (
              <span className="text-[#9AA5B4]">No tags</span>
            )}
            {problem.tags.length > 4 && (
              <span className="font-mono tabular-nums text-[#8A94A3]">
                +{problem.tags.length - 4}
              </span>
            )}
          </div>

          <div className="font-mono tabular-nums text-[#5B6472] whitespace-nowrap shrink-0">
            {entryCount === 0
              ? '0 notes'
              : ideaCount > 0
              ? `${entryCount} ${entryCount === 1 ? 'note' : 'notes'} · ${ideaCount} ${ideaCount === 1 ? 'idea' : 'ideas'}`
              : `${entryCount} ${entryCount === 1 ? 'note' : 'notes'}`}
          </div>
        </div>
      </div>
    </div>
  );
};
