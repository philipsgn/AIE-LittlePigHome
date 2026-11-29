import React from 'react';
import { PigMascot, PigMood } from './PigMascot';

export type ActiveZone = 'curriculum' | 'interview' | 'capstone';

interface PixelLayoutProps {
  activeZone: ActiveZone;
  onSelectZone: (zone: ActiveZone) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  completedTabsCount: number;
  totalTabsCount: number;
  pigMood: PigMood;
  pigStatusText: string;
  children: React.ReactNode;
}

export const PixelLayout: React.FC<PixelLayoutProps> = ({
  activeZone,
  onSelectZone,
  darkMode,
  onToggleDark,
  completedTabsCount,
  totalTabsCount,
  pigMood,
  children,
}) => {
  const pct = totalTabsCount > 0 ? Math.round((completedTabsCount / totalTabsCount) * 100) : 0;
  const xp = completedTabsCount * 100;
  const lvl = Math.floor(xp / 500) + 1;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top RPG Header */}
      <header className="sticky top-0 z-40 bg-[var(--surface)] border-b-[3px] border-[var(--ink)] pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand + Mascot */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="p-0.5 sm:p-1 bg-[var(--butter)] border-2 border-[var(--ink)] shadow-[2px_2px_0_#D495AA] shrink-0">
              <PigMascot mood={pigMood} size={38} className="sm:hidden" />
              <PigMascot mood={pigMood} size={46} className="hidden sm:inline-flex" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="font-pixel text-xs sm:text-base tracking-tight truncate">
                  PIG PIXEL
                </h1>
                <span className="font-pixel text-[9px] sm:text-[10px] px-1.5 py-0.5 bg-[var(--pig-pink)] text-[#3E2733] border border-[var(--ink)] shrink-0">
                  AI ENG
                </span>
              </div>
            </div>
          </div>

          {/* Desktop 3 Zone Navigation */}
          <nav className="hidden md:flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectZone('curriculum')}
              className={`pixel-btn font-pixel text-[11px] px-3 py-2 ${
                activeZone === 'curriculum'
                  ? 'bg-[var(--pig-pink)] text-[#3E2733]'
                  : 'bg-[var(--surface)] text-[var(--ink)]'
              }`}
            >
              1. LỘ TRÌNH COURSERA (5 COURSES)
            </button>
            <button
              type="button"
              onClick={() => onSelectZone('interview')}
              className={`pixel-btn font-pixel text-[11px] px-3 py-2 ${
                activeZone === 'interview'
                  ? 'bg-[var(--sky)] text-[#3E2733]'
                  : 'bg-[var(--surface)] text-[var(--ink)]'
              }`}
            >
              2. NGÂN HÀNG 900+ CÂU HỎI
            </button>
            <button
              type="button"
              onClick={() => onSelectZone('capstone')}
              className={`pixel-btn font-pixel text-[11px] px-3 py-2 ${
                activeZone === 'capstone'
                  ? 'bg-[var(--mint)] text-[#3E2733]'
                  : 'bg-[var(--surface)] text-[var(--ink)]'
              }`}
            >
              3. CAPSTONE & DRILLS
            </button>
          </nav>

          {/* XP + Theme Toggle */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Mobile Compact XP Pill */}
            <div className="md:hidden px-2 py-1 bg-[var(--surface-alt)] border-2 border-[var(--ink)] font-pixel text-[9px]">
              LV{lvl} • {pct}%
            </div>

            {/* Desktop XP Bar */}
            <div className="hidden md:block text-right">
              <div className="font-pixel text-[10px] text-[var(--ink-muted)]">
                LVL {lvl} • {xp} XP ({pct}%)
              </div>
              <div className="w-36 h-3 bg-[var(--bg)] border-2 border-[var(--ink)] mt-1">
                <div
                  className="h-full bg-[var(--mint)] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleDark}
              className="pixel-btn font-pixel text-[9px] sm:text-[10px] px-2 sm:px-2.5 py-1.5 sm:py-2 bg-[var(--butter)] text-[#3E2733]"
              title="Đổi giao diện Sáng Hồng / Dark Arcade"
            >
              {darkMode ? 'LIGHT' : 'ARCADE'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content (Extra bottom padding on mobile for Bottom Tab Bar) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-6 pb-24 md:pb-6">
        {children}
      </main>

      {/* Desktop Footer */}
      <footer className="hidden md:block border-t-[3px] border-[var(--ink)] bg-[var(--surface)] py-3 px-4 text-center text-xs text-[var(--ink-muted)]">
        <span className="font-pixel text-[10px]">
          PIG PIXEL FOR STUDYING AI ENGINEER WITH AI PROFESSOR • T1/2027 EDITION
        </span>
      </footer>

      {/* Mobile Native-Like Bottom Tab Bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--surface)] border-t-[3px] border-[var(--ink)] grid grid-cols-3 pb-[env(safe-area-inset-bottom)]"
        aria-label="Mobile Bottom Navigation"
      >
        <button
          type="button"
          onClick={() => onSelectZone('curriculum')}
          className={`py-2.5 px-1 flex flex-col items-center justify-center gap-0.5 border-r-2 border-[var(--ink)] font-pixel text-[9px] cursor-pointer ${
            activeZone === 'curriculum'
              ? 'bg-[var(--pig-pink)] text-[#3E2733]'
              : 'bg-[var(--surface)] text-[var(--ink)]'
          }`}
        >
          <span className="text-xs leading-none">[01]</span>
          <span>LỘ TRÌNH</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectZone('interview')}
          className={`py-2.5 px-1 flex flex-col items-center justify-center gap-0.5 border-r-2 border-[var(--ink)] font-pixel text-[9px] cursor-pointer ${
            activeZone === 'interview'
              ? 'bg-[var(--sky)] text-[#3E2733]'
              : 'bg-[var(--surface)] text-[var(--ink)]'
          }`}
        >
          <span className="text-xs leading-none">[02]</span>
          <span>938 CÂU HỎI</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectZone('capstone')}
          className={`py-2.5 px-1 flex flex-col items-center justify-center gap-0.5 font-pixel text-[9px] cursor-pointer ${
            activeZone === 'capstone'
              ? 'bg-[var(--mint)] text-[#3E2733]'
              : 'bg-[var(--surface)] text-[var(--ink)]'
          }`}
        >
          <span className="text-xs leading-none">[03]</span>
          <span>CAPSTONE</span>
        </button>
      </nav>
    </div>
  );
};
