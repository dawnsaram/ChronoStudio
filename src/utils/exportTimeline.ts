import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { CountryTrack, getEventTrackIds, HistoryEvent, Project } from '../types/timeline';
import { formatEventDate, formatYear } from './yearFormat';
import { renderMarkdownToHtml } from './simpleMarkdown';

export interface ExportFilterOptions {
  selectedTags?: string[];
  searchQuery?: string;
  reviewOnly?: boolean;
  darkMode?: boolean;
}

interface ExportRow {
  yearLabel: string;
  isMulti: boolean;
  multiEvent?: {
    event: HistoryEvent;
    tracks: CountryTrack[];
    minIdx: number;
    maxIdx: number;
  };
  singleCells: Map<number, HistoryEvent>;
  startYear: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildExportRows(
  visibleTracks: CountryTrack[],
  events: HistoryEvent[]
): ExportRow[] {
  const visibleIndexMap = new Map<string, number>();
  visibleTracks.forEach((t, idx) => visibleIndexMap.set(t.id, idx));

  const sorted = [...events].sort((a, b) => {
    if (a.startYear !== b.startYear) return a.startYear - b.startYear;
    const aEnd = a.endYear ?? a.startYear;
    const bEnd = b.endYear ?? b.startYear;
    if (aEnd !== bEnd) return aEnd - bEnd;
    const aIdx = visibleIndexMap.get(a.trackId) ?? 999;
    const bIdx = visibleIndexMap.get(b.trackId) ?? 999;
    return aIdx - bIdx;
  });

  const rows: ExportRow[] = [];

  for (const ev of sorted) {
    const indices = getEventTrackIds(ev)
      .map((id) => visibleIndexMap.get(id))
      .filter((idx): idx is number => idx !== undefined)
      .sort((a, b) => a - b);

    if (indices.length === 0) continue;

    if (indices.length >= 2) {
      const tracks = indices.map((idx) => visibleTracks[idx]);
      rows.push({
        yearLabel: formatEventDate(ev),
        isMulti: true,
        multiEvent: {
          event: ev,
          tracks,
          minIdx: indices[0],
          maxIdx: indices[indices.length - 1],
        },
        singleCells: new Map(),
        startYear: ev.startYear,
      });
    } else {
      const colIdx = indices[0];
      const prev = rows[rows.length - 1];
      if (
        prev &&
        !prev.isMulti &&
        prev.startYear === ev.startYear &&
        !prev.singleCells.has(colIdx) &&
        !ev.isApproximate
      ) {
        prev.singleCells.set(colIdx, ev);
      } else {
        const singleCells = new Map<number, HistoryEvent>();
        singleCells.set(colIdx, ev);
        rows.push({
          yearLabel: formatEventDate(ev),
          isMulti: false,
          singleCells,
          startYear: ev.startYear,
        });
      }
    }
  }

  return rows;
}

function renderCardHtml(
  ev: HistoryEvent,
  tracks: CountryTrack[],
  darkMode: boolean
): string {
  const primary = tracks[0];
  const isMulti = tracks.length > 1;
  const isApprox = Boolean(ev.isApproximate);

  const cardBg = darkMode ? '#1e293b' : '#ffffff';
  const titleColor = darkMode ? '#f8fafc' : '#0f172a';
  const bodyColor = darkMode ? '#cbd5e1' : '#475569';
  const mutedColor = darkMode ? '#94a3b8' : '#64748b';
  const tagBg = darkMode ? '#334155' : '#f1f5f9';
  const tagColor = darkMode ? '#e2e8f0' : '#475569';
  const borderColor = isApprox
    ? darkMode
      ? '#64748b'
      : '#94a3b8'
    : darkMode
      ? '#334155'
      : '#e2e8f0';

  const borderStyle = isApprox ? `2px dashed ${borderColor}` : `1px solid ${borderColor}`;
  const leftAccent = isMulti
    ? `linear-gradient(180deg, ${tracks.map((t) => t.color.accent).join(', ')})`
    : primary.color.accent;

  const pillsHtml = isMulti
    ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;">
        ${tracks
          .map(
            (t) =>
              `<span style="background:${t.color.accent};color:#ffffff;font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;line-height:1.2;">${escapeHtml(
                t.name
              )}</span>`
          )
          .join('')}
      </div>`
    : '';

  const approxBadge = isApprox
    ? `<span style="background:${tagBg};color:${mutedColor};font-size:9px;font-weight:700;padding:1px 5px;border-radius:4px;margin-left:6px;">추정</span>`
    : '';

  const summaryHtml = ev.summary
    ? `<div style="margin-top:6px;font-size:12px;line-height:1.55;color:${bodyColor};">${renderMarkdownToHtml(
        ev.summary,
        darkMode,
        primary.color.accent
      )}</div>`
    : '';

  const tagsHtml =
    ev.tags.length > 0 || ev.location
      ? `<div style="margin-top:8px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;">
          <div style="display:flex;flex-wrap:wrap;gap:4px;">
            ${ev.tags
              .map(
                (tag) =>
                  `<span style="background:${tagBg};color:${tagColor};font-size:10px;font-weight:500;padding:2px 6px;border-radius:4px;">#${escapeHtml(
                    tag
                  )}</span>`
              )
              .join('')}
          </div>
          ${
            ev.location
              ? `<span style="font-size:10px;color:${mutedColor};">📍 ${escapeHtml(
                  ev.location.name
                )}</span>`
              : ''
          }
        </div>`
      : '';

  return `
    <div style="position:relative;border-radius:10px;background:${cardBg};border:${borderStyle};padding:10px 12px 10px 15px;box-shadow:0 1px 3px rgba(15,23,42,0.08);overflow:hidden;">
      <div style="position:absolute;left:0;top:0;bottom:0;width:4px;background:${leftAccent};"></div>
      ${pillsHtml}
      <div style="display:flex;align-items:center;flex-wrap:wrap;">
        <span style="font-size:11px;font-weight:700;color:${primary.color.accent};font-variant-numeric:tabular-nums;">${escapeHtml(
          formatEventDate(ev)
        )}</span>
        ${approxBadge}
      </div>
      <div style="margin-top:3px;font-size:13.5px;font-weight:700;line-height:1.35;color:${titleColor};word-break:break-word;">${escapeHtml(
        ev.title
      )}</div>
      ${summaryHtml}
      ${tagsHtml}
    </div>
  `;
}

function createExportBoardElement(project: Project, options: ExportFilterOptions = {}): HTMLElement {
  const darkMode = options.darkMode ?? document.documentElement.classList.contains('dark');
  const visibleTracks = [...project.tracks]
    .filter((t) => t.isVisible)
    .sort((a, b) => a.order - b.order);

  const visibleTrackIds = new Set(visibleTracks.map((t) => t.id));
  const q = (options.searchQuery || '').trim().toLowerCase();
  const selectedTags = options.selectedTags || [];

  const filteredEvents = project.events.filter((ev) => {
    if (!getEventTrackIds(ev).some((id) => visibleTrackIds.has(id))) return false;
    if (options.reviewOnly && !ev.needsReview) return false;
    if (selectedTags.length > 0 && !selectedTags.some((t) => ev.tags.includes(t))) return false;
    if (q) {
      const hay = `${ev.title} ${ev.summary} ${ev.location?.name || ''} ${ev.tags.join(' ')} ${ev.startYear} ${ev.periodLabel || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const rows = buildExportRows(visibleTracks, filteredEvents);

  const years = filteredEvents.flatMap((e) => (e.endYear ? [e.startYear, e.endYear] : [e.startYear]));
  const periodSummary =
    years.length > 0
      ? `${formatYear(Math.min(...years))} ~ ${formatYear(Math.max(...years))}`
      : '기간 없음';

  const yearColWidth = 112;
  const trackColWidth = 272;
  const boardWidth = Math.max(760, yearColWidth + Math.max(1, visibleTracks.length) * trackColWidth + 48);

  const pageBg = darkMode ? '#0f172a' : '#F8F9FA';
  const surfaceBg = darkMode ? '#1e293b' : '#ffffff';
  const borderCol = darkMode ? '#334155' : '#e2e8f0';
  const textPrimary = darkMode ? '#f8fafc' : '#0f172a';
  const textSecondary = darkMode ? '#94a3b8' : '#64748b';

  const gridCols = `${yearColWidth}px repeat(${Math.max(1, visibleTracks.length)}, ${trackColWidth}px)`;

  const headerCellsHtml = visibleTracks
    .map(
      (t) => `
      <div style="background:${surfaceBg};border-top:4px solid ${t.color.accent};border-left:1px solid ${borderCol};padding:10px 12px;display:flex;align-items:center;gap:6px;">
        <span style="width:9px;height:9px;border-radius:9999px;background:${t.color.accent};display:inline-block;flex-shrink:0;"></span>
        <span style="font-size:13px;font-weight:700;color:${textPrimary};">${escapeHtml(t.name)}</span>
      </div>
    `
    )
    .join('');

  const rowsHtml =
    rows.length > 0
      ? rows
          .map((row) => {
            const yearCell = `
              <div style="grid-column:1;background:${surfaceBg};border-top:1px solid ${borderCol};padding:12px 10px;display:flex;align-items:flex-start;justify-content:flex-end;">
                <span style="font-size:11.5px;font-weight:700;color:${textSecondary};font-variant-numeric:tabular-nums;text-align:right;line-height:1.35;">${escapeHtml(
                  row.yearLabel
                )}</span>
              </div>
            `;

            if (row.isMulti && row.multiEvent) {
              const { event, tracks, minIdx, maxIdx } = row.multiEvent;
              const cells: string[] = [];

              for (let i = 0; i < visibleTracks.length; i++) {
                const track = visibleTracks[i];
                const laneBg = darkMode ? track.color.darkPastel : track.color.pastel;
                if (i < minIdx || i > maxIdx) {
                  cells.push(
                    `<div style="grid-column:${i + 2};background:${laneBg};border-top:1px solid ${borderCol};border-left:1px solid ${borderCol};padding:8px;"></div>`
                  );
                } else if (i === minIdx) {
                  const spanBg = darkMode
                    ? 'rgba(30, 41, 59, 0.45)'
                    : 'rgba(241, 245, 249, 0.75)';
                  cells.push(
                    `<div style="grid-column:${minIdx + 2} / ${maxIdx + 3};background:${spanBg};border-top:1px solid ${borderCol};border-left:1px solid ${borderCol};padding:10px 12px;">
                      ${renderCardHtml(event, tracks, darkMode)}
                    </div>`
                  );
                }
              }

              return `<div style="display:grid;grid-template-columns:${gridCols};">${yearCell}${cells.join(
                ''
              )}</div>`;
            }

            const singleTrackCells = visibleTracks
              .map((track, idx) => {
                const ev = row.singleCells.get(idx);
                const laneBg = darkMode ? track.color.darkPastel : track.color.pastel;
                return `
                  <div style="grid-column:${idx + 2};background:${laneBg};border-top:1px solid ${borderCol};border-left:1px solid ${borderCol};padding:10px 12px;">
                    ${ev ? renderCardHtml(ev, [track], darkMode) : ''}
                  </div>
                `;
              })
              .join('');

            return `<div style="display:grid;grid-template-columns:${gridCols};">${yearCell}${singleTrackCells}</div>`;
          })
          .join('')
      : `<div style="padding:36px;text-align:center;color:${textSecondary};font-size:13px;background:${surfaceBg};border-top:1px solid ${borderCol};">표시할 사건이 없습니다.</div>`;

  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-100000px';
  wrapper.style.top = '0';
  wrapper.style.width = `${boardWidth}px`;
  wrapper.style.background = pageBg;
  wrapper.style.padding = '24px';
  wrapper.style.boxSizing = 'border-box';
  wrapper.style.fontFamily =
    '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, Roboto, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

  wrapper.innerHTML = `
    <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:16px;">
      <div>
        <div style="display:inline-flex;align-items:center;gap:6px;margin-bottom:4px;">
          <span style="width:10px;height:10px;border-radius:3px;background:linear-gradient(135deg,#38bdf8,#34d399);display:inline-block;"></span>
          <span style="font-size:11px;font-weight:700;color:#0284c7;letter-spacing:0.04em;text-transform:uppercase;">Chrono Studio</span>
        </div>
        <div style="font-size:22px;font-weight:800;color:${textPrimary};line-height:1.25;">${escapeHtml(
          project.title
        )}</div>
        <div style="margin-top:4px;font-size:12px;color:${textSecondary};font-variant-numeric:tabular-nums;">${escapeHtml(
          periodSummary
        )} · 사건 ${filteredEvents.length}개</div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;">
        ${visibleTracks
          .map(
            (t) =>
              `<span style="display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:9999px;background:${surfaceBg};border:1px solid ${borderCol};font-size:11px;font-weight:600;color:${textPrimary};">
                <span style="width:8px;height:8px;border-radius:9999px;background:${t.color.accent};display:inline-block;"></span>
                ${escapeHtml(t.name)}
              </span>`
          )
          .join('')}
      </div>
    </div>

    <div style="border:1px solid ${borderCol};border-radius:12px;overflow:hidden;box-shadow:0 2px 10px rgba(15,23,42,0.06);">
      <div style="display:grid;grid-template-columns:${gridCols};">
        <div style="background:${surfaceBg};padding:10px 12px;display:flex;align-items:center;justify-content:flex-end;font-size:11px;font-weight:700;color:${textSecondary};">연도 / 국가</div>
        ${headerCellsHtml}
      </div>
      ${rowsHtml}
    </div>
  `;

  return wrapper;
}

async function renderProjectToPngDataUrl(
  project: Project,
  options: ExportFilterOptions = {}
): Promise<string> {
  const darkMode = options.darkMode ?? document.documentElement.classList.contains('dark');
  const exportNode = createExportBoardElement(project, { ...options, darkMode });
  document.body.appendChild(exportNode);
  try {
    // Allow browser layout to settle before snapshot
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
    return await toPng(exportNode, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: darkMode ? '#0f172a' : '#F8F9FA',
    });
  } finally {
    document.body.removeChild(exportNode);
  }
}

export async function exportTimelineAsPng(
  project: Project,
  options: ExportFilterOptions = {}
): Promise<void> {
  const dataUrl = await renderProjectToPngDataUrl(project, options);
  const link = document.createElement('a');
  link.download = `${project.title.replace(/[^\w가-힣-]+/g, '_')}.png`;
  link.href = dataUrl;
  link.click();
}

export async function exportTimelineAsPdf(
  project: Project,
  options: ExportFilterOptions = {}
): Promise<void> {
  const dataUrl = await renderProjectToPngDataUrl(project, options);
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = dataUrl;
  });

  const orientation = img.width >= img.height ? 'landscape' : 'portrait';
  const pdf = new jsPDF({
    orientation,
    unit: 'px',
    format: [img.width, img.height],
  });
  pdf.addImage(dataUrl, 'PNG', 0, 0, img.width, img.height);
  pdf.save(`${project.title.replace(/[^\w가-힣-]+/g, '_')}.pdf`);
}

export function exportProjectAsJson(project: Project): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${project.title.replace(/[^\w가-힣-]+/g, '_')}.json`;
  link.click();
  URL.revokeObjectURL(url);
}
