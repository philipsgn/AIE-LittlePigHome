import React from 'react';
import { PigMascot, PigMood } from './PigMascot';
import { PomodoroState } from '../../utils/pomodoro';

export type ActiveZone = 'theory' | 'practice' | 'projects';
export type AmbientScene = 'noel' | 'city' | 'forest';

interface PixelLayoutProps {
  activeZone: ActiveZone;
  onSelectZone: (zone: ActiveZone) => void;
  ambientScene: AmbientScene;
  onChangeScene: (scene: AmbientScene) => void;
  audioOn: boolean;
  onToggleAudio: () => void;
  pomodoro: PomodoroState;
  sceneryMode: boolean;
  onToggleScenery: () => void;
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
  ambientScene,
  onChangeScene,
  audioOn,
  onToggleAudio,
  pomodoro,
  sceneryMode,
  onToggleScenery,
  darkMode,
  onToggleDark,
  completedTabsCount,
  totalTabsCount,
  pigMood,
  children,
}) => {
  const pct = totalTabsCount > 0 ? Math.round((completedTabsCount / totalTabsCount) * 100) : 0;
  const lvl = Math.floor((completedTabsCount * 100) / 500) + 1;

  const navItems: { id: ActiveZone; label: string; mobileLabel: string }[] = [
    { id: 'theory', label: 'LÍ THUYẾT', mobileLabel: 'LÍ THUYẾT' },
    { id: 'practice', label: 'THỰC HÀNH', mobileLabel: 'THỰC HÀNH' },
    { id: 'projects', label: 'PROJECT SPRINT', mobileLabel: 'SPRINT 18D' },
  ];

  const scenes: { id: AmbientScene; label: string }[] = [
    { id: 'noel', label: 'NOEL' },
    { id: 'city', label: 'SÀI GÒN' },
    { id: 'forest', label: 'NÚI' },
  ];

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      {/* Slim Frosted Glass Top Header */}
      <header className="glass-header sticky top-0 z-40 border-b pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto px-3 sm:px-5 h-13 flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand + Mascot */}
          <div className="flex items-center gap-2 shrink-0">
            <PigMascot mood={pigMood} size={30} />
            <div className="leading-none">
              <span className="font-pixel text-[11px] sm:text-xs tracking-wider text-[var(--ink)] block">
                PIG PIXEL
              </span>
              <span className="hidden sm:block font-mono-code text-[9px] text-[var(--ink-muted)] mt-0.5">
                LV.{lvl} · {pct}%
              </span>
            </div>
          </div>

          {/* Desktop 3-Pillar Navigation */}
          <nav className="hidden md:flex items-center gap-5 h-full">
            {navItems.map((item) => {
              const active = !sceneryMode && activeZone === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (sceneryMode) onToggleScenery();
                    onSelectZone(item.id);
                  }}
                  className={`h-full flex items-center font-pixel text-[10px] tracking-wide border-b-2 transition-colors cursor-pointer ${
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

          {/* Compact Ambient Scene, Audio, Pomodoro, Scenery & Glass Mode Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Ambient Scene Switcher */}
            <div className="hidden sm:flex items-center border border-[var(--glass-border)] bg-[var(--surface-alt)]">
              {scenes.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onChangeScene(sc.id)}
                  className={`font-pixel text-[8px] px-1.5 py-1 cursor-pointer transition-colors ${
                    ambientScene === sc.id
                      ? 'bg-[var(--pig-pink)] text-[#33202A]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>

            {/* Mobile quick scene cycle button */}
            <button
              type="button"
              onClick={() => {
                const order: AmbientScene[] = ['noel', 'city', 'forest'];
                const next = order[(order.indexOf(ambientScene) + 1) % order.length];
                onChangeScene(next);
              }}
              className="sm:hidden border border-[var(--border-strong)] bg-[var(--surface)] px-1.5 py-1 font-pixel text-[8px] text-[var(--ink)] cursor-pointer"
              title="Đổi cảnh nền mưa"
            >
              {ambientScene === 'noel' ? '🎄' : ambientScene === 'city' ? '🌧️' : '⛰️'}
            </button>

            <button
              type="button"
              onClick={onToggleAudio}
              className={`border px-2 py-1 font-pixel text-[9px] cursor-pointer transition-colors ${
                audioOn
                  ? 'border-[var(--pig-pink)] bg-[var(--sky)] text-[var(--ink)]'
                  : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink-muted)]'
              }`}
              title="Bật/Tắt tiếng mưa bão"
            >
              {audioOn ? '🔊 MƯA' : '🔇'}
            </button>

            <button
              type="button"
              onClick={pomodoro.toggleRunning}
              className={`border px-2 py-1 font-mono-code text-[11px] font-bold cursor-pointer transition-colors ${
                pomodoro.isRunning
                  ? 'border-[var(--pig-pink)] bg-[var(--butter)] text-[var(--ink)]'
                  : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)]'
              }`}
              title="Bắt đầu / Tạm dừng Pomodoro 25p"
            >
              {pomodoro.formattedTime}
            </button>

            <button
              type="button"
              onClick={onToggleScenery}
              className={`border px-2 py-1 font-pixel text-[9px] cursor-pointer transition-colors ${
                sceneryMode
                  ? 'border-[var(--pig-pink)] bg-[var(--pig-pink)] text-[#33202A]'
                  : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)]'
              }`}
              title="Ẩn chữ để ngắm Phòng Noel & Heo Con"
            >
              <span className="hidden sm:inline">{sceneryMode ? '← HỌC' : '👁️ PHÒNG'}</span>
              <span className="sm:hidden">{sceneryMode ? 'HỌC' : '👁️'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleDark}
              className="border border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--pig-pink)] px-2 py-1 font-pixel text-[9px] text-[var(--ink)] transition-colors cursor-pointer"
              title="Đổi Kính Đêm Ấm / Kính Hồng Sữa"
            >
              {darkMode ? 'LIGHT' : 'DARK'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main
        className={`flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 ${
          sceneryMode ? 'py-2 pointer-events-none' : 'py-5 pb-24 md:pb-10'
        }`}
      >
        {children}
      </main>

      {/* Mobile Minimalist Bottom Tab Bar (Hidden in Zen Scenery Mode) */}
      {!sceneryMode && (
        <nav
          className="md:hidden fixed bottom-0 inset-x-0 z-30 glass-header border-t grid grid-cols-3 pb-[env(safe-area-inset-bottom)]"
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
                    ? 'border-[var(--pig-pink)] text-[var(--ink)] bg-[var(--surface-alt)]/70'
                    : 'border-transparent text-[var(--ink-muted)]'
                }`}
              >
                <span>{item.mobileLabel}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
};
