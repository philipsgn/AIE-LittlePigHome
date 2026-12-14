import React from 'react';
import { MathText } from './MathText';

interface ProfessorBoxProps {
  title?: string;
  items: string[];
  variant?: 'notebook' | 'tip';
}

export const ProfessorSprite: React.FC<{ size?: number }> = ({ size = 56 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className="shrink-0"
    aria-label="AI Professor Pixel Sprite"
  >
    {/* Hair / Hat */}
    <rect x="4" y="1" width="8" height="2" fill="#9D4EDD" />
    <rect x="3" y="2" width="10" height="2" fill="#E0AAFF" />
    {/* Face */}
    <rect x="4" y="4" width="8" height="6" fill="#FFE5D9" />
    <rect x="3" y="4" width="1" height="6" fill="#1A1A2E" />
    <rect x="12" y="4" width="1" height="6" fill="#1A1A2E" />
    {/* Glasses */}
    <rect x="4" y="5" width="3" height="2" fill="#4CC9F0" />
    <rect x="9" y="5" width="3" height="2" fill="#4CC9F0" />
    <rect x="7" y="6" width="2" height="1" fill="#1A1A2E" />
    <rect x="5" y="6" width="1" height="1" fill="#1A1A2E" />
    <rect x="10" y="6" width="1" height="1" fill="#1A1A2E" />
    {/* Mustache / Beard */}
    <rect x="5" y="8" width="6" height="2" fill="#FFFFFF" />
    {/* Lab Coat & Tie */}
    <rect x="3" y="10" width="10" height="5" fill="#FFFFFF" />
    <rect x="7" y="10" width="2" height="4" fill="#FF6B9D" />
    <rect x="3" y="10" width="1" height="5" fill="#1A1A2E" />
    <rect x="12" y="10" width="1" height="5" fill="#1A1A2E" />
    <rect x="3" y="15" width="10" height="1" fill="#1A1A2E" />
  </svg>
);

export const ProfessorBox: React.FC<ProfessorBoxProps> = ({
  title = 'AI PROFESSOR • SỔ TAY 30 GIÂY',
  items,
  variant = 'notebook',
}) => {
  if (!items || items.length === 0) return null;

  const bgAccent = variant === 'notebook' ? 'bg-[var(--surface-alt)]' : 'bg-[var(--surface)]';

  return (
    <div
      className={`editorial-callout border-l-2 border-[var(--pig-pink)] ${
        variant === 'notebook' ? 'bg-[var(--surface-alt)]/70' : 'bg-[var(--surface)]'
      } p-4 flex flex-col sm:flex-row gap-4 items-start`}
    >
      <div className="flex flex-col items-center gap-1 shrink-0">
        <ProfessorSprite size={46} />
        <span className="font-pixel text-[8px] px-1.5 py-0.5 bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--ink-muted)]">
          PROF. AI
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-sans font-semibold text-xs text-[var(--pig-pink-dark)] mb-2 flex items-center gap-2 tracking-wide">
          <span>{title}</span>
        </div>
        <ul className="space-y-1.5 text-xs sm:text-[13px] leading-relaxed text-[var(--ink)]">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="font-mono text-[var(--pig-pink-dark)] shrink-0 mt-0.5">&gt;</span>
              <span className="min-w-0">
                <MathText html={item} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
