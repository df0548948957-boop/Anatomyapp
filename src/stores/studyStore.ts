import { create } from 'zustand';
import { readPersisted, writePersisted } from '../utils/storage';

export type StudyMode = 'flashcards' | 'quiz' | 'practical' | 'mistakes';

interface PersistedStudyPayload {
  missedQuestionIds: string[];
  missedOrganIds: string[];
  bookmarkedOrganIds: string[];
  correctQuizCount: number;
  totalQuizAttempts: number;
  practicalCorrectCount: number;
}

const STORAGE_KEY = 'anatomy_lab_study_v1';

interface StudyState extends PersistedStudyPayload {
  hydrated: boolean;
  studyMode: StudyMode;
  practicalTargetOrganId: string | null;
  practicalFeedback: {
    isCorrect: boolean;
    messageHe: string;
  } | null;

  hydrate: () => Promise<void>;
  setStudyMode: (mode: StudyMode) => void;
  recordQuizResult: (questionId: string, isCorrect: boolean, organId?: string) => void;
  resolveMissedQuestion: (questionId: string) => void;
  toggleBookmarkOrgan: (organId: string) => void;
  setPracticalTarget: (organId: string | null) => void;
  evaluatePracticalTap: (tappedOrganId: string) => void;
  clearPracticalFeedback: () => void;
}

const DEFAULT_PAYLOAD: PersistedStudyPayload = {
  missedQuestionIds: [],
  missedOrganIds: [],
  bookmarkedOrganIds: [],
  correctQuizCount: 0,
  totalQuizAttempts: 0,
  practicalCorrectCount: 0,
};

function persistState(state: StudyState) {
  const payload: PersistedStudyPayload = {
    missedQuestionIds: state.missedQuestionIds,
    missedOrganIds: state.missedOrganIds,
    bookmarkedOrganIds: state.bookmarkedOrganIds,
    correctQuizCount: state.correctQuizCount,
    totalQuizAttempts: state.totalQuizAttempts,
    practicalCorrectCount: state.practicalCorrectCount,
  };
  void writePersisted(STORAGE_KEY, payload);
}

export const useStudyStore = create<StudyState>((set, get) => ({
  ...DEFAULT_PAYLOAD,
  hydrated: false,
  studyMode: 'flashcards',
  practicalTargetOrganId: null,
  practicalFeedback: null,

  hydrate: async () => {
    if (get().hydrated) return;
    const saved = await readPersisted<PersistedStudyPayload>(
      STORAGE_KEY,
      DEFAULT_PAYLOAD
    );
    set({ ...saved, hydrated: true });
  },

  setStudyMode: (mode) => set({ studyMode: mode, practicalFeedback: null }),

  recordQuizResult: (questionId, isCorrect, organId) =>
    set((state) => {
      const missedQuestionIds = isCorrect
        ? state.missedQuestionIds.filter((id) => id !== questionId)
        : Array.from(new Set([...state.missedQuestionIds, questionId]));

      const missedOrganIds =
        !isCorrect && organId
          ? Array.from(new Set([...state.missedOrganIds, organId]))
          : state.missedOrganIds;

      const next: StudyState = {
        ...state,
        missedQuestionIds,
        missedOrganIds,
        correctQuizCount: state.correctQuizCount + (isCorrect ? 1 : 0),
        totalQuizAttempts: state.totalQuizAttempts + 1,
      };
      persistState(next);
      return next;
    }),

  resolveMissedQuestion: (questionId) =>
    set((state) => {
      const next = {
        ...state,
        missedQuestionIds: state.missedQuestionIds.filter((id) => id !== questionId),
      };
      persistState(next);
      return next;
    }),

  toggleBookmarkOrgan: (organId) =>
    set((state) => {
      const exists = state.bookmarkedOrganIds.includes(organId);
      const bookmarkedOrganIds = exists
        ? state.bookmarkedOrganIds.filter((id) => id !== organId)
        : [...state.bookmarkedOrganIds, organId];
      const next = { ...state, bookmarkedOrganIds };
      persistState(next);
      return next;
    }),

  setPracticalTarget: (organId) =>
    set({ practicalTargetOrganId: organId, practicalFeedback: null }),

  evaluatePracticalTap: (tappedOrganId) =>
    set((state) => {
      if (!state.practicalTargetOrganId) return state;
      const isCorrect = tappedOrganId === state.practicalTargetOrganId;
      const missedOrganIds = isCorrect
        ? state.missedOrganIds.filter((id) => id !== state.practicalTargetOrganId)
        : Array.from(new Set([...state.missedOrganIds, state.practicalTargetOrganId]));

      const next: StudyState = {
        ...state,
        missedOrganIds,
        practicalCorrectCount: state.practicalCorrectCount + (isCorrect ? 1 : 0),
        practicalFeedback: {
          isCorrect,
          messageHe: isCorrect
            ? 'זיהוי מדויק! לחצת על המבנה האנטומי הנכון.'
            : 'לא מדויק — האיבר שבחרת שונה מהמטרה. בדוק את המיקום האנטומי ונסה שוב.',
        },
      };
      persistState(next);
      return next;
    }),

  clearPracticalFeedback: () => set({ practicalFeedback: null }),
}));
