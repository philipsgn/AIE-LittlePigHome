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

  const navItems: { id: ActiveZone; label: string; mobileLabel: string }[] = [
    { id: 'curriculum', label: 'LỘ TRÌNH', mobileLabel: 'LỘ TRÌNH' },
    { id: 'interview', label: '900+ CÂU HỎI', mobileLabel: '938 CÂU HỎI' },
    { id: 'capstone', label: 'CAPSTONE & LAB', mobileLabel: 'CAPSTONE' },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Ultra-Flat Editorial Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/92 backdrop-blur-md pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-13 flex items-center justify-between gap-4">
          {/* Brand + Clean Piggy Sprite */}
          <div className="flex items-center gap-2.5 shrink-0">
            <PigMascot mood={pigMood} size={32} />
            <span className="font-pixel text-xs tracking-wider text-[var(--ink)]">
              PIG PIXEL
            </span>
          </div>

          {/* Desktop Minimalist Underline Navigation */}
          <nav className="hidden md:flex items-center gap-6 h-full">
            {navItems.map((item) => {
              const active = activeZone === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectZone(item.id)}
                  className={`h-full flex items-center font-pixel text-[11px] tracking-wide border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--pig-pink)] text-[var(--ink)]'
                      : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Compact Progress + Minimal Theme Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2.5">
              <span className="font-pixel text-[10px] text-[var(--ink-muted)]">
                LVL {lvl} · {pct}%
              </span>
              <div className="w-24 h-1.5 bg-[var(--surface-alt)] overflow-hidden">
                <div
                  className="h-full bg-[var(--pig-pink)] transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <span className="sm:hidden font-pixel text-[9px] text-[var(--ink-muted)]">
              LV{lvl} · {pct}%
            </span>

            <button
              type="button"
              onClick={onToggleDark}
              className="border border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--pig-pink)] px-2.5 py-1 font-pixel text-[9px] text-[var(--ink)] transition-colors cursor-pointer"
              title="Đổi giao diện Sáng Hồng / Tối"
            >
              {darkMode ? 'LIGHT' : 'DARK'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 pb-24 md:pb-10">
        {children}
      </main>

      {/* Minimalist Footer */}
      <footer className="hidden md:block border-t border-[var(--border)] py-4 px-4 text-center text-xs text-[var(--ink-muted)]">
        <span className="font-pixel text-[10px] tracking-wider">
          PIG PIXEL · AI ENGINEER ROADMAP 2027
        </span>
      </footer>

      {/* Mobile Minimalist Bottom Tab Bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--bg)]/95 backdrop-blur-md border-t border-[var(--border)] grid grid-cols-3 pb-[env(safe-area-inset-bottom)]"
        aria-label="Mobile Bottom Navigation"
      >
        {navItems.map((item) => {
          const active = activeZone === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectZone(item.id)}
              className={`py-2.5 px-1 flex flex-col items-center justify-center border-t-2 font-pixel text-[9px] transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--pig-pink)] text-[var(--ink)] bg-[var(--surface-alt)]/60'
                  : 'border-transparent text-[var(--ink-muted)]'
              }`}
            >
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
