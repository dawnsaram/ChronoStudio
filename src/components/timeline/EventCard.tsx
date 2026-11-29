import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, MapPin, Star } from 'lucide-react';
import { CountryTrack, HistoryEvent } from '../../types/timeline';
import { useTimelineStore } from '../../store/useTimelineStore';
import { formatEventDate } from '../../utils/yearFormat';
import { MarkdownSummary } from '../../utils/simpleMarkdown';

interface EventCardProps {
  event: HistoryEvent;
  track: CountryTrack;
  tracks?: CountryTrack[];
  isSelected: boolean;
  isHighlighted: boolean;
  zoomLevel: number;
  compact?: boolean;
  fillHeight?: boolean;
  disableEditDrawer?: boolean;
  onSelect: () => void;
}

export const EventCard: React.FC<EventCardProps> = ({
  event,
  track,
  tracks,
  isSelected,
  isHighlighted,
  zoomLevel,
  compact = false,
  fillHeight = false,
  disableEditDrawer = false,
  onSelect,
}) => {
  const {
    mode,
    studyOptions,
    revealedEventIds,
    toggleRevealEvent,
    toggleEventReview,
    openEditEventDrawer,
    allSummariesExpanded,
    summaryToggleVersion,
  } = useTimelineStore();

  const isCompactZoom = compact || zoomLevel < 0.9;
  const isDetailedZoom = zoomLevel >= 1.35;
  const isStudyMode = mode === 'study';
  const isRevealed = revealedEventIds.includes(event.id);
  const maskYear = isStudyMode && studyOptions.hideYear && !isRevealed;
  const maskTitle = isStudyMode && studyOptions.hideTitle && !isRevealed;
  const maskSummary = isStudyMode && studyOptions.hideSummary && !isRevealed;
  const [manualSummaryOpen, setManualSummaryOpen] = useState<boolean | null>(null);

  useEffect(() => {
    setManualSummaryOpen(null);
  }, [summaryToggleVersion]);

  const defaultSummaryOpen = allSummariesExpanded && !isCompactZoom;
  const isSummaryVisible = manualSummaryOpen !== null ? manualSummaryOpen : defaultSummaryOpen;

  const handleTitleClick = (e: React.MouseEvent) => {
    if (disableEditDrawer) return;
    if (maskTitle) return; // 가려진 사건명은 카드 클릭 로직으로 먼저 공개
    if (!event.summary) return;
    e.stopPropagation();
    onSelect();
    setManualSummaryOpen((prev) => !(prev !== null ? prev : defaultSummaryOpen));
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect();
    if (
      isStudyMode &&
      (studyOptions.hideYear || studyOptions.hideTitle || studyOptions.hideSummary)
    ) {
      toggleRevealEvent(event.id);
    } else if (mode === 'edit' && !disableEditDrawer) {
      openEditEventDrawer(event.id);
    }
  };

  const isApproximate = Boolean(event.isApproximate);
  const associatedTracks = tracks && tracks.length > 0 ? tracks : [track];
  const isMultiTrack = associatedTracks.length > 1;
  const multiAccentGradient = isMultiTrack
    ? `linear-gradient(180deg, ${associatedTracks.map((t) => t.color.accent).join(', ')})`
    : undefined;

  return (
    <div
      data-event-id={event.id}
      onClick={handleClick}
      style={{
        borderLeftColor: isMultiTrack ? 'transparent' : track.color.accent,
      }}
      className={`group relative rounded-xl bg-white dark:bg-slate-800 border-l-4 shadow-sm hover:shadow-md transition-all cursor-pointer select-none overflow-hidden ${
        fillHeight ? 'h-full flex flex-col' : ''
      } ${
        isApproximate
          ? 'border-2 border-dashed border-slate-400/80 dark:border-slate-500'
          : 'border border-slate-200/90 dark:border-slate-700'
      } ${isCompactZoom ? 'px-2.5 py-1.5' : 'px-3 py-2.5'} ${
        isSelected
          ? 'ring-2 ring-[#38bdf8] shadow-md z-20'
          : 'hover:-translate-y-0.5 z-10'
      } ${isHighlighted ? 'event-highlight-ring' : ''}`}
    >
      {/* Multi-track left gradient accent bar */}
      {isMultiTrack && (
        <div
          style={{ background: multiAccentGradient }}
          className="absolute left-0 top-0 bottom-0 w-1 pointer-events-none"
        />
      )}

      {/* Multi-track country pills */}
      {isMultiTrack && (
        <div className="mb-1 flex items-center gap-1 flex-wrap shrink-0">
          {associatedTracks.map((t) => (
            <span
              key={t.id}
              style={{ backgroundColor: t.color.accent }}
              className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white leading-none"
            >
              {t.name}
            </span>
          ))}
        </div>
      )}
      {/* Top row: Year + Star */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            style={{ color: track.color.accent }}
            className={`text-xs font-bold tabular-nums tracking-tight transition-all truncate ${
              maskYear ? 'blur-sm bg-slate-200 dark:bg-slate-700 rounded px-1 select-none' : ''
            }`}
          >
            {formatEventDate(event)}
          </span>
          {isApproximate && !maskYear && (
            <span
              title="연도가 불분명하거나 추상적인 시기로 등록된 사건"
              className="shrink-0 px-1 py-0.5 rounded text-[9px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300"
            >
              추정
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {event.location && !isCompactZoom && (
            <span
              title={event.location.name}
              className="inline-flex items-center gap-0.5 text-[10px] text-slate-400 dark:text-slate-400"
            >
              <MapPin className="w-3 h-3" />
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleEventReview(event.id);
            }}
            title={event.needsReview ? '복습 표시 해제' : '복습 필요로 표시'}
            className={`p-0.5 rounded transition-colors ${
              event.needsReview
                ? 'text-amber-500'
                : 'text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100 hover:text-amber-400'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${event.needsReview ? 'fill-amber-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Title (Click to toggle summary content) */}
      <h4
        onClick={handleTitleClick}
        title={event.summary && !maskTitle ? '클릭하여 내용 펼치기/접기' : undefined}
        className={`mt-0.5 shrink-0 font-semibold text-slate-900 dark:text-slate-100 leading-snug transition-all flex items-start justify-between gap-1 ${
          isCompactZoom ? 'text-xs' : 'text-sm'
        } ${
          event.summary && !maskTitle && !disableEditDrawer
            ? 'hover:text-sky-600 dark:hover:text-[#38bdf8]'
            : ''
        } ${maskTitle ? 'blur-sm bg-slate-200 dark:bg-slate-700 rounded px-1 select-none' : ''}`}
      >
        <span className={isCompactZoom ? 'line-clamp-1' : 'line-clamp-2'}>{event.title}</span>
        {event.summary && !maskTitle && !disableEditDrawer && (
          <span className="shrink-0 mt-0.5 text-slate-400 group-hover:text-sky-500 transition-colors">
            {isSummaryVisible ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </span>
        )}
      </h4>

      {/* Summary Content (Toggled by clicking the title — Markdown & full text) */}
      {event.summary && isSummaryVisible && (
        <MarkdownSummary
          content={event.summary}
          accentColor={track.color.accent}
          className={`mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed transition-all ${
            fillHeight ? 'flex-1 min-h-0 overflow-y-auto chrono-scroll pr-1' : ''
          } ${
            maskSummary
              ? 'blur-sm bg-slate-100 dark:bg-slate-700/80 rounded px-1.5 py-0.5 select-none'
              : ''
          }`}
        />
      )}

      {/* Detailed Semantic Zoom Content */}
      {!isCompactZoom && (
        <>
          {isDetailedZoom && event.imageUrl && (
            <img
              src={event.imageUrl}
              alt={event.title}
              className={`mt-2 w-full shrink-0 object-cover rounded-lg border border-slate-100 dark:border-slate-700 ${
                fillHeight ? 'h-16' : 'h-20'
              }`}
            />
          )}

          <div
            className={`flex items-center justify-between gap-1.5 flex-wrap shrink-0 ${
              fillHeight ? 'mt-auto pt-1.5' : 'mt-2'
            }`}
          >
            <div className="flex items-center gap-1 flex-wrap">
              {event.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-700/80 text-slate-600 dark:text-slate-300"
                >
                  #{tag}
                </span>
              ))}
            </div>
            {isDetailedZoom && event.location && (
              <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[110px]">
                <MapPin className="w-2.5 h-2.5 shrink-0" />
                {event.location.name}
              </span>
            )}
            {isDetailedZoom && event.referenceUrl && (
              <a
                href={event.referenceUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-blue-500 hover:text-blue-600"
                title="참고 링크 열기"
              >
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </>
      )}
    </div>
  );
};
