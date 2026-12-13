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
    <div className="space-y-5">
      {/* Underline Sub-Tab Switcher */}
      <div className="glass-panel px-4 pt-3 pb-0 flex flex-wrap items-center gap-6">
        <button
          type="button"
          onClick={() => setSubTab('questions')}
          className={`pb-3 font-pixel text-[10px] sm:text-[11px] border-b-2 transition-colors cursor-pointer ${
            subTab === 'questions'
              ? 'border-[var(--pig-pink)] text-[var(--ink)]'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          938 CÂU HỎI PHỎNG VẤN ({masteredIds.length}/{questions.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('drills')}
          className={`pb-3 font-pixel text-[10px] sm:text-[11px] border-b-2 transition-colors cursor-pointer ${
            subTab === 'drills'
              ? 'border-[var(--pig-pink)] text-[var(--ink)]'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          10 CODING DRILLS ({completedDrills.length}/{capstoneData.drills.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('capstones')}
          className={`pb-3 font-pixel text-[10px] sm:text-[11px] border-b-2 transition-colors cursor-pointer ${
            subTab === 'capstones'
              ? 'border-[var(--pig-pink)] text-[var(--ink)]'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          THAM KHẢO CAPSTONES ({capstoneData.capstones.length})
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
        <div className="space-y-4">
          <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-pixel text-[10px] px-2 py-0.5 bg-[var(--pig-pink)] text-[#33202A]">
                LIVE CODING INTERVIEW DRILLS
              </span>
              <h2 className="text-lg font-bold mt-1.5 text-[var(--ink)]">
                10 Bài Luyện Code Từ Gốc (Coding-From-Scratch)
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Các bài kiểm tra thực hành viết tay bằng NumPy/PyTorch/Python tại OpenAI, Anthropic, DeepMind, Cursor.
              </p>
            </div>
            <div className="glass-panel px-4 py-2 bg-[var(--mint)] text-[var(--ink)] text-center">
              <div className="font-pixel text-[9px]">HOÀN THÀNH</div>
              <div className="font-pixel text-base font-bold">
                {completedDrills.length} / {capstoneData.drills.length}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {capstoneData.drills.map((drill) => {
              const done = completedDrills.includes(drill.id);
              return (
                <div
                  key={drill.id}
                  className={`glass-panel p-4 flex items-start justify-between gap-3 ${
                    done ? 'bg-[var(--surface-alt)]' : ''
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[var(--butter)] text-[var(--ink)] border border-[var(--glass-border)]">
                        {drill.difficulty}
                      </span>
                      {drill.companies.map((c) => (
                        <span
                          key={c}
                          className="font-pixel text-[9px] px-1.5 py-0.5 bg-[var(--surface-alt)] text-[var(--ink-muted)] border border-[var(--glass-border)]"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                    <h3 className="text-xs sm:text-sm font-semibold leading-snug text-[var(--ink)]">
                      {drill.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleDrill(drill.id)}
                    className={`pixel-btn font-pixel text-[9px] px-2.5 py-1.5 shrink-0 ${
                      done
                        ? 'bg-[var(--mint)] text-[var(--ink)]'
                        : 'bg-[var(--surface)] text-[var(--ink)]'
                    }`}
                  >
                    {done ? 'XONG ✓' : 'LÀM XONG'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'capstones' && (
        <div className="space-y-4">
          <div className="glass-panel p-4">
            <span className="font-pixel text-[10px] px-2 py-0.5 bg-[var(--butter)] text-[var(--ink)] border border-[var(--glass-border)]">
              THAM KHẢO SAU TẾT • PORTFOLIO BLUEPRINTS
            </span>
            <h2 className="text-lg font-bold mt-1.5 text-[var(--ink)]">
              4 Khung Dự Án Capstone Tham Khảo (Mở rộng sau Sprint 18 ngày)
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Để nộp CV kịp 02/01/2027, hãy ưu tiên checklist thực chiến ở tab <strong>PROJECT SPRINT</strong> trước. Đây là 4 blueprint tham khảo khi có thời gian mở rộng.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {capstoneData.capstones.map((cap) => (
              <div key={cap.id} className="glass-panel p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)] mb-1">
                    {cap.level}
                  </div>
                  <h3 className="text-base font-bold mb-2 text-[var(--ink)]">{cap.title}</h3>
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed mb-3">
                    {cap.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {cap.stack.map((tech) => (
                      <span
                        key={tech}
                        className="font-mono-code text-[11px] px-2 py-0.5 bg-[var(--surface-alt)] text-[var(--ink)] border border-[var(--glass-border)]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="border-t border-[var(--glass-border)] pt-3">
                  <div className="font-pixel text-[10px] mb-2 text-[var(--ink)]">
                    DELIVERABLES:
                  </div>
                  <ul className="space-y-1 text-xs text-[var(--ink)]">
                    {cap.deliverables.map((d, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-pixel text-[var(--pig-pink-dark)]">&gt;</span>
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
