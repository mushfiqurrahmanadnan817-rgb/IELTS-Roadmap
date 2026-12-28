import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  DEFAULT_LEARNER_STATE,
  LIBRARY_BOOKS,
} from '../data/content';
import { MODEL_ANSWERS_SEED } from '../data/englishEcosystem';
import { useAuth } from './AuthContext';
import { db } from '../lib/firebase';
import {
  deleteHighlightCloud,
  deleteSavedVocabularyWord,
  fetchBookmarks,
  fetchHighlights,
  fetchLeaderboardCloud,
  fetchNotificationsForUser,
  fetchPracticeHistory,
  fetchPublishedBooks,
  fetchPublishedMockTests,
  fetchPublishedModelAnswers,
  fetchPublishedQuestionBank,
  fetchReadingProgress,
  fetchSavedVocabulary,
  fetchUserMockAttempts,
  markUserNotificationRead,
  removeBookmark,
  saveBookmark,
  saveHighlightCloud,
  savePracticeSessionLog,
  saveReadingProgress,
  saveWordToVocabulary,
  syncUserProfilePatch,
} from '../lib/firestoreStore';
import type { DictionaryLookupResult } from '../services/ai';
import type {
  AppNotification,
  BookmarkEntry,
  CloudMockAttempt,
  CloudMockTest,
  CommunityPost,
  HighlightEntry,
  IeltsTrack,
  LearnerState,
  LibraryBook,
  MistakeItem,
  ModelAnswerItem,
  PracticeSessionLog,
  QuestionBankItem,
  ReadingProgressEntry,
  RoadmapRecommendation,
  RouteId,
  SavedWordEntry,
  SkillKey,
  SpeakingSubmission,
  SyncStatus,
  WritingSubmission,
} from '../types/ielts';

