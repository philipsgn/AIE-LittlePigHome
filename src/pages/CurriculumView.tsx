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
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);

  const lessonsInPhase = useMemo(
    () => data.lessons.filter((l) => l.phaseId === selectedPhaseId),
    [data.lessons, selectedPhaseId]
  );

  const [selectedLessonId, setSelectedLessonId] = useState<string>(data.lessons[0].id);
  const currentLesson: Lesson = useMemo(() => {
    const found = lessonsInPhase.find((l) => l.id === selectedLessonId);
    return found || lessonsInPhase[0];
  }, [lessonsInPhase, selectedLessonId]);

  const currentPhaseIndex = useMemo(
    () => Math.max(0, data.phases.findIndex((p) => p.id === selectedPhaseId)),
    [data.phases, selectedPhaseId]
  );
  const currentPhase = data.phases[currentPhaseIndex] || data.phases[0];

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
    if (isTabCompleted) return;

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

  const renderCourseModuleTree = (onLessonPicked?: () => void) => (
    <div className="space-y-1.5">
      <div className="font-pixel text-[10px] text-[var(--ink-muted)] tracking-wider pb-2 border-b border-[var(--border)]">
        MỤC LỤC KHÓA HỌC
      </div>
      {data.phases.map((phase, idx) => {
        const isPhaseSelected = phase.id === selectedPhaseId;
        const phaseLessons = data.lessons.filter((l) => l.phaseId === phase.id);
        const phaseTabs = phaseLessons.flatMap((l) => l.tabs.map((t) => t.id));
        const doneCount = phaseTabs.filter((id) => completedTabs.includes(id)).length;
        const shortName = phase.name.replace(/^Course \d+:\s*/i, '');

        return (
          <div key={phase.id} className="space-y-0.5">
            <button
              type="button"
              onClick={() => handleSelectPhase(phase.id)}
              className={`w-full text-left px-2 py-2 flex items-start justify-between gap-2 text-xs transition-colors cursor-pointer ${
                isPhaseSelected
                  ? 'bg-[var(--surface-alt)] text-[var(--ink)] font-semibold'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)]/40'
              }`}
            >
              <span className="leading-snug">
                <span className="font-pixel text-[9px] text-[var(--pig-pink-dark)] mr-1.5">
                  C{idx + 1}
                </span>
                {shortName}
              </span>
              <span className="font-mono text-[10px] text-[var(--ink-muted)] shrink-0 mt-0.5">
                {doneCount}/{phaseTabs.length}
              </span>
            </button>

            {isPhaseSelected && (
              <div className="pl-3 space-y-0.5 border-l border-[var(--border)] ml-2 my-1">
                {phaseLessons.map((lesson) => {
                  const active = lesson.id === currentLesson.id;
                  const done = lesson.tabs.filter((t) => completedTabs.includes(t.id)).length;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => {
                        handleSelectLesson(lesson.id);
                        onLessonPicked?.();
                      }}
                      className={`w-full text-left pl-2.5 pr-2 py-1.5 text-xs transition-colors cursor-pointer flex items-start justify-between gap-1.5 ${
                        active
                          ? 'border-l-2 border-[var(--pig-pink)] bg-[var(--surface-alt)] text-[var(--ink)] font-semibold'
                          : 'border-l-2 border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <span className="leading-snug">
                        <span className="font-mono text-[10px] opacity-75 mr-1">
                          {lesson.modulesCovered.replace(/^Module\s*/i, '')}
                        </span>
                        {lesson.title}
                      </span>
                      <span className="font-mono text-[10px] shrink-0 opacity-75">
                        {done}/{lesson.tabs.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="flex items-start gap-8">
      {/* Collapsible Notion-Style Desktop Sidebar */}
      {sidebarOpen && (
        <aside className="hidden lg:block w-64 shrink-0 border-r border-[var(--border)] pr-5 sticky top-18 max-h-[calc(100vh-5.5rem)] overflow-y-auto no-scrollbar">
          {renderCourseModuleTree()}
        </aside>
      )}

      {/* Mobile Slide-Over TOC Drawer */}
      {mobileDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-[#151018]/60 backdrop-blur-[1px]"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full overflow-y-auto bg-[var(--bg)] border-r border-[var(--border)] p-4 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-pixel text-[10px] text-[var(--pig-pink-dark)]">
                PIG PIXEL TOC
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="border border-[var(--border-strong)] px-2 py-1 font-pixel text-[9px] text-[var(--ink)] cursor-pointer"
              >
                ĐÓNG [X]
              </button>
            </div>
            {renderCourseModuleTree(() => setMobileDrawerOpen(false))}
          </div>
        </div>
      )}

      {/* Centered Editorial Reading Column */}
      <article className="flex-1 min-w-0 max-w-3xl mx-auto space-y-8">
        {/* Top Breadcrumb & Controls Row */}
        <header className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
              <button
                type="button"
                onClick={() => setSidebarOpen((s) => !s)}
                className="hidden lg:inline-flex items-center justify-center border border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--pig-pink)] px-2 py-1 font-pixel text-[10px] text-[var(--ink)] cursor-pointer"
                title={sidebarOpen ? 'Thu gọn mục lục' : 'Mở mục lục'}
              >
                ☰
              </button>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="lg:hidden inline-flex items-center gap-1 border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-1 font-pixel text-[9px] text-[var(--ink)] cursor-pointer"
              >
                ☰ MỤC LỤC
              </button>
              <span className="font-pixel text-[10px]">
                C{currentPhaseIndex + 1} / {currentLesson.modulesCovered}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFocusMode(true)}
                className="border border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--pig-pink)] font-pixel text-[9px] sm:text-[10px] px-3 py-1.5 text-[var(--ink)] cursor-pointer transition-colors"
              >
                FOCUS (TRỜI MƯA)
              </button>
              <button
                type="button"
                onClick={handleCompleteAndAdvance}
                className={`border font-pixel text-[9px] sm:text-[10px] px-3 py-1.5 cursor-pointer transition-colors ${
                  isTabCompleted
                    ? 'border-[var(--border-strong)] bg-[var(--mint)] text-[var(--ink)]'
                    : 'border-[var(--pig-pink)] bg-[var(--pig-pink)] text-[#33202A]'
                }`}
              >
                {isTabCompleted ? 'ĐÃ XONG ✓' : 'HOÀN THÀNH (+100 XP)'}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-[var(--pig-pink-dark)]">
              {currentPhase.name}
            </div>
            <h2 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[var(--ink)] leading-snug">
              {currentLesson.title}
            </h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              {currentLesson.subtitle}
            </p>
          </div>

          {/* Underline Lesson Tabs */}
          <div className="flex flex-wrap gap-5 border-b border-[var(--border)] pt-1">
            {currentLesson.tabs.map((tab, idx) => {
              const active = idx === selectedTabIndex;
              const done = completedTabs.includes(tab.id);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedTabIndex(idx)}
                  className={`pb-2.5 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'border-[var(--pig-pink)] text-[var(--ink)] font-semibold'
                      : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {done && <span className="text-[var(--pig-pink-dark)] font-bold">✓</span>}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* 0. Purpose (Why This Matters) */}
        {currentTab.purpose && (
          <section className="border-l-2 border-[var(--pig-pink)] bg-[var(--surface-alt)]/70 pl-4 pr-3 py-3 text-[var(--ink)]">
            <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)] mb-1.5 tracking-wide">
              0. MỤC ĐÍCH GIAI ĐOẠN & LÝ THUYẾT (WHY THIS MATTERS)
            </div>
            <div className="text-sm leading-7">
              <MathText html={currentTab.purpose} />
            </div>
          </section>
        )}

        {/* 1. Deep Theory */}
        {currentTab.theory && (
          <section className="border-t border-[var(--border)] pt-6 space-y-2.5">
            <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)] tracking-wide">
              1. LÝ THUYẾT CỐT LÕI & CƠ CHẾ HOẠT ĐỘNG
            </div>
            <div className="text-[15px] leading-7 text-[var(--ink)] space-y-2.5">
              <MathText html={currentTab.theory} />
            </div>
          </section>
        )}

        {/* 2. Concrete Example & Evidence */}
        {(currentTab.example || currentTab.evidence) && (
          <section className="border-t border-[var(--border)] pt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentTab.example && (
              <div className="bg-[var(--surface-alt)]/50 border border-[var(--border)] p-4">
                <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)] mb-2">
                  2A. VÍ DỤ MINH HỌA CỤ THỂ
                </div>
                <div className="text-xs sm:text-[13px] leading-relaxed text-[var(--ink)]">
                  <MathText html={currentTab.example} />
                </div>
              </div>
            )}
            {currentTab.evidence && (
              <div className="bg-[var(--surface-alt)]/50 border border-[var(--border)] p-4">
                <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)] mb-2">
                  2B. DẪN CHỨNG & BENCHMARK THỰC TẾ
                </div>
                <div className="text-xs sm:text-[13px] leading-relaxed text-[var(--ink)]">
                  <MathText html={currentTab.evidence} />
                </div>
              </div>
            )}
          </section>
        )}

        {/* 3. Cheat Sheet Table */}
        {currentTab.tableRows.length > 0 && (
          <section className="border-t border-[var(--border)] pt-6 space-y-3">
            <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)] tracking-wide">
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
                    <tr key={rIdx} className="even:bg-[var(--surface-alt)]/40">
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
          </section>
        )}

        {/* 4. Production Code Lab */}
        {currentTab.codeBlocks.length > 0 && (
          <section className="border-t border-[var(--border)] pt-6 space-y-3">
            <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)] tracking-wide">
              4. CODE LAB THỰC CHIẾN & OUTPUT MẪU
            </div>
            {currentTab.codeBlocks.map((cb, idx) => (
              <CodeBlock key={idx} code={cb.code} output={cb.output} index={idx} />
            ))}
          </section>
        )}

        {/* 5. Interactive Mini Quiz */}
        {currentTab.quiz && (
          <section className="border-t border-[var(--border)] pt-6 space-y-3">
            <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)] tracking-wide">
              5. MINI QUIZ KIỂM TRA PHẢN XẠ
            </div>
            {currentTab.quiz.prompt && (
              <p className="text-sm font-medium leading-relaxed text-[var(--ink)]">
                <MathText html={currentTab.quiz.prompt} />
              </p>
            )}
            <div className="space-y-2">
              {currentTab.quiz.options.map((opt, idx) => {
                const chosenIdx = quizAnswerIdx[currentTab.id];
                const isChosen = chosenIdx === idx;
                let btnStyle =
                  'bg-[var(--surface)] border-[var(--border)] text-[var(--ink)] hover:border-[var(--pig-pink)]';
                if (isChosen) {
                  btnStyle = opt.isCorrect
                    ? 'bg-[var(--mint)] border-[var(--border-strong)] text-[var(--ink)]'
                    : 'bg-[var(--danger)] border-[var(--danger)] text-white';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleQuizClick(currentTab.id, idx, opt.isCorrect)}
                    className={`w-full text-left p-3 text-xs sm:text-[13px] border cursor-pointer transition-colors font-medium ${btnStyle}`}
                  >
                    {opt.text}
                  </button>
                );
              })}
            </div>

            {quizAnswerIdx[currentTab.id] !== undefined && (
              <div className="p-3.5 border border-[var(--border)] bg-[var(--butter)] text-[var(--ink)] text-xs sm:text-[13px] leading-relaxed">
                <strong className="font-pixel text-[10px] block mb-1 text-[var(--pig-pink-dark)]">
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
          </section>
        )}

        {/* 6. Professor 30s Notebook */}
        <section className="border-t border-[var(--border)] pt-6">
          <ProfessorBox title="6. AI PROFESSOR • SỔ TAY 30 GIÂY" items={currentTab.notebook30s} />
        </section>

        {/* Transition Notice Banner */}
        {transitionNotice && (
          <div className="border border-[var(--border-strong)] p-3 bg-[var(--mint)] text-[var(--ink)] font-pixel text-xs text-center">
            {transitionNotice}
          </div>
        )}

        {/* Clean Bottom Progression Navigation Bar */}
        <footer className="border-t border-[var(--border)] pt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => handleNavigateAdjacent('prev')}
            className={`border border-[var(--border-strong)] font-pixel text-[10px] px-4 py-2 transition-colors ${
              hasPrev
                ? 'bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--pig-pink)] cursor-pointer'
                : 'opacity-40 cursor-not-allowed bg-[var(--surface)] text-[var(--ink-muted)]'
            }`}
          >
            &lt; BÀI TRƯỚC
          </button>

          <button
            type="button"
            onClick={handleCompleteAndAdvance}
            className={`border font-pixel text-[10px] px-5 py-2.5 cursor-pointer transition-colors ${
              isTabCompleted
                ? 'border-[var(--border-strong)] bg-[var(--mint)] text-[var(--ink)]'
                : 'border-[var(--pig-pink)] bg-[var(--pig-pink)] text-[#33202A]'
            }`}
          >
            {isTabCompleted ? 'ĐÃ HOÀN THÀNH ✓ (BẤM ĐỂ BỎ)' : 'HOÀN THÀNH & CHUYỂN TIẾP (+100 XP)'}
          </button>

          <button
            type="button"
            disabled={!hasNext}
            onClick={() => handleNavigateAdjacent('next')}
            className={`border border-[var(--border-strong)] font-pixel text-[10px] px-4 py-2 transition-colors ${
              hasNext
                ? 'bg-[var(--butter)] text-[var(--ink)] hover:border-[var(--pig-pink)] cursor-pointer'
                : 'opacity-40 cursor-not-allowed bg-[var(--surface)] text-[var(--ink-muted)]'
            }`}
          >
            BÀI TIẾP THEO &gt;
          </button>
        </footer>
      </article>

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
