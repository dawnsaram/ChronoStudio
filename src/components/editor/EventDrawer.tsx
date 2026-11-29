import React, { useEffect, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { ArrowRight, Bookmark, Check, GitBranch, MapPin, Plus, Trash2, X } from 'lucide-react';
import { useActiveProject, useTimelineStore } from '../../store/useTimelineStore';
import { DEFAULT_TAG_SUGGESTIONS } from '../../data/sampleProjects';
import { EventLocation, getEventTrackIds } from '../../types/timeline';
import { formatEventDate } from '../../utils/yearFormat';

const pickerPin = L.divIcon({
  className: 'chrono-picker-pin',
  html: `<div style="width:16px;height:16px;border-radius:9999px;background:#38bdf8;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const LocationClickHandler: React.FC<{ onPick: (lat: number, lng: number) => void }> = ({
  onPick,
}) => {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(4)), Number(e.latlng.lng.toFixed(4)));
    },
  });
  return null;
};

const MiniMapPanController: React.FC<{ location?: EventLocation }> = ({ location }) => {
  const map = useMap();
  useEffect(() => {
    if (location) {
      map.panTo([location.lat, location.lng], { animate: true });
    }
  }, [location?.lat, location?.lng, map]);
  return null;
};

export const EventDrawer: React.FC = () => {
  const project = useActiveProject();
  const {
    drawerOpen,
    editingEventId,
    draftDefaults,
    closeDrawer,
    addEvent,
    updateEvent,
    deleteEvent,
    addRelation,
    deleteRelation,
    savedLocations,
    saveLocation,
    deleteSavedLocation,
    savedCustomTags,
    saveCustomTag,
    deleteSavedCustomTag,
  } = useTimelineStore();

  const existingEvent = editingEventId
    ? project.events.find((e) => e.id === editingEventId)
    : undefined;

  const [selectedTrackIds, setSelectedTrackIds] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [startYear, setStartYear] = useState('1600');
  const [endYear, setEndYear] = useState('');
  const [isApproximate, setIsApproximate] = useState(false);
  const [periodLabel, setPeriodLabel] = useState('');
  const [summary, setSummary] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [customTag, setCustomTag] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [location, setLocation] = useState<EventLocation | undefined>(undefined);
  const [locName, setLocName] = useState('');
  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');
  const [relDirection, setRelDirection] = useState<'outgoing' | 'incoming'>('outgoing');
  const [relTargetId, setRelTargetId] = useState('');
  const [relLabel, setRelLabel] = useState('');

  useEffect(() => {
    if (!drawerOpen) return;
    if (existingEvent) {
      setSelectedTrackIds(getEventTrackIds(existingEvent));
      setTitle(existingEvent.title);
      setStartYear(String(existingEvent.startYear));
      setEndYear(existingEvent.endYear !== undefined ? String(existingEvent.endYear) : '');
      setIsApproximate(Boolean(existingEvent.isApproximate));
      setPeriodLabel(existingEvent.periodLabel || '');
      setSummary(existingEvent.summary);
      setTags(existingEvent.tags);
      setImageUrl(existingEvent.imageUrl || '');
      setReferenceUrl(existingEvent.referenceUrl || '');
      setLocation(existingEvent.location);
      setLocName(existingEvent.location?.name || '');
      setLatInput(existingEvent.location ? String(existingEvent.location.lat) : '');
      setLngInput(existingEvent.location ? String(existingEvent.location.lng) : '');
    } else {
      const initialTrackId = draftDefaults?.trackId || project.tracks[0]?.id || '';
      setSelectedTrackIds(initialTrackId ? [initialTrackId] : []);
      setTitle('');
      setStartYear(String(draftDefaults?.startYear ?? 1700));
      setEndYear('');
      setIsApproximate(false);
      setPeriodLabel('');
      setSummary('');
      setTags(['정치']);
      setImageUrl('');
      setReferenceUrl('');
      setLocation(undefined);
      setLocName('');
      setLatInput('');
      setLngInput('');
    }
    setCustomTag('');
    setRelTargetId('');
    setRelLabel('');
  }, [drawerOpen, existingEvent, draftDefaults, project.tracks]);

  const applyCoordinateInputs = (nextLatStr: string, nextLngStr: string) => {
    setLatInput(nextLatStr);
    setLngInput(nextLngStr);
    const parsedLat = parseFloat(nextLatStr);
    const parsedLng = parseFloat(nextLngStr);
    if (
      nextLatStr.trim() !== '' &&
      nextLngStr.trim() !== '' &&
      !Number.isNaN(parsedLat) &&
      !Number.isNaN(parsedLng) &&
      parsedLat >= -90 &&
      parsedLat <= 90 &&
      parsedLng >= -180 &&
      parsedLng <= 180
    ) {
      setLocation({
        name: locName.trim() || '지도 선택 위치',
        lat: Number(parsedLat.toFixed(4)),
        lng: Number(parsedLng.toFixed(4)),
      });
    } else if (nextLatStr.trim() === '' && nextLngStr.trim() === '') {
      setLocation(undefined);
    }
  };

  if (!drawerOpen) return null;

  const handleToggleTrack = (id: string) => {
    setSelectedTrackIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev; // 최소 1개 국가 유지
        return prev.filter((t) => t !== id);
      }
      return [...prev, id];
    });
  };

  const handleToggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleAddCustomTag = () => {
    const cleaned = customTag.trim().replace(/^#/, '');
    if (cleaned) {
      if (!tags.includes(cleaned)) {
        setTags((prev) => [...prev, cleaned]);
      }
      if (!DEFAULT_TAG_SUGGESTIONS.includes(cleaned)) {
        saveCustomTag(cleaned);
      }
    }
    setCustomTag('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedStart = parseInt(startYear, 10);
    if (!title.trim() || Number.isNaN(parsedStart) || selectedTrackIds.length === 0) {
      alert('사건명, 소속 국가(1개 이상), 시작 연도를 올바르게 입력해 주세요.');
      return;
    }
    const parsedEnd = endYear.trim() ? parseInt(endYear, 10) : undefined;
    const finalLocation = location
      ? { ...location, name: locName.trim() || location.name || '지정 위치' }
      : undefined;

    const payload = {
      trackId: selectedTrackIds[0],
      trackIds: selectedTrackIds.length > 1 ? selectedTrackIds : undefined,
      title: title.trim(),
      startYear: parsedStart,
      endYear: parsedEnd !== undefined && !Number.isNaN(parsedEnd) ? parsedEnd : undefined,
      isApproximate,
      periodLabel: isApproximate && periodLabel.trim() ? periodLabel.trim() : undefined,
      summary: summary.trim(),
      tags,
      imageUrl: imageUrl.trim() || undefined,
      referenceUrl: referenceUrl.trim() || undefined,
      location: finalLocation,
      needsReview: existingEvent?.needsReview ?? false,
    };

    if (existingEvent) {
      updateEvent(existingEvent.id, payload);
    } else {
      addEvent(payload);
    }
    closeDrawer();
  };

  return (
    <>
      <div className="fixed inset-0 bg-slate-950/30 z-40" onClick={closeDrawer} />

      <aside className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="shrink-0 h-14 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            {existingEvent ? '역사 사건 수정' : '새 역사 사건 추가'}
          </h3>
          <button
            type="button"
            onClick={closeDrawer}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sticky Top Action Bar */}
        <div className="shrink-0 px-5 py-2.5 bg-slate-50/90 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          {existingEvent ? (
            <button
              type="button"
              onClick={() => {
                if (confirm(`'${existingEvent.title}' 사건을 삭제할까요?`)) {
                  deleteEvent(existingEvent.id);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              삭제
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={closeDrawer}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              취소
            </button>
            <button
              type="submit"
              form="event-drawer-form"
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-[#38bdf8] to-[#34d399] hover:brightness-105 text-slate-950 shadow-sm transition-all"
            >
              {existingEvent ? '변경 사항 저장' : '사건 추가'}
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form
          id="event-drawer-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto chrono-scroll p-5 space-y-4"
        >
          {/* Country Tracks (Multi-select) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                연관 국가 트랙 * (복수 선택 가능)
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {selectedTrackIds.length}개 선택됨
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {project.tracks
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((t) => {
                  const active = selectedTrackIds.includes(t.id);
                  return (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => handleToggleTrack(t.id)}
                      style={
                        active
                          ? {
                              borderColor: t.color.accent,
                              backgroundColor: t.color.pastel,
                              color: t.color.accent,
                            }
                          : undefined
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                        active
                          ? 'shadow-sm dark:bg-slate-800'
                          : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: t.color.accent }}
                      />
                      <span>{t.name}</span>
                      {active && <Check className="w-3 h-3 shrink-0" />}
                    </button>
                  );
                })}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">
              2개 이상 선택하면 연표에서 해당 국가 트랙에 걸쳐 사건 카드가 표시됩니다.
            </p>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              사건 제목 *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 임진왜란 발발"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>

          {/* Approximate / Abstract Period Toggle */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isApproximate}
                onChange={(e) => setIsApproximate(e.target.checked)}
                className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                연도 불분명 / 추상적 시기 (카드 테두리 점선 표시)
              </span>
            </label>

            {isApproximate && (
              <div className="space-y-1.5 pt-1">
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  시기 표시 텍스트 (비워두면 &ldquo;○○○○년경&rdquo;으로 자동 표시)
                </label>
                <input
                  type="text"
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  placeholder="예: 16세기 후반, 17세기 중엽, 임진왜란 직후"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
            )}
          </div>

          {/* Years */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                {isApproximate ? '배치 기준 연도 * (음수=BC)' : '시작 연도 * (기원전은 음수)'}
              </label>
              <input
                type="number"
                required
                value={startYear}
                onChange={(e) => setStartYear(e.target.value)}
                placeholder="예: 1592 또는 -57"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                {isApproximate ? '배치 종료 연도 (기간, 선택)' : '종료 연도 (기간 사건, 선택)'}
              </label>
              <input
                type="number"
                value={endYear}
                onChange={(e) => setEndYear(e.target.value)}
                placeholder="예: 1598"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>
          </div>

          {/* Summary */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              상세 설명 (마크다운 지원)
            </label>
            <textarea
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={'- 핵심 배경이나 전개를 말머리로 정리\n- **굵게**, ==형광펜==, 1. 번호 목록, > 인용 지원'}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#38bdf8]/40"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              <code>- 항목</code> 말머리 · <code>1. 항목</code> 번호 · <code>**굵게**</code> ·{' '}
              <code>==형광펜==</code> · <code>&gt; 인용</code>
            </p>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              태그
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {Array.from(
                new Set([
                  ...DEFAULT_TAG_SUGGESTIONS,
                  ...savedCustomTags,
                  ...project.events.flatMap((e) => e.tags),
                  ...tags,
                ])
              ).map((tag) => {
                const active = tags.includes(tag);
                const isCustomSaved =
                  savedCustomTags.includes(tag) && !DEFAULT_TAG_SUGGESTIONS.includes(tag);
                return (
                  <div
                    key={tag}
                    className={`inline-flex items-center rounded-full text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#38bdf8] text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleTag(tag)}
                      className={`py-1 ${isCustomSaved ? 'pl-2.5 pr-1' : 'px-2.5'}`}
                    >
                      #{tag}
                    </button>
                    {isCustomSaved && (
                      <button
                        type="button"
                        onClick={() => {
                          deleteSavedCustomTag(tag);
                          setTags((prev) => prev.filter((t) => t !== tag));
                        }}
                        title="저장된 커스텀 태그 삭제"
                        className={`pr-1.5 pl-0.5 py-1 opacity-60 hover:opacity-100 ${
                          active ? 'text-slate-950' : 'text-slate-400 hover:text-rose-500'
                        }`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={customTag}
                onChange={(e) => setCustomTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomTag();
                  }
                }}
                placeholder="직접 태그 추가..."
                className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              <button
                type="button"
                onClick={handleAddCustomTag}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                추가
              </button>
            </div>
          </div>

          {/* Location Picker (User Saved Locations + Interactive Mini Map) */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-blue-500" />
                지도 위치 설정 (선택)
              </label>
              {location && (
                <button
                  type="button"
                  onClick={() => {
                    setLocation(undefined);
                    setLocName('');
                    setLatInput('');
                    setLngInput('');
                  }}
                  className="text-xs text-rose-500 hover:underline"
                >
                  위치 제거
                </button>
              )}
            </div>

            {/* Saved Locations List */}
            {savedLocations.length > 0 && (
              <div className="space-y-1.5">
                <span className="block text-[11px] font-medium text-slate-400">
                  저장된 위치 ({savedLocations.length}) — 클릭하여 불러오기
                </span>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto chrono-scroll">
                  {savedLocations.map((saved) => {
                    const isCurrent =
                      location &&
                      location.lat === saved.lat &&
                      location.lng === saved.lng &&
                      locName === saved.name;
                    return (
                      <div
                        key={saved.name}
                        className={`inline-flex items-center rounded-lg border text-xs transition-colors ${
                          isCurrent
                            ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-400 text-blue-700 dark:text-blue-300'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setLocation(saved);
                            setLocName(saved.name);
                            setLatInput(String(saved.lat));
                            setLngInput(String(saved.lng));
                          }}
                          title={`위도 ${saved.lat}, 경도 ${saved.lng}`}
                          className="px-2 py-1 font-medium hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1"
                        >
                          <MapPin className="w-3 h-3 shrink-0 opacity-70" />
                          <span>{saved.name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSavedLocation(saved.name)}
                          title="저장된 위치 삭제"
                          className="pr-1.5 pl-0.5 py-1 text-slate-400 hover:text-rose-500"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex gap-1.5">
              <input
                type="text"
                value={locName}
                onChange={(e) => {
                  setLocName(e.target.value);
                  if (location) {
                    setLocation({ ...location, name: e.target.value });
                  }
                }}
                placeholder="지명 입력 (예: 강화도, 베이징)"
                className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              {location && locName.trim() && (
                <button
                  type="button"
                  onClick={() =>
                    saveLocation({
                      name: locName.trim(),
                      lat: location.lat,
                      lng: location.lng,
                    })
                  }
                  title="이 위치 이름과 좌표를 저장해 다른 사건에서도 재사용"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-slate-700 flex items-center gap-1 shrink-0"
                >
                  <Bookmark className="w-3 h-3" />
                  위치 저장
                </button>
              )}
            </div>

            {/* Direct Latitude / Longitude Inputs */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  위도 (Latitude)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={latInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.includes(',')) {
                      const [latPart, lngPart] = val.split(',').map((s) => s.trim());
                      applyCoordinateInputs(latPart || '', lngPart || '');
                    } else {
                      applyCoordinateInputs(val, lngInput);
                    }
                  }}
                  placeholder="예: 37.5665"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  경도 (Longitude)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={lngInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.includes(',')) {
                      const [latPart, lngPart] = val.split(',').map((s) => s.trim());
                      applyCoordinateInputs(latPart || '', lngPart || '');
                    } else {
                      applyCoordinateInputs(latInput, val);
                    }
                  }}
                  placeholder="예: 126.9780"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
            </div>

            {/* Mini Leaflet Map */}
            <div className="h-44 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 relative">
              <MapContainer
                center={location ? [location.lat, location.lng] : [36.5, 127.5]}
                zoom={location ? 5 : 3}
                className="w-full h-full"
              >
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <MiniMapPanController location={location} />
                <LocationClickHandler
                  onPick={(lat, lng) => {
                    setLatInput(String(lat));
                    setLngInput(String(lng));
                    setLocation({
                      name: locName.trim() || '지도 선택 위치',
                      lat,
                      lng,
                    });
                  }}
                />
                {location && <Marker position={[location.lat, location.lng]} icon={pickerPin} />}
              </MapContainer>
            </div>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {location
                ? `선택 좌표: 위도 ${location.lat}, 경도 ${location.lng} (사건 저장 시 위치도 자동 저장됩니다)`
                : '위도·경도를 직접 입력(또는 "위도, 경도" 붙여넣기)하거나 미니 지도를 클릭해 핀을 지정하세요.'}
            </p>
          </div>

          {/* Causal Relations (Arrows) when editing existing event */}
          {existingEvent && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <GitBranch className="w-3.5 h-3.5 text-blue-500" />
                인과 관계 화살표 (원인 → 결과)
              </label>

              {/* Existing relations for this event */}
              {(() => {
                const related = (project.relations || []).filter(
                  (r) => r.fromEventId === existingEvent.id || r.toEventId === existingEvent.id
                );
                if (related.length === 0) {
                  return (
                    <p className="text-[11px] text-slate-400">
                      연결된 인과 관계가 없습니다. 아래에서 원인·결과 사건을 연결할 수 있습니다.
                    </p>
                  );
                }
                return (
                  <div className="space-y-1.5">
                    {related.map((rel) => {
                      const isOutgoing = rel.fromEventId === existingEvent.id;
                      const otherId = isOutgoing ? rel.toEventId : rel.fromEventId;
                      const otherEv = project.events.find((e) => e.id === otherId);
                      if (!otherEv) return null;
                      return (
                        <div
                          key={rel.id}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                                isOutgoing
                                  ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                                  : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {isOutgoing ? '결과 →' : '← 원인'}
                            </span>
                            <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                              {otherEv.title}
                            </span>
                            <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                              ({formatEventDate(otherEv)})
                            </span>
                            {rel.label && (
                              <span className="text-[10px] text-blue-600 dark:text-blue-400 truncate">
                                · {rel.label}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteRelation(rel.id)}
                            title="인과 연결 삭제"
                            className="p-0.5 text-slate-400 hover:text-rose-500 shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Add new causal arrow */}
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRelDirection('outgoing')}
                    className={`py-1 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                      relDirection === 'outgoing'
                        ? 'bg-blue-600 text-white border-transparent'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    이 사건이 원인 (→)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRelDirection('incoming')}
                    className={`py-1 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                      relDirection === 'incoming'
                        ? 'bg-emerald-600 text-white border-transparent'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    이 사건이 결과 (←)
                  </button>
                </div>

                <select
                  value={relTargetId}
                  onChange={(e) => setRelTargetId(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="">연결할 사건 선택...</option>
                  {project.events
                    .filter((e) => e.id !== existingEvent.id)
                    .sort((a, b) => a.startYear - b.startYear)
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        [{formatEventDate(e)}] {e.title}
                      </option>
                    ))}
                </select>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={relLabel}
                    onChange={(e) => setRelLabel(e.target.value)}
                    placeholder="관계 라벨 (선택, 예: 계기, 영향)"
                    className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <button
                    type="button"
                    disabled={!relTargetId}
                    onClick={() => {
                      if (!relTargetId) return;
                      if (relDirection === 'outgoing') {
                        addRelation(existingEvent.id, relTargetId, relLabel);
                      } else {
                        addRelation(relTargetId, existingEvent.id, relLabel);
                      }
                      setRelTargetId('');
                      setRelLabel('');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1 shrink-0"
                  >
                    <ArrowRight className="w-3 h-3" />
                    연결
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Optional Image & Reference URL */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                이미지 URL (선택)
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                참고 링크 URL (선택)
              </label>
              <input
                type="url"
                value={referenceUrl}
                onChange={(e) => setReferenceUrl(e.target.value)}
                placeholder="https://ko.wikipedia.org/..."
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
          </div>
        </form>
      </aside>
    </>
  );
};
