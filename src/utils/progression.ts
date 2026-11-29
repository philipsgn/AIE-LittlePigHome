import { CurriculumData } from '../types/data';

export type ProgressionEvent = 'lesson' | 'module' | 'course' | 'all_done';

export interface ProgressionTarget {
  phaseId: string;
  lessonId: string;
  tabIndex: number;
  event: ProgressionEvent;
  message: string;
}

export function findNextTargetAfterCompletion(
  data: CurriculumData,
  currentPhaseId: string,
  currentLessonId: string,
  currentTabIndex: number,
  nextCompletedIds: string[]
): ProgressionTarget | null {
  const completedSet = new Set(nextCompletedIds);

  const currentLesson = data.lessons.find((l) => l.id === currentLessonId);
  if (!currentLesson) return null;

  // 1. Check remaining uncompleted lessons in the current Module (forward first, then wrap around)
  const totalTabs = currentLesson.tabs.length;
  for (let offset = 1; offset < totalTabs; offset++) {
    const idx = (currentTabIndex + offset) % totalTabs;
    if (!completedSet.has(currentLesson.tabs[idx].id)) {
      return {
        phaseId: currentPhaseId,
        lessonId: currentLessonId,
        tabIndex: idx,
        event: 'lesson',
        message: `Chuyển tiếp sang ${currentLesson.tabs[idx].label}`,
      };
    }
  }

  // 2. Current Module is 100% completed! Check remaining uncompleted Modules in the current Course
  const modulesInCourse = data.lessons.filter((l) => l.phaseId === currentPhaseId);
  const currentModIdx = modulesInCourse.findIndex((l) => l.id === currentLessonId);

  for (let offset = 1; offset < modulesInCourse.length; offset++) {
    const modIdx = (currentModIdx + offset) % modulesInCourse.length;
    const candidateMod = modulesInCourse[modIdx];
    const firstUncompletedTabIdx = candidateMod.tabs.findIndex((t) => !completedSet.has(t.id));
    if (firstUncompletedTabIdx !== -1) {
      return {
        phaseId: currentPhaseId,
        lessonId: candidateMod.id,
        tabIndex: firstUncompletedTabIdx,
        event: 'module',
        message: `Hoàn thành ${currentLesson.modulesCovered}! Chuyển tiếp sang ${candidateMod.modulesCovered}: ${candidateMod.title}`,
      };
    }
  }

  // 3. ALL Modules in the current Course are 100% completed! Move to the next uncompleted Course
  const currentPhaseIdx = data.phases.findIndex((p) => p.id === currentPhaseId);
  for (let offset = 1; offset < data.phases.length; offset++) {
    const pIdx = (currentPhaseIdx + offset) % data.phases.length;
    const nextPhase = data.phases[pIdx];
    const modsInNextCourse = data.lessons.filter((l) => l.phaseId === nextPhase.id);
    for (const mod of modsInNextCourse) {
      const firstUncompletedTabIdx = mod.tabs.findIndex((t) => !completedSet.has(t.id));
      if (firstUncompletedTabIdx !== -1) {
        return {
          phaseId: nextPhase.id,
          lessonId: mod.id,
          tabIndex: firstUncompletedTabIdx,
          event: 'course',
          message: `XUẤT SẮC! Hoàn thành toàn bộ ${data.phases[currentPhaseIdx].badge}! Chuyển sang ${nextPhase.badge}: ${nextPhase.name}`,
        };
      }
    }
  }

  // 4. All Courses, Modules, and Lessons are 100% complete!
  return {
    phaseId: currentPhaseId,
    lessonId: currentLessonId,
    tabIndex: currentTabIndex,
    event: 'all_done',
    message: 'CHÚC MỪNG TỐT NGHIỆP! Bạn đã hoàn thành 100% toàn bộ 5 Courses (74 Lessons)!',
  };
}

export function findAdjacentLesson(
  data: CurriculumData,
  currentLessonId: string,
  currentTabIndex: number,
  direction: 'prev' | 'next'
): { phaseId: string; lessonId: string; tabIndex: number } | null {
  // Flatten all (phaseId, lessonId, tabIndex) in exact curriculum order
  const flat: { phaseId: string; lessonId: string; tabIndex: number }[] = [];
  for (const phase of data.phases) {
    const mods = data.lessons.filter((l) => l.phaseId === phase.id);
    for (const mod of mods) {
      for (let i = 0; i < mod.tabs.length; i++) {
        flat.push({ phaseId: phase.id, lessonId: mod.id, tabIndex: i });
      }
    }
  }

  const curIdx = flat.findIndex(
    (item) => item.lessonId === currentLessonId && item.tabIndex === currentTabIndex
  );
  if (curIdx === -1) return null;

  const targetIdx = direction === 'next' ? curIdx + 1 : curIdx - 1;
  if (targetIdx < 0 || targetIdx >= flat.length) return null;
  return flat[targetIdx];
}
