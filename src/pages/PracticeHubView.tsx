import React, { useState } from 'react';
import { CapstoneDrillsData, InterviewQuestion } from '../types/data';
import { InterviewBankView } from './InterviewBankView';

type PracticeSubTab = 'questions' | 'drills' | 'capstones';

interface PracticeHubViewProps {
  questions: InterviewQuestion[];
  masteredIds: string[];
  onToggleMastered: (id: string) => void;
  capstoneData: CapstoneDrillsData;
  completedDrills: string[];
  onToggleDrill: (id: string) => void;
}

export const PracticeHubView: React.FC<PracticeHubViewProps> = ({
  questions,
  masteredIds,
  onToggleMastered,
  capstoneData,
  completedDrills,
  onToggleDrill,
}) => {
  const [subTab, setSubTab] = useState<PracticeSubTab>('questions');

  return (
    <div className="space-y-6">
      {/* Underline Sub-Tab Switcher */}
      <div className="border-b border-[var(--glass-border)] px-1 flex flex-wrap items-center gap-6">
        <button
          type="button"
          onClick={() => setSubTab('questions')}
          className={`pb-3 font-sans font-semibold text-xs sm:text-sm border-b-2 transition-colors cursor-pointer ${
            subTab === 'questions'
              ? 'border-[var(--pig-pink)] text-[var(--ink)]'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          938 Câu hỏi phỏng vấn ({masteredIds.length}/{questions.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('drills')}
          className={`pb-3 font-sans font-semibold text-xs sm:text-sm border-b-2 transition-colors cursor-pointer ${
            subTab === 'drills'
              ? 'border-[var(--pig-pink)] text-[var(--ink)]'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          10 Coding Drills ({completedDrills.length}/{capstoneData.drills.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('capstones')}
          className={`pb-3 font-sans font-semibold text-xs sm:text-sm border-b-2 transition-colors cursor-pointer ${
            subTab === 'capstones'
              ? 'border-[var(--pig-pink)] text-[var(--ink)]'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          Tham khảo Capstones ({capstoneData.capstones.length})
        </button>
      </div>

      {subTab === 'questions' && (
        <InterviewBankView
          questions={questions}
          masteredIds={masteredIds}
          onToggleMastered={onToggleMastered}
        />
      )}

      {subTab === 'drills' && (
        <div className="space-y-5">
          <div className="pb-4 border-b border-[var(--glass-border)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-pixel text-[10px] px-2 py-0.5 bg-[var(--pig-pink)] text-[#1F1924]">
                LIVE CODING INTERVIEW DRILLS
              </span>
              <h2 className="text-lg font-bold mt-1.5 text-[var(--ink)]">
                10 Bài Luyện Code Từ Gốc (Coding-From-Scratch)
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Các bài kiểm tra thực hành viết tay bằng NumPy/PyTorch/Python tại OpenAI, Anthropic, DeepMind, Cursor.
              </p>
            </div>
            <div className="px-4 py-2 bg-[var(--mint)] text-[var(--ink)] text-center">
              <div className="font-sans font-semibold text-[11px] uppercase">Hoàn thành</div>
              <div className="font-pixel text-sm font-bold">
                {completedDrills.length} / {capstoneData.drills.length}
              </div>
            </div>
          </div>

          <div className="divide-y divide-[var(--glass-border)]">
            {capstoneData.drills.map((drill) => {
              const done = completedDrills.includes(drill.id);
              return (
                <div
                  key={drill.id}
                  className={`py-3.5 px-2 flex items-start justify-between gap-4 transition-colors ${
                    done ? 'bg-[var(--surface-alt)]/40' : ''
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[var(--butter)] text-[var(--ink)]">
                        {drill.difficulty}
                      </span>
                      {drill.companies.map((c) => (
                        <span
                          key={c}
                          className="font-sans font-medium text-[11px] px-1.5 py-0.5 bg-[var(--surface-alt)] text-[var(--ink-muted)]"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                    <h3 className="text-sm font-semibold leading-snug text-[var(--ink)]">
                      {drill.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleDrill(drill.id)}
                    className={`pixel-btn font-sans font-semibold text-xs px-3 py-1.5 shrink-0 ${
                      done
                        ? 'bg-[var(--mint)] text-[var(--ink)]'
                        : 'bg-[var(--surface)] text-[var(--ink)]'
                    }`}
                  >
                    {done ? 'Đã xong ✓' : 'Làm xong'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'capstones' && (
        <div className="space-y-5">
          <div className="pb-4 border-b border-[var(--glass-border)]">
            <span className="font-sans font-semibold text-xs px-2 py-0.5 bg-[var(--butter)] text-[var(--ink)]">
              Tham khảo sau Tết • Portfolio Blueprints
            </span>
            <h2 className="text-lg font-bold mt-2 text-[var(--ink)]">
              4 Khung Dự Án Capstone Tham Khảo (Mở rộng sau Sprint 18 ngày)
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              Để nộp CV kịp 02/01/2027, hãy ưu tiên checklist thực chiến ở <strong>Project Sprint</strong> trước. Đây là 4 blueprint tham khảo khi có thời gian mở rộng.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            {capstoneData.capstones.map((cap) => (
              <div key={cap.id} className="pb-5 border-b border-[var(--glass-border)] flex flex-col justify-between gap-4">
                <div>
                  <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)] mb-1">
                    {cap.level}
                  </div>
                  <h3 className="text-base font-bold mb-2 text-[var(--ink)]">{cap.title}</h3>
                  <p className="text-xs sm:text-[13px] text-[var(--ink-muted)] leading-relaxed mb-3">
                    {cap.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {cap.stack.map((tech) => (
                      <span
                        key={tech}
                        className="font-mono-code text-[11px] px-2 py-0.5 bg-[var(--surface-alt)] text-[var(--ink)]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="pt-2">
                  <div className="font-sans font-semibold text-xs uppercase tracking-wide mb-2 text-[var(--ink)]">
                    Deliverables:
                  </div>
                  <ul className="space-y-1 text-xs sm:text-[13px] text-[var(--ink)]">
                    {cap.deliverables.map((d, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-mono text-[var(--pig-pink-dark)]">&gt;</span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
