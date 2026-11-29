import React, { useState, useEffect, useRef } from 'react';
import { Lesson, LessonTab } from '../../types/data';
import { RainySceneCanvas, ForegroundRainCanvas, RainSceneType } from './RainySceneCanvas';
import { RainAudioEngine } from '../../utils/rainAudio';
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

const STORM_RAIN = 0.92;
const STORM_WIND = 0.72;
const STORM_THUNDER = 0.85;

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
  const [audioOn, setAudioOn] = useState(true);
  const [lightningCount, setLightningCount] = useState(0);
  const [sceneryOnly, setSceneryOnly] = useState(false);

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
    engine.start(STORM_RAIN, STORM_WIND, STORM_THUNDER, 'storm');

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
      engine.start(STORM_RAIN, STORM_WIND, STORM_THUNDER, 'storm');
    } else {
      engine.stop();
    }
  }, [audioOn]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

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
        rainIntensity={STORM_RAIN}
        windStrength={STORM_WIND}
        lightningCount={lightningCount}
      />

      {/* Foreground Raindrops floating softly OVER text & cards */}
      <ForegroundRainCanvas rainIntensity={STORM_RAIN} windStrength={STORM_WIND} />

      {/* Minimalist 1-Row Focus HUD Bar */}
      <div className="relative z-30 bg-[#160F21]/78 backdrop-blur-md border-b-2 border-[#F48FB1]/65 px-3 sm:px-4 py-2 text-[#FCEEF3]">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-0.5 bg-[#FCE6B4] border-2 border-[#3E2733]">
              <PigMascot mood={pigMood} size={28} />
            </div>
            <button
              type="button"
              onClick={() => {
                rainEngineRef.current?.unlock();
                setScene('city');
              }}
              className={`pixel-btn font-pixel text-[9px] sm:text-[10px] px-2.5 py-1.5 ${
                scene === 'city' ? 'bg-[#F48FB1] text-[#3E2733]' : 'bg-[#2B2038] text-[#FCEEF3]'
              }`}
            >
              CỬA SỔ SÀI GÒN
            </button>
            <button
              type="button"
              onClick={() => {
                rainEngineRef.current?.unlock();
                setScene('forest');
              }}
              className={`pixel-btn font-pixel text-[9px] sm:text-[10px] px-2.5 py-1.5 ${
                scene === 'forest' ? 'bg-[#9CE0C2] text-[#3E2733]' : 'bg-[#2B2038] text-[#FCEEF3]'
              }`}
            >
              BAN CÔNG NÚI RỪNG
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                rainEngineRef.current?.unlock();
                setAudioOn((a) => !a);
              }}
              className={`pixel-btn font-pixel text-[9px] sm:text-[10px] px-2.5 py-1.5 ${
                audioOn ? 'bg-[#A6D8F0] text-[#3E2733]' : 'bg-[#2B2038] text-[#FCEEF3]'
              }`}
            >
              {audioOn ? '🔊 BÃO: BẬT' : '🔇 BÃO: TẮT'}
            </button>

            <div className="flex items-center gap-1.5 px-2 py-1 bg-[#140E1C] border-2 border-[#F48FB1]">
              <span className="font-pixel text-[11px] text-[#FCE6B4]">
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
              className="pixel-btn font-pixel text-[9px] sm:text-[10px] px-2.5 py-1.5 bg-[#FCE6B4] text-[#3E2733]"
            >
              {sceneryOnly ? 'HIỆN BÀI' : 'NGẮM MƯA'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn font-pixel text-[9px] sm:text-[10px] px-2.5 py-1.5 bg-[#E5738A] text-white"
            >
              THOÁT
            </button>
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
