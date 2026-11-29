import React from 'react';
import katex from 'katex';

interface MathTextProps {
  html: string;
  className?: string;
}

function renderLatexInHtml(raw: string): string {
  if (!raw) return '';
  // Replace display math $$...$$ first, then inline $...$
  let out = raw.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => {
    try {
      return katex.renderToString(expr.trim(), { displayMode: true, throwOnError: false });
    } catch {
      return expr;
    }
  });
  out = out.replace(/(?<!\\)\$([^$\n]+?)\$/g, (_, expr) => {
    try {
      return katex.renderToString(expr.trim(), { displayMode: false, throwOnError: false });
    } catch {
      return expr;
    }
  });
  return out;
}

export const MathText: React.FC<MathTextProps> = ({ html, className = '' }) => {
  const rendered = React.useMemo(() => renderLatexInHtml(html), [html]);
  return (
    <span
      className={`[&_code]:font-mono-code [&_code]:px-1 [&_code]:py-0.5 [&_code]:bg-[var(--surface-alt)] [&_code]:border [&_code]:border-[var(--ink)] [&_code]:text-[11px] ${className}`}
      dangerouslySetInnerHTML={{ __html: rendered }}
    />
  );
};
