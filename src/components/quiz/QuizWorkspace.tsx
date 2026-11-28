import React, { useMemo, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Compass,
  GripVertical,
  MapPin,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useActiveProject, useTimelineStore } from '../../store/useTimelineStore';
import {
  getEventTrackIds,
  QuizAnswerRecord,
  QuizQuestion,
  QuizQuestionType,
} from '../../types/timeline';
import { generateQuizQuestions } from '../../utils/quizGenerator';
import { formatEventDate } from '../../utils/yearFormat';

const quizPinIcon = L.divIcon({
  className: 'chrono-quiz-pin',
  html: `<div style="width:22px;height:22px;border-radius:9999px;background:#EF4444;border:3px solid #fff;box-shadow:0 0 0 6px rgba(239,68,68,0.3);"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

const QUESTION_TYPE_META: { id: QuizQuestionType; label: string; desc: string }[] = [
  { id: 'ordering', label: '순서 맞추기', desc: '4개 사건을 오래된 순으로 정렬' },
  { id: 'contemporary', label: '동시대 사건 매칭', desc: '기준 사건과 같은 시기의 타국 사건 찾기' },
  { id: 'map', label: '지도 위치 퀴즈', desc: '지도 핀과 연도 힌트로 사건 맞추기' },
];

export const QuizWorkspace: React.FC = () => {
  const project = useActiveProject();
  const { jumpToEventInStudyMode } = useTimelineStore();

  // Setup state
  const [selectedTrackIds, setSelectedTrackIds] = useState<string[]>(() =>
    project.tracks.map((t) => t.id)
  );
  const [questionCount, setQuestionCount] = useState(5);
  const [questionTypes, setQuestionTypes] = useState<QuizQuestionType[]>([
    'ordering',
    'contemporary',
    'map',
  ]);

  // Active quiz state
  const [phase, setPhase] = useState<'setup' | 'playing' | 'result'>('setup');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>([]);

  // Per-question interaction state
  const [orderingIds, setOrderingIds] = useState<string[]>([]);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [submittedCurrent, setSubmittedCurrent] = useState(false);

  const trackNameMap = useMemo(
    () => new Map(project.tracks.map((t) => [t.id, t])),
    [project.tracks]
  );

  const eligibleEventsCount = useMemo(
    () =>
      project.events.filter((e) =>
        getEventTrackIds(e).some((id) => selectedTrackIds.includes(id))
      ).length,
    [project.events, selectedTrackIds]
  );

  const initQuestionState = (q: QuizQuestion) => {
    setSubmittedCurrent(false);
    setSelectedOptionId(null);
    if (q.type === 'ordering') {
      setOrderingIds(q.events.map((e) => e.id));
    } else {
      setOrderingIds([]);
    }
  };

  const handleStartQuiz = () => {
    const generated = generateQuizQuestions(project, {
      selectedTrackIds,
      questionCount,
      questionTypes,
    });
    if (generated.length === 0) {
      alert('선택한 조건으로 생성할 수 있는 문제가 부족합니다. 국가나 문제 유형을 더 선택해 주세요.');
      return;
    }
    setQuestions(generated);
    setCurrentIdx(0);
    setAnswers([]);
    initQuestionState(generated[0]);
    setPhase('playing');
  };

  const currentQuestion = questions[currentIdx];

  const moveOrderingItem = (from: number, to: number) => {
    if (submittedCurrent || to < 0 || to >= orderingIds.length) return;
    setOrderingIds((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return copy;
    });
  };

  const handleSubmitCurrent = () => {
    if (!currentQuestion || submittedCurrent) return;
    let isCorrect = false;
    let userAnswer: string | string[] = '';

    if (currentQuestion.type === 'ordering') {
      isCorrect = currentQuestion.correctOrderIds.every((id, idx) => orderingIds[idx] === id);
      userAnswer = orderingIds;
    } else {
      if (!selectedOptionId) return;
      isCorrect = selectedOptionId === currentQuestion.correctEventId;
      userAnswer = selectedOptionId;
    }

    setSubmittedCurrent(true);
    setAnswers((prev) => [
      ...prev,
      { questionId: currentQuestion.id, isCorrect, userAnswer },
    ]);
  };

  const handleNext = () => {
    if (currentIdx + 1 >= questions.length) {
      setPhase('result');
    } else {
      const next = currentIdx + 1;
      setCurrentIdx(next);
      initQuestionState(questions[next]);
    }
  };

  const toggleTrack = (id: string) => {
    setSelectedTrackIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const toggleType = (type: QuizQuestionType) => {
    setQuestionTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  // Phase 1: Setup Screen
  if (phase === 'setup') {
    return (
      <div className="flex-1 overflow-y-auto chrono-scroll bg-[#F8F9FA] dark:bg-slate-950 p-4 md:p-8">
        <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 md:p-8 space-y-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-[#38bdf8] bg-sky-50 dark:bg-sky-950/60 px-2.5 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5 text-[#34d399]" />
              집중 퀴즈 모드
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              연표 데이터 기반 자동 퀴즈
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              현재 프로젝트(<strong>{project.title}</strong>)의 사건으로 순서·동시대·지도 퀴즈를 자동 출제합니다.
            </p>
          </div>

          {/* Track Selection */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                출제 대상 국가 트랙
              </label>
              <span className="text-xs text-slate-400 tabular-nums">
                선택된 사건 {eligibleEventsCount}개
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {project.tracks.map((track) => {
                const active = selectedTrackIds.includes(track.id);
                return (
                  <button
                    key={track.id}
                    onClick={() => toggleTrack(track.id)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium border transition-all ${
                      active
                        ? 'bg-slate-900 dark:bg-blue-600 text-white border-transparent shadow-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: track.color.accent }}
                    />
                    {track.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question Types */}
          <div className="space-y-2.5">
            <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              문제 유형 선택
            </label>
            <div className="grid sm:grid-cols-3 gap-2.5">
              {QUESTION_TYPE_META.map((item) => {
                const active = questionTypes.includes(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => toggleType(item.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      active
                        ? 'border-[#38bdf8] bg-sky-50/70 dark:bg-sky-950/40'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 opacity-70'
                    }`}
                  >
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">
                      {item.label}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {item.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question Count */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                문제 수
              </label>
              <span className="text-sm font-bold text-sky-600 dark:text-[#38bdf8] tabular-nums">
                {questionCount}문제
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={12}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full accent-[#38bdf8] cursor-pointer"
            />
          </div>

          <button
            disabled={eligibleEventsCount < 4 || questionTypes.length === 0}
            onClick={handleStartQuiz}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-[#38bdf8] to-[#34d399] hover:brightness-105 disabled:opacity-40 text-slate-950 font-bold text-sm shadow-sm transition-all"
          >
            <Play className="w-4 h-4" />
            퀴즈 시작하기
          </button>
        </div>
      </div>
    );
  }

  // Phase 3: Results & Wrong Answer Review
  if (phase === 'result') {
    const correctCount = answers.filter((a) => a.isCorrect).length;
    const score = Math.round((correctCount / Math.max(1, questions.length)) * 100);

    return (
      <div className="flex-1 overflow-y-auto chrono-scroll bg-[#F8F9FA] dark:bg-slate-950 p-4 md:p-8">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 text-center space-y-3 shadow-sm">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Trophy className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">퀴즈 결과 요약</h2>
            <div className="text-4xl font-extrabold text-blue-600 dark:text-blue-400 tabular-nums">
              {score}점
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
              총 {questions.length}문제 중 <strong>{correctCount}문제</strong> 정답
            </p>
            <div className="pt-2 flex items-center justify-center gap-2">
              <button
                onClick={() => setPhase('setup')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-sm font-semibold hover:opacity-90"
              >
                <RotateCcw className="w-4 h-4" />
                다시 설정하고 풀기
              </button>
            </div>
          </div>

          {/* Question-by-question breakdown */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
              문항별 복습 ({questions.length})
            </h3>
            {questions.map((q, idx) => {
              const rec = answers[idx];
              const isCorrect = rec?.isCorrect;
              return (
                <div
                  key={q.id}
                  className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-slate-400">
                        문제 {idx + 1} ·{' '}
                        {q.type === 'ordering'
                          ? '순서 맞추기'
                          : q.type === 'contemporary'
                            ? '동시대 사건 매칭'
                            : '지도 위치 퀴즈'}
                      </div>
                      <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {q.type === 'ordering'
                          ? q.correctOrderIds
                              .map((id) => {
                                const ev = q.events.find((e) => e.id === id);
                                return ev ? `${ev.title}(${formatEventDate(ev)})` : '';
                              })
                              .join(' → ')
                          : q.type === 'contemporary'
                            ? `${q.anchorEvent.title}(${formatEventDate(q.anchorEvent)}) ↔ ${
                                q.options.find((o) => o.id === q.correctEventId)?.title
                              }`
                            : `${q.targetEvent.location?.name} — ${q.targetEvent.title}(${formatEventDate(
                                q.targetEvent
                              )})`}
                      </div>
                    </div>
                  </div>

                  {!isCorrect && (
                    <button
                      onClick={() => jumpToEventInStudyMode(q.primaryEventId)}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      연표에서 위치 확인하기
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Phase 2: Playing Question
  if (!currentQuestion) return null;
  const currentRecord = submittedCurrent ? answers[answers.length - 1] : null;

  return (
    <div className="flex-1 overflow-y-auto chrono-scroll bg-[#F8F9FA] dark:bg-slate-950 p-4 md:p-8">
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Progress */}
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
          <span className="tabular-nums">
            문제 {currentIdx + 1} / {questions.length}
          </span>
          <button
            onClick={() => setPhase('setup')}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            퀴즈 종료
          </button>
        </div>
        <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#38bdf8] to-[#34d399] transition-all duration-300"
            style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
          />
        </div>

        {/* Question Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 space-y-5">
          <h3 className="text-base md:text-lg font-bold text-slate-900 dark:text-white leading-snug">
            {currentQuestion.prompt}
          </h3>

          {/* Type 1: Ordering */}
          {currentQuestion.type === 'ordering' && (
            <div className="space-y-2.5">
              {orderingIds.map((evId, idx) => {
                const ev = currentQuestion.events.find((e) => e.id === evId)!;
                const track = trackNameMap.get(ev.trackId);
                const isRightSlot =
                  submittedCurrent && currentQuestion.correctOrderIds[idx] === evId;

                return (
                  <div
                    key={evId}
                    draggable={!submittedCurrent}
                    onDragStart={() => setDraggedIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedIdx !== null && draggedIdx !== idx) {
                        moveOrderingItem(draggedIdx, idx);
                      }
                      setDraggedIdx(null);
                    }}
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all ${
                      submittedCurrent
                        ? isRightSlot
                          ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30'
                          : 'border-rose-400 bg-rose-50/60 dark:bg-rose-950/30'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 cursor-grab active:cursor-grabbing'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <GripVertical className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {track && (
                            <span
                              className="text-[10px] font-bold px-1.5 py-0.5 rounded text-white"
                              style={{ backgroundColor: track.color.accent }}
                            >
                              {track.name}
                            </span>
                          )}
                          <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                            {ev.title}
                          </span>
                        </div>
                        {submittedCurrent && (
                          <div className="text-xs font-bold text-blue-600 dark:text-blue-400 tabular-nums mt-0.5">
                            {formatEventDate(ev)}
                          </div>
                        )}
                      </div>
                    </div>

                    {!submittedCurrent && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveOrderingItem(idx, idx - 1)}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === orderingIds.length - 1}
                          onClick={() => moveOrderingItem(idx, idx + 1)}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Type 2: Contemporary Matching */}
          {currentQuestion.type === 'contemporary' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 space-y-1">
                <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                  기준 사건 · {currentQuestion.anchorTrackName}
                </div>
                <div className="text-base font-bold text-slate-900 dark:text-white">
                  {currentQuestion.anchorEvent.title}
                </div>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatEventDate(currentQuestion.anchorEvent)}
                </div>
              </div>

              <div className="grid gap-2.5">
                {currentQuestion.options.map((opt) => {
                  const track = trackNameMap.get(opt.trackId);
                  const isSelected = selectedOptionId === opt.id;
                  const isCorrectOpt = opt.id === currentQuestion.correctEventId;

                  let style =
                    'border-slate-200 dark:border-slate-700 hover:border-blue-400 bg-white dark:bg-slate-800/60';
                  if (submittedCurrent) {
                    if (isCorrectOpt) {
                      style = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40';
                    } else if (isSelected) {
                      style = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40';
                    }
                  } else if (isSelected) {
                    style = 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-600';
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={submittedCurrent}
                      onClick={() => setSelectedOptionId(opt.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${style}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {track && (
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded text-white shrink-0"
                            style={{ backgroundColor: track.color.accent }}
                          >
                            {track.name}
                          </span>
                        )}
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {opt.title}
                        </span>
                      </div>
                      {submittedCurrent && (
                        <span className="text-xs font-bold text-slate-500 tabular-nums shrink-0">
                          {formatEventDate(opt)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Type 3: Map Location Quiz */}
          {currentQuestion.type === 'map' && currentQuestion.targetEvent.location && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-900">
                <span className="flex items-center gap-1.5 font-semibold">
                  <MapPin className="w-3.5 h-3.5" />
                  연도 힌트:{' '}
                  <strong className="tabular-nums">
                    {formatEventDate(currentQuestion.targetEvent)}
                  </strong>
                </span>
                {submittedCurrent && (
                  <span className="font-semibold">{currentQuestion.targetEvent.location.name}</span>
                )}
              </div>

              <div className="h-56 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                <MapContainer
                  key={currentQuestion.id}
                  center={[
                    currentQuestion.targetEvent.location.lat,
                    currentQuestion.targetEvent.location.lng,
                  ]}
                  zoom={5}
                  className="w-full h-full"
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Marker
                    position={[
                      currentQuestion.targetEvent.location.lat,
                      currentQuestion.targetEvent.location.lng,
                    ]}
                    icon={quizPinIcon}
                  />
                </MapContainer>
              </div>

              <div className="grid gap-2">
                {currentQuestion.options.map((opt) => {
                  const isSelected = selectedOptionId === opt.id;
                  const isCorrectOpt = opt.id === currentQuestion.correctEventId;

                  let style =
                    'border-slate-200 dark:border-slate-700 hover:border-blue-400 bg-white dark:bg-slate-800/60';
                  if (submittedCurrent) {
                    if (isCorrectOpt) {
                      style = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40';
                    } else if (isSelected) {
                      style = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40';
                    }
                  } else if (isSelected) {
                    style = 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-600';
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={submittedCurrent}
                      onClick={() => setSelectedOptionId(opt.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-2 ${style}`}
                    >
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">
                        {opt.title}
                      </span>
                      {submittedCurrent && (
                        <span className="text-xs text-slate-500 tabular-nums">
                          {formatEventDate(opt)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Feedback & Action Footer */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            {submittedCurrent && currentRecord ? (
              <div
                className={`flex items-center gap-2 text-sm font-bold ${
                  currentRecord.isCorrect ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {currentRecord.isCorrect ? (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    정답입니다!
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5" />
                    아쉽습니다! 오답입니다.
                  </>
                )}
              </div>
            ) : (
              <div />
            )}

            {!submittedCurrent ? (
              <button
                onClick={handleSubmitCurrent}
                disabled={currentQuestion.type !== 'ordering' && !selectedOptionId}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#38bdf8] to-[#34d399] hover:brightness-105 disabled:opacity-40 text-slate-950 text-sm font-bold shadow-sm transition-all"
              >
                정답 확인
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-[#38bdf8] text-white dark:text-slate-950 text-sm font-bold shadow-sm"
              >
                {currentIdx + 1 >= questions.length ? '결과 보기' : '다음 문제'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
