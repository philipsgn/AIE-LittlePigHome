import React, { useState, useMemo } from 'react';

interface CodeBlockProps {
  code: string;
  output?: string;
  index?: number;
}

const KEYWORDS = new Set([
  'import', 'from', 'as', 'def', 'class', 'return', 'if', 'elif', 'else',
  'for', 'while', 'in', 'not', 'and', 'or', 'with', 'async', 'await',
  'yield', 'try', 'except', 'raise', 'break', 'continue', 'pass',
  'True', 'False', 'None', 'SELECT', 'FROM', 'WHERE', 'WITH', 'AS',
  'OVER', 'PARTITION', 'BY', 'ORDER', 'DESC', 'ASC', 'AND', 'OR',
  'RUN', 'COPY', 'ENV', 'WORKDIR', 'USER', 'EXPOSE', 'CMD', 'HEALTHCHECK'
]);

function highlightLine(line: string): React.ReactNode[] {
  // Check if line has a Python/Docker comment or SQL -- comment
  const tokens: React.ReactNode[] = [];
  const regex = /(#[^\n]*|--[^\n]*|"""[\s\S]*?"""|"[^"\n]*"|'[^'\n]*'|\b\d+(?:\.\d+)?(?:e-?\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(line.slice(lastIdx, match.index));
    }
    const tok = match[0];
    if (tok.startsWith('#') || tok.startsWith('--')) {
      tokens.push(<span key={key++} className="text-[#9AA5B1] italic">{tok}</span>);
    } else if (tok.startsWith('"') || tok.startsWith("'")) {
      tokens.push(<span key={key++} className="text-[#FCE6B4]">{tok}</span>);
    } else if (/^\d/.test(tok)) {
      tokens.push(<span key={key++} className="text-[#A6D8F0]">{tok}</span>);
    } else if (KEYWORDS.has(tok)) {
      tokens.push(<span key={key++} className="text-[#F48FB1] font-semibold">{tok}</span>);
    } else {
      tokens.push(tok);
    }
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < line.length) {
    tokens.push(line.slice(lastIdx));
  }
  return tokens;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ code, output, index = 0 }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const lines = useMemo(() => code.split('\n'), [code]);

  return (
    <div className="pixel-code-box overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#3E2733] text-[#FFF8FA] border-b-2 border-[#3E2733]">
        <span className="font-pixel text-[10px] tracking-wider">
          CODE LAB #{index + 1}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="font-pixel text-[10px] px-2 py-0.5 bg-[#FCE6B4] text-[#3E2733] border border-[#3E2733] cursor-pointer hover:bg-[#9CE0C2]"
        >
          {copied ? 'COPIED!' : 'COPY'}
        </button>
      </div>
      <pre className="p-4 text-xs font-mono-code overflow-x-auto leading-relaxed whitespace-pre text-[#F8EEF2]">
        <code>
          {lines.map((ln, i) => (
            <div key={i}>{highlightLine(ln)}</div>
          ))}
        </code>
      </pre>
      {output && (
        <div className="border-t-2 border-[#523947] bg-[#140E16] px-4 py-2.5 text-[11px] font-mono-code text-[#9CE0C2] whitespace-pre-wrap">
          <div className="font-pixel text-[9px] text-[#FCE6B4] mb-1">EXPECTED OUTPUT:</div>
          {output}
        </div>
      )}
    </div>
  );
};
