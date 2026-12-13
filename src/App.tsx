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
import { PixelLayout, ActiveZone, AmbientScene } from './components/pixel/PixelLayout';
import { PigMood } from './components/pixel/PigMascot';
import { NoelIsometricRoom, PigWaypointId } from './components/pixel/NoelIsometricRoom';
import { RainySceneCanvas } from './components/pixel/RainySceneCanvas';
import { CurriculumView } from './pages/CurriculumView';
import { PracticeHubView } from './pages/PracticeHubView';
import { ProjectSprintView } from './pages/ProjectSprintView';
import { RainAudioEngine } from './utils/rainAudio';
import { usePomodoroTimer } from './utils/pomodoro';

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
  const [activeZone, setActiveZone] = useState<ActiveZone>('theory');
  // Default = Warm Cozy Night Glass (darkMode true unless explicitly switched to '0')
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pig_pixel_dark') !== '0';
    } catch {
      return true;
    }
  });

  const [ambientScene, setAmbientScene] = useState<AmbientScene>('noel');
  const [sceneryMode, setSceneryMode] = useState<boolean>(false);
  const [activeWaypoint, setActiveWaypoint] = useState<PigWaypointId>('desk');
  const [audioOn, setAudioOn] = useState<boolean>(true);
  const [lightningCount, setLightningCount] = useState<number>(0);
  const [celebrateSignal, setCelebrateSignal] = useState<number>(0);

  const [completedTabs, toggleCompleteTab] = useLocalStorageArray('pig_pixel_completed_tabs');
  const [masteredQuestions, toggleMasteredQuestion] = useLocalStorageArray('pig_pixel_mastered_q');
  const [completedDrills, toggleDrill] = useLocalStorageArray('pig_pixel_completed_drills');
  const [sprintChecked, toggleSprintCheckRaw] = useLocalStorageArray('pig_pixel_sprint_checked');

  const totalTabsCount = useMemo(
    () => curriculumData.lessons.reduce((sum, l) => sum + l.tabs.length, 0),
    []
  );

  const [pigMood, setPigMood] = useState<PigMood>('idle');
  const [pigStatusText, setPigStatusText] = useState<string>(
    'Heo Con & Giáo Sư AI sẵn sàng chinh phục Sprint 18 ngày!'
  );

  const rainEngineRef = useRef<RainAudioEngine | null>(null);

  const handlePomodoroDone = useCallback(() => {
    setCelebrateSignal((n) => n + 1);
    setActiveWaypoint('tree');
    setPigMood('happy');
    setPigStatusText('Hoàn thành 25 phút tập trung! Heo Con nghỉ ngơi 5 phút nhé!');
  }, []);

  const pomodoro = usePomodoroTimer(handlePomodoroDone);

  // Sync Pomodoro phase -> Piggy isometric waypoint
  useEffect(() => {
    if (pomodoro.phase === 'studying' && pomodoro.isRunning) {
      setActiveWaypoint('desk');
    } else if (pomodoro.phase === 'break' && pomodoro.isRunning) {
      setActiveWaypoint('bed');
    }
  }, [pomodoro.phase, pomodoro.isRunning]);

  // Persistent single RainAudioEngine across all 3 tabs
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

  const handleToggleAudio = () => {
    const engine = rainEngineRef.current;
    engine?.unlock();
    setAudioOn((prev) => {
      const next = !prev;
      if (next) {
        engine?.start(0.92, 0.72, 0.85, 'storm');
      } else {
        engine?.stop();
      }
      return next;
    });
  };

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

  useEffect(() => {
    if (completedTabs.length > 0 && completedTabs.length === totalTabsCount) {
      setPigMood('graduated');
      setPigStatusText('CHÚC MỪNG! Heo Con đã tốt nghiệp 100% lộ trình AI Engineer!');
    }
  }, [completedTabs.length, totalTabsCount]);

  const handlePigReact = (mood: PigMood, message: string) => {
    setPigMood(mood);
    setPigStatusText(message);
    if (mood === 'happy' || mood === 'graduated') {
      setCelebrateSignal((n) => n + 1);
    }
    setTimeout(() => {
      setPigMood(
        completedTabs.length === totalTabsCount && totalTabsCount > 0 ? 'graduated' : 'idle'
      );
    }, 3500);
  };

  const handleToggleSprintCheck = (taskId: string) => {
    const wasChecked = sprintChecked.includes(taskId);
    toggleSprintCheckRaw(taskId);
    if (!wasChecked) {
      setActiveWaypoint('tree');
      setCelebrateSignal((n) => n + 1);
      handlePigReact('happy', 'Tuyệt vời! Vừa xong 1 hạng mục Sprint 18 ngày!');
    }
  };

  const todayPlan = useMemo(() => {
    const today = getTodayIso();
    return sprintData.schedule.find((d) => d.date === today) || sprintData.schedule[0];
  }, []);

  return (
    <div
      className="min-h-screen relative"
      onPointerDown={() => {
        if (audioOn) rainEngineRef.current?.unlock();
      }}
      onTouchStart={() => {
        if (audioOn) rainEngineRef.current?.unlock();
      }}
    >
      {/* Persistent Cozy Rainy World Backdrop (Always Alive Behind Every Tab) */}
      {ambientScene === 'noel' ? (
        <NoelIsometricRoom
          activeWaypoint={activeWaypoint}
          onSelectWaypoint={setActiveWaypoint}
          pomodoroPhase={pomodoro.phase}
          pomodoroRunning={pomodoro.isRunning}
          celebrateSignal={celebrateSignal}
          lightningCount={lightningCount}
          interactive={sceneryMode}
        />
      ) : (
        <RainySceneCanvas
          scene={ambientScene}
          rainIntensity={0.92}
          windStrength={0.72}
          lightningCount={lightningCount}
        />
      )}

      <PixelLayout
        activeZone={activeZone}
        onSelectZone={setActiveZone}
        ambientScene={ambientScene}
        onChangeScene={setAmbientScene}
        audioOn={audioOn}
        onToggleAudio={handleToggleAudio}
        pomodoro={pomodoro}
        sceneryMode={sceneryMode}
        onToggleScenery={() => setSceneryMode((s) => !s)}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        completedTabsCount={completedTabs.length}
        totalTabsCount={totalTabsCount}
        pigMood={pigMood}
        pigStatusText={pigStatusText}
      >
        {sceneryMode ? (
          <div className="fixed bottom-4 inset-x-3 sm:inset-x-6 z-30 max-w-4xl mx-auto pointer-events-auto">
            <div className="glass-panel p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-pixel text-[9px] text-[var(--pig-pink-dark)]">
                  {todayPlan.label} · MỤC TIÊU HÔM NAY
                </div>
                <p className="text-xs text-[var(--ink)] font-medium truncate mt-0.5">
                  {todayPlan.focus}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {ambientScene === 'noel' && (
                  <>
                    {(
                      [
                        { id: 'desk', label: '💻 Bàn' },
                        { id: 'bed', label: '🛏️ Giường' },
                        { id: 'tree', label: '🎄 Thông' },
                        { id: 'window', label: '🌧️ Cửa sổ' },
                      ] as { id: PigWaypointId; label: string }[]
                    ).map((wp) => (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => setActiveWaypoint(wp.id)}
                        className={`pixel-btn font-pixel text-[8px] px-2 py-1 ${
                          activeWaypoint === wp.id
                            ? 'bg-[var(--pig-pink)] text-[#33202A]'
                            : 'bg-[var(--surface)] text-[var(--ink)]'
                        }`}
                      >
                        {wp.label}
                      </button>
                    ))}
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    pomodoro.startStudy();
                    setActiveWaypoint('desk');
                  }}
                  className="pixel-btn font-pixel text-[8px] px-2 py-1 bg-[var(--mint)] text-[var(--ink)]"
                >
                  HỌC 25P
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pomodoro.startBreak();
                    setActiveWaypoint('bed');
                  }}
                  className="pixel-btn font-pixel text-[8px] px-2 py-1 bg-[var(--butter)] text-[var(--ink)]"
                >
                  NGỦ 5P
                </button>
                <button
                  type="button"
                  onClick={() => setSceneryMode(false)}
                  className="pixel-btn font-pixel text-[9px] px-2.5 py-1 bg-[var(--pig-pink)] text-[#33202A]"
                >
                  QUAY LẠI HỌC
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {activeZone === 'theory' && (
              <CurriculumView
                data={curriculumData}
                completedTabs={completedTabs}
                onToggleCompleteTab={toggleCompleteTab}
                onPigReact={handlePigReact}
                onEnterScenery={() => setSceneryMode(true)}
              />
            )}
            {activeZone === 'practice' && (
              <PracticeHubView
                questions={interviewData}
                masteredIds={masteredQuestions}
                onToggleMastered={toggleMasteredQuestion}
                capstoneData={capstoneData}
                completedDrills={completedDrills}
                onToggleDrill={toggleDrill}
              />
            )}
            {activeZone === 'projects' && (
              <ProjectSprintView
                data={sprintData}
                checkedIds={sprintChecked}
                onToggleCheck={handleToggleSprintCheck}
                activeWaypoint={activeWaypoint}
                onSelectWaypoint={setActiveWaypoint}
                onEnterScenery={() => setSceneryMode(true)}
                pomodoro={pomodoro}
              />
            )}
          </>
        )}
      </PixelLayout>
    </div>
  );
}

export default App;
