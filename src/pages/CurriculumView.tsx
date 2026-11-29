import React, { useState, useMemo } from 'react';
import { CurriculumData, Lesson } from '../types/data';
import { MathText } from '../components/pixel/MathText';
import { CodeBlock } from '../components/pixel/CodeBlock';
import { ProfessorBox } from '../components/pixel/ProfessorBox';
import { PigMood } from '../components/pixel/PigMascot';
import { FocusOverlay } from '../components/pixel/FocusOverlay';
import { findNextTargetAfterCompletion, findAdjacentLesson } from '../utils/progression';

interface CurriculumViewProps {
  data: CurriculumData;
  completedTabs: string[];
  onToggleCompleteTab: (tabId: string) => void;
  onPigReact: (mood: PigMood, message: string) => void;
}

export const CurriculumView: React.FC<CurriculumViewProps> = ({
  data,
  completedTabs,
  onToggleCompleteTab,
  onPigReact,
}) => {
  const [selectedPhaseId, setSelectedPhaseId] = useState<string>(data.phases[0].id);
  const lessonsInPhase = useMemo(
    () => data.lessons.filter((l) => l.phaseId === selectedPhaseId),
    [data.lessons, selectedPhaseId]
  );

  const [selectedLessonId, setSelectedLessonId] = useState<string>(data.lessons[0].id);
  const currentLesson: Lesson = useMemo(() => {
    const found = lessonsInPhase.find((l) => l.id === selectedLessonId);
    return found || lessonsInPhase[0];
  }, [lessonsInPhase, selectedLessonId]);

  const [selectedTabIndex, setSelectedTabIndex] = useState<number>(0);
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [transitionNotice, setTransitionNotice] = useState<string | null>(null);
  const currentTab = currentLesson.tabs[selectedTabIndex] || currentLesson.tabs[0];

  const [quizAnswerIdx, setQuizAnswerIdx] = useState<Record<string, number>>({});

  const handleSelectPhase = (phaseId: string) => {
    setSelectedPhaseId(phaseId);
    const firstLesson = data.lessons.find((l) => l.phaseId === phaseId);
    if (firstLesson) {
      setSelectedLessonId(firstLesson.id);
      setSelectedTabIndex(0);
    }
  };

  const handleSelectLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId);
    setSelectedTabIndex(0);
  };

  const handleQuizClick = (tabId: string, optIdx: number, isCorrect: boolean) => {
    setQuizAnswerIdx((prev) => ({ ...prev, [tabId]: optIdx }));
    if (isCorrect) {
      onPigReact('happy', 'Ủn ỉn! Chuẩn bài rồi! +100 điểm tự tin phỏng vấn!');
    } else {
      onPigReact('dizzy', 'Ái chà, dính bẫy của Giáo Sư AI rồi! Đọc kỹ giải thích nhé!');
    }
  };

  const isTabCompleted = completedTabs.includes(currentTab.id);

  const handleCompleteAndAdvance = () => {
    onToggleCompleteTab(currentTab.id);
    if (isTabCompleted) return; // Only auto-advance when marking complete, not when unchecking

    const nextCompleted = [...completedTabs, currentTab.id];
    const target = findNextTargetAfterCompletion(
      data,
      selectedPhaseId,
      currentLesson.id,
      selectedTabIndex,
      nextCompleted
    );
    if (!target) return;

    onPigReact(target.event === 'all_done' ? 'graduated' : 'happy', target.message);
    if (target.event === 'module' || target.event === 'course' || target.event === 'all_done') {
      setTransitionNotice(target.message);
      setTimeout(() => setTransitionNotice(null), 5000);
    }

    if (target.event !== 'all_done') {
      setTimeout(() => {
        setSelectedPhaseId(target.phaseId);
        setSelectedLessonId(target.lessonId);
        setSelectedTabIndex(target.tabIndex);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 500);
    }
  };

  const handleNavigateAdjacent = (direction: 'prev' | 'next') => {
    const adj = findAdjacentLesson(data, currentLesson.id, selectedTabIndex, direction);
    if (!adj) return;
    setSelectedPhaseId(adj.phaseId);
    setSelectedLessonId(adj.lessonId);
    setSelectedTabIndex(adj.tabIndex);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasPrev = !!findAdjacentLesson(data, currentLesson.id, selectedTabIndex, 'prev');
  const hasNext = !!findAdjacentLesson(data, currentLesson.id, selectedTabIndex, 'next');

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Course Map Bar (Horizontal scroll strip on Mobile, 5-col Grid on Desktop) */}
      <div className="flex overflow-x-auto no-scrollbar gap-2.5 pb-1 lg:grid lg:grid-cols-5 lg:gap-3 lg:pb-0">
        {data.phases.map((phase) => {
          const phaseTabs = data.lessons
            .filter((l) => l.phaseId === phase.id)
            .flatMap((l) => l.tabs.map((t) => t.id));
          const doneCount = phaseTabs.filter((id) => completedTabs.includes(id)).length;
          const isActive = phase.id === selectedPhaseId;

          return (
            <button
              key={phase.id}
              type="button"
              onClick={() => handleSelectPhase(phase.id)}
              className={`pixel-btn p-2.5 sm:p-3 text-left transition min-w-[160px] shrink-0 lg:min-w-0 ${
                isActive
                  ? 'bg-[var(--butter)] text-[#3E2733]'
                  : 'bg-[var(--surface)] text-[var(--ink)]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span
                  className="font-pixel text-[10px] px-1.5 py-0.5 border border-[#3E2733] text-[#3E2733]"
                  style={{ backgroundColor: phase.color }}
                >
                  {phase.badge}
                </span>
                <span className="font-pixel text-[10px]">
                  {doneCount}/{phaseTabs.length}
                </span>
              </div>
              <div className="text-xs font-bold leading-snug line-clamp-2">
                {phase.name.replace(/^Course \d+:\s*/i, '')}
              </div>
            </button>
          );
        })}
      </div>

      {/* Mobile Compact Module Dropdown (replaces tall sidebar on phones) */}
      <div className="lg:hidden pixel-box-sm p-3 bg-[var(--surface)]">
        <label className="font-pixel text-[10px] block mb-1.5 text-[var(--pig-pink-dark)]">
          CHỌN MODULE TRONG COURSE:
        </label>
        <select
          value={currentLesson.id}
          onChange={(e) => handleSelectLesson(e.target.value)}
          className="w-full px-2.5 py-2 text-xs font-bold bg-[var(--bg)] border-2 border-[var(--ink)] outline-none"
        >
          {lessonsInPhase.map((lesson) => {
            const done = lesson.tabs.filter((t) => completedTabs.includes(t.id)).length;
            return (
              <option key={lesson.id} value={lesson.id}>
                {lesson.modulesCovered} ({done}/{lesson.tabs.length}) — {lesson.title}
              </option>
            );
          })}
        </select>
      </div>

      {/* Main Split: Module Selector (Desktop) + Deep Lesson Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Modules in Course (Desktop Only) */}
        <aside className="hidden lg:block lg:col-span-3 space-y-3">
          <div className="pixel-box p-3">
            <div className="font-pixel text-[11px] mb-3 pb-2 border-b-2 border-[var(--ink)]">
              DANH SÁCH MODULE
            </div>
            <div className="space-y-2">
              {lessonsInPhase.map((lesson) => {
                const active = lesson.id === currentLesson.id;
                const done = lesson.tabs.filter((t) => completedTabs.includes(t.id)).length;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => handleSelectLesson(lesson.id)}
                    className={`w-full text-left p-2.5 border-2 border-[var(--ink)] cursor-pointer transition ${
                      active
                        ? 'bg-[var(--pig-pink)] text-[#3E2733] shadow-[3px_3px_0_#D495AA]'
                        : 'bg-[var(--surface-alt)] text-[var(--ink)] hover:bg-[var(--butter)] hover:text-[#3E2733]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-pixel mb-1">
                      <span>{lesson.modulesCovered}</span>
                      <span>
                        {done}/{lesson.tabs.length}
                      </span>
                    </div>
                    <div className="text-xs font-bold leading-snug">{lesson.title}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pixel-box-sm p-3 bg-[var(--surface-alt)] text-xs">
            <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)] mb-1">
              PHƯƠNG PHÁP HỌC COURSERA
            </div>
            <p className="text-[11px] text-[var(--ink)] leading-relaxed">
              Đọc <strong>1. Lý thuyết</strong> → Xem <strong>2. Ví dụ & Dẫn chứng</strong> → Tra <strong>3. Cheat Sheet</strong> → Chạy <strong>4. Code Lab</strong> → Làm <strong>5. Quiz</strong>.
            </p>
          </div>
        </aside>

        {/* Right Workspace: Lesson Tabs & 6-Part Content */}
        <section className="lg:col-span-9 space-y-5 min-w-0">
          {/* Module Banner */}
          <div className="pixel-box p-4 bg-[var(--surface)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <span className="font-pixel text-[10px] px-2 py-0.5 bg-[var(--sky)] text-[#3E2733] border border-[#3E2733]">
                {currentLesson.modulesCovered}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFocusMode(true)}
                  className="pixel-btn font-pixel text-[10px] px-3 py-1.5 bg-[#3E2733] dark:bg-[#F48FB1] text-[#FCE6B4] dark:text-[#1A131C]"
                >
                  FOCUS (TRỜI MƯA)
                </button>
                <button
                  type="button"
                  onClick={handleCompleteAndAdvance}
                  className={`pixel-btn font-pixel text-[10px] px-3 py-1.5 ${
                    isTabCompleted
                      ? 'bg-[var(--mint)] text-[#3E2733]'
                      : 'bg-[var(--butter)] text-[#3E2733]'
                  }`}
                >
                  {isTabCompleted ? 'ĐÃ HOÀN THÀNH ✓' : 'HOÀN THÀNH & TIẾP TỤC (+100 XP)'}
                </button>
              </div>
            </div>
            <h2 className="text-lg font-bold mt-1">{currentLesson.title}</h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">{currentLesson.subtitle}</p>

            {/* Sub-Tabs Bar (Lesson 1, Lesson 2...) */}
            <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t-2 border-[var(--ink)]">
              {currentLesson.tabs.map((tab, idx) => {
                const active = idx === selectedTabIndex;
                const done = completedTabs.includes(tab.id);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedTabIndex(idx)}
                    className={`pixel-btn text-xs font-semibold px-3 py-1.5 flex items-center gap-1.5 ${
                      active
                        ? 'bg-[var(--ink)] text-[var(--bg)]'
                        : 'bg-[var(--surface)] text-[var(--ink)]'
                    }`}
                  >
                    {done && <span className="text-[var(--mint)] font-bold">✓</span>}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 0. Purpose (Why This Matters) */}
          {currentTab.purpose && (
            <div className="pixel-box p-4 bg-[var(--butter)] text-[#3E2733]">
              <div className="font-pixel text-[11px] text-[#3E2733] mb-1.5">
                0. MỤC ĐÍCH GIAI ĐOẠN & LÝ THUYẾT (WHY THIS MATTERS)
              </div>
              <div className="text-xs sm:text-sm leading-relaxed">
                <MathText html={currentTab.purpose} />
              </div>
            </div>
          )}

          {/* 1. Deep Theory */}
          {currentTab.theory && (
            <div className="pixel-box p-4 bg-[var(--surface-alt)]">
              <div className="font-pixel text-[11px] text-[var(--pig-pink-dark)] mb-2">
                1. LÝ THUYẾT CỐT LÕI & CƠ CHẾ HOẠT ĐỘNG
              </div>
              <div className="text-sm leading-relaxed space-y-2">
                <MathText html={currentTab.theory} />
              </div>
            </div>
          )}

          {/* 2. Concrete Example & Evidence */}
          {(currentTab.example || currentTab.evidence) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentTab.example && (
                <div className="pixel-box-sm p-4 bg-[var(--surface)]">
                  <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)] mb-2">
                    2A. VÍ DỤ MINH HỌA CỤ THỂ
                  </div>
                  <div className="text-xs leading-relaxed">
                    <MathText html={currentTab.example} />
                  </div>
                </div>
              )}
              {currentTab.evidence && (
                <div className="pixel-box-sm p-4 bg-[var(--surface)]">
                  <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)] mb-2">
                    2B. DẪN CHỨNG & BENCHMARK THỰC TẾ
                  </div>
                  <div className="text-xs leading-relaxed">
                    <MathText html={currentTab.evidence} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. Cheat Sheet Table */}
          {currentTab.tableRows.length > 0 && (
            <div className="pixel-box p-4">
              <div className="font-pixel text-[11px] text-[var(--pig-pink-dark)] mb-3">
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
                      <tr key={rIdx} className="even:bg-[var(--bg)]">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className={cIdx === 0 ? 'font-semibold' : ''}>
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

          {/* 4. Production Code Lab */}
          {currentTab.codeBlocks.length > 0 && (
            <div className="space-y-3">
              <div className="font-pixel text-[11px] text-[var(--pig-pink-dark)]">
                4. CODE LAB THỰC CHIẾN & OUTPUT MẪU
              </div>
              {currentTab.codeBlocks.map((cb, idx) => (
                <CodeBlock key={idx} code={cb.code} output={cb.output} index={idx} />
              ))}
            </div>
          )}

          {/* 5. Interactive Mini Quiz */}
          {currentTab.quiz && (
            <div className="pixel-box p-4 bg-[var(--surface)]">
              <div className="font-pixel text-[11px] text-[var(--pig-pink-dark)] mb-2">
                5. MINI QUIZ KIỂM TRA PHẢN XẠ
              </div>
              {currentTab.quiz.prompt && (
                <p className="text-xs font-medium mb-3 leading-relaxed">
                  <MathText html={currentTab.quiz.prompt} />
                </p>
              )}
              <div className="space-y-2">
                {currentTab.quiz.options.map((opt, idx) => {
                  const chosenIdx = quizAnswerIdx[currentTab.id];
                  const isChosen = chosenIdx === idx;
                  let btnStyle = 'bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-alt)]';
                  if (isChosen) {
                    btnStyle = opt.isCorrect
                      ? 'bg-[var(--mint)] text-[#3E2733]'
                      : 'bg-[var(--danger)] text-white';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleQuizClick(currentTab.id, idx, opt.isCorrect)}
                      className={`w-full text-left p-3 text-xs border-2 border-[var(--ink)] cursor-pointer transition font-medium ${btnStyle}`}
                    >
                      {opt.text}
                    </button>
                  );
                })}
              </div>

              {quizAnswerIdx[currentTab.id] !== undefined && (
                <div className="mt-3 p-3 border-2 border-[var(--ink)] bg-[var(--butter)] text-[#3E2733] text-xs leading-relaxed">
                  <strong className="font-pixel text-[10px] block mb-1">
                    {currentTab.quiz.options[quizAnswerIdx[currentTab.id]].isCorrect
                      ? 'CHÍNH XÁC! HEO CON RẤT VUI!'
                      : 'CHƯA CHÍNH XÁC! HEO CON BỊ DÍNH BẪY!'}
                  </strong>
                  <MathText
                    html={
                      currentTab.quiz.options[quizAnswerIdx[currentTab.id]].explanation ||
                      'Xem lại bảng Cheat Sheet ở trên để nắm chắc bản chất nhé!'
                    }
                  />
                </div>
              )}
            </div>
          )}

          {/* 6. Professor 30s Notebook */}
          <ProfessorBox title="6. AI PROFESSOR • SỔ TAY 30 GIÂY" items={currentTab.notebook30s} />

          {/* Transition Notice Banner */}
          {transitionNotice && (
            <div className="pixel-box p-3 bg-[var(--mint)] text-[#3E2733] font-pixel text-xs text-center">
              {transitionNotice}
            </div>
          )}

          {/* Bottom Progression Navigation Bar */}
          <div className="pixel-box p-4 bg-[var(--surface)] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => handleNavigateAdjacent('prev')}
              className={`pixel-btn font-pixel text-[10px] px-4 py-2 ${
                hasPrev ? 'bg-[var(--surface-alt)] text-[#3E2733]' : 'opacity-40 cursor-not-allowed bg-[var(--surface)]'
              }`}
            >
              &lt; BÀI TRƯỚC
            </button>

            <button
              type="button"
              onClick={handleCompleteAndAdvance}
              className={`pixel-btn font-pixel text-[10px] px-5 py-2.5 ${
                isTabCompleted ? 'bg-[var(--mint)] text-[#3E2733]' : 'bg-[var(--pig-pink)] text-[#3E2733]'
              }`}
            >
              {isTabCompleted ? 'ĐÃ HOÀN THÀNH ✓ (BẤM ĐỂ BỎ)' : 'HOÀN THÀNH & CHUYỂN TIẾP (+100 XP)'}
            </button>

            <button
              type="button"
              disabled={!hasNext}
              onClick={() => handleNavigateAdjacent('next')}
              className={`pixel-btn font-pixel text-[10px] px-4 py-2 ${
                hasNext ? 'bg-[var(--butter)] text-[#3E2733]' : 'opacity-40 cursor-not-allowed bg-[var(--surface)]'
              }`}
            >
              BÀI TIẾP THEO &gt;
            </button>
          </div>
        </section>
      </div>

      {focusMode && (
        <FocusOverlay
          lesson={currentLesson}
          tabIndex={selectedTabIndex}
          onSelectTab={setSelectedTabIndex}
          completedTabs={completedTabs}
          onCompleteAndAdvance={handleCompleteAndAdvance}
          onNavigateAdjacent={handleNavigateAdjacent}
          hasPrev={hasPrev}
          hasNext={hasNext}
          transitionNotice={transitionNotice}
          onClose={() => setFocusMode(false)}
        />
      )}
    </div>
  );
};
