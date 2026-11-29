import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronsDownUp,
  ChevronsUpDown,
  Columns3,
  Eye,
  EyeOff,
  GitBranch,
  GripVertical,
  Palette,
  Pencil,
  Plus,
  Rows3,
  Search,
  SlidersHorizontal,
  Trash2,
  Waves,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useActiveProject, useTimelineStore } from '../../store/useTimelineStore';
import { createTrackColorFromHex, TRACK_COLOR_PRESETS } from '../../data/sampleProjects';
import { CountryTrack, getEventTrackIds } from '../../types/timeline';

interface ColorPickerRowProps {
  selectedPresetIdx: number | null;
  customHex: string;
  onSelectPreset: (idx: number) => void;
  onSelectCustomHex: (hex: string) => void;
}

const ColorPickerRow: React.FC<ColorPickerRowProps> = ({
  selectedPresetIdx,
  customHex,
  onSelectPreset,
  onSelectCustomHex,
}) => {
  const displayHex =
    selectedPresetIdx !== null ? TRACK_COLOR_PRESETS[selectedPresetIdx].color.accent : customHex;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
        <span>트랙 색상</span>
        <span className="tabular-nums font-mono text-[10px] uppercase">{displayHex}</span>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        {TRACK_COLOR_PRESETS.map((preset, idx) => (
          <button
            type="button"
            key={preset.label}
            onClick={() => onSelectPreset(idx)}
            title={preset.label}
            className={`w-6 h-6 rounded-full transition-transform ${
              selectedPresetIdx === idx
                ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110'
                : ''
            }`}
            style={{ backgroundColor: preset.color.accent }}
          />
        ))}

        {/* Custom Color Palette Picker */}
        <label
          title="기타 색상 직접 선택"
          className={`relative w-6 h-6 rounded-full cursor-pointer flex items-center justify-center border border-slate-300 dark:border-slate-600 transition-transform overflow-hidden ${
            selectedPresetIdx === null
              ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110'
              : 'hover:scale-105'
          }`}
          style={{
            background:
              selectedPresetIdx === null
                ? customHex
                : 'conic-gradient(#ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ec4899, #ef4444)',
          }}
        >
          <Palette className="w-3 h-3 text-white drop-shadow pointer-events-none" />
          <input
            type="color"
            value={customHex}
            onChange={(e) => onSelectCustomHex(e.target.value)}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          />
        </label>
      </div>
    </div>
  );
};

