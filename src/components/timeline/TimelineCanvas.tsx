import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronsDownUp,
  ChevronsUpDown,
  Eye,
  EyeOff,
  GitBranch,
  GripVertical,
  Plus,
  RotateCcw,
  Star,
  X,
} from 'lucide-react';
import { useActiveProject, useTimelineStore } from '../../store/useTimelineStore';
import { CountryTrack, getEventTrackIds, HistoryEvent } from '../../types/timeline';
import { EventCard } from './EventCard';
import { formatYear, formatYearShort } from '../../utils/yearFormat';
import { buildTimelineScale } from '../../utils/timelineScale';

interface TimelineCanvasProps {
  exportRef: React.RefObject<HTMLDivElement>;
}

const STICKY_HEADER_WIDTH = 132;
const LANE_PADDING_X = 60;
const VERTICAL_RULER_WIDTH = 82;
const VERTICAL_TOP_HEADER_HEIGHT = 56;
const LANE_PADDING_Y = 44;

function darkenHex(hex: string, factor = 0.72): string {
  const cleaned = hex.replace('#', '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned.padEnd(6, '0').slice(0, 6);
  const r = Math.round((parseInt(full.slice(0, 2), 16) || 51) * factor);
  const g = Math.round((parseInt(full.slice(2, 4), 16) || 65) * factor);
  const b = Math.round((parseInt(full.slice(4, 6), 16) || 85) * factor);
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
}

interface PlacedEvent {
  event: HistoryEvent;
  x: number;
  row: number;
  cardWidth: number;
  durationWidth: number;
  isStretchedDuration: boolean;
}

interface PlacedVerticalEvent {
  event: HistoryEvent;
  y: number;
  col: number;
  cardHeight: number;
  isStretchedDuration: boolean;
}

interface PlacedHorizontalMultiEvent {
  event: HistoryEvent;
  tracks: CountryTrack[];
  x: number;
  top: number;
  width: number;
  height: number;
  isStretchedDuration: boolean;
}

interface PlacedVerticalMultiEvent {
  event: HistoryEvent;
  tracks: CountryTrack[];
  y: number;
  left: number;
  width: number;
  height?: number;
  isStretchedDuration: boolean;
}

export const TimelineCanvas: React.FC<TimelineCanvasProps> = ({ exportRef }) => {
  const project = useActiveProject();
  const {
    mode,
    darkMode,
    viewOrientation,
    zoomLevel,
    setZoomLevel,
    showRelations,
    compressEmptyGaps,
    allSummariesExpanded,
    toggleAllSummaries,
    selectedTags,
    searchQuery,
    selectedEventId,
    selectEvent,
    hoveredYear,
    setHoveredYear,
    setVisibleYearRange,
    scrollRequest,
    studyOptions,
    setStudyOption,
    revealAllEvents,
    resetRevealedEvents,
    openNewEventDrawer,
    reorderTracks,
    addRelation,
    updateRelation,
    deleteRelation,
  } = useTimelineStore();

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lanesRef = useRef<HTMLDivElement>(null);
  const [cursorX, setCursorX] = useState<number | null>(null);
  const [cursorY, setCursorY] = useState<number | null>(null);
  const [highlightedEventId, setHighlightedEventId] = useState<string | null>(null);
  const [draggedTrackId, setDraggedTrackId] = useState<string | null>(null);
  const [dragOverTrackId, setDragOverTrackId] = useState<string | null>(null);
  const [connectMode, setConnectMode] = useState(false);
  const [connectFromId, setConnectFromId] = useState<string | null>(null);
  const [measuredCardBounds, setMeasuredCardBounds] = useState<
    Record<string, { x: number; y: number; width: number; height: number }>
  >({});
  const [draggingHandle, setDraggingHandle] = useState<{
    relationId: string;
    startClientX: number;
    startClientY: number;
    initDx: number;
    initDy: number;
    curDx: number;
    curDy: number;
  } | null>(null);

  const visibleTracks = useMemo(
    () => [...project.tracks].filter((t) => t.isVisible).sort((a, b) => a.order - b.order),
    [project.tracks]
  );

  const visibleTrackIdSet = useMemo(
    () => new Set(visibleTracks.map((t) => t.id)),
    [visibleTracks]
  );

  // Filter events by tags, search, and study reviewOnly
  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return project.events.filter((ev) => {
      if (mode === 'study' && studyOptions.reviewOnly && !ev.needsReview) return false;
      if (selectedTags.length > 0 && !selectedTags.some((t) => ev.tags.includes(t))) {
        return false;
      }
      if (q) {
        const hay = `${ev.title} ${ev.summary} ${ev.location?.name || ''} ${ev.tags.join(' ')} ${ev.startYear} ${ev.periodLabel || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [project.events, selectedTags, searchQuery, mode, studyOptions.reviewOnly]);

  // Events belonging to currently visible tracks (for scale & gap compression)
  const visibleTrackEvents = useMemo(
    () =>
      filteredEvents.filter((e) =>
        getEventTrackIds(e).some((id) => visibleTrackIdSet.has(id))
      ),
    [filteredEvents, visibleTrackIdSet]
  );

  // Compute timeline year bounds based on currently visible tracks' events
  const { minYear, maxYear, tickStep } = useMemo(() => {
    const allVisibleTrackEvents = project.events.filter((e) =>
      getEventTrackIds(e).some((id) => visibleTrackIdSet.has(id))
    );
    const sourceEvents = allVisibleTrackEvents.length > 0 ? allVisibleTrackEvents : project.events;
    const allYears = sourceEvents.flatMap((e) =>
      e.endYear ? [e.startYear, e.endYear] : [e.startYear]
    );
    const rawMin = allYears.length ? Math.min(...allYears) : 1500;
    const rawMax = allYears.length ? Math.max(...allYears) : 1900;
    const paddedMin = Math.floor((rawMin - 30) / 50) * 50;
    const paddedMax = Math.ceil((rawMax + 40) / 50) * 50;
    const step =
      zoomLevel < 0.25
        ? 500
        : zoomLevel < 0.5
          ? 200
          : zoomLevel < 0.85
            ? 100
            : zoomLevel < 1.5
              ? 50
              : 20;
    return {
      minYear: paddedMin,
      maxYear: Math.max(paddedMax, paddedMin + 100),
      tickStep: step,
    };
  }, [project.events, visibleTrackIdSet, zoomLevel]);

  const pixelsPerYear = 4.2 * zoomLevel;
  const cardWidth = zoomLevel < 0.9 ? 168 : zoomLevel < 1.4 ? 228 : 256;

  const horizontalScale = useMemo(
    () =>
      buildTimelineScale({
        events: visibleTrackEvents,
        minYear,
        maxYear,
        pixelsPerYear,
        padding: LANE_PADDING_X,
        compressGaps: compressEmptyGaps,
      }),
    [visibleTrackEvents, minYear, maxYear, pixelsPerYear, compressEmptyGaps]
  );

  const timelineTrackWidth = Math.max(900, Math.round(horizontalScale.contentSpan + cardWidth));
  const yearToX = horizontalScale.yearToPos;
  const xToYear = horizontalScale.posToYear;

  // Partition events into single-visible-track vs multi-visible-track
  const { singleTrackEventsByTrack, multiTrackEvents } = useMemo(() => {
    const byTrack = new Map<string, HistoryEvent[]>();
    visibleTracks.forEach((t) => byTrack.set(t.id, []));
    const multi: { event: HistoryEvent; tracks: CountryTrack[]; indices: number[] }[] = [];

    filteredEvents.forEach((ev) => {
      const ids = getEventTrackIds(ev).filter((id) => visibleTrackIdSet.has(id));
      if (ids.length === 0) return;
      if (ids.length === 1) {
        byTrack.get(ids[0])?.push(ev);
      } else {
        const indices = ids
          .map((id) => visibleTracks.findIndex((t) => t.id === id))
          .filter((idx) => idx >= 0)
          .sort((a, b) => a - b);
        const tracks = indices.map((idx) => visibleTracks[idx]);
        if (tracks.length >= 2) {
          multi.push({ event: ev, tracks, indices });
        } else if (tracks.length === 1) {
          byTrack.get(tracks[0].id)?.push(ev);
        }
      }
    });

    return { singleTrackEventsByTrack: byTrack, multiTrackEvents: multi };
  }, [filteredEvents, visibleTracks, visibleTrackIdSet]);

  const rowHeight = zoomLevel < 0.9 ? 68 : zoomLevel < 1.35 ? 128 : 164;
  const hSpanProtrusion = Math.min(76, Math.max(46, Math.round(rowHeight * 0.52)));

  // Precompute horizontal spans of multi-track events so single-track packing avoids them
  const horizontalMultiSpans = useMemo(() => {
    return multiTrackEvents.map(({ event, tracks, indices }) => {
      const minIdx = indices[0];
      const maxIdx = indices[indices.length - 1];
      const x = yearToX(event.startYear);
      const hasDuration = event.endYear !== undefined && event.endYear > event.startYear;
      const durationWidth = hasDuration
        ? Math.round((event.endYear! - event.startYear) * pixelsPerYear)
        : 0;
      const isStretchedDuration = hasDuration && durationWidth > cardWidth;
      const width = isStretchedDuration ? durationWidth : cardWidth;
      return { event, tracks, minIdx, maxIdx, x, width, isStretchedDuration };
    });
  }, [multiTrackEvents, yearToX, pixelsPerYear, cardWidth]);

  // Lay out single-track cards per track to avoid overlaps with each other AND multi-track cards
  const trackLayouts = useMemo(() => {
    const map = new Map<string, { placed: PlacedEvent[]; rowCount: number; minLaneHeight: number }>();

    visibleTracks.forEach((track, trackIdx) => {
      const trackEvents = [...(singleTrackEventsByTrack.get(track.id) || [])].sort(
        (a, b) => a.startYear - b.startYear
      );

      // Reserve row 0 intervals for multi-track cards protruding into the top of this track (maxIdx)
      const rowIntervals: [number, number][][] = [[]];
      horizontalMultiSpans.forEach((m) => {
        if (m.maxIdx === trackIdx) {
          rowIntervals[0].push([m.x, m.x + m.width]);
        }
      });

      const placed: PlacedEvent[] = [];

      trackEvents.forEach((ev) => {
        const x = yearToX(ev.startYear);
        const hasDuration = ev.endYear !== undefined && ev.endYear > ev.startYear;
        const durationWidth = hasDuration
          ? Math.round((ev.endYear! - ev.startYear) * pixelsPerYear)
          : 0;
        const isStretchedDuration = hasDuration && durationWidth > cardWidth;
        const computedWidth = isStretchedDuration ? durationWidth : cardWidth;

        let assignedRow = -1;
        for (let r = 0; r < rowIntervals.length; r++) {
          const overlaps = rowIntervals[r].some(
            ([s, e]) => x < e + 14 && x + computedWidth + 14 > s
          );
          if (!overlaps) {
            assignedRow = r;
            break;
          }
        }
        if (assignedRow === -1) {
          assignedRow = rowIntervals.length;
          rowIntervals.push([]);
        }
        rowIntervals[assignedRow].push([x, x + computedWidth]);
        placed.push({
          event: ev,
          x,
          row: assignedRow,
          cardWidth: computedWidth,
          durationWidth,
          isStretchedDuration,
        });
      });

      const rowCount = Math.max(1, rowIntervals.length);
      let minLaneHeight = Math.max(140, rowCount * rowHeight + 36);

      // Ensure bottom band of this track has clearance below any overlapping single-track card
      // for multi-track cards starting here (minIdx === trackIdx)
      const startingMulti = horizontalMultiSpans.filter((m) => m.minIdx === trackIdx);
      if (startingMulti.length > 0) {
        let maxOverlapRow = -1;
        placed.forEach((p) => {
          const overlapsAny = startingMulti.some(
            (m) => p.x < m.x + m.width + 14 && p.x + p.cardWidth + 14 > m.x
          );
          if (overlapsAny) {
            maxOverlapRow = Math.max(maxOverlapRow, p.row);
          }
        });
        if (maxOverlapRow >= 0) {
          const requiredHeight = 16 + (maxOverlapRow + 1) * rowHeight + hSpanProtrusion + 14;
          minLaneHeight = Math.max(minLaneHeight, requiredHeight);
        }
      }

      map.set(track.id, { placed, rowCount, minLaneHeight });
    });

    return map;
  }, [
    visibleTracks,
    singleTrackEventsByTrack,
    horizontalMultiSpans,
    yearToX,
    cardWidth,
    pixelsPerYear,
    rowHeight,
    hSpanProtrusion,
  ]);

  // Year ruler ticks (excluding ticks hidden inside compressed wavy gaps)
  const ticks = useMemo(() => {
    const arr: number[] = [];
    const start = Math.ceil(minYear / tickStep) * tickStep;
    for (let y = start; y <= maxYear; y += tickStep) {
      const insideGap = horizontalScale.gaps.some((g) => y > g.startYear && y < g.endYear);
      if (!insideGap) arr.push(y);
    }
    return arr;
  }, [minYear, maxYear, tickStep, horizontalScale.gaps]);

  // Update visible year range on scroll (for Map time-sync filter)
  const verticalPixelsPerYear = 4.2 * zoomLevel;
  const verticalBaseCardHeight = zoomLevel < 0.9 ? 62 : zoomLevel < 1.35 ? 114 : 148;
  const verticalColCardWidth = zoomLevel < 0.9 ? 186 : zoomLevel < 1.35 ? 236 : 260;

  const verticalScale = useMemo(
    () =>
      buildTimelineScale({
        events: visibleTrackEvents,
        minYear,
        maxYear,
        pixelsPerYear: verticalPixelsPerYear,
        padding: LANE_PADDING_Y,
        compressGaps: compressEmptyGaps,
      }),
    [visibleTrackEvents, minYear, maxYear, verticalPixelsPerYear, compressEmptyGaps]
  );

  const verticalTimelineHeight = Math.max(
    720,
    Math.round(verticalScale.contentSpan + verticalBaseCardHeight)
  );
  const yearToY = verticalScale.yearToPos;
  const yToYear = verticalScale.posToYear;

  const vSpanProtrusion = Math.round(verticalColCardWidth * 0.5) + 12;

  // Precompute vertical spans of multi-track events so single-track packing avoids them
  const verticalMultiSpans = useMemo(() => {
    return multiTrackEvents.map(({ event, tracks, indices }) => {
      const minIdx = indices[0];
      const maxIdx = indices[indices.length - 1];
      const y = yearToY(event.startYear);
      const hasDuration = event.endYear !== undefined && event.endYear > event.startYear;
      const durationHeight = hasDuration
        ? Math.round((event.endYear! - event.startYear) * verticalPixelsPerYear)
        : 0;
      const isStretchedDuration = hasDuration && durationHeight > verticalBaseCardHeight;
      const height = isStretchedDuration ? durationHeight : verticalBaseCardHeight;
      return { event, tracks, minIdx, maxIdx, y, height, isStretchedDuration };
    });
  }, [multiTrackEvents, yearToY, verticalPixelsPerYear, verticalBaseCardHeight]);

  // Lay out vertical cards per track column using interval packing to avoid overlaps
  const verticalTrackLayouts = useMemo(() => {
    const map = new Map<
      string,
      { placed: PlacedVerticalEvent[]; colCount: number; laneWidth: number }
    >();

    visibleTracks.forEach((track, trackIdx) => {
      const trackEvents = [...(singleTrackEventsByTrack.get(track.id) || [])].sort(
        (a, b) => a.startYear - b.startYear
      );

      // Reserve col 0 vertical intervals for multi-track cards protruding from the left (maxIdx)
      const colIntervals: [number, number][][] = [[]];
      verticalMultiSpans.forEach((m) => {
        if (m.maxIdx === trackIdx) {
          colIntervals[0].push([m.y, m.y + m.height]);
        }
      });

      const placed: PlacedVerticalEvent[] = [];

      trackEvents.forEach((ev) => {
        const y = yearToY(ev.startYear);
        const hasDuration = ev.endYear !== undefined && ev.endYear > ev.startYear;
        const durationHeight = hasDuration
          ? Math.round((ev.endYear! - ev.startYear) * verticalPixelsPerYear)
          : 0;
        const isStretchedDuration = hasDuration && durationHeight > verticalBaseCardHeight;
        const computedHeight = isStretchedDuration ? durationHeight : verticalBaseCardHeight;

        let assignedCol = -1;
        for (let c = 0; c < colIntervals.length; c++) {
          const overlaps = colIntervals[c].some(
            ([s, e]) => y < e + 12 && y + computedHeight + 12 > s
          );
          if (!overlaps) {
            assignedCol = c;
            break;
          }
        }
        if (assignedCol === -1) {
          assignedCol = colIntervals.length;
          colIntervals.push([]);
        }
        colIntervals[assignedCol].push([y, y + computedHeight]);
        placed.push({
          event: ev,
          y,
          col: assignedCol,
          cardHeight: computedHeight,
          isStretchedDuration,
        });
      });

      const colCount = Math.max(1, colIntervals.length);
      let laneWidth = colCount * (verticalColCardWidth + 12) + 20;

      // Ensure right band of this track column has clearance after any overlapping single-track card
      // for multi-track cards starting here (minIdx === trackIdx)
      const startingMulti = verticalMultiSpans.filter((m) => m.minIdx === trackIdx);
      if (startingMulti.length > 0) {
        let maxOverlapCol = -1;
        placed.forEach((p) => {
          const overlapsAny = startingMulti.some(
            (m) => p.y < m.y + m.height + 12 && p.y + p.cardHeight + 12 > m.y
          );
          if (overlapsAny) {
            maxOverlapCol = Math.max(maxOverlapCol, p.col);
          }
        });
        if (maxOverlapCol >= 0) {
          const requiredWidth =
            14 + (maxOverlapCol + 1) * (verticalColCardWidth + 12) + vSpanProtrusion + 12;
          laneWidth = Math.max(laneWidth, requiredWidth);
        }
      }

      map.set(track.id, { placed, colCount, laneWidth });
    });

    return map;
  }, [
    visibleTracks,
    singleTrackEventsByTrack,
    verticalMultiSpans,
    yearToY,
    verticalPixelsPerYear,
    verticalBaseCardHeight,
    verticalColCardWidth,
    vSpanProtrusion,
  ]);

  const totalVerticalWidth = useMemo(() => {
    const lanesSum = visibleTracks.reduce(
      (sum, t) => sum + (verticalTrackLayouts.get(t.id)?.laneWidth ?? verticalColCardWidth + 32),
      0
    );
    return VERTICAL_RULER_WIDTH + Math.max(480, lanesSum);
  }, [visibleTracks, verticalTrackLayouts, verticalColCardWidth]);

  const updateVisibleRange = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) {
      setVisibleYearRange([minYear, maxYear]);
      return;
    }
    if (viewOrientation === 'horizontal') {
      const leftYear = xToYear(Math.max(0, el.scrollLeft));
      const rightYear = xToYear(el.scrollLeft + Math.max(0, el.clientWidth - STICKY_HEADER_WIDTH));
      setVisibleYearRange([leftYear, rightYear]);
    } else {
      const topYear = yToYear(Math.max(0, el.scrollTop));
      const bottomYear = yToYear(
        el.scrollTop + Math.max(0, el.clientHeight - VERTICAL_TOP_HEADER_HEIGHT)
      );
      setVisibleYearRange([topYear, bottomYear]);
    }
  }, [xToYear, yToYear, minYear, maxYear, setVisibleYearRange, viewOrientation]);

  useEffect(() => {
    updateVisibleRange();
  }, [updateVisibleRange, zoomLevel]);

  // Scroll to requested event (from Map click or Quiz review)
  useEffect(() => {
    if (!scrollRequest) return;
    const targetEvent = project.events.find((e) => e.id === scrollRequest.eventId);
    if (!targetEvent) return;

    setHighlightedEventId(targetEvent.id);
    const timer = setTimeout(() => setHighlightedEventId(null), 2600);

    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      if (viewOrientation === 'horizontal') {
        const targetX = yearToX(targetEvent.startYear);
        const desiredScrollLeft = Math.max(
          0,
          targetX - (container.clientWidth - STICKY_HEADER_WIDTH) / 2 + cardWidth / 2
        );
        container.scrollTo({ left: desiredScrollLeft, behavior: 'smooth' });
      } else {
        const targetY = yearToY(targetEvent.startYear);
        const desiredScrollTop = Math.max(
          0,
          targetY - (container.clientHeight - VERTICAL_TOP_HEADER_HEIGHT) / 2 + verticalBaseCardHeight / 2
        );
        container.scrollTo({ top: desiredScrollTop, behavior: 'smooth' });
      }
    }

    return () => clearTimeout(timer);
  }, [
    scrollRequest,
    project.events,
    yearToX,
    yearToY,
    cardWidth,
    verticalBaseCardHeight,
    viewOrientation,
  ]);

  // Spacebar shortcut in Study Mode to reveal selected card or toggle all
  useEffect(() => {
    if (mode !== 'study') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        (studyOptions.hideYear || studyOptions.hideTitle || studyOptions.hideSummary) &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        if (selectedEventId) {
          useTimelineStore.getState().toggleRevealEvent(selectedEventId);
        } else {
          revealAllEvents();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    mode,
    studyOptions.hideYear,
    studyOptions.hideTitle,
    studyOptions.hideSummary,
    selectedEventId,
    revealAllEvents,
  ]);

  // Ctrl/Cmd + Wheel semantic zoom
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.15 : 0.15;
      setZoomLevel(zoomLevel + delta);
    }
  };

  // Contemporary guideline tracking (horizontal & vertical)
  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!scrollContainerRef.current) return;
    const rect = scrollContainerRef.current.getBoundingClientRect();
    if (viewOrientation === 'horizontal') {
      const xInsideContent =
        e.clientX - rect.left + scrollContainerRef.current.scrollLeft - STICKY_HEADER_WIDTH;
      if (xInsideContent >= 0) {
        setCursorX(xInsideContent);
        setHoveredYear(xToYear(xInsideContent));
      } else {
        setCursorX(null);
        setHoveredYear(null);
      }
    } else {
      const yInsideContent =
        e.clientY - rect.top + scrollContainerRef.current.scrollTop - VERTICAL_TOP_HEADER_HEIGHT;
      if (yInsideContent >= 0) {
        setCursorY(yInsideContent);
        setHoveredYear(yToYear(yInsideContent));
      } else {
        setCursorY(null);
        setHoveredYear(null);
      }
    }
  };

  const handleCanvasMouseLeave = () => {
    setCursorX(null);
    setCursorY(null);
    setHoveredYear(null);
  };

  const handleLaneDoubleClick = (trackId: string, e: React.MouseEvent<HTMLDivElement>) => {
    if (mode !== 'edit') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const clickedYear = xToYear(localX);
    openNewEventDrawer({ trackId, startYear: clickedYear });
  };

  const handleVerticalLaneDoubleClick = (trackId: string, e: React.MouseEvent<HTMLDivElement>) => {
    if (mode !== 'edit') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const localY = e.clientY - rect.top;
    const clickedYear = yToYear(localY);
    openNewEventDrawer({ trackId, startYear: clickedYear });
  };

  // Compute exact horizontal lane heights & top offsets for spanning multi-track cards
  const horizontalLaneMetrics = useMemo(() => {
    const heights: number[] = [];
    const tops: number[] = [];
    let currentTop = 0;
    visibleTracks.forEach((track) => {
      const layout = trackLayouts.get(track.id);
      const h = layout?.minLaneHeight ?? Math.max(140, rowHeight + 36);
      tops.push(currentTop);
      heights.push(h);
      currentTop += h;
    });
    return { tops, heights };
  }, [visibleTracks, trackLayouts, rowHeight]);

  const horizontalMultiEvents = useMemo<PlacedHorizontalMultiEvent[]>(() => {
    return horizontalMultiSpans.map(({ event, tracks, minIdx, maxIdx, x, width, isStretchedDuration }) => {
      const minTop = horizontalLaneMetrics.tops[minIdx] ?? 0;
      const minHeight = horizontalLaneMetrics.heights[minIdx] ?? 140;
      const maxTop = horizontalLaneMetrics.tops[maxIdx] ?? 0;

      // Straddle boundary between minIdx and maxIdx with guaranteed clearance from single-track cards
      const top = minTop + Math.max(16, minHeight - hSpanProtrusion);
      const bottom = maxTop + hSpanProtrusion;
      const height = Math.max(hSpanProtrusion * 2, bottom - top);

      return {
        event,
        tracks,
        x,
        top,
        width,
        height,
        isStretchedDuration,
      };
    });
  }, [horizontalMultiSpans, horizontalLaneMetrics, hSpanProtrusion]);

  // Compute exact vertical lane widths & left offsets for spanning multi-track cards
  const verticalLaneMetrics = useMemo(() => {
    const widths: number[] = [];
    const lefts: number[] = [];
    let currentLeft = 0;
    visibleTracks.forEach((track) => {
      const layout = verticalTrackLayouts.get(track.id);
      const w = layout?.laneWidth ?? verticalColCardWidth + 32;
      lefts.push(currentLeft);
      widths.push(w);
      currentLeft += w;
    });
    return { lefts, widths };
  }, [visibleTracks, verticalTrackLayouts, verticalColCardWidth]);

  const verticalMultiEvents = useMemo<PlacedVerticalMultiEvent[]>(() => {
    return verticalMultiSpans.map(({ event, tracks, minIdx, maxIdx, y, height, isStretchedDuration }) => {
      const minLeft = verticalLaneMetrics.lefts[minIdx] ?? 0;
      const minWidth = verticalLaneMetrics.widths[minIdx] ?? verticalColCardWidth + 32;
      const maxLeft = verticalLaneMetrics.lefts[maxIdx] ?? 0;

      // Straddle boundary between minIdx and maxIdx columns with guaranteed clearance
      const left = minLeft + Math.max(14, minWidth - vSpanProtrusion);
      const right = maxLeft + vSpanProtrusion;
      const width = Math.max(verticalColCardWidth, right - left);

      return {
        event,
        tracks,
        y,
        left,
        width,
        height: isStretchedDuration ? height : undefined,
        isStretchedDuration,
      };
    });
  }, [verticalMultiSpans, verticalLaneMetrics, verticalColCardWidth, vSpanProtrusion]);

  const handleCardSelect = useCallback(
    (eventId: string) => {
      if (mode === 'edit' && connectMode) {
        if (!connectFromId) {
          setConnectFromId(eventId);
          selectEvent(eventId);
        } else if (connectFromId === eventId) {
          setConnectFromId(null);
        } else {
          addRelation(connectFromId, eventId);
          setConnectFromId(null);
          selectEvent(eventId);
        }
        return;
      }
      selectEvent(eventId);
    },
    [mode, connectMode, connectFromId, addRelation, selectEvent]
  );

  // Bounding boxes for causal relation arrows (Horizontal)
  const horizontalEventBounds = useMemo(() => {
    const map = new Map<string, { x: number; y: number; width: number; height: number }>();
    const cardH = Math.max(54, rowHeight - 16);
    visibleTracks.forEach((track, trackIdx) => {
      const topOffset = horizontalLaneMetrics.tops[trackIdx] ?? 0;
      const layout = trackLayouts.get(track.id);
      layout?.placed.forEach((p) => {
        map.set(p.event.id, {
          x: p.x,
          y: topOffset + 16 + p.row * rowHeight,
          width: p.cardWidth,
          height: cardH,
        });
      });
    });
    horizontalMultiEvents.forEach((m) => {
      map.set(m.event.id, { x: m.x, y: m.top, width: m.width, height: m.height });
    });
    return map;
  }, [visibleTracks, horizontalLaneMetrics, trackLayouts, rowHeight, horizontalMultiEvents]);

  const totalHorizontalHeight = useMemo(
    () => horizontalLaneMetrics.heights.reduce((sum, h) => sum + h, 0),
    [horizontalLaneMetrics]
  );

  // Bounding boxes for causal relation arrows (Vertical)
  const verticalEventBounds = useMemo(() => {
    const map = new Map<string, { x: number; y: number; width: number; height: number }>();
    visibleTracks.forEach((track, trackIdx) => {
      const leftOffset = verticalLaneMetrics.lefts[trackIdx] ?? 0;
      const layout = verticalTrackLayouts.get(track.id);
      layout?.placed.forEach((p) => {
        map.set(p.event.id, {
          x: leftOffset + 14 + p.col * (verticalColCardWidth + 12),
          y: p.y,
          width: verticalColCardWidth,
          height: p.cardHeight,
        });
      });
    });
    verticalMultiEvents.forEach((m) => {
      map.set(m.event.id, {
        x: m.left,
        y: m.y,
        width: m.width,
        height: m.height ?? verticalBaseCardHeight,
      });
    });
    return map;
  }, [
    visibleTracks,
    verticalLaneMetrics,
    verticalTrackLayouts,
    verticalColCardWidth,
    verticalMultiEvents,
    verticalBaseCardHeight,
  ]);

  const activeRelations = useMemo(() => project.relations || [], [project.relations]);

  // Live DOM measurement of every event card so arrows follow expand/collapse instantaneously
  useEffect(() => {
    const container = lanesRef.current;
    if (!container || !showRelations || activeRelations.length === 0) return;

    const measureAll = () => {
      const containerRect = container.getBoundingClientRect();
      const originX =
        viewOrientation === 'horizontal'
          ? containerRect.left + STICKY_HEADER_WIDTH
          : containerRect.left;
      const originY = containerRect.top;

      const next: Record<string, { x: number; y: number; width: number; height: number }> = {};
      const cards = container.querySelectorAll<HTMLElement>('[data-event-id]');
      cards.forEach((el) => {
        const id = el.getAttribute('data-event-id');
        if (!id) return;
        const r = el.getBoundingClientRect();
        next[id] = {
          x: r.left - originX,
          y: r.top - originY,
          width: r.width,
          height: r.height,
        };
      });
      setMeasuredCardBounds(next);
    };

    const raf = requestAnimationFrame(measureAll);
    const resizeObserver = new ResizeObserver(() => measureAll());
    const cards = container.querySelectorAll<HTMLElement>('[data-event-id]');
    cards.forEach((el) => resizeObserver.observe(el));
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
    };
  }, [
    showRelations,
    activeRelations.length,
    viewOrientation,
    zoomLevel,
    visibleTracks,
    filteredEvents,
    compressEmptyGaps,
  ]);

  // Global pointer drag listeners for parabola curve handle
  useEffect(() => {
    if (!draggingHandle) return;

    const onPointerMove = (e: PointerEvent) => {
      const deltaX = e.clientX - draggingHandle.startClientX;
      const deltaY = e.clientY - draggingHandle.startClientY;
      setDraggingHandle((prev) =>
        prev
          ? {
              ...prev,
              curDx: prev.initDx + deltaX * 2,
              curDy: prev.initDy + deltaY * 2,
            }
          : null
      );
    };

    const onPointerUp = () => {
      updateRelation(draggingHandle.relationId, {
        curveOffset: {
          dx: Math.round(draggingHandle.curDx),
          dy: Math.round(draggingHandle.curDy),
        },
      });
      setDraggingHandle(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [draggingHandle, updateRelation]);

  const renderRelationsSvg = (
    orientation: 'horizontal' | 'vertical',
    boundsMap: Map<string, { x: number; y: number; width: number; height: number }>,
    svgWidth: number,
    svgHeight: number
  ) => {
    if (!showRelations || activeRelations.length === 0) return null;

    const trackAccentById = new Map(project.tracks.map((t) => [t.id, t.color.accent]));
    const eventTrackAccentMap = new Map(
      project.events.map((e) => [e.id, trackAccentById.get(e.trackId) || '#334155'])
    );

    const visibleRels = activeRelations
      .map((rel) => {
        const from = measuredCardBounds[rel.fromEventId] ?? boundsMap.get(rel.fromEventId);
        const to = measuredCardBounds[rel.toEventId] ?? boundsMap.get(rel.toEventId);
        if (!from || !to) return null;
        const baseAccent = eventTrackAccentMap.get(rel.fromEventId) || '#334155';
        const arrowColor = darkMode ? darkenHex(baseAccent, 0.92) : darkenHex(baseAccent, 0.72);
        return { rel, from, to, arrowColor };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

    if (visibleRels.length === 0) return null;

    return (
      <svg
        width={svgWidth}
        height={svgHeight}
        style={
          orientation === 'horizontal'
            ? { left: STICKY_HEADER_WIDTH, top: 0 }
            : { left: 0, top: 0 }
        }
        className="pointer-events-none absolute z-20 overflow-visible"
      >
        <defs>
          {visibleRels.map(({ rel, arrowColor }) => {
            const isDraggingThis = draggingHandle?.relationId === rel.id;
            const isActive =
              isDraggingThis ||
              selectedEventId === rel.fromEventId ||
              selectedEventId === rel.toEventId;
            return (
              <marker
                key={`marker-${rel.id}`}
                id={`chrono-arrow-${orientation}-${rel.id}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth={isActive ? '7' : '6.5'}
                markerHeight={isActive ? '7' : '6.5'}
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={arrowColor} />
              </marker>
            );
          })}
        </defs>

        {visibleRels.map(({ rel, from, to, arrowColor }) => {
          const isDraggingThis = draggingHandle?.relationId === rel.id;
          const isActive =
            isDraggingThis ||
            selectedEventId === rel.fromEventId ||
            selectedEventId === rel.toEventId;
          const stroke = arrowColor;
          const markerEnd = `url(#chrono-arrow-${orientation}-${rel.id})`;

          let x1: number,
            y1: number,
            x2: number,
            y2: number,
            defaultCx: number,
            defaultCy: number;

          const fromCenterX = from.x + from.width / 2;
          const fromCenterY = from.y + from.height / 2;
          const toCenterX = to.x + to.width / 2;
          const toCenterY = to.y + to.height / 2;
          const mostlyVertical = Math.abs(toCenterY - fromCenterY) >= Math.abs(toCenterX - fromCenterX);

          if (mostlyVertical) {
            // Parabolic arch bowing cleanly to the right outer edge (like textbook arrows)
            const goingDown = toCenterY >= fromCenterY;
            x1 = from.x + from.width + 4;
            y1 = goingDown
              ? from.y + Math.min(44, from.height * 0.32)
              : from.y + from.height - Math.min(44, from.height * 0.32);
            x2 = to.x + to.width - 14;
            y2 = goingDown ? to.y - 4 : to.y + to.height + 4;
            const dist = Math.hypot(x2 - x1, y2 - y1) || 1;
            const archOut = Math.min(120, Math.max(56, dist * 0.34));
            defaultCx = Math.max(x1, x2) + archOut;
            defaultCy = (y1 + y2) / 2;
          } else {
            // Parabolic arch bowing cleanly upward across top edges
            const leftToRight = toCenterX >= fromCenterX;
            x1 = leftToRight ? from.x + from.width - 16 : from.x + 16;
            y1 = from.y - 4;
            x2 = leftToRight ? to.x + 16 : to.x + to.width - 16;
            y2 = to.y - 4;
            const dist = Math.hypot(x2 - x1, y2 - y1) || 1;
            const archLift = Math.min(115, Math.max(52, dist * 0.3));
            defaultCx = (x1 + x2) / 2;
            defaultCy = Math.min(y1, y2) - archLift;
          }

          const offsetDx = isDraggingThis
            ? draggingHandle.curDx
            : rel.curveOffset?.dx ?? 0;
          const offsetDy = isDraggingThis
            ? draggingHandle.curDy
            : rel.curveOffset?.dy ?? 0;

          const cx = defaultCx + offsetDx;
          const cy = defaultCy + offsetDy;

          const pathD = `M ${x1} ${y1} Q ${cx} ${cy}, ${x2} ${y2}`;
          // Exact quadratic Bézier midpoint (t = 0.5) where the user handle sits
          const mx = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
          const my = 0.25 * y1 + 0.5 * cy + 0.25 * y2;

          return (
            <g key={rel.id} className="group">
              {/* Invisible wider hit area for edit mode deletion */}
              {mode === 'edit' && (
                <path
                  d={pathD}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={14}
                  className="pointer-events-auto cursor-pointer"
                  onClick={() => {
                    if (confirm('이 인과 관계 화살표를 삭제할까요?')) {
                      deleteRelation(rel.id);
                    }
                  }}
                >
                  <title>클릭하여 인과 화살표 삭제</title>
                </path>
              )}

              <path
                d={pathD}
                fill="none"
                stroke={stroke}
                strokeWidth={isActive ? 2.4 : 1.9}
                strokeOpacity={isActive ? 0.98 : 0.78}
                strokeLinecap="round"
                markerEnd={markerEnd}
              />

              {/* Draggable Parabola Curve Handle (Edit Mode) */}
              {mode === 'edit' && (
                <g
                  transform={`translate(${mx}, ${my})`}
                  className={`pointer-events-auto ${
                    isDraggingThis ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setDraggingHandle({
                      relationId: rel.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      initDx: rel.curveOffset?.dx ?? 0,
                      initDy: rel.curveOffset?.dy ?? 0,
                      curDx: rel.curveOffset?.dx ?? 0,
                      curDy: rel.curveOffset?.dy ?? 0,
                    });
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    updateRelation(rel.id, { curveOffset: undefined });
                  }}
                >
                  <title>드래그하여 포물선 곡률 조절 · 더블 클릭으로 초기화</title>
                  <circle
                    r={isDraggingThis ? 7 : 5.5}
                    fill={darkMode ? '#0f172a' : '#ffffff'}
                    stroke={stroke}
                    strokeWidth={2.2}
                    className="transition-all"
                  />
                  <circle
                    r={2}
                    fill={stroke}
                  />
                </g>
              )}

              {rel.label && (
                <g
                  transform={`translate(${mx}, ${mode === 'edit' ? my - 18 : my})`}
                  className={mode === 'edit' ? 'pointer-events-auto cursor-pointer' : ''}
                  onClick={() => {
                    if (mode === 'edit' && confirm(`'${rel.label}' 인과 화살표를 삭제할까요?`)) {
                      deleteRelation(rel.id);
                    }
                  }}
                >
                  <rect
                    x={-(rel.label.length * 5.5 + 10)}
                    y={-10}
                    width={rel.label.length * 11 + 20}
                    height={20}
                    rx={10}
                    fill={darkMode ? '#1e293b' : '#ffffff'}
                    stroke={stroke}
                    strokeWidth={1}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={10}
                    fontWeight={600}
                    fill={darkMode ? '#e2e8f0' : stroke}
                  >
                    {rel.label}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#F8F9FA] dark:bg-slate-950 relative">
      {/* Study Mode Floating Toolbar */}
      {mode === 'study' && (
        <div className="shrink-0 px-4 py-2 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-sky-700 dark:text-[#38bdf8] bg-sky-50 dark:bg-sky-950/60 px-2.5 py-1 rounded-full">
              암기·학습 도구
            </span>
            <button
              onClick={() => setStudyOption('hideYear', !studyOptions.hideYear)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                studyOptions.hideYear
                  ? 'bg-[#38bdf8] text-slate-950 font-semibold border-transparent'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {studyOptions.hideYear ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              연도 가리기
            </button>
            <button
              onClick={() => setStudyOption('hideTitle', !studyOptions.hideTitle)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                studyOptions.hideTitle
                  ? 'bg-[#34d399] text-slate-950 font-semibold border-transparent'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {studyOptions.hideTitle ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              사건명 가리기
            </button>
            <button
              onClick={() => setStudyOption('hideSummary', !studyOptions.hideSummary)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                studyOptions.hideSummary
                  ? 'bg-gradient-to-r from-[#38bdf8] to-[#34d399] text-slate-950 font-semibold border-transparent'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {studyOptions.hideSummary ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              내용 가리기
            </button>
            <button
              onClick={() => setStudyOption('reviewOnly', !studyOptions.reviewOnly)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                studyOptions.reviewOnly
                  ? 'bg-amber-500 text-white border-transparent'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              복습 필요만 보기
            </button>
            <button
              onClick={toggleAllSummaries}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#38bdf8] transition-colors"
            >
              {allSummariesExpanded ? (
                <ChevronsDownUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronsUpDown className="w-3.5 h-3.5" />
              )}
              {allSummariesExpanded ? '내용 접기' : '내용 펴기'}
            </button>
          </div>

          {(studyOptions.hideYear || studyOptions.hideTitle || studyOptions.hideSummary) && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="hidden sm:inline">카드 클릭 또는 Space바로 정답 확인</span>
              <button
                onClick={revealAllEvents}
                className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium"
              >
                모두 공개
              </button>
              <button
                onClick={resetRevealedEvents}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                title="다시 가리기"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Edit Mode subtle tip bar + Causal Arrow Connect Mode */}
      {mode === 'edit' && (
        <div className="shrink-0 px-4 py-1.5 bg-slate-50/90 dark:bg-slate-900/60 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => {
                setConnectMode((v) => !v);
                setConnectFromId(null);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                connectMode
                  ? 'bg-gradient-to-r from-[#38bdf8] to-[#34d399] text-slate-950 border-transparent shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#38bdf8]'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              {connectMode ? '인과 연결 모드 종료' : '인과 화살표 연결'}
            </button>
            <button
              onClick={toggleAllSummaries}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#38bdf8] transition-colors"
            >
              {allSummariesExpanded ? (
                <ChevronsDownUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronsUpDown className="w-3.5 h-3.5" />
              )}
              {allSummariesExpanded ? '내용 모두 접기' : '내용 모두 펴기'}
            </button>

            {connectMode ? (
              <span className="text-blue-600 dark:text-blue-400 font-medium flex items-center gap-1.5">
                {connectFromId
                  ? `결과 사건을 클릭하세요 (선택된 원인: ${
                      project.events.find((e) => e.id === connectFromId)?.title || ''
                    })`
                  : '먼저 원인 사건 카드를 클릭한 뒤, 결과 사건 카드를 클릭하세요.'}
                {connectFromId && (
                  <button
                    onClick={() => setConnectFromId(null)}
                    className="p-0.5 rounded hover:bg-blue-100 dark:hover:bg-blue-900/50"
                    title="선택 취소"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </span>
            ) : (
              <span>
                빈 트랙 공간을 <strong>더블 클릭</strong>하면 새 사건을 바로 추가할 수 있습니다.
              </span>
            )}
          </div>
          <span className="tabular-nums hidden sm:inline">
            표시 중인 사건 {filteredEvents.length} / {project.events.length}개
          </span>
        </div>
      )}

      {/* Main Scrollable Canvas */}
      {viewOrientation === 'horizontal' ? (
        <div
          ref={scrollContainerRef}
          onScroll={updateVisibleRange}
          onWheel={handleWheel}
          onMouseMove={handleCanvasMouseMove}
          onMouseLeave={handleCanvasMouseLeave}
          className="flex-1 overflow-auto chrono-scroll relative isolate"
        >
          <div
            ref={exportRef}
            style={{ width: STICKY_HEADER_WIDTH + timelineTrackWidth }}
            className="min-h-full relative flex flex-col bg-[#F8F9FA] dark:bg-slate-950"
          >
            {/* Top Year Ruler */}
            <div className="sticky top-0 z-40 flex h-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
              <div
                style={{ width: STICKY_HEADER_WIDTH }}
                className="sticky left-0 z-50 shrink-0 flex items-center px-3 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-400"
              >
                국가 / 연도
              </div>
              <div className="relative flex-1 overflow-hidden">
                {ticks.map((year) => (
                  <div
                    key={year}
                    style={{ left: yearToX(year) }}
                    className="absolute top-0 bottom-0 flex flex-col justify-end pb-1.5 -translate-x-1/2 pointer-events-none"
                  >
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatYearShort(year)}
                    </span>
                    <div className="w-px h-2 bg-slate-300 dark:bg-slate-700 mx-auto mt-0.5" />
                  </div>
                ))}

                {/* Wavy Gap Indicators on Horizontal Ruler */}
                {horizontalScale.gaps.map((gap) => (
                  <div
                    key={`h-ruler-gap-${gap.startYear}`}
                    style={{ left: gap.startPos, width: gap.endPos - gap.startPos }}
                    title={`${gap.startYear}년 ~ ${gap.endYear}년 (${gap.skippedYears}년 공백 생략)`}
                    className="absolute top-0 bottom-0 flex flex-col items-center justify-center bg-sky-50/85 dark:bg-sky-950/60 border-x border-dashed border-[#38bdf8]/60 pointer-events-none z-10"
                  >
                    <svg width="28" height="14" viewBox="0 0 28 14" className="text-[#38bdf8]">
                      <path
                        d="M 2 5 Q 7 1, 14 5 T 26 5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 2 10 Q 7 6, 14 10 T 26 10"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="text-[9px] font-bold text-sky-700 dark:text-[#38bdf8] tabular-nums leading-none">
                      ~{gap.skippedYears}년
                    </span>
                  </div>
                ))}

                {/* Live Hovered Year Pill on Ruler */}
                {cursorX !== null && hoveredYear !== null && (
                  <div
                    style={{ left: cursorX }}
                    className="absolute top-1 -translate-x-1/2 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#38bdf8] to-[#34d399] text-slate-950 text-[11px] font-bold tabular-nums shadow pointer-events-none z-30"
                  >
                    {formatYear(hoveredYear)}
                  </div>
                )}
              </div>
            </div>

            {/* Contemporary Vertical Guideline across all tracks */}
            {cursorX !== null && (
              <div
                style={{ left: STICKY_HEADER_WIDTH + cursorX }}
                className="pointer-events-none absolute top-10 bottom-0 w-px border-l border-dashed border-[#38bdf8]/80 z-20"
              />
            )}

            {/* Country Track Lanes */}
            <div
              ref={lanesRef}
              className="flex-1 relative divide-y divide-slate-200/80 dark:divide-slate-800"
            >
              {visibleTracks.map((track, trackIdx) => {
                const layout = trackLayouts.get(track.id) || { placed: [], rowCount: 1 };
                const laneHeight = horizontalLaneMetrics.heights[trackIdx] ?? 140;

                return (
                  <div key={track.id} className="flex relative" style={{ height: laneHeight }}>
                    {/* Sticky Left Country Header (Draggable to reorder) */}
                    <div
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
                      title="드래그하여 트랙 순서 변경"
                      style={{
                        width: STICKY_HEADER_WIDTH,
                        borderLeftColor: track.color.accent,
                      }}
                      className={`sticky left-0 z-30 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 border-l-4 px-2.5 py-3 flex flex-col justify-between shadow-[2px_0_8px_-4px_rgba(15,23,42,0.12)] cursor-grab active:cursor-grabbing transition-all ${
                        dragOverTrackId === track.id && draggedTrackId !== track.id
                          ? 'ring-2 ring-inset ring-blue-500 bg-blue-50/70 dark:bg-blue-950/50'
                          : ''
                      } ${draggedTrackId === track.id ? 'opacity-50' : ''}`}
                    >
                      <div>
                        <div className="flex items-center gap-1">
                          <GripVertical className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: track.color.accent }}
                          />
                          <span className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate">
                            {track.name}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 tabular-nums mt-0.5 pl-4 block">
                          사건 {layout.placed.length}개
                        </span>
                      </div>

                      {mode === 'edit' && (
                        <button
                          onClick={() => openNewEventDrawer({ trackId: track.id })}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          사건 추가
                        </button>
                      )}
                    </div>

                    {/* Track Lane Canvas */}
                    <div
                      onDoubleClick={(e) => handleLaneDoubleClick(track.id, e)}
                      style={{
                        backgroundColor: darkMode ? track.color.darkPastel : track.color.pastel,
                      }}
                      className="relative flex-1 transition-colors"
                    >
                      {/* Subtle background vertical tick lines */}
                      {ticks.map((year) => (
                        <div
                          key={year}
                          style={{ left: yearToX(year) }}
                          className="absolute top-0 bottom-0 w-px bg-slate-300/40 dark:bg-slate-700/30 pointer-events-none z-0"
                        />
                      ))}

                      {/* Event Cards */}
                      {layout.placed.map(
                        ({ event, x, row, cardWidth: w, isStretchedDuration }) => (
                          <div
                            key={event.id}
                            style={{
                              left: x,
                              top: 16 + row * rowHeight,
                              width: w,
                            }}
                            className={`absolute ${
                              selectedEventId === event.id ? 'z-[26]' : 'z-10 hover:z-[25]'
                            }`}
                          >
                            {isStretchedDuration ? (
                              /* Span bar with start & end pins matching exact startYear–endYear */
                              <div className="absolute -top-2 left-0 right-0 flex items-center pointer-events-none z-20">
                                <div
                                  style={{ backgroundColor: track.color.accent }}
                                  className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white dark:ring-slate-900"
                                />
                                <div
                                  style={
                                    event.isApproximate
                                      ? { borderColor: track.color.accent }
                                      : { backgroundColor: track.color.accent }
                                  }
                                  className={
                                    event.isApproximate
                                      ? 'h-0 border-t-2 border-dashed flex-1 opacity-75'
                                      : 'h-0.5 flex-1 opacity-75'
                                  }
                                />
                                <div
                                  style={{ backgroundColor: track.color.accent }}
                                  className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white dark:ring-slate-900"
                                />
                              </div>
                            ) : (
                              /* Single pin dot connecting to timeline axis */
                              <div
                                style={{ backgroundColor: track.color.accent }}
                                className="w-2 h-2 rounded-full absolute -top-1 left-2 ring-2 ring-white dark:ring-slate-900 z-20"
                              />
                            )}
                            <EventCard
                              event={event}
                              track={track}
                              isSelected={
                                selectedEventId === event.id || connectFromId === event.id
                              }
                              isHighlighted={highlightedEventId === event.id}
                              zoomLevel={zoomLevel}
                              disableEditDrawer={connectMode}
                              onSelect={() => handleCardSelect(event.id)}
                            />
                          </div>
                        )
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Multi-Track Spanning Event Cards Overlay (Horizontal) */}
              {horizontalMultiEvents.length > 0 && (
                <div
                  style={{ left: STICKY_HEADER_WIDTH }}
                  className="pointer-events-none absolute top-0 bottom-0 right-0 z-[15]"
                >
                  {horizontalMultiEvents.map(
                    ({ event, tracks, x, top, width, height, isStretchedDuration }) => {
                      const primaryTrack = tracks[0];
                      const gradient = `linear-gradient(90deg, ${tracks
                        .map((t) => t.color.accent)
                        .join(', ')})`;
                      return (
                        <div
                          key={event.id}
                          style={{
                            left: x,
                            top,
                            width,
                            minHeight: height,
                          }}
                          className={`absolute flex flex-col pointer-events-auto ${
                            selectedEventId === event.id ? 'z-[26]' : 'z-[15] hover:z-[25]'
                          }`}
                        >
                          {isStretchedDuration ? (
                            <div className="absolute -top-2 left-0 right-0 flex items-center pointer-events-none z-20">
                              <div
                                style={{ backgroundColor: primaryTrack.color.accent }}
                                className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white dark:ring-slate-900"
                              />
                              <div
                                style={
                                  event.isApproximate
                                    ? { borderColor: primaryTrack.color.accent }
                                    : { background: gradient }
                                }
                                className={
                                  event.isApproximate
                                    ? 'h-0 border-t-2 border-dashed flex-1 opacity-85'
                                    : 'h-0.5 flex-1 opacity-85'
                                }
                              />
                              <div
                                style={{
                                  backgroundColor: tracks[tracks.length - 1].color.accent,
                                }}
                                className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white dark:ring-slate-900"
                              />
                            </div>
                          ) : (
                            <div
                              style={{ background: gradient }}
                              className="w-2.5 h-2.5 rounded-full absolute -top-1 left-2 ring-2 ring-white dark:ring-slate-900 z-20"
                            />
                          )}
                          <EventCard
                            event={event}
                            track={primaryTrack}
                            tracks={tracks}
                            isSelected={
                              selectedEventId === event.id || connectFromId === event.id
                            }
                            isHighlighted={highlightedEventId === event.id}
                            zoomLevel={zoomLevel}
                            fillHeight={true}
                            disableEditDrawer={connectMode}
                            onSelect={() => handleCardSelect(event.id)}
                          />
                        </div>
                      );
                    }
                  )}
                </div>
              )}

              {/* Causal Relation Arrows SVG Overlay (Horizontal) */}
              {renderRelationsSvg(
                'horizontal',
                horizontalEventBounds,
                timelineTrackWidth,
                totalHorizontalHeight
              )}

              {visibleTracks.length === 0 && (
                <div className="p-12 text-center text-slate-400 text-sm">
                  표시할 국가 트랙이 없습니다. 좌측 사이드바에서 트랙을 활성화하거나 추가해 주세요.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Vertical Multi-Track Chronological View */
        <div
          ref={scrollContainerRef}
          onScroll={updateVisibleRange}
          onWheel={handleWheel}
          onMouseMove={handleCanvasMouseMove}
          onMouseLeave={handleCanvasMouseLeave}
          className="flex-1 overflow-auto chrono-scroll relative isolate"
        >
          <div
            ref={exportRef}
            style={{
              width: totalVerticalWidth,
              minWidth: '100%',
              height: VERTICAL_TOP_HEADER_HEIGHT + verticalTimelineHeight,
            }}
            className="relative flex flex-col bg-[#F8F9FA] dark:bg-slate-950"
          >
            {/* Sticky Top Country Track Headers */}
            <div
              style={{ height: VERTICAL_TOP_HEADER_HEIGHT }}
              className="sticky top-0 z-40 flex bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800"
            >
              <div
                style={{ width: VERTICAL_RULER_WIDTH }}
                className="sticky left-0 z-50 shrink-0 flex items-center justify-center px-2 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-400"
              >
                연도 / 국가
              </div>

              <div className="flex flex-1 divide-x divide-slate-200/80 dark:divide-slate-800">
                {visibleTracks.map((track) => {
                  const layout = verticalTrackLayouts.get(track.id);
                  const laneWidth = layout?.laneWidth ?? verticalColCardWidth + 32;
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
                      title="드래그하여 트랙 순서 변경"
                      style={{
                        width: laneWidth,
                        minWidth: laneWidth,
                        borderTopColor: track.color.accent,
                      }}
                      className={`shrink-0 border-t-4 px-3 py-2 flex items-center justify-between gap-2 bg-white dark:bg-slate-900 cursor-grab active:cursor-grabbing transition-all ${
                        dragOverTrackId === track.id && draggedTrackId !== track.id
                          ? 'ring-2 ring-inset ring-blue-500 bg-blue-50/70 dark:bg-blue-950/50'
                          : ''
                      } ${draggedTrackId === track.id ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <GripVertical className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: track.color.accent }}
                        />
                        <span className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate">
                          {track.name}
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                          ({layout?.placed.length ?? 0})
                        </span>
                      </div>

                      {mode === 'edit' && (
                        <button
                          onClick={() => openNewEventDrawer({ trackId: track.id })}
                          title={`${track.name} 트랙에 사건 추가`}
                          className="p-1 rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Contemporary Horizontal Guideline across all vertical tracks */}
            {cursorY !== null && (
              <div
                style={{ top: VERTICAL_TOP_HEADER_HEIGHT + cursorY }}
                className="pointer-events-none absolute left-0 right-0 h-px border-t border-dashed border-[#38bdf8]/80 z-20"
              />
            )}

            {/* Body: Left Sticky Year Ruler + Separated Country Track Columns */}
            <div className="flex flex-1 relative">
              {/* Left Sticky Year Ruler */}
              <div
                style={{ width: VERTICAL_RULER_WIDTH, height: verticalTimelineHeight }}
                className="sticky left-0 z-30 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-[2px_0_8px_-4px_rgba(15,23,42,0.12)] relative"
              >
                {ticks.map((year) => (
                  <div
                    key={year}
                    style={{ top: yearToY(year) }}
                    className="absolute left-0 right-0 -translate-y-1/2 flex items-center justify-end pr-2 gap-1.5 pointer-events-none"
                  >
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatYearShort(year)}
                    </span>
                    <div className="w-2 h-px bg-slate-300 dark:bg-slate-700" />
                  </div>
                ))}

                {/* Wavy Gap Indicators on Vertical Ruler */}
                {verticalScale.gaps.map((gap) => (
                  <div
                    key={`v-ruler-gap-${gap.startYear}`}
                    style={{ top: gap.startPos, height: gap.endPos - gap.startPos }}
                    title={`${gap.startYear}년 ~ ${gap.endYear}년 (${gap.skippedYears}년 공백 생략)`}
                    className="absolute left-0 right-0 flex flex-col items-center justify-center bg-sky-50/85 dark:bg-sky-950/60 border-y border-dashed border-[#38bdf8]/60 pointer-events-none z-10"
                  >
                    <svg width="28" height="14" viewBox="0 0 28 14" className="text-[#38bdf8]">
                      <path
                        d="M 2 5 Q 7 1, 14 5 T 26 5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 2 10 Q 7 6, 14 10 T 26 10"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="text-[9px] font-bold text-sky-700 dark:text-[#38bdf8] tabular-nums leading-none mt-0.5">
                      ~{gap.skippedYears}년
                    </span>
                  </div>
                ))}

                {cursorY !== null && hoveredYear !== null && (
                  <div
                    style={{ top: cursorY }}
                    className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#38bdf8] to-[#34d399] text-slate-950 text-[11px] font-bold tabular-nums shadow pointer-events-none z-40 whitespace-nowrap"
                  >
                    {formatYear(hoveredYear)}
                  </div>
                )}
              </div>

              {/* Track Columns */}
              <div
                ref={lanesRef}
                className="flex flex-1 divide-x divide-slate-200/80 dark:divide-slate-800 relative z-0"
              >
                {visibleTracks.map((track) => {
                  const layout = verticalTrackLayouts.get(track.id) || {
                    placed: [],
                    colCount: 1,
                    laneWidth: verticalColCardWidth + 32,
                  };

                  return (
                    <div
                      key={track.id}
                      onDoubleClick={(e) => handleVerticalLaneDoubleClick(track.id, e)}
                      style={{
                        width: layout.laneWidth,
                        minWidth: layout.laneWidth,
                        height: verticalTimelineHeight,
                        backgroundColor: darkMode ? track.color.darkPastel : track.color.pastel,
                      }}
                      className="shrink-0 relative transition-colors"
                    >
                      {/* Horizontal Year Gridlines */}
                      {ticks.map((year) => (
                        <div
                          key={year}
                          style={{ top: yearToY(year) }}
                          className="absolute left-0 right-0 h-px bg-slate-300/40 dark:bg-slate-700/30 pointer-events-none z-0"
                        />
                      ))}

                      {/* Event Cards */}
                      {layout.placed.map(
                        ({ event, y, col, cardHeight: h, isStretchedDuration }) => (
                          <div
                            key={event.id}
                            style={{
                              top: y,
                              left: 14 + col * (verticalColCardWidth + 12),
                              width: verticalColCardWidth,
                              minHeight: isStretchedDuration ? h : undefined,
                            }}
                            className={`absolute flex flex-col ${
                              selectedEventId === event.id ? 'z-[26]' : 'z-10 hover:z-[25]'
                            }`}
                          >
                            {isStretchedDuration ? (
                              <div className="absolute -left-2.5 top-0 bottom-0 flex flex-col items-center pointer-events-none z-20">
                                <div
                                  style={{ backgroundColor: track.color.accent }}
                                  className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white dark:ring-slate-900"
                                />
                                <div
                                  style={
                                    event.isApproximate
                                      ? { borderColor: track.color.accent }
                                      : { backgroundColor: track.color.accent }
                                  }
                                  className={
                                    event.isApproximate
                                      ? 'w-0 border-l-2 border-dashed flex-1 opacity-75'
                                      : 'w-0.5 flex-1 opacity-75'
                                  }
                                />
                                <div
                                  style={{ backgroundColor: track.color.accent }}
                                  className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white dark:ring-slate-900"
                                />
                              </div>
                            ) : (
                              <div
                                style={{ backgroundColor: track.color.accent }}
                                className="w-2 h-2 rounded-full absolute top-3 -left-1 ring-2 ring-white dark:ring-slate-900 z-20"
                              />
                            )}
                            <EventCard
                              event={event}
                              track={track}
                              isSelected={
                                selectedEventId === event.id || connectFromId === event.id
                              }
                              isHighlighted={highlightedEventId === event.id}
                              zoomLevel={zoomLevel}
                              fillHeight={isStretchedDuration}
                              disableEditDrawer={connectMode}
                              onSelect={() => handleCardSelect(event.id)}
                            />
                          </div>
                        )
                      )}
                    </div>
                  );
                })}

                {/* Multi-Track Spanning Event Cards Overlay (Vertical) */}
                {verticalMultiEvents.length > 0 && (
                  <div className="pointer-events-none absolute inset-0 z-[15]">
                    {verticalMultiEvents.map(
                      ({ event, tracks, y, left, width, height, isStretchedDuration }) => {
                        const primaryTrack = tracks[0];
                        const gradient = `linear-gradient(180deg, ${tracks
                          .map((t) => t.color.accent)
                          .join(', ')})`;
                        return (
                          <div
                            key={event.id}
                            style={{
                              top: y,
                              left,
                              width,
                              minHeight: height,
                            }}
                            className={`absolute flex flex-col pointer-events-auto ${
                              selectedEventId === event.id ? 'z-[26]' : 'z-[15] hover:z-[25]'
                            }`}
                          >
                            {isStretchedDuration ? (
                              <div className="absolute -left-2.5 top-0 bottom-0 flex flex-col items-center pointer-events-none z-20">
                                <div
                                  style={{ backgroundColor: primaryTrack.color.accent }}
                                  className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white dark:ring-slate-900"
                                />
                                <div
                                  style={
                                    event.isApproximate
                                      ? { borderColor: primaryTrack.color.accent }
                                      : { background: gradient }
                                  }
                                  className={
                                    event.isApproximate
                                      ? 'w-0 border-l-2 border-dashed flex-1 opacity-85'
                                      : 'w-0.5 flex-1 opacity-85'
                                  }
                                />
                                <div
                                  style={{
                                    backgroundColor: tracks[tracks.length - 1].color.accent,
                                  }}
                                  className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white dark:ring-slate-900"
                                />
                              </div>
                            ) : (
                              <div
                                style={{ background: gradient }}
                                className="w-2.5 h-2.5 rounded-full absolute top-3 -left-1 ring-2 ring-white dark:ring-slate-900 z-20"
                              />
                            )}
                            <EventCard
                              event={event}
                              track={primaryTrack}
                              tracks={tracks}
                              isSelected={
                                selectedEventId === event.id || connectFromId === event.id
                              }
                              isHighlighted={highlightedEventId === event.id}
                              zoomLevel={zoomLevel}
                              fillHeight={isStretchedDuration}
                              disableEditDrawer={connectMode}
                              onSelect={() => handleCardSelect(event.id)}
                            />
                          </div>
                        );
                      }
                    )}
                  </div>
                )}

                {/* Causal Relation Arrows SVG Overlay (Vertical) */}
                {renderRelationsSvg(
                  'vertical',
                  verticalEventBounds,
                  Math.max(480, totalVerticalWidth - VERTICAL_RULER_WIDTH),
                  verticalTimelineHeight
                )}

                {visibleTracks.length === 0 && (
                  <div className="p-12 text-center text-slate-400 text-sm flex-1">
                    표시할 국가 트랙이 없습니다. 좌측 사이드바에서 트랙을 활성화하거나 추가해 주세요.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
