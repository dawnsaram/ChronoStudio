import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  Download,
  FileImage,
  FileJson,
  FileText,
  FolderPlus,
  GraduationCap,
  Map as MapIcon,
  Menu,
  Moon,
  Pencil,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useActiveProject, useTimelineStore } from '../../store/useTimelineStore';
import { Project, WorkspaceMode } from '../../types/timeline';
import {
  exportProjectAsJson,
  exportTimelineAsPdf,
  exportTimelineAsPng,
} from '../../utils/exportTimeline';

interface HeaderProps {
  timelineExportRef: React.RefObject<HTMLDivElement>;
}

const MODE_TABS: { id: WorkspaceMode; label: string; icon: React.ReactNode }[] = [
  { id: 'edit', label: '편집 모드', icon: <Pencil className="w-3.5 h-3.5" /> },
  { id: 'study', label: '탐색·학습 모드', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'quiz', label: '퀴즈 모드', icon: <GraduationCap className="w-3.5 h-3.5" /> },
];

export const Header: React.FC<HeaderProps> = ({ timelineExportRef }) => {
  const activeProject = useActiveProject();
  const {
    projects,
    mode,
    darkMode,
    mapOpen,
    selectedTags,
    searchQuery,
    studyOptions,
    setMode,
    toggleDarkMode,
    toggleSidebar,
    toggleMapOpen,
    goHome,
    setActiveProject,
    updateProjectTitle,
    createProject,
    resetToDefaultTemplate,
    importProjectJson,
    deleteProject,
  } = useTimelineStore();

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(activeProject.title);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const commitTitle = () => {
    setEditingTitle(false);
    if (titleDraft.trim() && titleDraft !== activeProject.title) {
      updateProjectTitle(titleDraft.trim());
    }
  };

  const handleExportPng = async () => {
    setExportMenuOpen(false);
    setExporting(true);
    try {
      await exportTimelineAsPng(activeProject, {
        selectedTags,
        searchQuery,
        reviewOnly: mode === 'study' && studyOptions.reviewOnly,
        darkMode,
      });
    } catch (err) {
      console.error('PNG 내보내기 실패:', err);
      alert('PNG 내보내기 중 오류가 발생했습니다.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportPdf = async () => {
    setExportMenuOpen(false);
    setExporting(true);
    try {
      await exportTimelineAsPdf(activeProject, {
        selectedTags,
        searchQuery,
        reviewOnly: mode === 'study' && studyOptions.reviewOnly,
        darkMode,
      });
    } catch (err) {
      console.error('PDF 내보내기 실패:', err);
      alert('PDF 내보내기 중 오류가 발생했습니다.');
    } finally {
      setExporting(false);
    }
  };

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
        setProjectMenuOpen(false);
      } catch (err) {
        alert(err instanceof Error ? err.message : 'JSON 파일을 불러오지 못했습니다.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <header className="h-14 shrink-0 sticky top-0 z-30 flex items-center justify-between gap-2 px-3 md:px-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
      {/* Left: Logo + Project Switcher & Inline Title */}
      <div className="flex items-center gap-2 min-w-0">
        {mode !== 'quiz' && (
          <button
            onClick={toggleSidebar}
            title="사이드바 토글"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={goHome}
          title="시작 화면으로 이동"
          className="flex items-center gap-2 select-none shrink-0 rounded-lg px-1.5 py-1 -mx-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <img
            src={darkMode ? '/chrono_dark.svg' : '/chrono.svg'}
            alt="Chrono Studio"
            className="w-8 h-8 rounded-lg object-contain shrink-0"
          />
          <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-white hidden sm:inline">
            Chrono Studio
          </span>
        </button>

        <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>

        {/* Inline Editable Project Title */}
        <div className="relative flex items-center min-w-0">
          {editingTitle ? (
            <div className="flex items-center gap-1">
              <input
                autoFocus
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitTitle();
                  if (e.key === 'Escape') {
                    setTitleDraft(activeProject.title);
                    setEditingTitle(false);
                  }
                }}
                className="px-2 py-1 text-sm font-semibold rounded-md border border-[#38bdf8] bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none w-44 md:w-64"
              />
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={commitTitle}
                className="p-1 text-sky-600 dark:text-[#38bdf8] hover:bg-sky-50 dark:hover:bg-slate-800 rounded"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setTitleDraft(activeProject.title);
                setEditingTitle(true);
              }}
              title="클릭하여 프로젝트 제목 수정"
              className="text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 px-2 py-1 rounded-md truncate max-w-[140px] sm:max-w-[220px] md:max-w-[280px] transition-colors text-left"
            >
              {activeProject.title}
            </button>
          )}

          {/* Project List / Template Switcher */}
          <div className="relative">
            <button
              onClick={() => {
                setProjectMenuOpen((v) => !v);
                setExportMenuOpen(false);
              }}
              title="프로젝트 목록 및 템플릿 전환"
              className="p-1.5 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronDown className="w-4 h-4" />
            </button>

            {projectMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setProjectMenuOpen(false)}
                />
                <div className="absolute left-0 mt-2 w-72 rounded-xl bg-white dark:bg-slate-900 shadow-xl border border-slate-200 dark:border-slate-700 py-2 z-50">
                  <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    내 연표 프로젝트 ({projects.length})
                  </div>
                  <div className="max-h-52 overflow-y-auto px-1.5 space-y-0.5">
                    {projects.map((p) => (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between gap-1 px-2.5 py-2 rounded-lg text-sm cursor-pointer transition-colors ${
                          p.id === activeProject.id
                            ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-[#38bdf8] font-semibold'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        onClick={() => {
                          setActiveProject(p.id);
                          setProjectMenuOpen(false);
                        }}
                      >
                        <div className="truncate flex-1">
                          <div className="truncate">{p.title}</div>
                          <div className="text-[11px] font-normal text-slate-400">
                            트랙 {p.tracks.length}개 · 사건 {p.events.length}개
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm(`'${p.title}' 프로젝트를 삭제할까요?`)) {
                              deleteProject(p.id);
                            }
                          }}
                          className="p-1 text-slate-400 hover:text-red-500 rounded"
                          title="프로젝트 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="my-1.5 border-t border-slate-100 dark:border-slate-800" />
                  <div className="px-1.5 space-y-0.5">
                    <button
                      onClick={() => {
                        createProject('새 역사 연표');
                        setProjectMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                    >
                      <FolderPlus className="w-4 h-4 text-blue-500" />
                      새 빈 프로젝트 만들기
                    </button>
                    <button
                      onClick={() => {
                        resetToDefaultTemplate();
                        setProjectMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                    >
                      <RotateCcw className="w-4 h-4 text-emerald-500" />
                      기본 동아시아사 템플릿 복원
                    </button>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full flex items-center gap-2 px-2.5 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                    >
                      <Upload className="w-4 h-4 text-violet-500" />
                      JSON 파일 불러오기
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>
      </div>

      {/* Center: Mode Tabs */}
      <nav
        aria-label="워크스페이스 모드 전환"
        className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 shrink-0"
      >
        {MODE_TABS.map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setMode(tab.id)}
              className={`flex items-center gap-1.5 px-2.5 md:px-3.5 py-1.5 rounded-lg text-xs md:text-sm font-medium transition-all ${
                active
                  ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-[#38bdf8] shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.icon}
              <span className="hidden md:inline">{tab.label}</span>
              <span className="md:hidden">
                {tab.id === 'edit' ? '편집' : tab.id === 'study' ? '학습' : '퀴즈'}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Right: Map Toggle, Dark Mode, Export */}
      <div className="flex items-center gap-1.5 shrink-0">
        {mode !== 'quiz' && (
          <button
            onClick={toggleMapOpen}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs md:text-sm font-medium border transition-colors ${
              mapOpen
                ? 'bg-sky-50 dark:bg-sky-950/60 border-[#38bdf8]/60 text-sky-700 dark:text-[#38bdf8]'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
            title="지도 패널 토글"
          >
            <MapIcon className="w-4 h-4" />
            <span className="hidden lg:inline">지도</span>
          </button>
        )}

        <button
          onClick={toggleDarkMode}
          title={darkMode ? '라이트 모드로 전환' : '다크 모드로 전환'}
          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Export Dropdown */}
        <div className="relative">
          <button
            disabled={exporting}
            onClick={() => {
              setExportMenuOpen((v) => !v);
              setProjectMenuOpen(false);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs md:text-sm font-semibold bg-gradient-to-r from-[#38bdf8] to-[#34d399] text-slate-950 hover:brightness-105 shadow-sm transition-all disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{exporting ? '생성 중...' : '내보내기'}</span>
          </button>

          {exportMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setExportMenuOpen(false)} />
              <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white dark:bg-slate-900 shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 px-1.5 z-50">
                <button
                  onClick={handleExportPng}
                  disabled={mode === 'quiz'}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg disabled:opacity-40"
                >
                  <FileImage className="w-4 h-4 text-blue-500" />
                  PNG 이미지로 저장
                </button>
                <button
                  onClick={handleExportPdf}
                  disabled={mode === 'quiz'}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg disabled:opacity-40"
                >
                  <FileText className="w-4 h-4 text-rose-500" />
                  PDF 문서로 저장
                </button>
                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                <button
                  onClick={() => {
                    exportProjectAsJson(activeProject);
                    setExportMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  <FileJson className="w-4 h-4 text-emerald-500" />
                  JSON 백업 내보내기
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
