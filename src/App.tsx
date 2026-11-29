import React, { useState, useEffect, useMemo } from 'react';
import curriculumRaw from './data/curriculum.json';
import interviewRaw from './data/interviewBank.json';
import capstoneRaw from './data/capstoneDrills.json';
import { CurriculumData, InterviewQuestion, CapstoneDrillsData } from './types/data';
import { PixelLayout, ActiveZone } from './components/pixel/PixelLayout';
import { PigMood } from './components/pixel/PigMascot';
import { CurriculumView } from './pages/CurriculumView';
import { InterviewBankView } from './pages/InterviewBankView';
import { CapstoneLabView } from './pages/CapstoneLabView';

const curriculumData = curriculumRaw as CurriculumData;
const interviewData = interviewRaw as InterviewQuestion[];
const capstoneData = capstoneRaw as CapstoneDrillsData;

function useLocalStorageArray(key: string): [string[], (id: string) => void] {
  const [items, setItems] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const toggle = (id: string) => {
    setItems((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  return [items, toggle];
}

export function App() {
  const [activeZone, setActiveZone] = useState<ActiveZone>('curriculum');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('pig_pixel_dark') === '1';
  });

  const [completedTabs, toggleCompleteTab] = useLocalStorageArray('pig_pixel_completed_tabs');
  const [masteredQuestions, toggleMasteredQuestion] = useLocalStorageArray('pig_pixel_mastered_q');
  const [completedDrills, toggleDrill] = useLocalStorageArray('pig_pixel_completed_drills');

  const totalTabsCount = useMemo(
    () => curriculumData.lessons.reduce((sum, l) => sum + l.tabs.length, 0),
    []
  );

  const [pigMood, setPigMood] = useState<PigMood>('idle');
  const [pigStatusText, setPigStatusText] = useState<string>(
    'Heo Con & Giáo Sư AI sẵn sàng chinh phục T1/2027!'
  );

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('pig_pixel_dark', '1');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('pig_pixel_dark', '0');
    }
  }, [darkMode]);

  useEffect(() => {
    if (completedTabs.length > 0 && completedTabs.length === totalTabsCount) {
      setPigMood('graduated');
      setPigStatusText('CHÚC MỪNG! Heo Con đã tốt nghiệp 100% lộ trình AI Engineer!');
    }
  }, [completedTabs.length, totalTabsCount]);

  const handlePigReact = (mood: PigMood, message: string) => {
    setPigMood(mood);
    setPigStatusText(message);
    setTimeout(() => {
      setPigMood(
        completedTabs.length === totalTabsCount && totalTabsCount > 0 ? 'graduated' : 'idle'
      );
    }, 3500);
  };

  return (
    <PixelLayout
      activeZone={activeZone}
      onSelectZone={setActiveZone}
      darkMode={darkMode}
      onToggleDark={() => setDarkMode((d) => !d)}
      completedTabsCount={completedTabs.length}
      totalTabsCount={totalTabsCount}
      pigMood={pigMood}
      pigStatusText={pigStatusText}
    >
      {activeZone === 'curriculum' && (
        <CurriculumView
          data={curriculumData}
          completedTabs={completedTabs}
          onToggleCompleteTab={toggleCompleteTab}
          onPigReact={handlePigReact}
        />
      )}
      {activeZone === 'interview' && (
        <InterviewBankView
          questions={interviewData}
          masteredIds={masteredQuestions}
          onToggleMastered={toggleMasteredQuestion}
        />
      )}
      {activeZone === 'capstone' && (
        <CapstoneLabView
          data={capstoneData}
          completedDrills={completedDrills}
          onToggleDrill={toggleDrill}
        />
      )}
    </PixelLayout>
  );
}

export default App;
