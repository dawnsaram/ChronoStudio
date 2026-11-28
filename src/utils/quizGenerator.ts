import {
  ContemporaryQuizQuestion,
  getEventTrackIds,
  HistoryEvent,
  MapQuizQuestion,
  OrderingQuizQuestion,
  Project,
  QuizConfig,
  QuizQuestion,
} from '../types/timeline';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildOrderingQuestion(pool: HistoryEvent[], index: number): OrderingQuizQuestion | null {
  if (pool.length < 4) return null;
  // Pick 4 events with distinct startYears if possible
  const shuffled = shuffle(pool);
  const picked: HistoryEvent[] = [];
  const usedYears = new Set<number>();
  for (const ev of shuffled) {
    if (!usedYears.has(ev.startYear)) {
      picked.push(ev);
      usedYears.add(ev.startYear);
    }
    if (picked.length === 4) break;
  }
  if (picked.length < 4) return null;

  const sorted = [...picked].sort((a, b) => a.startYear - b.startYear);
  let displayOrder = shuffle(picked);
  // Avoid starting already completely sorted
  if (displayOrder.every((e, i) => e.id === sorted[i].id)) {
    displayOrder = [...displayOrder.slice(1), displayOrder[0]];
  }

  return {
    id: `q-order-${index}-${Date.now()}`,
    type: 'ordering',
    prompt: '다음 4개의 역사 사건을 시간 순서(오래된 사건 → 최근 사건)대로 배열하세요.',
    events: displayOrder,
    correctOrderIds: sorted.map((e) => e.id),
    primaryEventId: sorted[0].id,
  };
}

function buildContemporaryQuestion(
  pool: HistoryEvent[],
  project: Project,
  index: number
): ContemporaryQuizQuestion | null {
  if (pool.length < 4) return null;

  const trackMap = new Map(project.tracks.map((t) => [t.id, t.name]));
  const candidates = shuffle(pool);

  for (const anchor of candidates) {
    // Find events from other tracks within ±45 years
    const otherTrackEvents = pool.filter((e) => e.trackId !== anchor.trackId);
    const closeMatches = otherTrackEvents.filter(
      (e) => Math.abs(e.startYear - anchor.startYear) <= 45
    );
    const farDistractors = pool.filter(
      (e) => e.id !== anchor.id && Math.abs(e.startYear - anchor.startYear) > 55
    );

    if (closeMatches.length > 0 && farDistractors.length >= 3) {
      const correct = shuffle(closeMatches)[0];
      const distractors = shuffle(farDistractors.filter((d) => d.id !== correct.id)).slice(0, 3);
      if (distractors.length < 3) continue;

      const options = shuffle([correct, ...distractors]);
      return {
        id: `q-contemp-${index}-${Date.now()}`,
        type: 'contemporary',
        prompt: `다음 기준 사건과 가장 가까운 시기(±45년 이내)에 다른 지역에서 일어난 사건은?`,
        anchorEvent: anchor,
        anchorTrackName: trackMap.get(anchor.trackId) || '',
        options,
        correctEventId: correct.id,
        primaryEventId: anchor.id,
      };
    }
  }
  return null;
}

function buildMapQuestion(pool: HistoryEvent[], index: number): MapQuizQuestion | null {
  const located = pool.filter((e) => e.location);
  if (located.length < 1 || pool.length < 4) return null;

  const target = shuffle(located)[0];
  const distractors = shuffle(pool.filter((e) => e.id !== target.id)).slice(0, 3);
  if (distractors.length < 3) return null;

  return {
    id: `q-map-${index}-${Date.now()}`,
    type: 'map',
    prompt: '지도에 표시된 위치와 연도 힌트를 보고 해당하는 역사 사건을 선택하세요.',
    targetEvent: target,
    options: shuffle([target, ...distractors]),
    correctEventId: target.id,
    primaryEventId: target.id,
  };
}

export function generateQuizQuestions(project: Project, config: QuizConfig): QuizQuestion[] {
  const pool = project.events.filter((e) =>
    getEventTrackIds(e).some((id) => config.selectedTrackIds.includes(id))
  );
  if (pool.length < 4 || config.questionTypes.length === 0) return [];

  const questions: QuizQuestion[] = [];
  const usedSignatures = new Set<string>();
  let attempts = 0;

  while (questions.length < config.questionCount && attempts < config.questionCount * 10) {
    attempts++;
    const type = config.questionTypes[attempts % config.questionTypes.length];
    let q: QuizQuestion | null = null;

    if (type === 'ordering') {
      q = buildOrderingQuestion(pool, questions.length);
    } else if (type === 'contemporary') {
      q = buildContemporaryQuestion(pool, project, questions.length);
    } else if (type === 'map') {
      q = buildMapQuestion(pool, questions.length);
    }

    if (!q) continue;

    const sig =
      q.type === 'ordering'
        ? `ord:${q.correctOrderIds.join(',')}`
        : q.type === 'contemporary'
          ? `con:${q.anchorEvent.id}:${q.correctEventId}`
          : `map:${q.targetEvent.id}`;

    if (!usedSignatures.has(sig)) {
      usedSignatures.add(sig);
      questions.push(q);
    }
  }

  return questions;
}
