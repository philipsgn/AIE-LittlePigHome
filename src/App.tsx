import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import curriculumRaw from './data/curriculum.json';
import interviewRaw from './data/interviewBank.json';
import capstoneRaw from './data/capstoneDrills.json';
import sprintRaw from './data/sprintProjects.json';
import {
  CurriculumData,
  InterviewQuestion,
  CapstoneDrillsData,
  SprintData,
} from './types/data';
import {
  DiegeticNoelRoom,
  OutdoorView,
  RoomObjectId,
} from './components/pixel/DiegeticNoelRoom';
import { PigMood } from './components/pixel/PigMascot';
import { CurriculumView } from './pages/CurriculumView';
import { PracticeHubView } from './pages/PracticeHubView';
import { ProjectSprintView } from './pages/ProjectSprintView';
import { RainAudioEngine } from './utils/rainAudio';
import { usePomodoroTimer } from './utils/pomodoro';

type ActiveModal = 'theory' | 'practice' | 'projects' | null;

const curriculumData = curriculumRaw as CurriculumData;
const interviewData = interviewRaw as InterviewQuestion[];
const capstoneData = capstoneRaw as CapstoneDrillsData;
const sprintData = sprintRaw as SprintData;

function useLocalStorageArray(key: string): [string[], (id: string) => void] {
  const [items, setItems] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const toggle = useCallback(
    (id: string) => {
      setItems((prev) => {
        const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
    },
    [key]
  );

  return [items, toggle];
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function App() {
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [showTodayHint, setShowTodayHint] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pig_pixel_dark') !== '0';
    } catch {
      return true;
    }
  });

  const [outdoorView, setOutdoorView] = useState<OutdoorView>('city');
  const [roomLightsOn, setRoomLightsOn] = useState<boolean>(true);
  const [audioOn, setAudioOn] = useState<boolean>(true);
  const [lightningCount, setLightningCount] = useState<number>(0);
  const [celebrateSignal, setCelebrateSignal] = useState<number>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [commandTarget, setCommandTarget] = useState<{ obj: RoomObjectId; nonce: number } | null>(
    null
  );

  const [completedTabs, toggleCompleteTab] = useLocalStorageArray('pig_pixel_completed_tabs');
  const [masteredQuestions, toggleMasteredQuestion] = useLocalStorageArray('pig_pixel_mastered_q');
  const [completedDrills, toggleDrill] = useLocalStorageArray('pig_pixel_completed_drills');
  const [sprintChecked, toggleSprintCheckRaw] = useLocalStorageArray('pig_pixel_sprint_checked');

  const totalTabsCount = useMemo(
    () => curriculumData.lessons.reduce((sum, l) => sum + l.tabs.length, 0),
    []
  );

  const pct = totalTabsCount > 0 ? Math.round((completedTabs.length / totalTabsCount) * 100) : 0;
  const lvl = Math.floor((completedTabs.length * 100) / 500) + 1;

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2800);
  }, []);

  const pomodoro = usePomodoroTimer(() => {
    setCelebrateSignal((n) => n + 1);
    showToast('⏱️ Xong phiên Pomodoro 25 phút! Nghỉ ngơi 5 phút trên giường nhé!');
  });

  const rainEngineRef = useRef<RainAudioEngine | null>(null);

  useEffect(() => {
    const engine = new RainAudioEngine();
    engine.setLightningCallback(() => setLightningCount((c) => c + 1));
    rainEngineRef.current = engine;
    if (audioOn) {
      engine.start(0.92, 0.72, 0.85, 'storm');
    }
    return () => {
      engine.setLightningCallback(null);
      engine.stop();
      rainEngineRef.current = null;
    };
  }, []);

  const handleToggleAudio = useCallback(() => {
    const engine = rainEngineRef.current;
    engine?.unlock();
    setAudioOn((prev) => {
      const next = !prev;
      if (next) {
        engine?.start(0.92, 0.72, 0.85, 'storm');
        showToast('🌧️ Đã bật tiếng mưa bão ngoài cửa sổ');
      } else {
        engine?.stop();
        showToast('🔇 Đã tắt âm thanh mưa');
      }
      return next;
    });
  }, [showToast]);

  const handleToggleRoomLights = useCallback(() => {
    setRoomLightsOn((prev) => {
      const next = !prev;
      showToast(
        next
          ? '💡 Đã bật đèn phòng sáng ấm áp'
          : '🌙 Đã tắt đèn phòng — Đèn bàn học vẫn luôn sáng'
      );
      return next;
    });
  }, [showToast]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      try {
        localStorage.setItem('pig_pixel_dark', '1');
      } catch {
        // ignore
      }
    } else {
      root.classList.remove('dark');
      try {
        localStorage.setItem('pig_pixel_dark', '0');
      } catch {
        // ignore
      }
    }
  }, [darkMode]);

  // ESC closes open modal or quick menu cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (menuOpen) setMenuOpen(false);
        else if (activeModal) setActiveModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, menuOpen]);

  const handlePigReact = useCallback(
    (mood: PigMood, message: string) => {
      if (mood === 'happy' || mood === 'graduated') {
        setCelebrateSignal((n) => n + 1);
      }
      showToast(message);
    },
    [showToast]
  );

  const handleToggleSprintCheck = (taskId: string) => {
    const wasChecked = sprintChecked.includes(taskId);
    toggleSprintCheckRaw(taskId);
    if (!wasChecked) {
      setCelebrateSignal((n) => n + 1);
      showToast('🎄 Tuyệt vời! Vừa xong 1 hạng mục Sprint 18 ngày!');
    }
  };

  // Triggered when the MU avatar physically arrives at the clicked object in the room
  const handleActivateObject = useCallback(
    (obj: RoomObjectId) => {
      switch (obj) {
        case 'desk':
          setActiveModal('theory');
          break;
        case 'bookshelf':
          setActiveModal('practice');
          break;
        case 'tree':
          setActiveModal('projects');
          break;
        case 'bed':
          pomodoro.startBreak();
          showToast('🛏️ Nằm nghỉ ngơi 5:00 bên cạnh chú Heo Bông...');
          break;
        case 'lamp':
          pomodoro.toggleRunning();
          showToast(
            pomodoro.isRunning
              ? '💡 Đã tạm dừng đèn Pomodoro 25:00'
              : '💡 Bật đèn bàn — Bắt đầu phiên tập trung 25:00!'
          );
          break;
        case 'bedlamp':
          handleToggleRoomLights();
          break;
        case 'cocoa':
          showToast('☕ Nhấp một ngụm cacao nóng giữ ấm bụng nào!');
          break;
        case 'window':
          handleToggleAudio();
          break;
      }
    },
    [pomodoro, showToast, handleToggleAudio, handleToggleRoomLights]
  );

  const todayPlan = useMemo(() => {
    const today = getTodayIso();
    return sprintData.schedule.find((d) => d.date === today) || sprintData.schedule[0];
  }, []);

  const modalTitle =
    activeModal === 'theory'
      ? '🖥️ Máy tính • Lí thuyết (82 Bài Coursera)'
      : activeModal === 'practice'
      ? '📚 Kệ sách • Thực hành (938 Câu hỏi & 10 Drills)'
      : activeModal === 'projects'
      ? '🎄 Cây thông • Project Sprint 18 Ngày'
      : '';

  return (
    <div
      className="min-h-screen relative overflow-hidden"
      onPointerDown={() => {
        if (audioOn) rainEngineRef.current?.unlock();
      }}
      onTouchStart={() => {
        if (audioOn) rainEngineRef.current?.unlock();
      }}
    >
      {/* 100% Full-Bleed Diegetic Interactive Room */}
      <DiegeticNoelRoom
        outdoorView={outdoorView}
        darkMode={darkMode}
        roomLightsOn={roomLightsOn}
        pomodoroPhase={pomodoro.phase}
        pomodoroRunning={pomodoro.isRunning}
        celebrateSignal={celebrateSignal}
        lightningCount={lightningCount}
        disabled={activeModal !== null}
        onActivateObject={handleActivateObject}
        commandTarget={commandTarget}
      />

      {/* Minimalist Top-Left Whisper Badge */}
      <div className="fixed top-3 left-3 sm:top-4 sm:left-4 z-30 flex flex-col items-start gap-1.5">
        <button
          type="button"
          onClick={() => setShowTodayHint((v) => !v)}
          className="glass-panel px-2.5 py-1.5 font-pixel text-[10px] text-[var(--ink)] hover:border-[var(--pig-pink)] cursor-pointer transition-colors"
          title="Xem mục tiêu Sprint hôm nay"
        >
          LV.{lvl} · {pct}%
        </button>

        {showTodayHint && activeModal === null && (
          <div className="glass-panel px-3 py-2 max-w-[260px] text-xs space-y-1">
            <div className="font-sans font-semibold text-[11px] text-[var(--pig-pink-dark)]">
              {todayPlan.label} · Mục tiêu hôm nay
            </div>
            <div className="text-xs text-[var(--ink)] leading-snug">{todayPlan.focus}</div>
          </div>
        )}
      </div>

      {/* Ultra-Minimal Floating Top-Right Pill */}
      <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-30 flex flex-col items-end gap-2">
        <div className="glass-panel p-1 flex items-center gap-1">
          <button
            type="button"
            onClick={pomodoro.toggleRunning}
            className={`px-2 py-1 font-mono-code text-[11px] font-bold cursor-pointer transition-colors ${
              pomodoro.isRunning
                ? 'bg-[var(--pig-pink)] text-[#33202A]'
                : 'text-[var(--ink)] hover:bg-[var(--surface-alt)]'
            }`}
            title="Bắt đầu / Tạm dừng Pomodoro 25:00"
          >
            ⏱ {pomodoro.formattedTime}
          </button>
          <button
            type="button"
            onClick={handleToggleAudio}
            className="px-2 py-1 text-xs text-[var(--ink)] hover:bg-[var(--surface-alt)] cursor-pointer"
            title="Bật/Tắt tiếng mưa bão"
          >
            {audioOn ? '🔊' : '🔇'}
          </button>
          <button
            type="button"
            onClick={handleToggleRoomLights}
            className={`px-2 py-1 text-xs cursor-pointer transition-colors ${
              roomLightsOn
                ? 'bg-[var(--butter)] text-[var(--ink)]'
                : 'text-[var(--ink-muted)] hover:bg-[var(--surface-alt)]'
            }`}
            title={
              roomLightsOn
                ? 'Tắt đèn phòng (Đèn bàn vẫn luôn sáng)'
                : 'Bật đèn phòng'
            }
          >
            💡
          </button>
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="px-2 py-1 text-xs text-[var(--ink)] hover:bg-[var(--surface-alt)] cursor-pointer"
            title="Đổi Trời Đêm / Chiều Mưa"
          >
            {darkMode ? '☀' : '🌙'}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((m) => !m)}
            className={`px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
              menuOpen
                ? 'bg-[var(--pig-pink)] text-[#33202A]'
                : 'text-[var(--ink)] hover:bg-[var(--surface-alt)]'
            }`}
            title="Menu nhanh & Đổi cảnh cửa sổ"
          >
            ☰
          </button>
        </div>

        {/* Compact Quick Menu Popover */}
        {menuOpen && (
          <div className="glass-panel p-3 w-64 space-y-3">
            <div className="space-y-1">
              <div className="font-sans font-semibold text-[11px] uppercase tracking-wider text-[var(--pig-pink-dark)] pb-1 border-b border-[var(--glass-border)]">
                Mở nhanh trong phòng
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setActiveModal('theory');
                  setCommandTarget({ obj: 'desk', nonce: Date.now() });
                }}
                className="w-full text-left px-2 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-alt)] cursor-pointer"
              >
                🖥️ Lí thuyết (82 Bài Coursera)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setActiveModal('practice');
                  setCommandTarget({ obj: 'bookshelf', nonce: Date.now() });
                }}
                className="w-full text-left px-2 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-alt)] cursor-pointer"
              >
                📚 Thực hành (938 Q&A & Drills)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setActiveModal('projects');
                  setCommandTarget({ obj: 'tree', nonce: Date.now() });
                }}
                className="w-full text-left px-2 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-alt)] cursor-pointer"
              >
                🎄 Project Sprint 18 Ngày
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="font-sans font-semibold text-[11px] uppercase tracking-wider text-[var(--ink-muted)] pb-1 border-b border-[var(--glass-border)]">
                Khung cảnh ngoài cửa sổ
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'city', label: '🏙️ Đêm phố' },
                    { id: 'saigon', label: '🌧️ Mưa lớn' },
                    { id: 'mountain', label: '⛰️ Núi mù' },
                  ] as { id: OutdoorView; label: string }[]
                ).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setOutdoorView(v.id);
                      showToast(`Đã đổi cảnh ngoài cửa sổ: ${v.label}`);
                    }}
                    className={`font-sans font-semibold text-[11px] py-1.5 border cursor-pointer ${
                      outdoorView === v.id
                        ? 'bg-[var(--pig-pink)] text-[#33202A] border-[var(--pig-pink)]'
                        : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--glass-border)]'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-[11px] text-[var(--ink-muted)] leading-snug pt-1 border-t border-[var(--glass-border)]">
              💡 Mẹo: Bấm đèn đầu giường để tắt đèn phòng (đèn bàn vẫn luôn sáng) hoặc chạm đồ vật để đi tới!
            </div>
          </div>
        )}
      </div>

      {/* Subtle Bottom Feedback Toast */}
      {toastMsg && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none glass-panel px-4 py-2 text-xs text-[var(--ink)] font-medium whitespace-nowrap max-w-[92vw] truncate">
          {toastMsg}
        </div>
      )}

      {/* Centered Clean Flat Modal when Interacting with Desk / Bookshelf / Christmas Tree */}
      {activeModal !== null && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-6 bg-[#08090F]/65 backdrop-blur-[3px]"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-6xl max-h-[90vh] flex flex-col modal-surface modal-flat overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Bar */}
            <div className="px-4 sm:px-6 py-3 border-b border-[var(--glass-border)] flex items-center justify-between gap-3 shrink-0">
              <span className="font-sans font-semibold text-sm sm:text-base text-[var(--pig-pink-dark)] truncate">
                {modalTitle}
              </span>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="border border-[var(--glass-border)] bg-[var(--surface)] hover:border-[var(--pig-pink)] px-3 py-1 font-sans font-semibold text-xs text-[var(--ink)] cursor-pointer shrink-0 transition-colors"
              >
                ✕ Về phòng
              </button>
            </div>

            {/* Scrollable Study / Sprint Content */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-5">
              {activeModal === 'theory' && (
                <CurriculumView
                  data={curriculumData}
                  completedTabs={completedTabs}
                  onToggleCompleteTab={toggleCompleteTab}
                  onPigReact={handlePigReact}
                />
              )}
              {activeModal === 'practice' && (
                <PracticeHubView
                  questions={interviewData}
                  masteredIds={masteredQuestions}
                  onToggleMastered={toggleMasteredQuestion}
                  capstoneData={capstoneData}
                  completedDrills={completedDrills}
                  onToggleDrill={toggleDrill}
                />
              )}
              {activeModal === 'projects' && (
                <ProjectSprintView
                  data={sprintData}
                  checkedIds={sprintChecked}
                  onToggleCheck={handleToggleSprintCheck}
                  pomodoro={pomodoro}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
