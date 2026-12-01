import React, { useState, useMemo } from 'react';
import { InterviewQuestion } from '../types/data';
import { ProfessorSprite } from '../components/pixel/ProfessorBox';

interface InterviewBankViewProps {
  questions: InterviewQuestion[];
  masteredIds: string[];
  onToggleMastered: (id: string) => void;
}

export const InterviewBankView: React.FC<InterviewBankViewProps> = ({
  questions,
  masteredIds,
  onToggleMastered,
}) => {
  const [search, setSearch] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('ALL');
  const [selectedCompany, setSelectedCompany] = useState('ALL');
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const [flashcardMode, setFlashcardMode] = useState(false);
  const [flashcardIdx, setFlashcardIdx] = useState(0);
  const [flashcardFlipped, setFlashcardFlipped] = useState(false);
  const [limit, setLimit] = useState(40);

  const topics = useMemo(() => {
    const counts: Record<string, number> = {};
    questions.forEach((q) => {
      counts[q.topic] = (counts[q.topic] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [questions]);

  const companies = useMemo(() => {
    const counts: Record<string, number> = {};
    questions.forEach((q) => {
      q.companies.forEach((c) => {
        counts[c] = (counts[c] || 0) + 1;
      });
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [questions]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return questions.filter((q) => {
      if (selectedTopic !== 'ALL' && q.topic !== selectedTopic) return false;
      if (selectedCompany !== 'ALL' && !q.companies.includes(selectedCompany)) return false;
      if (onlyUnmastered && masteredIds.includes(q.id)) return false;
      if (term && !q.question.toLowerCase().includes(term) && !q.topic.toLowerCase().includes(term)) {
        return false;
      }
      return true;
    });
  }, [questions, search, selectedTopic, selectedCompany, onlyUnmastered, masteredIds]);

  const toggleHint = (id: string) => {
    setOpenHints((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const currentFlashcard = filtered[flashcardIdx % Math.max(1, filtered.length)];

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="pixel-box p-4 bg-[var(--surface)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-pixel text-[10px] px-2 py-0.5 bg-[var(--sky)] text-[var(--ink)] border border-[var(--border-strong)]">
            AI-INTERVIEW-QUESTIONS • FLASHCARD Q&A
          </span>
          <h2 className="text-lg font-bold mt-1.5 text-[var(--ink)]">
            Ngân Hàng {questions.length} Câu Hỏi Phỏng Vấn Thực Tế ({companies.length} Công Ty / Labs)
          </h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Lọc rạch ròi theo <strong>Chủ đề kỹ thuật</strong> hoặc <strong>Công ty</strong>. Bấm <em>Mở Ý Chính</em> để xem gợi ý trả lời từ Giáo Sư AI.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setFlashcardMode((v) => !v);
              setFlashcardIdx(0);
              setFlashcardFlipped(false);
            }}
            className={`pixel-btn font-pixel text-[10px] px-3 py-2.5 ${
              flashcardMode
                ? 'bg-[var(--pig-pink)] text-[#33202A]'
                : 'bg-[var(--butter)] text-[var(--ink)]'
            }`}
          >
            {flashcardMode ? 'THOÁT FLASHCARD' : 'CHẾ ĐỘ FLASHCARD TỰ ÔN'}
          </button>
          <div className="pixel-box-sm px-4 py-2 bg-[var(--mint)] text-[var(--ink)] text-center">
            <div className="font-pixel text-[10px]">ĐÃ THUỘC</div>
            <div className="font-pixel text-base font-bold">
              {masteredIds.length} / {questions.length}
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="pixel-box p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div>
          <label className="font-pixel text-[10px] block mb-1 text-[var(--ink-muted)]">TÌM TỪ KHÓA</label>
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setFlashcardIdx(0);
            }}
            placeholder="KV-Cache, LoRA, RAG, Attention..."
            className="w-full px-3 py-2 text-xs bg-[var(--bg)] text-[var(--ink)] border border-[var(--border-strong)] focus:border-[var(--pig-pink)] outline-none"
          />
        </div>
        <div>
          <label className="font-pixel text-[10px] block mb-1 text-[var(--ink-muted)]">CHỦ ĐỀ KỸ THUẬT ({topics.length})</label>
          <select
            value={selectedTopic}
            onChange={(e) => {
              setSelectedTopic(e.target.value);
              setFlashcardIdx(0);
            }}
            className="w-full px-3 py-2 text-xs bg-[var(--bg)] text-[var(--ink)] border border-[var(--border-strong)] focus:border-[var(--pig-pink)] outline-none"
          >
            <option value="ALL">Tất cả chủ đề ({questions.length})</option>
            {topics.map(([t, c]) => (
              <option key={t} value={t}>
                {t} ({c})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="font-pixel text-[10px] block mb-1 text-[var(--ink-muted)]">CÔNG TY / AI LAB ({companies.length})</label>
          <select
            value={selectedCompany}
            onChange={(e) => {
              setSelectedCompany(e.target.value);
              setFlashcardIdx(0);
            }}
            className="w-full px-3 py-2 text-xs bg-[var(--bg)] text-[var(--ink)] border border-[var(--border-strong)] focus:border-[var(--pig-pink)] outline-none"
          >
            <option value="ALL">Tất cả công ty ({questions.length})</option>
            {companies.map(([comp, c]) => (
              <option key={comp} value={comp}>
                {comp} ({c})
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button
            type="button"
            onClick={() => setOnlyUnmastered((v) => !v)}
            className={`pixel-btn w-full font-pixel text-[10px] py-2.5 ${
              onlyUnmastered
                ? 'bg-[var(--pig-pink)] text-[#33202A]'
                : 'bg-[var(--surface-alt)] text-[var(--ink)]'
            }`}
          >
            {onlyUnmastered ? 'ĐANG LỌC: CHƯA THUỘC' : 'HIỆN TẤT CẢ CÂU HỎI'}
          </button>
        </div>
      </div>

      {/* FLASHCARD MODE */}
      {flashcardMode ? (
        filtered.length === 0 ? (
          <div className="pixel-box p-8 text-center text-sm">
            Không có câu hỏi nào khớp bộ lọc hiện tại!
          </div>
        ) : (
          <div className="pixel-box p-6 bg-[var(--surface)] space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-pixel text-[10px] px-2 py-1 bg-[var(--butter)] text-[var(--ink)] border border-[var(--border-strong)]">
                THẺ {(flashcardIdx % filtered.length) + 1} / {filtered.length}
              </span>
              <div className="flex flex-wrap gap-1.5">
                <span className="font-pixel text-[10px] px-2 py-0.5 bg-[var(--sky)] text-[var(--ink)] border border-[var(--border-strong)]">
                  {currentFlashcard.topic}
                </span>
                {currentFlashcard.companies.slice(0, 3).map((c) => (
                  <span
                    key={c}
                    className="font-pixel text-[10px] px-2 py-0.5 bg-[var(--surface-alt)] text-[var(--ink)] border border-[var(--border)]"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-6 bg-[var(--bg)] border border-[var(--border)] min-h-[120px] flex items-center justify-center text-center">
              <p className="text-base sm:text-lg font-bold leading-relaxed text-[var(--ink)]">
                {currentFlashcard.question}
              </p>
            </div>

            {flashcardFlipped && (
              <div className="p-4 bg-[var(--surface-alt)] border-l-2 border-[var(--pig-pink)] flex flex-col sm:flex-row gap-4 items-start">
                <div className="shrink-0">
                  <ProfessorSprite size={44} />
                </div>
                <div className="space-y-2 text-xs flex-1 text-[var(--ink)]">
                  <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)]">
                    GỢI Ý TRẢ LỜI CHUẨN PHỎNG VẤN (PROF. AI):
                  </div>
                  <ul className="space-y-1.5">
                    {(currentFlashcard.professorHint || []).map((h, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-pixel text-[var(--pig-pink-dark)]">&gt;</span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                  {currentFlashcard.answers.length > 0 && (
                    <div className="pt-2 flex flex-wrap gap-2">
                      {currentFlashcard.answers.map((a, idx) => (
                        <a
                          key={idx}
                          href={a.url}
                          target="_blank"
                          rel="noreferrer"
                          className="underline text-[var(--pig-pink-dark)] font-semibold"
                        >
                          [Bài chi tiết] {a.label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setFlashcardIdx((i) => (i - 1 + filtered.length) % filtered.length);
                  setFlashcardFlipped(false);
                }}
                className="pixel-btn font-pixel text-[10px] px-4 py-2 bg-[var(--surface)] text-[var(--ink)]"
              >
                &lt; CÂU TRƯỚC
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setFlashcardFlipped((f) => !f)}
                  className="pixel-btn font-pixel text-[10px] px-5 py-2 bg-[var(--butter)] text-[var(--ink)]"
                >
                  {flashcardFlipped ? 'ẨN GỢI Ý' : 'LẬT XEM GỢI Ý TRẢ LỜI'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleMastered(currentFlashcard.id)}
                  className={`pixel-btn font-pixel text-[10px] px-4 py-2 ${
                    masteredIds.includes(currentFlashcard.id)
                      ? 'bg-[var(--mint)] text-[var(--ink)]'
                      : 'bg-[var(--pig-pink)] text-[#33202A]'
                  }`}
                >
                  {masteredIds.includes(currentFlashcard.id) ? 'ĐÃ THUỘC ✓' : 'ĐÁNH DẤU THUỘC'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFlashcardIdx((i) => (i + 1) % filtered.length);
                  setFlashcardFlipped(false);
                }}
                className="pixel-btn font-pixel text-[10px] px-4 py-2 bg-[var(--surface)] text-[var(--ink)]"
              >
                CÂU TIẾP &gt;
              </button>
            </div>
          </div>
        )
      ) : (
        <>
          {/* Results Count */}
          <div className="font-pixel text-[11px] text-[var(--ink-muted)]">
            HIỂN THỊ {Math.min(limit, filtered.length)} / {filtered.length} CÂU HỎI PHÙ HỢP
          </div>

          {/* Question List with Expandable Q&A */}
          <div className="space-y-3">
            {filtered.slice(0, limit).map((q) => {
              const mastered = masteredIds.includes(q.id);
              const hintOpen = !!openHints[q.id];
              return (
                <div
                  key={q.id}
                  className={`pixel-box-sm p-4 transition ${
                    mastered ? 'bg-[var(--surface-alt)] opacity-90' : 'bg-[var(--surface)]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-2">
                        <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[var(--sky)] text-[var(--ink)] border border-[var(--border-strong)]">
                          {q.topic}
                        </span>
                        {q.companies.slice(0, 5).map((comp) => (
                          <span
                            key={comp}
                            className="font-pixel text-[9px] px-1.5 py-0.5 bg-[var(--butter)] text-[var(--ink)] border border-[var(--border)]"
                          >
                            {comp}
                          </span>
                        ))}
                      </div>
                      <p className="text-sm font-semibold leading-snug text-[var(--ink)]">{q.question}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleHint(q.id)}
                        className="pixel-btn font-pixel text-[10px] px-3 py-1.5 bg-[var(--butter)] text-[var(--ink)]"
                      >
                        {hintOpen ? 'ẨN Ý CHÍNH' : 'MỞ Ý CHÍNH'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleMastered(q.id)}
                        className={`pixel-btn font-pixel text-[10px] px-3 py-1.5 ${
                          mastered
                            ? 'bg-[var(--mint)] text-[var(--ink)]'
                            : 'bg-[var(--surface)] text-[var(--ink)]'
                        }`}
                      >
                        {mastered ? 'ĐÃ THUỘC ✓' : 'THUỘC'}
                      </button>
                    </div>
                  </div>

                  {hintOpen && (
                    <div className="mt-3 p-3 bg-[var(--surface-alt)] border-l-2 border-[var(--pig-pink)] text-xs space-y-1.5 text-[var(--ink)]">
                      <div className="font-pixel text-[10px] text-[var(--pig-pink-dark)]">
                        PROF. AI — Ý CHÍNH TRẢ LỜI PHỎNG VẤN:
                      </div>
                      <ul className="space-y-1">
                        {(q.professorHint || []).map((h, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="font-pixel text-[var(--pig-pink-dark)]">&gt;</span>
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                      {q.answers.length > 0 && (
                        <div className="pt-1.5 flex flex-wrap gap-3">
                          {q.answers.map((a, idx) => (
                            <a
                              key={idx}
                              href={a.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] underline text-[var(--pig-pink-dark)] font-semibold"
                            >
                              [Đọc bài chuyên sâu] {a.label}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {filtered.length > limit && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setLimit((l) => l + 40)}
                className="pixel-btn font-pixel text-xs px-6 py-2.5 bg-[var(--butter)] text-[var(--ink)]"
              >
                TẢI THÊM 40 CÂU HỎI NỮA (+{filtered.length - limit} CÒN LẠI)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
