import { useState, useEffect, useCallback, useRef } from 'react';

export type PomodoroPhase = 'idle' | 'studying' | 'break';

export const STUDY_DURATION_SEC = 25 * 60;
export const BREAK_DURATION_SEC = 5 * 60;
const STORAGE_KEY = 'pig_pixel_sprint_pomodoros';

export interface PomodoroState {
  phase: PomodoroPhase;
  secondsLeft: number;
  isRunning: boolean;
  completedSessions: number;
  startStudy: () => void;
  startBreak: () => void;
  toggleRunning: () => void;
  reset: () => void;
  formattedTime: string;
}

export function usePomodoroTimer(onSessionComplete?: () => void): PomodoroState {
  const [phase, setPhase] = useState<PomodoroPhase>('idle');
  const [secondsLeft, setSecondsLeft] = useState<number>(STUDY_DURATION_SEC);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [completedSessions, setCompletedSessions] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? parseInt(saved, 10) || 0 : 0;
    } catch {
      return 0;
    }
  });

  const completeCbRef = useRef(onSessionComplete);
  useEffect(() => {
    completeCbRef.current = onSessionComplete;
  }, [onSessionComplete]);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          if (phase === 'studying') {
            setCompletedSessions((c) => {
              const next = c + 1;
              try {
                localStorage.setItem(STORAGE_KEY, String(next));
              } catch {
                // ignore storage quota errors
              }
              return next;
            });
            completeCbRef.current?.();
            setPhase('break');
            return BREAK_DURATION_SEC;
          }
          setPhase('idle');
          return STUDY_DURATION_SEC;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, phase]);

  const startStudy = useCallback(() => {
    setPhase('studying');
    setSecondsLeft((prev) => (phase === 'studying' && prev > 0 ? prev : STUDY_DURATION_SEC));
    setIsRunning(true);
  }, [phase]);

  const startBreak = useCallback(() => {
    setPhase('break');
    setSecondsLeft(BREAK_DURATION_SEC);
    setIsRunning(true);
  }, []);

  const toggleRunning = useCallback(() => {
    if (phase === 'idle') {
      setPhase('studying');
      setSecondsLeft(STUDY_DURATION_SEC);
      setIsRunning(true);
    } else {
      setIsRunning((r) => !r);
    }
  }, [phase]);

  const reset = useCallback(() => {
    setIsRunning(false);
    setPhase('idle');
    setSecondsLeft(STUDY_DURATION_SEC);
  }, []);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return {
    phase,
    secondsLeft,
    isRunning,
    completedSessions,
    startStudy,
    startBreak,
    toggleRunning,
    reset,
    formattedTime,
  };
}
