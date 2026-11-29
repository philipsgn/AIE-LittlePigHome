import React from 'react';
import { CapstoneDrillsData } from '../types/data';

interface CapstoneLabViewProps {
  data: CapstoneDrillsData;
  completedDrills: string[];
  onToggleDrill: (id: string) => void;
}

export const CapstoneLabView: React.FC<CapstoneLabViewProps> = ({
  data,
  completedDrills,
  onToggleDrill,
}) => {
  return (
    <div className="space-y-8">
      {/* Section 1: Coding-from-Scratch Drills */}
      <section className="space-y-4">
        <div className="pixel-box p-4 bg-[var(--surface)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-pixel text-[10px] px-2 py-0.5 bg-[var(--pig-pink)] text-white border border-[#1A1A2E]">
              LIVE CODING INTERVIEW DRILLS
            </span>
            <h2 className="text-lg font-bold mt-1">
              10 Bài Luyện Code Từ Gốc (Coding-From-Scratch)
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Các bài kiểm tra thực hành bắt buộc viết tay bằng NumPy/PyTorch/Python tại OpenAI, Anthropic, DeepMind, Cursor.
            </p>
          </div>
          <div className="pixel-box-sm px-4 py-2 bg-[var(--mint)] text-[#1A1A2E] text-center">
            <div className="font-pixel text-[10px]">HOÀN THÀNH</div>
            <div className="font-pixel text-base font-bold">
              {completedDrills.length} / {data.drills.length}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.drills.map((drill) => {
            const done = completedDrills.includes(drill.id);
            return (
              <div
                key={drill.id}
                className={`pixel-box-sm p-4 flex items-start justify-between gap-3 ${
                  done ? 'bg-[var(--surface-alt)]' : 'bg-[var(--surface)]'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                    <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[var(--butter)] text-[#1A1A2E] border border-[#1A1A2E]">
                      {drill.difficulty}
                    </span>
                    {drill.companies.map((c) => (
                      <span
                        key={c}
                        className="font-pixel text-[9px] px-1.5 py-0.5 bg-[var(--bg)] border border-[var(--ink)]"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                  <h3 className="text-xs font-bold leading-snug">{drill.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleDrill(drill.id)}
                  className={`pixel-btn font-pixel text-[10px] px-2.5 py-1.5 shrink-0 ${
                    done
                      ? 'bg-[var(--mint)] text-[#1A1A2E]'
                      : 'bg-[var(--surface)] text-[var(--ink)]'
                  }`}
                >
                  {done ? 'XONG ✓' : 'LÀM XONG'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Capstone Portfolio Blueprints */}
      <section className="space-y-4">
        <div className="pixel-box p-4 bg-[var(--surface)]">
          <span className="font-pixel text-[10px] px-2 py-0.5 bg-[var(--butter)] text-[#1A1A2E] border border-[#1A1A2E]">
            MODULE 16 - 18 & AI-ENGINEERING-ROADMAP
          </span>
          <h2 className="text-lg font-bold mt-1">
            4 Dự Án Capstone Thực Chiến Cho CV Junior AI Engineer 2027
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Lộ trình nâng cấp portfolio từ Tabular ML + Docker → Real-Time CV → Enterprise GraphRAG + Agent → Voice / Reasoning RL.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {data.capstones.map((cap) => (
            <div key={cap.id} className="pixel-box p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)] dark:text-[var(--butter)] mb-1">
                  {cap.level}
                </div>
                <h3 className="text-base font-bold mb-2">{cap.title}</h3>
                <p className="text-xs text-[var(--ink-muted)] leading-relaxed mb-3">
                  {cap.description}
                </p>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {cap.stack.map((tech) => (
                    <span
                      key={tech}
                      className="font-mono-code text-[11px] px-2 py-0.5 bg-[var(--surface-alt)] border border-[var(--ink)]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
              <div className="border-t-2 border-[var(--ink)] pt-3">
                <div className="font-pixel text-[10px] mb-2">TIÊU CHÍ HOÀN THÀNH (DELIVERABLES):</div>
                <ul className="space-y-1 text-xs">
                  {cap.deliverables.map((d, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-pixel text-[var(--mint)]">&gt;</span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
