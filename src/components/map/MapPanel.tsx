import React, { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { Clock, Maximize2, Minimize2, X } from 'lucide-react';
import { useActiveProject, useTimelineStore } from '../../store/useTimelineStore';
import { getEventTrackIds, HistoryEvent } from '../../types/timeline';
import { formatEventDate } from '../../utils/yearFormat';
import { MarkdownSummary } from '../../utils/simpleMarkdown';

function createColorPinIcon(color: string, isSelected: boolean, dimmed: boolean): L.DivIcon {
  const size = isSelected ? 22 : 16;
  const ring = isSelected ? `box-shadow: 0 0 0 5px ${color}44;` : 'box-shadow: 0 2px 6px rgba(0,0,0,0.3);';
  return L.divIcon({
    className: 'chrono-map-marker',
    html: `<div style="
      width:${size}px;
      height:${size}px;
      border-radius:9999px;
      background:${color};
      border:2.5px solid #ffffff;
      opacity:${dimmed ? 0.28 : 1};
      transition:all 0.2s ease;
      ${ring}
    "></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

const MapFlyController: React.FC<{
  selectedEvent: HistoryEvent | undefined;
  mapExpanded: boolean;
}> = ({ selectedEvent, mapExpanded }) => {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 220);
    return () => clearTimeout(timer);
  }, [map, mapExpanded]);

  useEffect(() => {
    if (selectedEvent?.location) {
      map.flyTo([selectedEvent.location.lat, selectedEvent.location.lng], 6, {
        duration: 0.9,
      });
    }
  }, [selectedEvent, map]);

  return null;
};

export const MapPanel: React.FC = () => {
  const project = useActiveProject();
  const {
    mode,
    mapOpen,
    mapExpanded,
    setMapOpen,
    setMapExpanded,
    selectedEventId,
    selectEvent,
    visibleYearRange,
    timeSyncMapFilter,
    toggleTimeSyncMapFilter,
  } = useTimelineStore();

  const markerRefs = useRef<Record<string, L.Marker | null>>({});

  const visibleTrackMap = useMemo(() => {
    const map = new Map<string, { name: string; accent: string }>();
    project.tracks
      .filter((t) => t.isVisible)
      .forEach((t) => map.set(t.id, { name: t.name, accent: t.color.accent }));
    return map;
  }, [project.tracks]);

  const locatedEvents = useMemo(
    () =>
      project.events.filter(
        (e) => e.location && getEventTrackIds(e).some((id) => visibleTrackMap.has(id))
      ),
    [project.events, visibleTrackMap]
  );

  const selectedEvent = useMemo(
    () => locatedEvents.find((e) => e.id === selectedEventId),
    [locatedEvents, selectedEventId]
  );

  useEffect(() => {
    if (selectedEventId && markerRefs.current[selectedEventId]) {
      markerRefs.current[selectedEventId]?.openPopup();
    }
  }, [selectedEventId]);

  if (!mapOpen || mode === 'quiz') return null;

  return (
    <section
      className={
        mapExpanded
          ? 'fixed inset-x-0 bottom-0 top-14 z-30 bg-white dark:bg-slate-900 flex flex-col'
          : 'fixed inset-x-0 bottom-0 h-[42vh] lg:static lg:h-auto lg:w-[35%] lg:min-w-[340px] lg:max-w-[520px] shrink-0 z-20 bg-white dark:bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-xl lg:shadow-none'
      }
    >
      {/* Panel Header */}
      <div className="shrink-0 h-11 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
            시공간 연동 지도
          </span>
          <span className="text-[11px] text-slate-400 tabular-nums">
            ({locatedEvents.length}개 위치)
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={toggleTimeSyncMapFilter}
            title="현재 연표 화면에 보이는 연도 범위만 선명하게 표시"
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
              timeSyncMapFilter
                ? 'bg-sky-50 dark:bg-sky-950/60 border-[#38bdf8]/60 text-sky-700 dark:text-[#38bdf8]'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
            }`}
          >
            <Clock className="w-3 h-3" />
            시간 동기화
          </button>

          <button
            onClick={() => setMapExpanded(!mapExpanded)}
            title={mapExpanded ? '분할 화면으로 복원' : '지도 전체 화면 확장'}
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mapExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => setMapOpen(false)}
            title="지도 패널 닫기"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Time Sync Status Banner */}
      {timeSyncMapFilter && visibleYearRange && (
        <div className="shrink-0 px-3 py-1 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between tabular-nums">
          <span>
            뷰포트 범위: <strong>{visibleYearRange[0]}</strong> ~ <strong>{visibleYearRange[1]}년</strong>
          </span>
          <span>범위 밖 마커 흐리게 표시</span>
        </div>
      )}

      {/* Map Container */}
      <div className="flex-1 relative min-h-0">
        <MapContainer
          center={[36.5, 127.5]}
          zoom={4}
          scrollWheelZoom={true}
          className="w-full h-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapFlyController selectedEvent={selectedEvent} mapExpanded={mapExpanded} />

          {locatedEvents.map((ev) => {
            const loc = ev.location!;
            const associatedTracks = getEventTrackIds(ev)
              .map((id) => visibleTrackMap.get(id))
              .filter((t): t is { name: string; accent: string } => Boolean(t));
            const trackInfo = associatedTracks[0];
            if (!trackInfo) return null;
            const isSelected = selectedEventId === ev.id;
            const inRange =
              !timeSyncMapFilter ||
              !visibleYearRange ||
              (ev.startYear >= visibleYearRange[0] && ev.startYear <= visibleYearRange[1]);

            return (
              <Marker
                key={ev.id}
                position={[loc.lat, loc.lng]}
                icon={createColorPinIcon(trackInfo.accent, isSelected, !inRange && !isSelected)}
                ref={(ref) => {
                  markerRefs.current[ev.id] = ref;
                }}
                eventHandlers={{
                  click: () => {
                    selectEvent(ev.id, { scrollTimeline: true });
                  },
                }}
              >
                <Popup>
                  <div className="min-w-[180px] max-w-[230px] space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 flex-wrap">
                        {associatedTracks.map((t) => (
                          <span
                            key={t.name}
                            className="text-[11px] font-bold px-1.5 py-0.5 rounded text-white"
                            style={{ backgroundColor: t.accent }}
                          >
                            {t.name}
                          </span>
                        ))}
                      </div>
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                        {formatEventDate(ev)}
                      </span>
                    </div>
                    <div className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                      {ev.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">📍 {loc.name}</div>
                    {ev.summary && (
                      <MarkdownSummary
                        content={ev.summary}
                        accentColor={trackInfo.accent}
                        className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-0.5"
                      />
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </section>
  );
};
