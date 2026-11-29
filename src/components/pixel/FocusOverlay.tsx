import React, { useState, useEffect, useRef } from 'react';
import { Lesson, LessonTab } from '../../types/data';
import { RainySceneCanvas, ForegroundRainCanvas, RainSceneType } from './RainySceneCanvas';
import { RainAudioEngine, RainPreset } from '../../utils/rainAudio';
import { PigMascot, PigMood } from './PigMascot';
import { MathText } from './MathText';
import { CodeBlock } from './CodeBlock';
import { ProfessorBox } from './ProfessorBox';

interface FocusOverlayProps {
  lesson: Lesson;
  tabIndex: number;
  onSelectTab: (idx: number) => void;
  completedTabs: string[];
  onCompleteAndAdvance: () => void;
  onNavigateAdjacent: (dir: 'prev' | 'next') => void;
  hasPrev: boolean;
  hasNext: boolean;
  transitionNotice: string | null;
  onClose: () => void;
}

const PRESET_LIST: { id: RainPreset; label: string; rain: number; wind: number; thunder: number; scene?: RainSceneType }[] = [
  { id: 'drizzle', label: 'MƯA PHÙN', rain: 0.45, wind: 0.1, thunder: 0.0 },
  { id: 'window', label: 'CỬA KÍNH', rain: 0.65, wind: 0.25, thunder: 0.0, scene: 'city' },
  { id: 'forest', label: 'MƯA RỪNG', rain: 0.72, wind: 0.35, thunder: 0.15, scene: 'forest' },
  { id: 'storm', label: 'GIÔNG BÃO', rain: 0.92, wind: 0.78, thunder: 0.8 },
];

