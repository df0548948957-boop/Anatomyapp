import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Crosshair,
  RotateCw,
  XCircle,
} from 'lucide-react';
import {
  BODY_SYSTEMS,
  ORGANS_REGISTRY,
  getOrganById,
} from '../../data/anatomyRegistry';
import { QUIZ_BANK } from '../../data/quizBank';
import { useAnatomyStore } from '../../stores/anatomyStore';
import { StudyMode, useStudyStore } from '../../stores/studyStore';
import { useViewportStore } from '../../stores/viewportStore';
import { BodySystemId } from '../../types/anatomy';

export const StudySheet: React.FC = () => {
  const sex = useAnatomyStore((s) => s.sex);
  const setActiveBottomTab = useViewportStore((s) => s.setActiveBottomTab);

  const studyMode = useStudyStore((s) => s.studyMode);
  const setStudyMode = useStudyStore((s) => s.setStudyMode);
  const missedQuestionIds = useStudyStore((s) => s.missedQuestionIds);
  const recordQuizResult = useStudyStore((s) => s.recordQuizResult);
  const setPracticalTarget = useStudyStore((s) => s.setPracticalTarget);
  const practicalTargetOrganId = useStudyStore((s) => s.practicalTargetOrganId);

  // Flashcards state
  const [cardSystem, setCardSystem] = useState<BodySystemId | 'all'>('all');
  const [cardIdx, setCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  // Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const flashcardOrgans = useMemo(() => {
    return ORGANS_REGISTRY.filter((o) => {
      if (o.sexSpecific && o.sexSpecific !== 'both' && o.sexSpecific !== sex) {
        return false;
      }
      if (cardSystem !== 'all' && o.systemId !== cardSystem) return false;
      return true;
    });
  }, [cardSystem, sex]);

  const currentCard =
    flashcardOrgans[cardIdx % Math.max(1, flashcardOrgans.length)];

  const activeQuestions = useMemo(() => {
    if (studyMode === 'mistakes') {
      return QUIZ_BANK.filter((q) => missedQuestionIds.includes(q.id));
    }
    return QUIZ_BANK;
  }, [studyMode, missedQuestionIds]);

  const currentQuestion =
    activeQuestions[quizIdx % Math.max(1, activeQuestions.length)];

  const sexCompatibleOrgans = useMemo(
    () =>
      ORGANS_REGISTRY.filter(
        (o) => !o.sexSpecific || o.sexSpecific === 'both' || o.sexSpecific === sex
      ),
    [sex]
  );

  const startRandomPractical = () => {
    const pick =
      sexCompatibleOrgans[
        Math.floor(Math.random() * sexCompatibleOrgans.length)
      ];
    if (pick) {
      setPracticalTarget(pick.id);
      setActiveBottomTab(null); // Collapse sheet so user can tap directly on 3D body
    }
  };

  const modes: { id: StudyMode; labelHe: string }[] = [
    { id: 'flashcards', labelHe: 'כרטיסיות זיכרון' },
    { id: 'quiz', labelHe: 'מבחן אמריקאי' },
    { id: 'practical', labelHe: 'זיהוי מעשי 3D' },
    {
      id: 'mistakes',
      labelHe: `תרגול טעויות (${missedQuestionIds.length})`,
    },
  ];

  return (
    <div className="space-y-3">
      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-900 p-1 sm:grid-cols-4">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              setStudyMode(m.id);
              setSelectedOption(null);
              setQuizIdx(0);
            }}
            className={`rounded-lg px-2 py-1.5 text-[11px] font-bold ${
              studyMode === m.id
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-400'
            }`}
          >
            {m.labelHe}
          </button>
        ))}
      </div>

      {/* 1. Flashcards */}
      {studyMode === 'flashcards' && (
        <div className="space-y-2.5">
          <select
            value={cardSystem}
            onChange={(e) => {
              setCardSystem(e.target.value as BodySystemId | 'all');
              setCardIdx(0);
              setCardFlipped(false);
            }}
            className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 outline-none"
          >
            <option value="all">כל מערכות הגוף</option>
            {BODY_SYSTEMS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.hebrewName}
              </option>
            ))}
          </select>

          {currentCard && (
            <button
              type="button"
              onClick={() => setCardFlipped(!cardFlipped)}
              className="flex min-h-[130px] w-full flex-col items-center justify-center rounded-2xl border border-cyan-500/40 bg-slate-900/90 p-4 text-center shadow-lg"
            >
              {!cardFlipped ? (
                <>
                  <span className="text-[11px] text-cyan-400">
                    לחץ להפיכת הכרטיסייה
                  </span>
                  <h4 className="mt-2 text-lg font-bold text-white">
                    {currentCard.hebrewName}
                  </h4>
                </>
              ) : (
                <>
                  <h4 className="text-sm font-bold text-cyan-300">
                    {currentCard.englishName} ({currentCard.phoneticHebrew})
                  </h4>
                  <p className="mt-2 text-xs leading-relaxed text-slate-200">
                    {currentCard.physiologicalFunction}
                  </p>
                </>
              )}
            </button>
          )}

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setCardIdx((i) =>
                  i === 0 ? flashcardOrgans.length - 1 : i - 1
                );
                setCardFlipped(false);
              }}
              className="rounded-xl bg-slate-800 px-4 py-2 font-semibold text-slate-200"
            >
              הקודם
            </button>
            <span className="text-slate-400">
              {(cardIdx % Math.max(1, flashcardOrgans.length)) + 1} /{' '}
              {flashcardOrgans.length}
            </span>
            <button
              type="button"
              onClick={() => {
                setCardIdx((i) => i + 1);
                setCardFlipped(false);
              }}
              className="rounded-xl bg-cyan-500 px-4 py-2 font-bold text-slate-950"
            >
              הבא
            </button>
          </div>
        </div>
      )}

      {/* 2. Multiple Choice & 4. Smart Mistake Queue */}
      {(studyMode === 'quiz' || studyMode === 'mistakes') && (
        <div className="space-y-2.5">
          {!currentQuestion ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center text-xs text-emerald-200">
              אין כרגע טעויות בתור החזרה! כל הכבוד.
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 space-y-2.5">
              <p className="text-xs font-bold leading-relaxed text-white">
                {currentQuestion.questionHe}
              </p>

              <div className="space-y-1.5">
                {currentQuestion.optionsHe.map((opt, idx) => {
                  const answered = selectedOption !== null;
                  const isCorrectOpt = idx === currentQuestion.correctIndex;
                  const isPicked = idx === selectedOption;

                  let btnClass =
                    'border-slate-800 bg-slate-950/70 text-slate-200 hover:bg-slate-800';
                  if (answered) {
                    if (isCorrectOpt) {
                      btnClass =
                        'border-emerald-500 bg-emerald-500/20 text-emerald-200';
                    } else if (isPicked) {
                      btnClass =
                        'border-rose-500 bg-rose-500/20 text-rose-200';
                    }
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answered}
                      onClick={() => {
                        setSelectedOption(idx);
                        recordQuizResult(
                          currentQuestion.id,
                          idx === currentQuestion.correctIndex,
                          currentQuestion.relatedOrganId
                        );
                      }}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-start text-xs font-medium ${btnClass}`}
                    >
                      <span>{opt}</span>
                      {answered && isCorrectOpt && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      )}
                      {answered && isPicked && !isCorrectOpt && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="rounded-lg bg-slate-950 p-2.5 text-xs text-slate-300">
                  <p className="font-bold text-cyan-300">הסבר קליני:</p>
                  <p className="mt-1">{currentQuestion.explanationHe}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOption(null);
                      setQuizIdx((i) => i + 1);
                    }}
                    className="mt-2.5 w-full rounded-lg bg-cyan-500 py-2 text-xs font-bold text-slate-950"
                  >
                    לשאלה הבאה
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. 3D Practical Exam */}
      {studyMode === 'practical' && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 text-center space-y-2.5">
          <Crosshair className="mx-auto h-7 w-7 text-cyan-400" />
          <h4 className="text-xs font-bold text-white">
            מבחן זיהוי מעשי על המודל התלת-ממדי
          </h4>
          <p className="text-[11px] text-slate-300">
            המערכת תציג שם של איבר ותבקש ממך לאתר אותו וללחוץ עליו ישירות על הגוף התלת-ממדי.
          </p>
          {practicalTargetOrganId && (
            <p className="text-xs font-semibold text-cyan-300">
              מטרה נוכחית: {getOrganById(practicalTargetOrganId)?.hebrewName}
            </p>
          )}
          <button
            type="button"
            onClick={startRandomPractical}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950"
          >
            <RotateCw className="h-3.5 w-3.5" />
            התחל / החלף איבר יעד
          </button>
        </div>
      )}
    </div>
  );
};
