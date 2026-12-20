import React, { useMemo } from 'react';
import { markdownToSafeHtml } from '../utils/markdownHtml';

interface MarkdownViewerProps {
  content: string;
  emptyFallback?: string;
  className?: string;
}

export const MarkdownViewer: React.FC<MarkdownViewerProps> = ({
  content,
  emptyFallback = 'No details written yet.',
  className = '',
}) => {
  const safeHtml = useMemo(() => markdownToSafeHtml(content, true), [content]);

  if (!content || !content.trim()) {
    return (
      <p className={`text-sm text-[#8A94A3] italic ${className}`}>
        {emptyFallback}
      </p>
    );
  }

  return (
    <div
      className={`md-prose [&_input[type="checkbox"]]:pointer-events-none ${className}`}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
};
