import { HistoryEvent } from '../types/timeline';

export interface CompressedGap {
  startYear: number;
  endYear: number;
  startPos: number;
  endPos: number;
  skippedYears: number;
}

interface ScaleSegment {
  startYear: number;
  endYear: number;
  startPos: number;
  endPos: number;
  isGap: boolean;
}

export interface TimelineScale {
  yearToPos: (year: number) => number;
  posToYear: (pos: number) => number;
  gaps: CompressedGap[];
  contentSpan: number; // total pixel length from minYear to maxYear + 2*padding
}

const GAP_BREAK_PX = 64;

export function buildTimelineScale(params: {
  events: HistoryEvent[];
  minYear: number;
  maxYear: number;
  pixelsPerYear: number;
  padding: number;
  compressGaps: boolean;
}): TimelineScale {
  const { events, minYear, maxYear, pixelsPerYear, padding, compressGaps } = params;

  if (!compressGaps || events.length < 2) {
    const contentSpan = (maxYear - minYear) * pixelsPerYear + padding * 2;
    return {
      yearToPos: (year: number) => padding + (year - minYear) * pixelsPerYear,
      posToYear: (pos: number) => Math.round(minYear + (pos - padding) / pixelsPerYear),
      gaps: [],
      contentSpan,
    };
  }

  // Merge occupied event intervals (with small breathing margin around each event)
  const marginYears = Math.max(12, Math.round(60 / Math.max(1, pixelsPerYear)));
  const rawIntervals: [number, number][] = events
    .map((e): [number, number] => [
      Math.max(minYear, e.startYear - marginYears),
      Math.min(maxYear, (e.endYear && e.endYear > e.startYear ? e.endYear : e.startYear) + marginYears),
    ])
    .sort((a, b) => a[0] - b[0]);

  const merged: [number, number][] = [];
  for (const [s, e] of rawIntervals) {
    const last = merged[merged.length - 1];
    if (!last || s > last[1]) {
      merged.push([s, e]);
    } else {
      last[1] = Math.max(last[1], e);
    }
  }

  // Detect large empty gaps between occupied clusters
  // Trigger when gap is >= 60 years AND would otherwise take >= 280px of blank canvas
  const rawGaps: [number, number][] = [];
  for (let i = 0; i < merged.length - 1; i++) {
    const gapStart = merged[i][1];
    const gapEnd = merged[i + 1][0];
    const gapYears = gapEnd - gapStart;
    if (gapYears >= 60 && gapYears * pixelsPerYear >= 280) {
      rawGaps.push([gapStart, gapEnd]);
    }
  }

  if (rawGaps.length === 0) {
    const contentSpan = (maxYear - minYear) * pixelsPerYear + padding * 2;
    return {
      yearToPos: (year: number) => padding + (year - minYear) * pixelsPerYear,
      posToYear: (pos: number) => Math.round(minYear + (pos - padding) / pixelsPerYear),
      gaps: [],
      contentSpan,
    };
  }

  // Build alternating normal & compressed-gap segments
  const segments: ScaleSegment[] = [];
  const gaps: CompressedGap[] = [];
  let cursorYear = minYear;
  let cursorPos = padding;

  for (const [gapStart, gapEnd] of rawGaps) {
    if (gapStart > cursorYear) {
      const normalPx = (gapStart - cursorYear) * pixelsPerYear;
      segments.push({
        startYear: cursorYear,
        endYear: gapStart,
        startPos: cursorPos,
        endPos: cursorPos + normalPx,
        isGap: false,
      });
      cursorPos += normalPx;
    }

    const gapSeg: ScaleSegment = {
      startYear: gapStart,
      endYear: gapEnd,
      startPos: cursorPos,
      endPos: cursorPos + GAP_BREAK_PX,
      isGap: true,
    };
    segments.push(gapSeg);
    gaps.push({
      startYear: gapStart,
      endYear: gapEnd,
      startPos: gapSeg.startPos,
      endPos: gapSeg.endPos,
      skippedYears: gapEnd - gapStart,
    });

    cursorPos += GAP_BREAK_PX;
    cursorYear = gapEnd;
  }

  if (maxYear > cursorYear) {
    const tailPx = (maxYear - cursorYear) * pixelsPerYear;
    segments.push({
      startYear: cursorYear,
      endYear: maxYear,
      startPos: cursorPos,
      endPos: cursorPos + tailPx,
      isGap: false,
    });
    cursorPos += tailPx;
  }

  const contentSpan = cursorPos + padding;

  const yearToPos = (year: number): number => {
    if (year <= minYear) {
      return padding + (year - minYear) * pixelsPerYear;
    }
    for (const seg of segments) {
      if (year <= seg.endYear) {
        const spanYears = seg.endYear - seg.startYear;
        if (spanYears <= 0) return seg.startPos;
        const ratio = (year - seg.startYear) / spanYears;
        return seg.startPos + ratio * (seg.endPos - seg.startPos);
      }
    }
    const last = segments[segments.length - 1];
    return last.endPos + (year - last.endYear) * pixelsPerYear;
  };

  const posToYear = (pos: number): number => {
    if (pos <= padding) {
      return Math.round(minYear + (pos - padding) / pixelsPerYear);
    }
    for (const seg of segments) {
      if (pos <= seg.endPos) {
        const spanPx = seg.endPos - seg.startPos;
        if (spanPx <= 0) return Math.round(seg.startYear);
        const ratio = (pos - seg.startPos) / spanPx;
        return Math.round(seg.startYear + ratio * (seg.endYear - seg.startYear));
      }
    }
    const last = segments[segments.length - 1];
    return Math.round(last.endYear + (pos - last.endPos) / pixelsPerYear);
  };

  return { yearToPos, posToYear, gaps, contentSpan };
}
