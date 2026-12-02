import React, { useEffect, useRef } from 'react';
import { useActiveProject, useTimelineStore } from './store/useTimelineStore';
import { HomeScreen } from './components/home/HomeScreen';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { TimelineCanvas } from './components/timeline/TimelineCanvas';
import { MapPanel } from './components/map/MapPanel';
import { EventDrawer } from './components/editor/EventDrawer';
import { QuizWorkspace } from './components/quiz/QuizWorkspace';

export function App() {
  const { mode, darkMode, showHome } = useTimelineStore();
  const activeProject = useActiveProject();
  const timelineExportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  if (showHome || !activeProject) {
    return <HomeScreen />;
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#F8F9FA] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Header timelineExportRef={timelineExportRef} />

      <main className="flex-1 flex min-h-0 overflow-hidden relative">
        {mode === 'quiz' ? (
          <QuizWorkspace />
        ) : (
          <>
            <Sidebar />
            <TimelineCanvas exportRef={timelineExportRef} />
            <MapPanel />
          </>
        )}
      </main>

      <EventDrawer />
    </div>
  );
}

export default App;