export const Sidebar: React.FC = () => {
  const project = useActiveProject();
  const {
    mode,
    sidebarOpen,
    setSidebarOpen,
    viewOrientation,
    setViewOrientation,
    zoomLevel,
    setZoomLevel,
    showRelations,
    toggleShowRelations,
    compressEmptyGaps,
    toggleCompressEmptyGaps,
    allSummariesExpanded,
    toggleAllSummaries,
    selectedTags,
    toggleTagFilter,
    clearFilters,
    searchQuery,
    setSearchQuery,
    addTrack,
    updateTrack,
    deleteTrack,
    toggleTrackVisibility,
    moveTrackOrder,
    reorderTracks,
    openNewEventDrawer,
  } = useTimelineStore();

  // Drag-and-drop track reordering state
  const [draggedTrackId, setDraggedTrackId] = useState<string | null>(null);
  const [dragOverTrackId, setDragOverTrackId] = useState<string | null>(null);

  // Add track state
  const [newTrackName, setNewTrackName] = useState('');
  const [selectedPresetIdx, setSelectedPresetIdx] = useState<number | null>(0);
  const [customHex, setCustomHex] = useState('#4F46E5');
  const [addingTrack, setAddingTrack] = useState(false);

  // Edit existing track state
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [editTrackName, setEditTrackName] = useState('');
  const [editPresetIdx, setEditPresetIdx] = useState<number | null>(null);
  const [editCustomHex, setEditCustomHex] = useState('#2563EB');

  const sortedTracks = useMemo(
    () => [...project.tracks].sort((a, b) => a.order - b.order),
    [project.tracks]
  );

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    project.events.forEach((ev) => ev.tags.forEach((t) => tagSet.add(t)));
    return Array.from(tagSet).sort();
  }, [project.events]);

  if (!sidebarOpen || mode === 'quiz') return null;

  const handleAddTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrackName.trim()) return;
    const chosenColor =
      selectedPresetIdx !== null
        ? TRACK_COLOR_PRESETS[selectedPresetIdx].color
        : createTrackColorFromHex(customHex);
    addTrack(newTrackName.trim(), chosenColor);
    setNewTrackName('');
    setAddingTrack(false);
  };

  const startEditingTrack = (track: CountryTrack) => {
    setAddingTrack(false);
    setEditingTrackId(track.id);
    setEditTrackName(track.name);
    const matchingIdx = TRACK_COLOR_PRESETS.findIndex(
      (p) => p.color.accent.toLowerCase() === track.color.accent.toLowerCase()
    );
    if (matchingIdx >= 0) {
      setEditPresetIdx(matchingIdx);
      setEditCustomHex(track.color.accent);
    } else {
      setEditPresetIdx(null);
      setEditCustomHex(track.color.accent);
    }
  };

  const handleSaveTrackEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrackId || !editTrackName.trim()) return;
    const chosenColor =
      editPresetIdx !== null
        ? TRACK_COLOR_PRESETS[editPresetIdx].color
        : createTrackColorFromHex(editCustomHex);
    updateTrack(editingTrackId, {
      name: editTrackName.trim(),
      color: chosenColor,
    });
    setEditingTrackId(null);
  };

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/30 z-20 lg:hidden"
        onClick={() => setSidebarOpen(false)}
      />

      <aside className="fixed lg:static inset-y-14 left-0 z-20 w-72 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden shadow-lg lg:shadow-none">
        <div className="flex-1 overflow-y-auto chrono-scroll p-4 space-y-6">
          {/* Quick Action in Edit Mode */}
          {mode === 'edit' && (
            <button
              onClick={() => openNewEventDrawer({ trackId: sortedTracks[0]?.id })}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#38bdf8] to-[#34d399] hover:brightness-105 text-slate-950 text-sm font-bold shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              새 사건 카드 추가
            </button>
          )}

          {/* Search */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              사건 검색
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="사건명, 설명, 지역 검색..."
                className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Country Tracks Management */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                국가별 트랙 ({sortedTracks.length})
              </span>
              {mode === 'edit' && (
                <button
                  onClick={() => {
                    setEditingTrackId(null);
                    setAddingTrack((v) => !v);
                  }}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  트랙 추가
                </button>
              )}
            </div>

            {addingTrack && mode === 'edit' && (
              <form
                onSubmit={handleAddTrack}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3"
              >
                <input
                  autoFocus
                  type="text"
                  value={newTrackName}
                  onChange={(e) => setNewTrackName(e.target.value)}
                  placeholder="국가 또는 지역명 (예: 미국)"
                  className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />

                <ColorPickerRow
                  selectedPresetIdx={selectedPresetIdx}
                  customHex={customHex}
                  onSelectPreset={(idx) => setSelectedPresetIdx(idx)}
                  onSelectCustomHex={(hex) => {
                    setCustomHex(hex);
                    setSelectedPresetIdx(null);
                  }}
                />

                <div className="flex items-center justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setAddingTrack(false)}
                    className="px-2.5 py-1 text-xs rounded-md text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    className="px-2.5 py-1 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700"
                  >
                    추가
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-1.5">
              {sortedTracks.map((track, index) => {
                const count = project.events.filter((e) =>
                  getEventTrackIds(e).includes(track.id)
                ).length;
                const isEditing = mode === 'edit' && editingTrackId === track.id;

                if (isEditing) {
                  return (
                    <form
                      key={track.id}
                      onSubmit={handleSaveTrackEdit}
                      className="p-3 rounded-xl bg-blue-50/50 dark:bg-slate-800 border border-blue-300 dark:border-blue-700 space-y-3"
                    >
                      <input
                        autoFocus
                        type="text"
                        value={editTrackName}
                        onChange={(e) => setEditTrackName(e.target.value)}
                        placeholder="트랙 이름"
                        className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />

                      <ColorPickerRow
                        selectedPresetIdx={editPresetIdx}
                        customHex={editCustomHex}
                        onSelectPreset={(idx) => setEditPresetIdx(idx)}
                        onSelectCustomHex={(hex) => {
                          setEditCustomHex(hex);
                          setEditPresetIdx(null);
                        }}
                      />

                      <div className="flex items-center justify-end gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingTrackId(null)}
                          className="px-2.5 py-1 text-xs rounded-md text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          취소
                        </button>
                        <button
                          type="submit"
                          className="px-2.5 py-1 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700"
                        >
                          저장
                        </button>
                      </div>
                    </form>
                  );
                }

                return (
                  <div
                    key={track.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggedTrackId(track.id);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', track.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverTrackId !== track.id) {
                        setDragOverTrackId(track.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverTrackId === track.id) {
                        setDragOverTrackId(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const sourceId = draggedTrackId || e.dataTransfer.getData('text/plain');
                      if (sourceId && sourceId !== track.id) {
                        reorderTracks(sourceId, track.id);
                      }
                      setDraggedTrackId(null);
                      setDragOverTrackId(null);
                    }}
                    onDragEnd={() => {
                      setDraggedTrackId(null);
                      setDragOverTrackId(null);
                    }}
                    className={`flex items-center justify-between gap-2 px-2 py-2 rounded-lg border transition-all cursor-grab active:cursor-grabbing ${
                      dragOverTrackId === track.id && draggedTrackId !== track.id
                        ? 'ring-2 ring-blue-500 border-blue-400 bg-blue-50/60 dark:bg-blue-950/40'
                        : track.isVisible
                          ? 'bg-white dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/80'
                          : 'bg-slate-50 dark:bg-slate-900 border-dashed border-slate-200 dark:border-slate-800 opacity-60'
                    } ${draggedTrackId === track.id ? 'opacity-40' : ''}`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <GripVertical className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: track.color.accent }}
                      />
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                        {track.name}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums">({count})</span>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      {mode === 'edit' && (
                        <button
                          onClick={() => startEditingTrack(track)}
                          title="트랙 이름·색상 편집"
                          className="p-1 rounded text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        disabled={index === 0}
                        onClick={() => moveTrackOrder(track.id, 'up')}
                        title="위로 이동"
                        className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        disabled={index === sortedTracks.length - 1}
                        onClick={() => moveTrackOrder(track.id, 'down')}
                        title="아래로 이동"
                        className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => toggleTrackVisibility(track.id)}
                        title={track.isVisible ? '트랙 숨기기' : '트랙 보이기'}
                        className="p-1 rounded text-slate-500 hover:text-slate-800 dark:hover:text-slate-100"
                      >
                        {track.isVisible ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {mode === 'edit' && sortedTracks.length > 1 && (
                        <button
                          onClick={() => {
                            if (
                              confirm(
                                `'${track.name}' 트랙과 소속된 ${count}개의 사건을 삭제할까요?`
                              )
                            ) {
                              deleteTrack(track.id);
                            }
                          }}
                          title="트랙 삭제"
                          className="p-1 rounded text-slate-400 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tag Filters */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                주제 태그 필터
              </span>
              {(selectedTags.length > 0 || searchQuery) && (
                <button
                  onClick={clearFilters}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  초기화
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {allTags.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    onClick={() => toggleTagFilter(tag)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#38bdf8] text-slate-950 shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
              {allTags.length === 0 && (
                <span className="text-xs text-slate-400">등록된 태그가 없습니다.</span>
              )}
            </div>
          </div>

          {/* View Settings */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              뷰 설정
            </div>

            {/* Orientation Toggle */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                onClick={() => setViewOrientation('horizontal')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  viewOrientation === 'horizontal'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Rows3 className="w-3.5 h-3.5" />
                가로 연표
              </button>
              <button
                onClick={() => setViewOrientation('vertical')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  viewOrientation === 'vertical'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" />
                세로 연표
              </button>
            </div>

            {/* Semantic Zoom Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  시맨틱 줌 레벨
                </span>
                <span className="tabular-nums text-slate-500 dark:text-slate-400">
                  {zoomLevel < 0.4
                    ? '초광역(축소)'
                    : zoomLevel < 0.9
                      ? '세기(축소)'
                      : zoomLevel < 1.5
                        ? '기본'
                        : '연도(상세)'}{' '}
                  · {Math.round(zoomLevel * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setZoomLevel(zoomLevel - (zoomLevel <= 0.5 ? 0.1 : 0.25))}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  min={0.1}
                  max={2.5}
                  step={0.05}
                  value={zoomLevel}
                  onChange={(e) => setZoomLevel(parseFloat(e.target.value))}
                  className="flex-1 accent-[#38bdf8] cursor-pointer"
                />
                <button
                  onClick={() => setZoomLevel(zoomLevel + (zoomLevel < 0.5 ? 0.1 : 0.25))}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Causal Arrows Visibility Toggle */}
            <button
              onClick={toggleShowRelations}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                showRelations
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-[#34d399]/60 text-emerald-700 dark:text-[#34d399]'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5" />
                인과 관계 화살표 표시
              </span>
              <span className="text-[11px] font-bold tabular-nums">
                {showRelations ? 'ON' : 'OFF'} ({(project.relations || []).length})
              </span>
            </button>

            {/* Empty Year Gap Compression (Wavy Line) Toggle */}
            <button
              onClick={toggleCompressEmptyGaps}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                compressEmptyGaps
                  ? 'bg-sky-50 dark:bg-sky-950/50 border-[#38bdf8]/60 text-sky-700 dark:text-[#38bdf8]'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Waves className="w-3.5 h-3.5" />
                빈 연도 구간 생략 (물결선)
              </span>
              <span className="text-[11px] font-bold tabular-nums">
                {compressEmptyGaps ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* Collapse / Expand All Card Summaries */}
            <button
              onClick={toggleAllSummaries}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#38bdf8] transition-colors"
            >
              <span className="flex items-center gap-1.5">
                {allSummariesExpanded ? (
                  <ChevronsDownUp className="w-3.5 h-3.5 text-sky-500" />
                ) : (
                  <ChevronsUpDown className="w-3.5 h-3.5 text-emerald-500" />
                )}
                {allSummariesExpanded ? '사건 내용 모두 접기' : '사건 내용 모두 펴기'}
              </span>
              <span className="text-[11px] font-bold text-slate-400">
                {allSummariesExpanded ? '펼침' : '접힘'}
              </span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
