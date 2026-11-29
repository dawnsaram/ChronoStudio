export interface EventLocation {
  name: string;
  lat: number;
  lng: number;
}

export interface TrackColor {
  accent: string;     // 진한 포인트 컬러 (예: #2563EB)
  pastel: string;     // 라이트 모드 트랙 배경 (예: #EFF6FF)
  darkPastel: string; // 다크 모드 트랙 배경 (예: rgba(37, 99, 235, 0.12))
}

export interface CountryTrack {
  id: string;
  name: string;
  color: TrackColor;
  isVisible: boolean;
  order: number;
}

export interface HistoryEvent {
  id: string;
  trackId: string;   // 대표(첫 번째) 국가 트랙 ID (하위 호환)
  trackIds?: string[]; // 2개 이상 국가가 연관된 복수 트랙 ID 배열
  title: string;
  startYear: number; // 음수는 기원전(BC), 추상적 시기의 경우 연표 배치 기준 연도
  endYear?: number;  // 기간 사건일 경우 선택
  isApproximate?: boolean; // 연도 불분명 / 추상적 시기 여부 (카드 점선 테두리)
  periodLabel?: string;    // 추상적 시기 표시 텍스트 (예: "16세기 후반", "17세기경")
  summary: string;
  tags: string[];
  imageUrl?: string;
  referenceUrl?: string;
  location?: EventLocation;
  needsReview: boolean;
}

export function getEventTrackIds(event: Pick<HistoryEvent, 'trackId' | 'trackIds'>): string[] {
  if (event.trackIds && event.trackIds.length > 0) {
    return event.trackIds;
  }
  return [event.trackId];
}

export interface EventRelation {
  id: string;
  fromEventId: string; // 원인 사건 ID
  toEventId: string;   // 결과 사건 ID
  label?: string;      // 선택적 인과 설명 라벨 (예: "계기", "영향")
  curveOffset?: { dx: number; dy: number }; // 사용자가 핸들로 조절한 포물선 제어점 오프셋
}

export interface Project {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  tracks: CountryTrack[];
  events: HistoryEvent[];
  relations?: EventRelation[];
}

export type WorkspaceMode = 'edit' | 'study' | 'quiz';
export type ViewOrientation = 'horizontal' | 'vertical';

export interface StudyOptions {
  hideYear: boolean;
  hideTitle: boolean;
  hideSummary: boolean;
  reviewOnly: boolean;
}

export interface DraftEventDefaults {
  trackId?: string;
  startYear?: number;
}

export type QuizQuestionType = 'ordering' | 'contemporary' | 'map';

export interface QuizConfig {
  selectedTrackIds: string[];
  questionCount: number;
  questionTypes: QuizQuestionType[];
}

export interface OrderingQuizQuestion {
  id: string;
  type: 'ordering';
  prompt: string;
  events: HistoryEvent[]; // 정답은 startYear 오름차순
  correctOrderIds: string[];
  primaryEventId: string;
}

export interface ContemporaryQuizQuestion {
  id: string;
  type: 'contemporary';
  prompt: string;
  anchorEvent: HistoryEvent;
  anchorTrackName: string;
  options: HistoryEvent[];
  correctEventId: string;
  primaryEventId: string;
}

export interface MapQuizQuestion {
  id: string;
  type: 'map';
  prompt: string;
  targetEvent: HistoryEvent;
  options: HistoryEvent[];
  correctEventId: string;
  primaryEventId: string;
}

export type QuizQuestion =
  | OrderingQuizQuestion
  | ContemporaryQuizQuestion
  | MapQuizQuestion;

export interface QuizAnswerRecord {
  questionId: string;
  isCorrect: boolean;
  userAnswer: string | string[];
}