export const FocusOverlay: React.FC<FocusOverlayProps> = ({
  lesson,
  tabIndex,
  onSelectTab,
  completedTabs,
  onCompleteAndAdvance,
  onNavigateAdjacent,
  hasPrev,
  hasNext,
  transitionNotice,
  onClose,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scene, setScene] = useState<RainSceneType>('city');
  const [preset, setPreset] = useState<RainPreset>('window');
  const [audioOn, setAudioOn] = useState(true);
  const [rainVol, setRainVol] = useState(0.65);
  const [windVol, setWindVol] = useState(0.25);
  const [thunderVol, setThunderVol] = useState(0.0);
  const [lightningCount, setLightningCount] = useState(0);
  const [sceneryOnly, setSceneryOnly] = useState(false);
  const [showMobileMixer, setShowMobileMixer] = useState(false);

  // Pomodoro 25:00
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(true);

  const [pigMood, setPigMood] = useState<PigMood>('idle');
  const [quizAnswerIdx, setQuizAnswerIdx] = useState<Record<string, number>>({});

  const rainEngineRef = useRef<RainAudioEngine | null>(null);

  useEffect(() => {
    const engine = new RainAudioEngine();
    engine.setLightningCallback(() => setLightningCount((c) => c + 1));
    rainEngineRef.current = engine;
    engine.start(rainVol, windVol, thunderVol, preset);

    return () => {
      engine.setLightningCallback(null);
      engine.stop();
      rainEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const engine = rainEngineRef.current;
    if (!engine) return;
    if (audioOn) {
      engine.start(rainVol, windVol, thunderVol, preset);
    } else {
      engine.stop();
    }
  }, [audioOn]);

  useEffect(() => {
    rainEngineRef.current?.setPreset(preset);
  }, [preset]);

  useEffect(() => {
    rainEngineRef.current?.setMix(rainVol, windVol, thunderVol);
  }, [rainVol, windVol, thunderVol]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const handleSelectPreset = (p: (typeof PRESET_LIST)[number]) => {
    rainEngineRef.current?.unlock();
    setPreset(p.id);
    setRainVol(p.rain);
    setWindVol(p.wind);
    setThunderVol(p.thunder);
    if (p.scene) setScene(p.scene);
    if (!audioOn) setAudioOn(true);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [lesson.id, tabIndex]);

  const currentTab: LessonTab = lesson.tabs[tabIndex] || lesson.tabs[0];
  const isTabCompleted = completedTabs.includes(currentTab.id);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#120E1E]"
      onTouchStart={() => {
        if (audioOn) rainEngineRef.current?.unlock();
      }}
      onPointerDown={() => {
        if (audioOn) rainEngineRef.current?.unlock();
      }}
    >
      {/* Background 2.5D Pixel Art Rainy Scene */}
      <RainySceneCanvas
        scene={scene}
        rainIntensity={rainVol}
        windStrength={windVol}
        lightningCount={lightningCount}
      />

      {/* Foreground Raindrops floating softly OVER text & cards */}
      <ForegroundRainCanvas rainIntensity={rainVol} windStrength={windVol} />

      {/* Top Focus HUD Bar */}
      <div className="relative z-30 bg-[#160F21]/68 backdrop-blur-md border-b-2 border-[#F48FB1]/70 px-4 py-2 text-[#FCEEF3]">
        <div className="max-w-6xl mx-auto space-y-2">
          {/* Row 1: Scene + Pomodoro + Exit */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-0.5 bg-[#FCE6B4] border-2 border-[#3E2733]">
                <PigMascot mood={pigMood} size={32} />
              </div>
              <button
                type="button"
                onClick={() => setScene('city')}
                className={`pixel-btn font-pixel text-[10px] px-2.5 py-1.5 ${
                  scene === 'city' ? 'bg-[#F48FB1] text-[#3E2733]' : 'bg-[#2B2038] text-[#FCEEF3]'
                }`}
              >
                SÀI GÒN CỔ MƯA
              </button>
              <button
                type="button"
                onClick={() => setScene('forest')}
                className={`pixel-btn font-pixel text-[10px] px-2.5 py-1.5 ${
                  scene === 'forest' ? 'bg-[#9CE0C2] text-[#3E2733]' : 'bg-[#2B2038] text-[#FCEEF3]'
                }`}
              >
                RỪNG MƯA CABIN
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setShowMobileMixer((m) => !m)}
                className={`md:hidden pixel-btn font-pixel text-[9px] px-2 py-1.5 ${
                  showMobileMixer ? 'bg-[#A6D8F0] text-[#3E2733]' : 'bg-[#2B2038] text-[#FCEEF3]'
                }`}
              >
                MIXER
              </button>

              <div className="flex items-center gap-1.5 px-2 py-1 bg-[#140E1C] border-2 border-[#F48FB1]">
                <span className="font-pixel text-xs text-[#FCE6B4]">
                  {mm}:{ss}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#9CE0C2] text-[#3E2733] cursor-pointer"
                >
                  {timerRunning ? 'PAUSE' : 'PLAY'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(25 * 60);
                  }}
                  className="font-pixel text-[9px] px-1.5 py-0.5 bg-[#2B2038] text-[#FCEEF3] cursor-pointer"
                >
                  RST
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSceneryOnly((s) => !s)}
                className="pixel-btn font-pixel text-[10px] px-3 py-1.5 bg-[#FCE6B4] text-[#3E2733]"
              >
                {sceneryOnly ? 'HIỆN BÀI HỌC' : 'CHỈ NGẮM MƯA'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="pixel-btn font-pixel text-[10px] px-3 py-1.5 bg-[#E5738A] text-white"
              >
                THOÁT FOCUS
              </button>
            </div>
          </div>

          {/* Row 2: 4 Rain Presets + 3-Channel Ambient Mixer (Collapsible on Mobile!) */}
          <div
            className={`${
              showMobileMixer ? 'flex' : 'hidden md:flex'
            } flex-wrap items-center justify-between gap-3 pt-1.5 border-t border-[#F48FB1]/30`}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  rainEngineRef.current?.unlock();
                  setAudioOn((a) => !a);
                }}
                className={`pixel-btn font-pixel text-[9px] px-2 py-1 ${
                  audioOn ? 'bg-[#A6D8F0] text-[#3E2733]' : 'bg-[#2B2038] text-[#FCEEF3]'
                }`}
              >
                {audioOn ? 'ÂM THANH: BẬT' : 'ÂM THANH: TẮT'}
              </button>
              {PRESET_LIST.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p)}
                  className={`font-pixel text-[9px] px-2 py-1 border border-[#F48FB1]/60 cursor-pointer ${
                    preset === p.id
                      ? 'bg-[#FCE6B4] text-[#3E2733] font-bold'
                      : 'bg-[#2B2038]/80 text-[#FCEEF3] hover:bg-[#3A2B4A]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[10px] font-pixel">
              <label className="flex items-center gap-1.5">
                <span className="text-[#A6D8F0]">MƯA</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={rainVol}
                  onChange={(e) => setRainVol(parseFloat(e.target.value))}
                  className="w-16 accent-[#A6D8F0] cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-1.5">
                <span className="text-[#9CE0C2]">GIÓ RÍT</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={windVol}
                  onChange={(e) => setWindVol(parseFloat(e.target.value))}
                  className="w-16 accent-[#9CE0C2] cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-1.5">
                <span className="text-[#FCE6B4]">GIÔNG SẤM</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={thunderVol}
                  onChange={(e) => setThunderVol(parseFloat(e.target.value))}
                  className="w-16 accent-[#FCE6B4] cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Frosted Translucent Study Panel */}
      {!sceneryOnly ? (
        <div ref={scrollRef} className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-4 py-6">
          <div className="max-w-4xl mx-auto space-y-5">
            {/* Lesson Header Card */}
            <div className="focus-glass-box p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <span className="font-pixel text-[10px] px-2 py-0.5 bg-[#A6D8F0] text-[#3E2733] border border-[#3E2733]">
                  FOCUS MODE • {lesson.modulesCovered}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onCompleteAndAdvance();
                    if (!isTabCompleted) {
                      setPigMood('happy');
                      setTimeout(() => setPigMood('idle'), 2500);
                    }
                  }}
                  className={`pixel-btn font-pixel text-[10px] px-3 py-1.5 ${
                    isTabCompleted
                      ? 'bg-[#9CE0C2] text-[#3E2733]'
                      : 'bg-[#FCE6B4] text-[#3E2733]'
                  }`}
                >
                  {isTabCompleted ? 'ĐÃ HOÀN THÀNH ✓' : 'HOÀN THÀNH & TIẾP TỤC (+100 XP)'}
                </button>
              </div>
              <h2 className="text-lg font-bold mt-1 text-[#FFF8FA]">{lesson.title}</h2>
              <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-[#F48FB1]/40">
                {lesson.tabs.map((t, idx) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTab(idx)}
                    className={`pixel-btn text-xs font-semibold px-3 py-1.5 ${
                      idx === tabIndex
                        ? 'bg-[#F48FB1] text-[#3E2733]'
                        : 'bg-[#2B2038]/80 text-[#FCEEF3]'
                    }`}
                  >
                    {completedTabs.includes(t.id) ? '✓ ' : ''}
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 0. Purpose (Why This Matters) */}
            {currentTab.purpose && (
              <div className="focus-glass-box p-4 border-[#9CE0C2]/80">
                <div className="font-pixel text-[11px] text-[#9CE0C2] mb-1.5">
                  0. MỤC ĐÍCH GIAI ĐOẠN & LÝ THUYẾT (WHY THIS MATTERS)
                </div>
                <div className="text-xs sm:text-sm leading-relaxed text-[#FCEEF3]">
                  <MathText html={currentTab.purpose} />
                </div>
              </div>
            )}

            {/* 1. Deep Theory */}
            {currentTab.theory && (
              <div className="focus-glass-box p-4">
                <div className="font-pixel text-[11px] text-[#FCE6B4] mb-2">
                  1. LÝ THUYẾT CỐT LÕI & CƠ CHẾ HOẠT ĐỘNG
                </div>
                <div className="text-sm leading-relaxed text-[#FCEEF3]">
                  <MathText html={currentTab.theory} />
                </div>
              </div>
            )}

            {/* 2. Example & Evidence */}
            {(currentTab.example || currentTab.evidence) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {currentTab.example && (
                  <div className="focus-glass-box p-4">
                    <div className="font-pixel text-[10px] text-[#9CE0C2] mb-2">
                      2A. VÍ DỤ MINH HỌA CỤ THỂ
                    </div>
                    <div className="text-xs leading-relaxed text-[#FCEEF3]">
                      <MathText html={currentTab.example} />
                    </div>
                  </div>
                )}
                {currentTab.evidence && (
                  <div className="focus-glass-box p-4">
                    <div className="font-pixel text-[10px] text-[#A6D8F0] mb-2">
                      2B. DẪN CHỨNG & BENCHMARK THỰC TẾ
                    </div>
                    <div className="text-xs leading-relaxed text-[#FCEEF3]">
                      <MathText html={currentTab.evidence} />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3. Cheat Sheet */}
            {currentTab.tableRows.length > 0 && (
              <div className="focus-glass-box p-4">
                <div className="font-pixel text-[11px] text-[#F48FB1] mb-3">
                  3. BẢNG TRA CỨU TẬN GỐC (CHEAT SHEET & BẪY PHỎNG VẤN)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse pixel-table">
                    {currentTab.tableHeaders.length > 0 && (
                      <thead>
                        <tr>
                          {currentTab.tableHeaders.map((h, i) => (
                            <th key={i}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                    )}
                    <tbody>
                      {currentTab.tableRows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className={cIdx === 0 ? 'font-semibold text-[#FCE6B4]' : 'text-[#FCEEF3]'}>
                              <MathText html={cell} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 4. Code Lab */}
            {currentTab.codeBlocks.length > 0 && (
              <div className="space-y-3">
                {currentTab.codeBlocks.map((cb, idx) => (
                  <CodeBlock key={idx} code={cb.code} output={cb.output} index={idx} />
                ))}
              </div>
            )}

            {/* 5. Mini Quiz */}
            {currentTab.quiz && (
              <div className="focus-glass-box p-4">
                <div className="font-pixel text-[11px] text-[#FCE6B4] mb-2">
                  5. MINI QUIZ KIỂM TRA PHẢN XẠ
                </div>
                <p className="text-xs font-medium mb-3 text-[#FFF8FA]">
                  <MathText html={currentTab.quiz.prompt} />
                </p>
                <div className="space-y-2">
                  {currentTab.quiz.options.map((opt, idx) => {
                    const chosenIdx = quizAnswerIdx[currentTab.id];
                    const isChosen = chosenIdx === idx;
                    let btnStyle = 'bg-[#2B2038]/80 text-[#FCEEF3] hover:bg-[#3A2B4A]';
                    if (isChosen) {
                      btnStyle = opt.isCorrect
                        ? 'bg-[#9CE0C2] text-[#3E2733]'
                        : 'bg-[#E5738A] text-white';
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setQuizAnswerIdx((p) => ({ ...p, [currentTab.id]: idx }));
                          setPigMood(opt.isCorrect ? 'happy' : 'dizzy');
                          setTimeout(() => setPigMood('idle'), 2500);
                        }}
                        className={`w-full text-left p-3 text-xs border-2 border-[#F48FB1]/60 cursor-pointer font-medium ${btnStyle}`}
                      >
                        {opt.text}
                      </button>
                    );
                  })}
                </div>
                {quizAnswerIdx[currentTab.id] !== undefined && (
                  <div className="mt-3 p-3 border-2 border-[#FCE6B4] bg-[#FCE6B4]/90 text-[#3E2733] text-xs">
                    <MathText html={currentTab.quiz.options[quizAnswerIdx[currentTab.id]].explanation} />
                  </div>
                )}
              </div>
            )}

            {/* 6. Professor 30s Notebook */}
            <div className="focus-glass-box p-4">
              <ProfessorBox title="6. AI PROFESSOR • SỔ TAY 30 GIÂY" items={currentTab.notebook30s} />
            </div>

            {transitionNotice && (
              <div className="focus-glass-box p-3 bg-[#9CE0C2]/85 text-[#3E2733] font-pixel text-xs text-center">
                {transitionNotice}
              </div>
            )}

            {/* Bottom Focus Progression Bar */}
            <div className="focus-glass-box p-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={!hasPrev}
                onClick={() => onNavigateAdjacent('prev')}
                className={`pixel-btn font-pixel text-[10px] px-4 py-2 ${
                  hasPrev ? 'bg-[#2B2038] text-[#FCEEF3]' : 'opacity-40 cursor-not-allowed bg-[#1A131C]'
                }`}
              >
                &lt; BÀI TRƯỚC
              </button>

              <button
                type="button"
                onClick={() => {
                  onCompleteAndAdvance();
                  if (!isTabCompleted) {
                    setPigMood('happy');
                    setTimeout(() => setPigMood('idle'), 2500);
                  }
                }}
                className={`pixel-btn font-pixel text-[10px] px-5 py-2.5 ${
                  isTabCompleted ? 'bg-[#9CE0C2] text-[#3E2733]' : 'bg-[#F48FB1] text-[#3E2733]'
                }`}
              >
                {isTabCompleted ? 'ĐÃ HOÀN THÀNH ✓ (BẤM ĐỂ BỎ)' : 'HOÀN THÀNH & CHUYỂN TIẾP (+100 XP)'}
              </button>

              <button
                type="button"
                disabled={!hasNext}
                onClick={() => onNavigateAdjacent('next')}
                className={`pixel-btn font-pixel text-[10px] px-4 py-2 ${
                  hasNext ? 'bg-[#FCE6B4] text-[#3E2733]' : 'opacity-40 cursor-not-allowed bg-[#1A131C]'
                }`}
              >
                BÀI TIẾP THEO &gt;
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex-1 flex items-end justify-center pb-8 pointer-events-none">
          <div className="px-4 py-2 bg-[#1B1326]/75 backdrop-blur-sm border-2 border-[#F48FB1] text-[#FCEEF3] font-pixel text-xs">
            CHẾ ĐỘ THƯ GIÃN NGẮM MƯA — BẤM "HIỆN BÀI HỌC" ĐỂ TIẾP TỤC HỌC
          </div>
        </div>
      )}
    </div>
  );
};
