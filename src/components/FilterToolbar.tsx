import { ChevronDown, Search, Tag, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { Priority } from '../types/dashboard';

interface FilterToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  priorityFilter: Priority | 'all';
  onPriorityChange: (value: Priority | 'all') => void;
  selectedTags: string[];
  onToggleTag: (tag: string) => void;
  allTags: Array<{ tag: string; count: number }>;
  onClearFilters: () => void;
  visibleCount: number;
  totalCount: number;
  fileName: string;
  hasUnsavedChanges: boolean;
  fileLinked: boolean;
  statusNotice: string | null;
  onOpenSource: () => void;
}

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  searchQuery,
  onSearchChange,
  priorityFilter,
  onPriorityChange,
  selectedTags,
  onToggleTag,
  allTags,
  onClearFilters,
  visibleCount,
  totalCount,
  fileName,
  hasUnsavedChanges,
  fileLinked,
  statusNotice,
  onOpenSource,
}) => {
  const [tagMenuOpen, setTagMenuOpen] = useState(false);
  const [tagMenuQuery, setTagMenuQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setTagMenuOpen(false);
      }
    };
    if (tagMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [tagMenuOpen]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || priorityFilter !== 'all' || selectedTags.length > 0;

  // Suggest matching tags when user types "#..." in search box
  const hashTokenMatch = searchQuery.match(/(?:^|\s)#([a-zA-Z0-9_-]*)$/);
  const suggestedSearchTags = hashTokenMatch
    ? allTags
        .filter((t) => t.tag.startsWith(hashTokenMatch[1].toLowerCase()))
        .slice(0, 6)
    : [];

  const filteredMenuTags = allTags.filter((t) =>
    t.tag.includes(tagMenuQuery.trim().toLowerCase().replace(/^#/, ''))
  );

  const applySuggestedHashTag = (tag: string) => {
    const replaced = searchQuery.replace(/(^|\s)#[a-zA-Z0-9_-]*$/, `$1#${tag} `);
    onSearchChange(replaced);
  };

  return (
    <div className="shrink-0 bg-white border-b border-[#E2E5EA] px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
      {/* Left controls: Search, Priority segmented control, Tag filter */}
      <div className="flex flex-wrap items-center gap-3 min-w-0">
        {/* Free text + #tag search */}
        <div className="relative w-64 sm:w-72">
          <Search
            className="w-3.5 h-3.5 text-[#7A8494] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search text or #tag…"
            aria-label="Search topics and tags"
            className="w-full h-9 pl-8.5 pr-8 text-[13px] bg-[#F6F7F8] border border-[#DFE3E9] rounded-lg text-[#14181F] placeholder:text-[#7A8494] focus:bg-white focus:border-[#1F5E5B] focus:outline-none focus:ring-2 focus:ring-[#1F5E5B]/15 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#7A8494] hover:text-[#14181F] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Inline #tag autocomplete popover */}
          {suggestedSearchTags.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#DCE0E7] rounded-lg shadow-lg z-30 py-1">
              <div className="px-2.5 py-1 text-[11px] font-medium text-[#6B7482]">
                Filter by tag
              </div>
              {suggestedSearchTags.map(({ tag, count }) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => applySuggestedHashTag(tag)}
                  className="w-full px-2.5 py-1.5 text-left text-[12.5px] flex items-center justify-between hover:bg-[#F3F5F8] text-[#14181F] cursor-pointer"
                >
                  <span className="font-mono text-[#1F5E5B]">#{tag}</span>
                  <span className="font-mono tabular-nums text-[11px] text-[#6B7482]">
                    {count}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Priority segmented control */}
        <div
          role="group"
          aria-label="Filter by priority"
          className="inline-flex items-center p-0.5 bg-[#EFF1F4] rounded-lg border border-[#E2E5EA]"
        >
          {(['all', 'high', 'medium', 'low'] as const).map((level) => {
            const active = priorityFilter === level;
            const label =
              level === 'all'
                ? 'All'
                : level === 'high'
                ? 'High'
                : level === 'medium'
                ? 'Medium'
                : 'Low';
            return (
              <button
                key={level}
                type="button"
                onClick={() => onPriorityChange(level)}
                className={`px-2.5 py-1 text-[12.5px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#14181F] shadow-xs'
                    : 'text-[#5B6472] hover:text-[#14181F]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Tag multi-select filter dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setTagMenuOpen((open) => !open)}
            className={`h-9 px-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedTags.length > 0
                ? 'bg-[#EAF2F1] border-[#1F5E5B]/35 text-[#1F5E5B]'
                : 'bg-white border-[#DFE3E9] text-[#4E5766] hover:border-[#C5CCD6] hover:text-[#14181F]'
            }`}
          >
            <Tag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {selectedTags.length > 0 ? `Tags (${selectedTags.length})` : 'Tags'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
          </button>

          {tagMenuOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-60 bg-white border border-[#DCE0E7] rounded-lg shadow-lg z-30 p-2">
              <input
                type="text"
                value={tagMenuQuery}
                onChange={(e) => setTagMenuQuery(e.target.value)}
                placeholder="Find a tag…"
                className="w-full h-8 px-2.5 text-[12.5px] bg-[#F6F7F8] border border-[#E2E5EA] rounded-md text-[#14181F] placeholder:text-[#7A8494] focus:bg-white focus:border-[#1F5E5B] focus:outline-none mb-1.5"
              />
              <div className="max-h-56 overflow-y-auto lane-scroll space-y-0.5">
                {filteredMenuTags.length === 0 ? (
                  <p className="px-2 py-3 text-xs text-[#7A8494] text-center">
                    No matching tags
                  </p>
                ) : (
                  filteredMenuTags.map(({ tag, count }) => {
                    const checked = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => onToggleTag(tag)}
                        className={`w-full px-2 py-1.5 rounded-md text-left text-[12.5px] flex items-center justify-between transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#EAF2F1] text-[#1F5E5B] font-medium'
                            : 'text-[#2B3340] hover:bg-[#F3F5F8]'
                        }`}
                      >
                        <span className="font-mono truncate">#{tag}</span>
                        <span className="font-mono tabular-nums text-[11px] text-[#6B7482] ml-2">
                          {count}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
              {selectedTags.length > 0 && (
                <div className="pt-1.5 mt-1.5 border-t border-[#E8EBF0]">
                  <button
                    type="button"
                    onClick={() => {
                      selectedTags.forEach((t) => onToggleTag(t));
                    }}
                    className="w-full py-1 text-xs font-medium text-[#5B6472] hover:text-[#14181F] cursor-pointer"
                  >
                    Clear selected tags
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Active tag filter toggles (interactive buttons to remove) */}
        {selectedTags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onToggleTag(tag)}
            className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-mono text-[#1F5E5B] bg-[#EAF2F1] hover:bg-[#DCEAE8] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={`Remove #${tag} filter`}
          >
            <span>#{tag}</span>
            <X className="w-3 h-3" aria-hidden="true" />
          </button>
        ))}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="text-xs font-medium text-[#5B6472] hover:text-[#14181F] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      {/* Right quiet metadata: file name, save status, topic count */}
      <div className="flex items-center gap-2 text-xs text-[#5B6472] whitespace-nowrap shrink-0">
        {statusNotice ? (
          <span className="text-[#1F5E5B] font-medium">{statusNotice}</span>
        ) : (
          <>
            <button
              type="button"
              onClick={onOpenSource}
              title={`View or edit raw Markdown source (${fileName})`}
              className="font-mono text-[#2B3340] hover:text-[#1F5E5B] hover:underline underline-offset-2 max-w-[200px] truncate cursor-pointer transition-colors"
            >
              {fileName}
            </button>
            <span aria-hidden="true">·</span>
            <span>
              {hasUnsavedChanges
                ? 'Unsaved changes'
                : fileLinked
                ? 'Synced to file'
                : 'Saved locally'}
            </span>
          </>
        )}
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">
          {visibleCount === totalCount
            ? `${totalCount} ${totalCount === 1 ? 'topic' : 'topics'}`
            : `${visibleCount} of ${totalCount}`}
        </span>
      </div>
    </div>
  );
};