interface StoreContextValue {
  state: LearnerState;
  route: RouteId;
  setRoute: (route: RouteId) => void;
  syncStatus: SyncStatus;
  activeTrack: IeltsTrack;
  setActiveTrack: (track: IeltsTrack) => void;
  practiceLogs: PracticeSessionLog[];
  logPracticeSession: (entry: Omit<PracticeSessionLog, 'id' | 'createdAt'>) => void;
  cloudBooks: LibraryBook[];
  cloudMockTests: CloudMockTest[];
  cloudQuestionBank: QuestionBankItem[];
  cloudModelAnswers: ModelAnswerItem[];
  mockAttempts: CloudMockAttempt[];
  savedWords: SavedWordEntry[];
  bookmarks: BookmarkEntry[];
  readingProgress: Record<string, ReadingProgressEntry>;
  notifications: AppNotification[];
  unreadCount: number;
  cloudLeaderboard: Array<{
    uid: string;
    displayName: string;
    initials: string;
    overallBand: number;
    xp: number;
    streakDays: number;
  }>;
  refreshCatalog: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  refreshAttempts: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  toggleLanguageHint: () => void;
  toggleHomework: (id: string) => void;
  recordSkillScore: (skill: SkillKey, score: number, label: string) => void;
  markReadingDone: (id: string, scorePct: number) => void;
  markListeningDone: (id: string, scorePct: number) => void;
  markGrammarDone: (id: string) => void;
  toggleSavedVocab: (id: string) => void;
  saveDictionaryWord: (entry: DictionaryLookupResult) => Promise<void>;
  deleteDictionaryWord: (wordId: string) => Promise<void>;
  addBookmarkItem: (b: Omit<BookmarkEntry, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  removeBookmarkItem: (id: string) => Promise<void>;
  updateBookProgress: (bookId: string, bookTitle: string, lastChapterIdx: number, percent: number) => Promise<void>;
  addWritingSubmission: (sub: WritingSubmission) => void;
  addSpeakingSubmission: (sub: SpeakingSubmission) => void;
  addMistakes: (items: Omit<MistakeItem, 'id' | 'repaired' | 'createdAt'>[]) => void;
  toggleMistakeRepaired: (id: string) => void;
  addHighlight: (entry: HighlightEntry) => void;
  removeHighlight: (bookId: string, chapterIdx: number, sentenceIdx: number) => void;
  addCommunityPost: (post: Omit<CommunityPost, 'id' | 'createdAt' | 'likes' | 'comments'>) => void;
  toggleLikePost: (id: string) => void;
  toggleSavePost: (id: string) => void;
  addCommentToPost: (postId: string, text: string) => void;
  createSpeakingRoom: (title: string, topic: string, level: 'Beginner' | 'Intermediate' | 'IELTS Level') => void;
  toggleJoinRoom: (roomId: string) => void;
  updateRoadmap: (headline: string, adviceBangla: string, tasks: RoadmapRecommendation[]) => void;
  updateTargetBand: (band: number) => void;
  overallBand: number;
  resetProgress: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function roundHalf(n: number) {
  return Math.round(n * 2) / 2;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { user, profile } = useAuth();
  const [route, setRoute] = useState<RouteId>('today');
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [activeTrack, setActiveTrackState] = useState<IeltsTrack>(() => {
    try {
      const saved = window.localStorage.getItem('ielts-roadmap-track');
      return saved === 'track-b' ? 'track-b' : 'track-a';
    } catch {
      return 'track-a';
    }
  });
  const [practiceLogs, setPracticeLogs] = useState<PracticeSessionLog[]>([]);
  const [state, setState] = useState<LearnerState>(DEFAULT_LEARNER_STATE);
  const setActiveTrack = useCallback((track: IeltsTrack) => {
    setActiveTrackState(track);
    try {
      window.localStorage.setItem('ielts-roadmap-track', track);
    } catch {
      // ignore storage restrictions
    }
  }, []);
  const logPracticeSession = useCallback(
    (entry: Omit<PracticeSessionLog, 'id' | 'createdAt'>) => {
      const full: PracticeSessionLog = {
        ...entry,
        id: `ps_${entry.module}_${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setPracticeLogs((prev) => [full, ...prev]);
      if (user) {
        savePracticeSessionLog(user.uid, full).catch(() => {});
      }
    },
    [user]
  );
  const [cloudBooks, setCloudBooks] = useState<LibraryBook[]>(LIBRARY_BOOKS);
  const [cloudMockTests, setCloudMockTests] = useState<CloudMockTest[]>([]);
  const [cloudQuestionBank, setCloudQuestionBank] = useState<QuestionBankItem[]>([]);
  const [cloudModelAnswers, setCloudModelAnswers] = useState<ModelAnswerItem[]>(MODEL_ANSWERS_SEED);
  const [mockAttempts, setMockAttempts] = useState<CloudMockAttempt[]>([]);
  const [savedWords, setSavedWords] = useState<SavedWordEntry[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>([]);
  const [readingProgress, setReadingProgress] = useState<Record<string, ReadingProgressEntry>>({});
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [locallyReadNotifs, setLocallyReadNotifs] = useState<string[]>([]);
  const [cloudLeaderboard, setCloudLeaderboard] = useState<
    Array<{ uid: string; displayName: string; initials: string; overallBand: number; xp: number; streakDays: number }>
  >([]);

  const markSaved = () => {
    setSyncStatus('saved');
    setTimeout(() => setSyncStatus((s) => (s === 'saved' ? 'idle' : s)), 2400);
  };

  const computeOverall = (bands: Record<SkillKey, number>) =>
    roundHalf((bands.listening + bands.reading + bands.writing + bands.speaking) / 4);

  const overallBand = computeOverall(state.skillBands);

  const persistProfilePatch = useCallback(
    async (next: LearnerState, patch: Record<string, unknown>) => {
      if (!user) return;
      setSyncStatus('saving');
      try {
        const displayName = (profile?.fullName || next.studentName).slice(0, 80);
        const initials =
          displayName
            .split(/\s+/)
            .map((w) => w[0])
            .join('')
            .toUpperCase()
            .slice(0, 2) || 'ST';
        await syncUserProfilePatch(user.uid, patch, {
          displayName,
          initials,
          overallBand: computeOverall(next.skillBands),
          xp: next.xp,
          streakDays: next.streakDays,
        });
        markSaved();
      } catch (err) {
        console.error(err);
        setSyncStatus('error');
      }
    },
    [user, profile]
  );

  const refreshCatalog = useCallback(async () => {
    const [books, tests, lb, qb, ma] = await Promise.all([
      fetchPublishedBooks(),
      fetchPublishedMockTests(),
      fetchLeaderboardCloud(),
      fetchPublishedQuestionBank(),
      fetchPublishedModelAnswers(),
    ]);
    // Merge Firestore admin-published books with curated starter library (Firestore wins on same ID)
    const map = new Map<string, LibraryBook>();
    LIBRARY_BOOKS.forEach((b) => map.set(b.id, b));
    books.forEach((b) => map.set(b.id, b));
    setCloudBooks(Array.from(map.values()));
    setCloudMockTests(tests);
    setCloudLeaderboard(lb);
    setCloudQuestionBank(qb);
    // Merge Firestore model answers with curated starter set
    const maMap = new Map<string, ModelAnswerItem>();
    MODEL_ANSWERS_SEED.forEach((m) => maMap.set(m.id, m));
    ma.forEach((m) => maMap.set(m.id, m));
    setCloudModelAnswers(Array.from(maMap.values()));
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!user) return;
    const list = await fetchNotificationsForUser(user.uid);
    setNotifications(list);
  }, [user]);

  const refreshAttempts = useCallback(async () => {
    if (!user) return;
    const list = await fetchUserMockAttempts(user.uid);
    setMockAttempts(list);
  }, [user]);

  // Hydrate all user data from Cloud Firestore on sign-in
  useEffect(() => {
    if (!user || !profile?.onboardingComplete) return;
    let cancelled = false;
    (async () => {
      setSyncStatus('saving');
      try {
        const [
          words,
          bms,
          hls,
          progList,
          attempts,
          notifs,
          mistakesSnap,
          subsSnap,
          hwSnap,
          logsList,
        ] = await Promise.all([
          fetchSavedVocabulary(user.uid),
          fetchBookmarks(user.uid),
          fetchHighlights(user.uid),
          fetchReadingProgress(user.uid),
          fetchUserMockAttempts(user.uid),
          fetchNotificationsForUser(user.uid),
          getDocs(queryOrCollection(`users/${user.uid}/mistakes`)).catch(() => null),
          getDocs(queryOrCollection(`users/${user.uid}/submissions`)).catch(() => null),
          getDocs(queryOrCollection(`users/${user.uid}/homework`)).catch(() => null),
          fetchPracticeHistory(user.uid),
        ]);
        if (cancelled) return;

        const progMap: Record<string, ReadingProgressEntry> = {};
        progList.forEach((p) => {
          progMap[p.bookId] = p;
        });

        setSavedWords(words);
        setBookmarks(bms);
        setReadingProgress(progMap);
        setMockAttempts(attempts);
        setNotifications(notifs);
        setPracticeLogs(logsList);

        const loadedMistakes: MistakeItem[] = mistakesSnap
          ? mistakesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MistakeItem, 'id'>) }))
          : [];

        const loadedWriting: WritingSubmission[] = [];
        const loadedSpeaking: SpeakingSubmission[] = [];
        if (subsSnap) {
          subsSnap.docs.forEach((d) => {
            const raw = d.data() as { kind?: string; payload?: unknown };
            if (raw.kind === 'writing' && raw.payload) {
              loadedWriting.push(raw.payload as WritingSubmission);
            } else if (raw.kind === 'speaking' && raw.payload) {
              loadedSpeaking.push(raw.payload as SpeakingSubmission);
            }
          });
        }

        const hwMap = new Map<string, boolean>();
        if (hwSnap) {
          hwSnap.docs.forEach((d) => {
            const raw = d.data() as { completed?: boolean };
            hwMap.set(d.id, Boolean(raw.completed));
          });
        }

        setState((prev) => ({
          ...prev,
          studentName: profile.fullName,
          targetBand: profile.targetBand ?? prev.targetBand,
          streakDays: profile.streakDays ?? prev.streakDays,
          xp: profile.xp ?? prev.xp,
          languageHint: profile.languageHint ?? prev.languageHint,
          diagnosticComplete: profile.diagnosticComplete ?? prev.diagnosticComplete,
          skillBands: profile.skillBands ?? prev.skillBands,
          bandHistory: profile.bandHistory ?? prev.bandHistory,
          completedReadingIds: profile.completedReadingIds ?? [],
          completedListeningIds: profile.completedListeningIds ?? [],
          completedGrammarIds: profile.completedGrammarIds ?? [],
          activeStudyDays: profile.activeStudyDays ?? [new Date().getDate()],
          roadmapHeadline: profile.roadmapHeadline || prev.roadmapHeadline,
          roadmapAdviceBangla: profile.roadmapAdviceBangla || prev.roadmapAdviceBangla,
          roadmapTasks:
            profile.roadmapTasks && profile.roadmapTasks.length > 0
              ? profile.roadmapTasks
              : prev.roadmapTasks,
          highlights: hls,
          mistakes: loadedMistakes.length > 0 ? loadedMistakes : prev.mistakes,
          writingSubmissions:
            loadedWriting.length > 0 ? loadedWriting : prev.writingSubmissions,
          speakingSubmissions:
            loadedSpeaking.length > 0 ? loadedSpeaking : prev.speakingSubmissions,
          homework: prev.homework.map((h) =>
            hwMap.has(h.id) ? { ...h, completed: hwMap.get(h.id)! } : h
          ),
        }));

        await refreshCatalog();
        markSaved();
      } catch (err) {
        console.error('Hydration failed', err);
        setSyncStatus('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, profile?.uid, profile?.onboardingComplete, refreshCatalog]);

  const queryOrCollection = (path: string) => {
    void limit;
    return collection(db, path);
  };

  const unreadCount = notifications.filter(
    (n) => !n.read && !locallyReadNotifs.includes(n.id)
  ).length;

  const markNotificationRead = async (id: string) => {
    setLocallyReadNotifs((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (user) {
      await markUserNotificationRead(user.uid, id);
    }
  };

  const todayLabel = () =>
    new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' });

  const toggleLanguageHint = () => {
    setState((prev) => {
      const nextHint = prev.languageHint === 'en-bn' ? 'en' : 'en-bn';
      const next = { ...prev, languageHint: nextHint as 'en-bn' | 'en' };
      persistProfilePatch(next, { languageHint: nextHint });
      return next;
    });
  };

  const toggleHomework = (id: string) => {
    setState((prev) => {
      const nextHw = prev.homework.map((h) =>
        h.id === id ? { ...h, completed: !h.completed } : h
      );
      const changed = nextHw.find((h) => h.id === id);
      const next = {
        ...prev,
        homework: nextHw,
        xp: Math.max(0, prev.xp + (changed?.completed ? 25 : -10)),
      };
      if (user && changed) {
        setDoc(doc(db, 'users', user.uid, 'homework', id), {
          userId: user.uid,
          completed: changed.completed,
          updatedAt: new Date().toISOString(),
        }).catch(console.error);
      }
      persistProfilePatch(next, { xp: next.xp });
      return next;
    });
  };

  const recordSkillScore = (skill: SkillKey, score: number, label: string) => {
    setState((prev) => {
      const clamped = Math.max(4, Math.min(9, roundHalf(score)));
      const history = prev.bandHistory[skill];
      const nextPoint = {
        attempt: history.length + 1,
        label,
        score: clamped,
        date: todayLabel(),
      };
      const next = {
        ...prev,
        skillBands: { ...prev.skillBands, [skill]: clamped },
        bandHistory: { ...prev.bandHistory, [skill]: [...history, nextPoint] },
        xp: prev.xp + 60,
      };
      persistProfilePatch(next, {
        skillBands: next.skillBands,
        bandHistory: next.bandHistory,
        xp: next.xp,
      });
      return next;
    });
  };

  const markReadingDone = (id: string, scorePct: number) => {
    setState((prev) => {
      const already = prev.completedReadingIds.includes(id);
      const bandEst = scorePct >= 90 ? 8.0 : scorePct >= 75 ? 7.0 : scorePct >= 50 ? 6.5 : 5.5;
      const history = prev.bandHistory.reading;
      const next = {
        ...prev,
        completedReadingIds: already ? prev.completedReadingIds : [...prev.completedReadingIds, id],
        skillBands: { ...prev.skillBands, reading: bandEst },
        bandHistory: {
          ...prev.bandHistory,
          reading: [...history, { attempt: history.length + 1, label: 'Drill', score: bandEst, date: todayLabel() }],
        },
        xp: prev.xp + (already ? 20 : 50),
      };
      persistProfilePatch(next, {
        completedReadingIds: next.completedReadingIds,
        skillBands: next.skillBands,
        bandHistory: next.bandHistory,
        xp: next.xp,
      });
      return next;
    });
  };

  const markListeningDone = (id: string, scorePct: number) => {
    setState((prev) => {
      const already = prev.completedListeningIds.includes(id);
      const bandEst = scorePct >= 90 ? 8.0 : scorePct >= 75 ? 7.0 : scorePct >= 50 ? 6.5 : 5.5;
      const history = prev.bandHistory.listening;
      const next = {
        ...prev,
        completedListeningIds: already ? prev.completedListeningIds : [...prev.completedListeningIds, id],
        skillBands: { ...prev.skillBands, listening: bandEst },
        bandHistory: {
          ...prev.bandHistory,
          listening: [...history, { attempt: history.length + 1, label: 'Mock', score: bandEst, date: todayLabel() }],
        },
        xp: prev.xp + (already ? 20 : 50),
      };
      persistProfilePatch(next, {
        completedListeningIds: next.completedListeningIds,
        skillBands: next.skillBands,
        bandHistory: next.bandHistory,
        xp: next.xp,
      });
      return next;
    });
  };

  const markGrammarDone = (id: string) => {
    setState((prev) => {
      const already = prev.completedGrammarIds.includes(id);
      const next = {
        ...prev,
        completedGrammarIds: already ? prev.completedGrammarIds : [...prev.completedGrammarIds, id],
        xp: prev.xp + (already ? 10 : 35),
      };
      persistProfilePatch(next, {
        completedGrammarIds: next.completedGrammarIds,
        xp: next.xp,
      });
      return next;
    });
  };

  const toggleSavedVocab = (id: string) => {
    setState((prev) => {
      const exists = prev.savedVocabIds.includes(id);
      return {
        ...prev,
        savedVocabIds: exists
          ? prev.savedVocabIds.filter((v) => v !== id)
          : [...prev.savedVocabIds, id],
        xp: prev.xp + (exists ? 0 : 10),
      };
    });
  };

  const saveDictionaryWord = async (entry: DictionaryLookupResult) => {
    if (!user) return;
    setSyncStatus('saving');
    try {
      const saved = await saveWordToVocabulary(user.uid, entry);
      setSavedWords((prev) => {
        const filtered = prev.filter((w) => w.id !== saved.id);
        return [saved, ...filtered];
      });
      markSaved();
    } catch {
      setSyncStatus('error');
    }
  };

  const deleteDictionaryWord = async (wordId: string) => {
    if (!user) return;
    setSyncStatus('saving');
    try {
      await deleteSavedVocabularyWord(user.uid, wordId);
      setSavedWords((prev) => prev.filter((w) => w.id !== wordId));
      markSaved();
    } catch {
      setSyncStatus('error');
    }
  };

  const addBookmarkItem = async (b: Omit<BookmarkEntry, 'id' | 'userId' | 'createdAt'>) => {
    if (!user) return;
    setSyncStatus('saving');
    try {
      const created = await saveBookmark(user.uid, b);
      setBookmarks((prev) => [created, ...prev.filter((x) => x.id !== created.id)]);
      markSaved();
    } catch {
      setSyncStatus('error');
    }
  };

  const removeBookmarkItem = async (id: string) => {
    if (!user) return;
    setSyncStatus('saving');
    try {
      await removeBookmark(user.uid, id);
      setBookmarks((prev) => prev.filter((x) => x.id !== id));
      markSaved();
    } catch {
      setSyncStatus('error');
    }
  };

  const updateBookProgress = async (
    bookId: string,
    bookTitle: string,
    lastChapterIdx: number,
    percent: number
  ) => {
    if (!user) return;
    const entry: ReadingProgressEntry = {
      userId: user.uid,
      bookId,
      bookTitle,
      lastChapterIdx,
      percent,
      updatedAt: new Date().toISOString(),
    };
    setReadingProgress((prev) => ({ ...prev, [bookId]: entry }));
    setSyncStatus('saving');
    try {
      await saveReadingProgress(user.uid, { bookId, bookTitle, lastChapterIdx, percent });
      await updateDoc(doc(db, 'users', user.uid), { lastBookId: bookId });
      markSaved();
    } catch {
      setSyncStatus('error');
    }
  };

  const addMistakes = (items: Omit<MistakeItem, 'id' | 'repaired' | 'createdAt'>[]) => {
    const formatted: MistakeItem[] = items.map((m, idx) => ({
      ...m,
      id: `mk_${Date.now()}_${idx}`,
      repaired: false,
      createdAt: todayLabel(),
    }));
    setState((prev) => ({ ...prev, mistakes: [...formatted, ...prev.mistakes] }));
    if (user) {
      formatted.forEach((m) => {
        setDoc(doc(db, 'users', user.uid, 'mistakes', m.id), {
          ...m,
          userId: user.uid,
        }).catch(console.error);
      });
    }
  };

  const addWritingSubmission = (sub: WritingSubmission) => {
    setState((prev) => {
      const hist = prev.bandHistory.writing;
      const next = {
        ...prev,
        writingSubmissions: [sub, ...prev.writingSubmissions],
        skillBands: { ...prev.skillBands, writing: roundHalf(sub.evaluation.overallBand) },
        bandHistory: {
          ...prev.bandHistory,
          writing: [
            ...hist,
            { attempt: hist.length + 1, label: sub.taskType, score: roundHalf(sub.evaluation.overallBand), date: todayLabel() },
          ],
        },
        xp: prev.xp + 80,
      };
      if (user) {
        setDoc(doc(db, 'users', user.uid, 'submissions', sub.id), {
          userId: user.uid,
          kind: 'writing',
          payload: sub,
          createdAt: new Date().toISOString(),
        }).catch(console.error);
      }
      persistProfilePatch(next, {
        skillBands: next.skillBands,
        bandHistory: next.bandHistory,
        xp: next.xp,
      });
      return next;
    });
    if (sub.evaluation.mistakes.length > 0) {
      addMistakes(
        sub.evaluation.mistakes.map((m) => ({
          module: 'writing',
          source: `Writing ${sub.taskType}`,
          ...m,
        }))
      );
    }
  };

  const addSpeakingSubmission = (sub: SpeakingSubmission) => {
    setState((prev) => {
      const hist = prev.bandHistory.speaking;
      const next = {
        ...prev,
        speakingSubmissions: [sub, ...prev.speakingSubmissions],
        skillBands: { ...prev.skillBands, speaking: roundHalf(sub.evaluation.overallBand) },
        bandHistory: {
          ...prev.bandHistory,
          speaking: [
            ...hist,
            { attempt: hist.length + 1, label: sub.part, score: roundHalf(sub.evaluation.overallBand), date: todayLabel() },
          ],
        },
        xp: prev.xp + 75,
      };
      if (user) {
        setDoc(doc(db, 'users', user.uid, 'submissions', sub.id), {
          userId: user.uid,
          kind: 'speaking',
          payload: sub,
          createdAt: new Date().toISOString(),
        }).catch(console.error);
      }
      persistProfilePatch(next, {
        skillBands: next.skillBands,
        bandHistory: next.bandHistory,
        xp: next.xp,
      });
      return next;
    });
    if (sub.evaluation.mistakes.length > 0) {
      addMistakes(
        sub.evaluation.mistakes.map((m) => ({
          module: 'speaking',
          source: `Speaking ${sub.part}`,
          ...m,
        }))
      );
    }
  };

  const toggleMistakeRepaired = (id: string) => {
    setState((prev) => {
      const target = prev.mistakes.find((m) => m.id === id);
      const repaired = target ? !target.repaired : true;
      const next = {
        ...prev,
        mistakes: prev.mistakes.map((m) => (m.id === id ? { ...m, repaired } : m)),
        xp: prev.xp + (target && !target.repaired ? 20 : 0),
      };
      if (user && target) {
        setDoc(doc(db, 'users', user.uid, 'mistakes', id), {
          ...target,
          repaired,
          userId: user.uid,
        }).catch(console.error);
      }
      persistProfilePatch(next, { xp: next.xp });
      return next;
    });
  };

  const addHighlight = (entry: HighlightEntry) => {
    const id = `${entry.bookId}_${entry.chapterIdx}_${entry.sentenceIdx}`.replace(/[^a-zA-Z0-9_-]+/g, '_');
    const fullEntry = { ...entry, id };
    setState((prev) => {
      const filtered = prev.highlights.filter(
        (h) => !(h.bookId === entry.bookId && h.chapterIdx === entry.chapterIdx && h.sentenceIdx === entry.sentenceIdx)
      );
      return { ...prev, highlights: [fullEntry, ...filtered], xp: prev.xp + 5 };
    });
    if (user) {
      setSyncStatus('saving');
      saveHighlightCloud(user.uid, fullEntry)
        .then(markSaved)
        .catch(() => setSyncStatus('error'));
    }
  };

  const removeHighlight = (bookId: string, chapterIdx: number, sentenceIdx: number) => {
    const id = `${bookId}_${chapterIdx}_${sentenceIdx}`.replace(/[^a-zA-Z0-9_-]+/g, '_');
    setState((prev) => ({
      ...prev,
      highlights: prev.highlights.filter(
        (h) => !(h.bookId === bookId && h.chapterIdx === chapterIdx && h.sentenceIdx === sentenceIdx)
      ),
    }));
    if (user) {
      deleteHighlightCloud(user.uid, id).catch(console.error);
    }
  };

  const addCommunityPost = (post: Omit<CommunityPost, 'id' | 'createdAt' | 'likes' | 'comments'>) => {
    const id = `post_${Date.now()}`;
    const full: CommunityPost = {
      ...post,
      id,
      authorId: user?.uid,
      createdAt: 'Just now',
      likes: 0,
      comments: [],
    };
    setState((prev) => ({ ...prev, communityPosts: [full, ...prev.communityPosts], xp: prev.xp + 25 }));
    if (user) {
      setDoc(doc(db, 'communityPosts', id), full).catch(console.error);
    }
  };

  const toggleLikePost = (id: string) =>
    setState((prev) => ({
      ...prev,
      communityPosts: prev.communityPosts.map((p) =>
        p.id === id
          ? { ...p, likedByMe: !p.likedByMe, likes: p.likedByMe ? p.likes - 1 : p.likes + 1 }
          : p
      ),
    }));

  const toggleSavePost = (id: string) =>
    setState((prev) => ({
      ...prev,
      communityPosts: prev.communityPosts.map((p) =>
        p.id === id ? { ...p, savedByMe: !p.savedByMe } : p
      ),
    }));

  const addCommentToPost = (postId: string, text: string) =>
    setState((prev) => ({
      ...prev,
      communityPosts: prev.communityPosts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                { id: `c-${Date.now()}`, author: prev.studentName, text, createdAt: 'Just now' },
              ],
            }
          : p
      ),
      xp: prev.xp + 10,
    }));

  const createSpeakingRoom = (
    title: string,
    topic: string,
    level: 'Beginner' | 'Intermediate' | 'IELTS Level'
  ) => {
    const id = `room_${Date.now()}`;
    const room = {
      id,
      hostId: user?.uid,
      title,
      topic,
      level,
      host: state.studentName,
      participants: 1,
      maxParticipants: 6,
      joined: true,
    };
    setState((prev) => ({ ...prev, speakingRooms: [room, ...prev.speakingRooms], xp: prev.xp + 30 }));
    if (user) {
      setDoc(doc(db, 'speakingRooms', id), room).catch(console.error);
    }
  };

  const toggleJoinRoom = (roomId: string) =>
    setState((prev) => ({
      ...prev,
      speakingRooms: prev.speakingRooms.map((r) =>
        r.id === roomId
          ? {
              ...r,
              joined: !r.joined,
              participants: r.joined ? Math.max(1, r.participants - 1) : r.participants + 1,
            }
          : r
      ),
    }));

  const updateRoadmap = (headline: string, adviceBangla: string, tasks: RoadmapRecommendation[]) => {
    setState((prev) => {
      const next = {
        ...prev,
        roadmapHeadline: headline,
        roadmapAdviceBangla: adviceBangla,
        roadmapTasks: tasks,
      };
      persistProfilePatch(next, {
        roadmapHeadline: headline,
        roadmapAdviceBangla: adviceBangla,
        roadmapTasks: tasks,
      });
      return next;
    });
  };

  const updateTargetBand = (band: number) => {
    setState((prev) => {
      const next = { ...prev, targetBand: band };
      persistProfilePatch(next, { targetBand: band });
      return next;
    });
  };

  const resetProgress = () => {
    void deleteDoc;
    setState(DEFAULT_LEARNER_STATE);
  };

  return (
    <StoreContext.Provider
      value={{
        state,
        route,
        setRoute,
        syncStatus,
        activeTrack,
        setActiveTrack,
        practiceLogs,
        logPracticeSession,
        cloudBooks,
        cloudMockTests,
        cloudQuestionBank,
        cloudModelAnswers,
        mockAttempts,
        savedWords,
        bookmarks,
        readingProgress,
        notifications,
        unreadCount,
        cloudLeaderboard,
        refreshCatalog,
        refreshNotifications,
        refreshAttempts,
        markNotificationRead,
        toggleLanguageHint,
        toggleHomework,
        recordSkillScore,
        markReadingDone,
        markListeningDone,
        markGrammarDone,
        toggleSavedVocab,
        saveDictionaryWord,
        deleteDictionaryWord,
        addBookmarkItem,
        removeBookmarkItem,
        updateBookProgress,
        addWritingSubmission,
        addSpeakingSubmission,
        addMistakes,
        toggleMistakeRepaired,
        addHighlight,
        removeHighlight,
        addCommunityPost,
        toggleLikePost,
        toggleSavePost,
        addCommentToPost,
        createSpeakingRoom,
        toggleJoinRoom,
        updateRoadmap,
        updateTargetBand,
        overallBand,
        resetProgress,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
