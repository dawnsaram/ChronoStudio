import React, { useMemo, useRef } from 'react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  FolderOpen,
  FolderPlus,
  GraduationCap,
  Layers,
  MapPin,
  Moon,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useTimelineStore } from '../../store/useTimelineStore';
import { Project } from '../../types/timeline';

const FEATURE_CARDS = [
  {
    icon: Layers,
    title: '다중 트랙 역사 연표',
    description:
      '국가·지역별 트랙으로 동시대 사건을 나란히 비교하고, 인과 관계 화살표와 빈 연도 압축으로 흐름을 한눈에 파악합니다.',
    accent: 'text-sky-600 dark:text-[#38bdf8] bg-sky-50 dark:bg-sky-950/60',
  },
  {
    icon: MapPin,
    title: '지도 양방향 연동',
    description:
      'OpenStreetMap 기반 지도와 연표가 실시간으로 동기화되어 사건의 시간적·공간적 맥락을 함께 탐색할 수 있습니다.',
    accent: 'text-emerald-600 dark:text-[#34d399] bg-emerald-50 dark:bg-emerald-950/60',
  },
  {
    icon: BookOpen,
    title: '탐색 · 암기 학습 모드',
    description:
      '연도·사건명·내용 가리기와 복습 필요 별표 필터를 활용해 중요한 역사 사건을 효율적으로 암기합니다.',
    accent: 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/60',
  },
  {
    icon: GraduationCap,
    title: '자동 퀴즈 & 내보내기',
    description:
      '연표 데이터로 순서 맞추기·동시대 매칭·지도 퀴즈를 자동 출제하고, PNG·PDF·JSON으로 깔끔하게 저장합니다.',
    accent: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60',
  },
];

function formatUpdatedAt(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export const HomeScreen: React.FC = () => {
  const {
    projects,
    darkMode,
    toggleDarkMode,
    setActiveProject,
    createProject,
    importProjectJson,
    deleteProject,
    resetToDefaultTemplate,
  } = useTimelineStore();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const sortedProjects = useMemo(
    () =>
      [...projects].sort((a, b) => {
        const ta = new Date(a.updatedAt || 0).getTime();
        const tb = new Date(b.updatedAt || 0).getTime();
        return tb - ta;
      }),
    [projects]
  );

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Project;
        if (!parsed.title || !Array.isArray(parsed.tracks) || !Array.isArray(parsed.events)) {
          throw new Error('올바른 Chrono Studio 프로젝트 파일이 아닙니다.');
        }
        importProjectJson(parsed);
      } catch (err) {
        alert(err instanceof Error ? err.message : 'JSON 파일을 불러오지 못했습니다.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="min-h-screen w-full overflow-y-auto flex flex-col bg-[#F8F9FA] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Header */}
      <header className="h-14 shrink-0 sticky top-0 z-20 flex items-center justify-between px-4 md:px-8 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5 select-none">
          <img
            src={darkMode ? '/chrono_dark.svg' : '/chrono.svg'}
            alt="Chrono Studio"
            className="w-8 h-8 rounded-lg object-contain"
          />
          <span className="font-bold text-base tracking-tight text-slate-900 dark:text-white">
            Chrono Studio
          </span>
        </div>

        <button
          onClick={toggleDarkMode}
          title={darkMode ? '라이트 모드로 전환' : '다크 모드로 전환'}
          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 md:px-8 py-10 md:py-14 space-y-12">
        {/* Hero / Service Intro */}
        <section className="text-center max-w-2xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-[#38bdf8] border border-sky-200/70 dark:border-sky-800/70">
            <Sparkles className="w-3.5 h-3.5" />
            올인원 인터랙티브 역사 연표 워크스페이스
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
            시대의 흐름을 나란히 비교하고,
            <br />
            <span className="bg-gradient-to-r from-[#0284c7] to-[#059669] dark:from-[#38bdf8] dark:to-[#34d399] bg-clip-text text-transparent">
              지도와 퀴즈로 완성하는 역사 학습
            </span>
          </h1>

          <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            국가·지역별 다중 트랙으로 동시대 사건을 정리하고, 지도 연동과 암기·퀴즈 복습까지
            브라우저에서 바로 시작하세요. 작업한 내용은 현재 브라우저의 LocalStorage에 자동
            저장됩니다.
          </p>

          {/* Primary Actions */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => createProject('새 역사 연표')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-[#38bdf8] to-[#34d399] text-slate-950 hover:brightness-105 shadow-sm transition-all cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              새 프로젝트
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4 text-violet-500" />
              JSON 불러오기
            </button>

            <button
              onClick={resetToDefaultTemplate}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-emerald-500" />
              예시 연표 체험하기
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFile}
            />
          </div>
        </section>

        {/* Saved Projects List (only when projects exist in LocalStorage) */}
        {sortedProjects.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-sky-600 dark:text-[#38bdf8]" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  저장된 프로젝트
                </h2>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {sortedProjects.length}
                </span>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                클릭하여 이어서 작업하기
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedProjects.map((project) => (
                <div
                  key={project.id}
                  onClick={() => setActiveProject(project.id)}
                  className="group relative flex flex-col justify-between p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-[#38bdf8] hover:shadow-md transition-all cursor-pointer"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      {/* Track Color Dots */}
                      <div className="flex items-center gap-1.5 pt-0.5">
                        {project.tracks.slice(0, 5).map((track) => (
                          <span
                            key={track.id}
                            title={track.name}
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: track.color.accent }}
                          />
                        ))}
                        {project.tracks.length > 5 && (
                          <span className="text-[11px] text-slate-400">
                            +{project.tracks.length - 5}
                          </span>
                        )}
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`'${project.title}' 프로젝트를 삭제할까요?`)) {
                            deleteProject(project.id);
                          }
                        }}
                        title="프로젝트 삭제"
                        className="p-1.5 -m-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 opacity-70 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-[#38bdf8] transition-colors line-clamp-1">
                      {project.title}
                    </h3>

                    {project.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {project.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <span>
                        트랙 {project.tracks.length}개 · 사건 {project.events.length}개
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-slate-400 group-hover:text-sky-600 dark:group-hover:text-[#38bdf8] transition-colors">
                      {project.updatedAt && (
                        <span className="inline-flex items-center gap-1 mr-1 text-[11px]">
                          <Clock className="w-3 h-3" />
                          {formatUpdatedAt(project.updatedAt)}
                        </span>
                      )}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Service Features Overview */}
        <section className="space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 text-center">
            주요 기능 안내
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {FEATURE_CARDS.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="flex items-start gap-3.5 p-4 rounded-2xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800"
                >
                  <div className={`p-2.5 rounded-xl shrink-0 ${feature.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {feature.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-5 px-4 text-center text-xs text-slate-400 dark:text-slate-500 border-t border-slate-200/60 dark:border-slate-800/60">
        별도 회원가입 없이 브라우저 LocalStorage에 자동 저장되며, JSON 파일로 언제든 백업하고
        불러올 수 있습니다.
      </footer>
    </div>
  );
};
