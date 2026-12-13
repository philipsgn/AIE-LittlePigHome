import React, { useState, useMemo } from 'react';
import { SprintData } from '../types/data';
import { PigWaypointId } from '../components/pixel/NoelIsometricRoom';
import { PomodoroState } from '../utils/pomodoro';

interface StandupEntry {
  done: string;
  blocked: string;
  next: string;
}

interface ProjectSprintViewProps {
  data: SprintData;
  checkedIds: string[];
  onToggleCheck: (id: string) => void;
  activeWaypoint: PigWaypointId;
  onSelectWaypoint: (wp: PigWaypointId) => void;
  onEnterScenery: () => void;
  pomodoro: PomodoroState;
}

const EVIDENCE_KEY = 'pig_pixel_sprint_evidence';
const STANDUP_KEY = 'pig_pixel_daily_standup';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const ProjectSprintView: React.FC<ProjectSprintViewProps> = ({
  data,
  checkedIds,
  onToggleCheck,
  activeWaypoint,
  onSelectWaypoint,
  onEnterScenery,
  pomodoro,
}) => {
  const todayIso = useMemo(() => getTodayIso(), []);
  const [standupDate, setStandupDate] = useState<string>(todayIso);
  const [openCutLines, setOpenCutLines] = useState<Record<string, boolean>>({});
  const [openEvidence, setOpenEvidence] = useState<Record<string, boolean>>({});
  const [showCvBullets, setShowCvBullets] = useState<boolean>(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const [evidenceMap, setEvidenceMap] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem(EVIDENCE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [standupMap, setStandupMap] = useState<Record<string, StandupEntry>>(() => {
    try {
      const saved = localStorage.getItem(STANDUP_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const updateEvidence = (moduleId: string, val: string) => {
    setEvidenceMap((prev) => {
      const next = { ...prev, [moduleId]: val };
      try {
        localStorage.setItem(EVIDENCE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const updateStandupField = (field: keyof StandupEntry, val: string) => {
    setStandupMap((prev) => {
      const cur = prev[standupDate] || { done: '', blocked: '', next: '' };
      const next = { ...prev, [standupDate]: { ...cur, [field]: val } };
      try {
        localStorage.setItem(STANDUP_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  // Compute Core Sprint % (excluding optional projects) vs Optional Bonus %
  const { coreTotal, coreDone, bonusTotal, bonusDone } = useMemo(() => {
    let cTot = 0;
    let cDon = 0;
    let bTot = 0;
    let bDon = 0;
    data.projects.forEach((proj) => {
      proj.modules.forEach((mod) => {
        mod.tasks.forEach((t) => {
          const isChecked = checkedIds.includes(t.id);
          if (proj.optional) {
            bTot += 1;
            if (isChecked) bDon += 1;
          } else {
            cTot += 1;
            if (isChecked) cDon += 1;
          }
        });
      });
    });
    return { coreTotal: cTot, coreDone: cDon, bonusTotal: bTot, bonusDone: bDon };
  }, [data.projects, checkedIds]);

  const corePct = coreTotal > 0 ? Math.round((coreDone / coreTotal) * 100) : 0;

  // Countdown days to deadline 2026-12-31
  const daysLeft = useMemo(() => {
    const end = new Date(`${data.deadline}T23:59:59`);
    const now = new Date();
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  }, [data.deadline]);

  const currentStandup: StandupEntry = standupMap[standupDate] || {
    done: '',
    blocked: '',
    next: '',
  };

  const savedDates = useMemo(() => {
    const keys = Object.keys(standupMap).filter((k) => {
      const e = standupMap[k];
      return e && (e.done.trim() || e.blocked.trim() || e.next.trim());
    });
    if (!keys.includes(todayIso)) keys.push(todayIso);
    return keys.sort().reverse();
  }, [standupMap, todayIso]);

  const waypointButtons: { id: PigWaypointId; label: string }[] = [
    { id: 'desk', label: '💻 BÀN HỌC' },
    { id: 'bed', label: '🛏️ GIƯỜNG NGỦ' },
    { id: 'tree', label: '🎄 CÂY THÔNG' },
    { id: 'window', label: '🌧️ CỬA SỔ' },
  ];

  const handleCopyBullet = (idx: number, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    window.setTimeout(() => setCopiedIdx(null), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Open Breathing Window Over the Living Noel Room + Hero Controls */}
      <section className="space-y-3">
        {/* Transparent Window Frame spacer so users admire the Noel Isometric Room right away */}
        <div
          onClick={onEnterScenery}
          className="h-40 sm:h-56 border border-[var(--glass-border)] bg-transparent flex flex-col justify-between p-3 cursor-pointer group transition-colors hover:border-[var(--pig-pink)]"
          title="Bấm để vào chế độ Ngắm Phòng Noel toàn màn hình"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="glass-panel px-2.5 py-1 font-pixel text-[9px] text-[var(--pig-pink-dark)]">
              NOEL STUDIO 3D • {daysLeft} NGÀY ĐẾN 31/12/2026
            </span>
            <span className="glass-panel px-2.5 py-1 font-pixel text-[9px] text-[var(--ink)] group-hover:border-[var(--pig-pink)]">
              👁️ NGẮM PHÒNG
            </span>
          </div>
          <div className="flex justify-end">
            <span className="glass-panel px-2 py-0.5 text-[10px] text-[var(--ink-muted)]">
              Tick checklist để Heo Con nhảy ăn mừng bên cây thông!
            </span>
          </div>
        </div>

        {/* Hero HUD Strip */}
        <div className="glass-panel p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-pixel text-xs text-[var(--ink)]">
                  SPRINT 18 NGÀY: {corePct}% ({coreDone}/{coreTotal})
                </span>
                <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-[var(--butter)] text-[var(--ink)] border border-[var(--glass-border)]">
                  +BONUS {bonusDone}/{bonusTotal}
                </span>
              </div>
              <div className="w-52 sm:w-64 h-1.5 bg-[var(--surface-alt)] mt-1.5">
                <div
                  className="h-full bg-[var(--pig-pink)] transition-all duration-300"
                  style={{ width: `${corePct}%` }}
                />
              </div>
            </div>

            {/* Pomodoro 25m Quick Strip */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 border border-[var(--glass-border)] bg-[var(--surface-alt)]">
              <span className="font-mono-code text-xs font-bold text-[var(--ink)]">
                {pomodoro.formattedTime}
              </span>
              <button
                type="button"
                onClick={() => {
                  pomodoro.startStudy();
                  onSelectWaypoint('desk');
                }}
                className="font-pixel text-[9px] px-1.5 py-0.5 bg-[var(--mint)] text-[var(--ink)] cursor-pointer"
              >
                {pomodoro.phase === 'studying' && pomodoro.isRunning ? 'ĐANG HỌC' : 'HỌC 25P'}
              </button>
              <button
                type="button"
                onClick={() => {
                  pomodoro.startBreak();
                  onSelectWaypoint('bed');
                }}
                className="font-pixel text-[9px] px-1.5 py-0.5 bg-[var(--butter)] text-[var(--ink)] cursor-pointer"
              >
                NGỦ 5P
              </button>
              {pomodoro.isRunning && (
                <button
                  type="button"
                  onClick={pomodoro.toggleRunning}
                  className="font-pixel text-[9px] px-1.5 py-0.5 border border-[var(--glass-border)] text-[var(--ink)] cursor-pointer"
                >
                  PAUSE
                </button>
              )}
              <span className="text-[10px] text-[var(--ink-muted)] font-mono-code ml-1">
                #{pomodoro.completedSessions}
              </span>
            </div>
          </div>

          {/* 4 Quick Piggy Movement Waypoints */}
          <div className="flex flex-wrap items-center gap-1.5">
            {waypointButtons.map((wp) => {
              const active = activeWaypoint === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => onSelectWaypoint(wp.id)}
                  className={`pixel-btn font-pixel text-[9px] px-2.5 py-1.5 ${
                    active
                      ? 'bg-[var(--pig-pink)] text-[#33202A] border-[var(--pig-pink)]'
                      : 'bg-[var(--surface)] text-[var(--ink)]'
                  }`}
                >
                  {wp.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Daily Schedule Strip (13/12 -> 04/01) */}
      <section className="glass-panel p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-pixel text-[10px] text-[var(--pig-pink-dark)]">
            LỊCH SPRINT NGÀY THEO NGÀY (13/12 → 02/01/2027)
          </span>
          <span className="text-[11px] text-[var(--ink-muted)]">{data.dailyRule}</span>
        </div>
        <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-1">
          {data.schedule.map((day) => {
            const isToday = day.date === todayIso;
            return (
              <div
                key={day.date}
                className={`min-w-[165px] max-w-[185px] shrink-0 p-2.5 border text-xs transition-colors ${
                  isToday
                    ? 'border-[var(--pig-pink)] bg-[var(--pig-pink)]/18'
                    : day.isMilestone
                    ? 'border-[var(--border-strong)] bg-[var(--butter)]'
                    : 'border-[var(--glass-border)] bg-[var(--surface-alt)]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="font-pixel text-[9px] text-[var(--ink)]">{day.label}</span>
                  {isToday && (
                    <span className="font-pixel text-[8px] px-1 py-0.5 bg-[var(--pig-pink)] text-[#33202A]">
                      HÔM NAY
                    </span>
                  )}
                  {!isToday && day.isMilestone && (
                    <span className="font-pixel text-[8px] px-1 py-0.5 bg-[var(--danger)] text-white">
                      MỐC
                    </span>
                  )}
                </div>
                <p className="text-[11px] leading-snug text-[var(--ink)]">{day.focus}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5 Sprint Project Checklist Groups */}
      <section className="space-y-5">
        {data.projects.map((project) => {
          const pTasks = project.modules.flatMap((m) => m.tasks);
          const pDone = pTasks.filter((t) => checkedIds.includes(t.id)).length;
          return (
            <div key={project.id} className="glass-panel p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--glass-border)] pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-pixel text-[9px] px-2 py-0.5 bg-[var(--pig-pink)] text-[#33202A]">
                      {project.orderLabel}
                    </span>
                    <span className="font-mono-code text-[11px] text-[var(--ink-muted)]">
                      {project.duration}
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-[var(--ink)]">
                    {project.title}
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                    {project.subtitle}
                  </p>
                </div>
                <div className="font-pixel text-[11px] px-3 py-1.5 border border-[var(--glass-border)] bg-[var(--surface-alt)] text-[var(--ink)] shrink-0">
                  {pDone} / {pTasks.length}
                </div>
              </div>

              {/* Modules inside Project */}
              <div className="space-y-4">
                {project.modules.map((mod) => {
                  const mDone = mod.tasks.filter((t) => checkedIds.includes(t.id)).length;
                  const cutOpen = !!openCutLines[mod.id];
                  const evOpen = !!openEvidence[mod.id];
                  const savedEv = evidenceMap[mod.id] || '';

                  return (
                    <div
                      key={mod.id}
                      className="border border-[var(--glass-border)] bg-[var(--surface-alt)]/40 p-3.5 sm:p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-pixel text-[9px] text-[var(--pig-pink-dark)]">
                              {mod.badge}
                            </span>
                            <span className="text-[11px] font-mono-code text-[var(--ink-muted)]">
                              ({mod.days}) · {mDone}/{mod.tasks.length}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-[var(--ink)] mt-0.5">
                            {mod.title}
                          </h3>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {mod.cutLine && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpenCutLines((p) => ({ ...p, [mod.id]: !p[mod.id] }))
                              }
                              className={`pixel-btn font-pixel text-[9px] px-2 py-1 ${
                                cutOpen
                                  ? 'bg-[var(--danger)] text-white border-[var(--danger)]'
                                  : 'bg-[var(--butter)] text-[var(--ink)]'
                              }`}
                            >
                              ✂ CUT LINE
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setOpenEvidence((p) => ({ ...p, [mod.id]: !p[mod.id] }))
                            }
                            className={`pixel-btn font-pixel text-[9px] px-2 py-1 ${
                              savedEv.trim()
                                ? 'bg-[var(--mint)] text-[var(--ink)]'
                                : 'bg-[var(--surface)] text-[var(--ink)]'
                            }`}
                          >
                            {savedEv.trim() ? '📝 BẰNG CHỨNG ✓' : '📝 BẰNG CHỨNG'}
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                        {mod.summary}
                      </p>

                      {mod.cutLine && cutOpen && (
                        <div className="border-l-2 border-[var(--danger)] bg-[var(--butter)] px-3 py-2 text-xs text-[var(--ink)]">
                          <strong className="font-pixel text-[9px] text-[var(--danger)] block mb-0.5">
                            PHƯƠNG ÁN CẮT SCOPE NẾU TRỄ:
                          </strong>
                          {mod.cutLine}
                        </div>
                      )}

                      {/* Tasks Checklist */}
                      <div className="space-y-1.5">
                        {mod.tasks.map((task) => {
                          const done = checkedIds.includes(task.id);
                          return (
                            <label
                              key={task.id}
                              className={`flex items-start gap-2.5 p-2 border cursor-pointer transition-colors text-xs sm:text-[13px] ${
                                done
                                  ? 'border-[var(--border-strong)] bg-[var(--mint)]/45 text-[var(--ink)]'
                                  : 'border-[var(--glass-border)] bg-[var(--surface)]/55 text-[var(--ink)] hover:border-[var(--pig-pink)]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={done}
                                onChange={() => onToggleCheck(task.id)}
                                className="mt-0.5 accent-[#F48FB1] w-4 h-4 shrink-0 cursor-pointer"
                              />
                              <span className={`flex-1 leading-snug ${done ? 'line-through opacity-80' : ''}`}>
                                {task.text}
                              </span>
                              {task.isDod && (
                                <span className="font-pixel text-[8px] px-1.5 py-0.5 bg-[var(--sky)] text-[var(--ink)] border border-[var(--glass-border)] shrink-0">
                                  DoD
                                </span>
                              )}
                            </label>
                          );
                        })}
                      </div>

                      {evOpen && (
                        <div className="pt-1 space-y-1">
                          <label className="font-pixel text-[9px] text-[var(--pig-pink-dark)] block">
                            GHI CHÚ BẰNG CHỨNG (N, PHẦN CỨNG, LINK REPO / DEMO, LỆNH TÁI LẬP):
                          </label>
                          <textarea
                            rows={2}
                            value={savedEv}
                            onChange={(e) => updateEvidence(mod.id, e.target.value)}
                            placeholder={mod.evidencePrompt}
                            className="w-full p-2.5 text-xs bg-[var(--bg)] text-[var(--ink)] border border-[var(--border-strong)] focus:border-[var(--pig-pink)] outline-none"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {/* Collapsible CV Bullets Templates */}
      <section className="glass-panel p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="font-pixel text-[10px] text-[var(--pig-pink-dark)]">
              MẪU BULLET CV CHUẨN (ĐIỀN SỐ THẬT SAU KHI ĐO)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowCvBullets((v) => !v)}
            className="pixel-btn font-pixel text-[9px] px-3 py-1.5 bg-[var(--surface)] text-[var(--ink)]"
          >
            {showCvBullets ? 'THU GỌN ▲' : 'MỞ XEM 5 MẪU ▼'}
          </button>
        </div>
        {showCvBullets && (
          <div className="space-y-2 pt-2 border-t border-[var(--glass-border)]">
            {data.cvBullets.map((b, idx) => (
              <div
                key={b.project}
                className="p-3 border border-[var(--glass-border)] bg-[var(--surface-alt)]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="text-xs text-[var(--ink)] leading-relaxed">
                  <strong className="font-pixel text-[9px] text-[var(--pig-pink-dark)] mr-2">
                    [{b.project}]
                  </strong>
                  {b.template}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyBullet(idx, b.template)}
                  className="pixel-btn font-pixel text-[9px] px-2.5 py-1 bg-[var(--butter)] text-[var(--ink)] shrink-0"
                >
                  {copiedIdx === idx ? 'COPIED ✓' : 'COPY'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* End-of-Day 3-Line Standup Journal */}
      <section className="glass-panel p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-pixel text-[10px] text-[var(--pig-pink-dark)]">
              NHẬT KÝ 3 DÒNG CUỐI NGÀY (DAILY STANDUP)
            </span>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Lưu tự động theo ngày để tự kiểm soát nhịp Sprint 18 ngày.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {savedDates.slice(0, 4).map((dt) => (
              <button
                key={dt}
                type="button"
                onClick={() => setStandupDate(dt)}
                className={`pixel-btn font-mono-code text-[10px] px-2 py-1 ${
                  standupDate === dt
                    ? 'bg-[var(--pig-pink)] text-[#33202A]'
                    : 'bg-[var(--surface)] text-[var(--ink-muted)]'
                }`}
              >
                {dt.slice(5)}
              </button>
            ))}
            <input
              type="date"
              value={standupDate}
              onChange={(e) => e.target.value && setStandupDate(e.target.value)}
              className="px-2 py-1 text-xs bg-[var(--bg)] text-[var(--ink)] border border-[var(--border-strong)] outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="font-pixel text-[9px] text-[var(--pig-pink-dark)] block mb-1">
              1. ĐÃ XONG HÔM NAY
            </label>
            <textarea
              rows={3}
              value={currentStandup.done}
              onChange={(e) => updateStandupField('done', e.target.value)}
              placeholder="Ví dụ: Xong Bronze/Silver StatsBomb + Pandera test..."
              className="w-full p-2.5 text-xs bg-[var(--bg)] text-[var(--ink)] border border-[var(--border-strong)] focus:border-[var(--pig-pink)] outline-none"
            />
          </div>
          <div>
            <label className="font-pixel text-[9px] text-[var(--danger)] block mb-1">
              2. ĐANG BỊ KẸT (CẦN CUT LINE?)
            </label>
            <textarea
              rows={3}
              value={currentStandup.blocked}
              onChange={(e) => updateStandupField('blocked', e.target.value)}
              placeholder="Ví dụ: Airflow docker nặng RAM -> cân nhắc Cut line Makefile..."
              className="w-full p-2.5 text-xs bg-[var(--bg)] text-[var(--ink)] border border-[var(--border-strong)] focus:border-[var(--pig-pink)] outline-none"
            />
          </div>
          <div>
            <label className="font-pixel text-[9px] text-[var(--ink)] block mb-1">
              3. NGÀY MAI LÀM GÌ ĐẦU TIÊN
            </label>
            <textarea
              rows={3}
              value={currentStandup.next}
              onChange={(e) => updateStandupField('next', e.target.value)}
              placeholder="Ví dụ: Chạy Gold DuckDB & baseline Logistic Regression..."
              className="w-full p-2.5 text-xs bg-[var(--bg)] text-[var(--ink)] border border-[var(--border-strong)] focus:border-[var(--pig-pink)] outline-none"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
