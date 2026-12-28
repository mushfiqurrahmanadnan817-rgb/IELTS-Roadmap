import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { LIBRARY_BOOKS } from '../data/content';
import { MODEL_ANSWERS_SEED, QUESTION_BANK_SEED } from '../data/englishEcosystem';
import type {
  AppNotification,
  BookmarkEntry,
  CloudMockAnswerKey,
  CloudMockAttempt,
  CloudMockTest,
  HighlightEntry,
  LibraryBook,
  ModelAnswerItem,
  QuestionBankItem,
  ReadingProgressEntry,
  SavedWordEntry,
  UserProfile,
} from '../types/ielts';
import type { DictionaryLookupResult } from '../services/ai';

const sanitizeId = (raw: string) =>
  raw.toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 100) ||
  `id_${Date.now()}`;

// --- Dictionary Cache ---
export async function getCachedWord(word: string): Promise<DictionaryLookupResult | null> {
  const key = sanitizeId(word);
  try {
    const snap = await getDoc(doc(db, 'dictionaryCache', key));
    if (snap.exists()) return snap.data() as DictionaryLookupResult;
    return null;
  } catch {
    return null;
  }
}

export async function saveCachedWord(entry: DictionaryLookupResult): Promise<void> {
  const key = sanitizeId(entry.word);
  try {
    await setDoc(doc(db, 'dictionaryCache', key), {
      word: entry.word.slice(0, 120),
      bangla: entry.bangla.slice(0, 500),
      definition: entry.definition.slice(0, 1000),
      explanationBangla: (entry.explanationBangla || '').slice(0, 1000),
      pos: entry.pos.slice(0, 60),
      cefr: entry.cefr || 'B2',
      ipa: (entry.ipa || entry.ipaUk || '').slice(0, 80),
      ipaUk: (entry.ipaUk || entry.ipa || '').slice(0, 80),
      ipaUs: (entry.ipaUs || entry.ipa || '').slice(0, 80),
      example: entry.example.slice(0, 600),
      exampleBangla: entry.exampleBangla.slice(0, 600),
      synonyms: (entry.synonyms || []).slice(0, 5),
      antonyms: (entry.antonyms || []).slice(0, 5),
      collocations: (entry.collocations || []).slice(0, 6),
      wordFamily: (entry.wordFamily || []).slice(0, 6),
    });
  } catch {
    // Non-fatal cache write
  }
}

// --- Saved Vocabulary ---
export async function fetchSavedVocabulary(uid: string): Promise<SavedWordEntry[]> {
  const path = `users/${uid}/savedVocabulary`;
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedWordEntry, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveWordToVocabulary(uid: string, entry: DictionaryLookupResult): Promise<SavedWordEntry> {
  const wordId = sanitizeId(entry.word);
  const path = `users/${uid}/savedVocabulary/${wordId}`;
  const docData: SavedWordEntry = {
    id: wordId,
    userId: uid,
    word: entry.word.slice(0, 120),
    bangla: entry.bangla.slice(0, 400),
    definition: entry.definition.slice(0, 1000),
    explanationBangla: (entry.explanationBangla || '').slice(0, 1000),
    pos: entry.pos.slice(0, 60),
    cefr: entry.cefr || 'B2',
    ipa: (entry.ipa || entry.ipaUk || '').slice(0, 80),
    ipaUk: (entry.ipaUk || entry.ipa || '').slice(0, 80),
    ipaUs: (entry.ipaUs || entry.ipa || '').slice(0, 80),
    example: entry.example.slice(0, 600),
    exampleBangla: entry.exampleBangla.slice(0, 600),
    synonyms: (entry.synonyms || []).slice(0, 5),
    antonyms: (entry.antonyms || []).slice(0, 5),
    collocations: (entry.collocations || []).slice(0, 6),
    wordFamily: (entry.wordFamily || []).slice(0, 6),
    createdAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'savedVocabulary', wordId), docData);
    return docData;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteSavedVocabularyWord(uid: string, wordId: string): Promise<void> {
  const path = `users/${uid}/savedVocabulary/${wordId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedVocabulary', wordId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Bookmarks ---
export async function fetchBookmarks(uid: string): Promise<BookmarkEntry[]> {
  const path = `users/${uid}/bookmarks`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BookmarkEntry, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveBookmark(uid: string, b: Omit<BookmarkEntry, 'id' | 'userId' | 'createdAt'>): Promise<BookmarkEntry> {
  const id = sanitizeId(`${b.kind}_${b.refId}`);
  const entry: BookmarkEntry = {
    id,
    userId: uid,
    kind: b.kind,
    refId: b.refId.slice(0, 160),
    title: b.title.slice(0, 200),
    subtitle: b.subtitle.slice(0, 300),
    createdAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'bookmarks', id), entry);
    return entry;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/bookmarks/${id}`);
  }
}

export async function removeBookmark(uid: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'bookmarks', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/bookmarks/${id}`);
  }
}

// --- Highlights ---
export async function fetchHighlights(uid: string): Promise<HighlightEntry[]> {
  const path = `users/${uid}/highlights`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(200)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as HighlightEntry) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveHighlightCloud(uid: string, entry: HighlightEntry): Promise<string> {
  const id = sanitizeId(`${entry.bookId}_${entry.chapterIdx}_${entry.sentenceIdx}`);
  try {
    await setDoc(doc(db, 'users', uid, 'highlights', id), {
      userId: uid,
      bookId: entry.bookId,
      bookTitle: (entry.bookTitle || '').slice(0, 180),
      chapterIdx: entry.chapterIdx,
      sentenceIdx: entry.sentenceIdx,
      color: entry.color,
      text: entry.text.slice(0, 1500),
      bn: entry.bn.slice(0, 1500),
      createdAt: new Date().toISOString(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/highlights/${id}`);
  }
}

export async function deleteHighlightCloud(uid: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'highlights', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/highlights/${id}`);
  }
}

// --- Reading Progress ---
export async function fetchReadingProgress(uid: string): Promise<ReadingProgressEntry[]> {
  const path = `users/${uid}/readingProgress`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => d.data() as ReadingProgressEntry);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveReadingProgress(uid: string, progress: Omit<ReadingProgressEntry, 'userId' | 'updatedAt'>): Promise<void> {
  const bookId = sanitizeId(progress.bookId);
  try {
    await setDoc(doc(db, 'users', uid, 'readingProgress', bookId), {
      userId: uid,
      bookId,
      bookTitle: progress.bookTitle.slice(0, 180),
      lastChapterIdx: progress.lastChapterIdx,
      percent: progress.percent,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/readingProgress/${bookId}`);
  }
}

// --- Books (A1–C2 Digital Library) ---
export async function fetchPublishedBooks(): Promise<LibraryBook[]> {
  try {
    const q = query(collection(db, 'books'), where('published', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LibraryBook, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchAllBooksAdmin(): Promise<LibraryBook[]> {
  try {
    const snap = await getDocs(query(collection(db, 'books'), limit(150)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LibraryBook, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'books');
  }
}

export async function saveBookAdmin(book: LibraryBook): Promise<void> {
  const id = sanitizeId(book.id);
  try {
    await setDoc(doc(db, 'books', id), {
      ...book,
      id,
      published: book.published ?? true,
      viewsCount: book.viewsCount ?? 0,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `books/${id}`);
  }
}

export async function deleteBookAdmin(bookId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'books', sanitizeId(bookId)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `books/${bookId}`);
  }
}

// --- Mock Tests (Protected Answer Keys) ---
export async function fetchPublishedMockTests(): Promise<CloudMockTest[]> {
  try {
    const q = query(collection(db, 'mockTests'), where('published', '==', true), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CloudMockTest, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchAllMockTestsAdmin(): Promise<CloudMockTest[]> {
  try {
    const snap = await getDocs(query(collection(db, 'mockTests'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CloudMockTest, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'mockTests');
  }
}

export async function saveMockTestAdmin(
  test: CloudMockTest,
  answerKey: CloudMockAnswerKey
): Promise<void> {
  const id = sanitizeId(test.id);
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'mockTests', id), {
      ...test,
      id,
      updatedAt: new Date().toISOString(),
    });
    batch.set(doc(db, 'mockAnswerKeys', id), {
      testId: id,
      answers: answerKey.answers,
      explanations: answerKey.explanations || {},
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `mockTests/${id}`);
  }
}

export async function deleteMockTestAdmin(testId: string): Promise<void> {
  const id = sanitizeId(testId);
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'mockTests', id));
    batch.delete(doc(db, 'mockAnswerKeys', id));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `mockTests/${id}`);
  }
}

export async function toggleMockTestPublishedAdmin(
  testId: string,
  published: boolean
): Promise<void> {
  const id = sanitizeId(testId);
  try {
    await updateDoc(doc(db, 'mockTests', id), {
      published,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `mockTests/${id}`);
  }
}

export async function fetchAnswerKeyAfterSubmit(testId: string): Promise<CloudMockAnswerKey | null> {
  const id = sanitizeId(testId);
  try {
    const snap = await getDoc(doc(db, 'mockAnswerKeys', id));
    if (!snap.exists()) return null;
    return snap.data() as CloudMockAnswerKey;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `mockAnswerKeys/${id}`);
  }
}

export async function fetchUserMockAttempts(uid: string): Promise<CloudMockAttempt[]> {
  const path = `users/${uid}/mockAttempts`;
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('startedAt', 'desc'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CloudMockAttempt, 'id'>) }));
  } catch (err) {
    // Fallback without orderBy if index missing
    try {
      const snap = await getDocs(query(collection(db, path), limit(50)));
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<CloudMockAttempt, 'id'>) }))
        .sort((a, b) => (b.startedAt || '').localeCompare(a.startedAt || ''));
    } catch {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }
}

export async function saveMockAttemptProgress(
  uid: string,
  attempt: CloudMockAttempt
): Promise<void> {
  const id = sanitizeId(attempt.id);
  try {
    await setDoc(doc(db, 'users', uid, 'mockAttempts', id), {
      ...attempt,
      id,
      userId: uid,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/mockAttempts/${id}`);
  }
}

export async function unlockAnswerKeyOnSubmit(uid: string, testId: string): Promise<void> {
  const id = sanitizeId(testId);
  try {
    await setDoc(doc(db, 'users', uid, 'submittedTests', id), {
      userId: uid,
      testId: id,
      submittedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/submittedTests/${id}`);
  }
}

// --- Notifications ---
export async function fetchNotificationsForUser(uid: string): Promise<AppNotification[]> {
  const results: AppNotification[] = [];
  try {
    const globalSnap = await getDocs(
      query(collection(db, 'announcements'), where('targetType', '==', 'all'), limit(30))
    );
    globalSnap.docs.forEach((d) =>
      results.push({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) })
    );
  } catch {
    // ignore empty
  }
  try {
    const userSnap = await getDocs(query(collection(db, 'users', uid, 'notifications'), limit(30)));
    userSnap.docs.forEach((d) =>
      results.push({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) })
    );
  } catch {
    // ignore empty
  }
  return results.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function sendNotificationAdmin(
  notif: Omit<AppNotification, 'id' | 'createdAt' | 'read'>
): Promise<void> {
  const id = `ntf_${Date.now()}`;
  const payload = {
    title: notif.title.slice(0, 180),
    message: notif.message.slice(0, 2000),
    targetType: notif.targetType,
    ...(notif.targetUserId ? { targetUserId: notif.targetUserId } : {}),
    ...(notif.linkRoute ? { linkRoute: notif.linkRoute } : {}),
    read: false,
    createdAt: new Date().toISOString(),
  };
  try {
    if (notif.targetType === 'user' && notif.targetUserId) {
      await setDoc(doc(db, 'users', notif.targetUserId, 'notifications', id), payload);
    } else {
      await setDoc(doc(db, 'announcements', id), { ...payload, targetType: 'all' });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `announcements/${id}`);
  }
}

export async function markUserNotificationRead(uid: string, notifId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'notifications', sanitizeId(notifId)), {
      read: true,
    });
  } catch {
    // Global announcements tracked locally in state
  }
}

// --- Admin Users & Leaderboard ---
export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(150)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function fetchLeaderboardCloud(): Promise<
  Array<{ uid: string; displayName: string; initials: string; overallBand: number; xp: number; streakDays: number }>
> {
  try {
    const snap = await getDocs(query(collection(db, 'leaderboard'), orderBy('xp', 'desc'), limit(30)));
    return snap.docs.map(
      (d) =>
        d.data() as {
          uid: string;
          displayName: string;
          initials: string;
          overallBand: number;
          xp: number;
          streakDays: number;
        }
    );
  } catch {
    return [];
  }
}

export async function syncUserProfilePatch(
  uid: string,
  patch: Partial<UserProfile>,
  leaderboardSnap?: { displayName: string; initials: string; overallBand: number; xp: number; streakDays: number }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...patch,
      updatedAt: new Date().toISOString(),
    });
    if (leaderboardSnap) {
      await setDoc(doc(db, 'leaderboard', uid), {
        uid,
        ...leaderboardSnap,
        updatedAt: new Date().toISOString(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

// --- Admin One-Time Starter Seed (explicit button action only!) ---
export async function seedStarterContentAdmin(): Promise<void> {
  const cefrMap: Record<string, LibraryBook['cefr']> = {
    'newspaper-ran-away': 'C1',
    'second-funeral': 'B2',
    stickeen: 'C2',
    'king-is-delayed': 'A2',
    'room-for-talla-grey': 'B1',
    'prince-prigio': 'A1',
  };
  for (const b of LIBRARY_BOOKS) {
    await saveBookAdmin({
      ...b,
      cefr: cefrMap[b.id] || 'B1',
      category: 'book',
      published: true,
      viewsCount: 0,
    });
  }

  const starterMock: CloudMockTest = {
    id: 'mock_reading_b1_01',
    title: 'IELTS Reading Timed Mini-Mock 01',
    module: 'reading',
    level: 'Intermediate',
    durationMin: 15,
    published: true,
    description: 'Timed Academic Reading passage with Multiple Choice & True/False/Not Given questions. Official answer key unlocks after submission.',
    passage:
      'Urban vertical farming has evolved from an experimental architectural concept into a practical supplement for crowded cities. By stacking hydroponic trays indoors under controlled LED lighting, growers produce leafy greens with up to ninety percent less water than traditional open-field agriculture.\n\nNevertheless, high electricity expenses remain the primary barrier to scaling these farms beyond premium herbs and salads. Researchers in Singapore and Rotterdam are addressing this limitation by integrating rooftop solar arrays and waste-heat recovery systems from adjacent apartment buildings.',
    questions: [
      {
        id: 'q1',
        section: 'Passage 1 · Hydroponics',
        prompt: 'Vertical farming uses roughly how much less water than open-field farming?',
        type: 'mcq',
        options: ['Up to 30% less', 'Up to 60% less', 'Up to 90% less', 'It uses the same amount'],
      },
      {
        id: 'q2',
        section: 'Passage 1 · Economics',
        prompt: 'High electricity costs currently limit large-scale production of staple grains in vertical farms.',
        type: 'tfng',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
      },
      {
        id: 'q3',
        section: 'Passage 1 · Solutions',
        prompt: 'Name one city mentioned where researchers are integrating solar arrays (ONE WORD):',
        type: 'short',
      },
    ],
    attemptsCount: 0,
  };

  await saveMockTestAdmin(starterMock, {
    testId: starterMock.id,
    answers: {
      q1: 'Up to 90% less',
      q2: 'TRUE',
      q3: 'Singapore',
    },
    explanations: {
      q1: {
        en: 'The passage directly states "up to ninety percent less water than traditional open-field agriculture".',
        bn: 'প্যাসেজে স্পষ্টভাবে বলা হয়েছে প্রথাগত চাষাবাদের তুলনায় ৯০% পর্যন্ত কম পানি লাগে।',
      },
      q2: {
        en: 'High electricity expenses remain the primary barrier beyond premium herbs and salads.',
        bn: 'উচ্চ বিদ্যুৎ খরচ এখনও সাধারণ শাকসবজির বাইরে বড় পরিসরে চাষাবাদের প্রধান বাধা।',
      },
      q3: {
        en: 'Both "Singapore" and "Rotterdam" are mentioned; Singapore is accepted as the primary answer.',
        bn: 'প্যাসেজে Singapore এবং Rotterdam উভয় শহরের কথাই উল্লেখ আছে।',
      },
    },
  });
}

// --- Scalable Question Bank CMS ---
export async function fetchPublishedQuestionBank(): Promise<QuestionBankItem[]> {
  try {
    const q = query(collection(db, 'questionBank'), where('published', '==', true), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuestionBankItem, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchAllQuestionBankAdmin(): Promise<QuestionBankItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'questionBank'), limit(300)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuestionBankItem, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'questionBank');
  }
}

export async function saveQuestionBankItemAdmin(item: QuestionBankItem): Promise<void> {
  const id = sanitizeId(item.id);
  try {
    await setDoc(doc(db, 'questionBank', id), {
      ...item,
      id,
      updatedAt: new Date().toISOString(),
      createdAt: item.createdAt || new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `questionBank/${id}`);
  }
}

export async function saveQuestionBankBatchAdmin(items: QuestionBankItem[]): Promise<number> {
  const now = new Date().toISOString();
  let written = 0;
  try {
    for (let i = 0; i < items.length; i += 100) {
      const chunk = items.slice(i, i + 100);
      const batch = writeBatch(db);
      chunk.forEach((item) => {
        const id = sanitizeId(item.id || `qb_${item.module}_${Date.now()}_${written}`);
        batch.set(doc(db, 'questionBank', id), {
          ...item,
          id,
          updatedAt: now,
          createdAt: item.createdAt || now,
        });
        written += 1;
      });
      await batch.commit();
    }
    return written;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'questionBank/batch');
  }
}

export async function deleteQuestionBankItemAdmin(itemId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'questionBank', sanitizeId(itemId)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `questionBank/${itemId}`);
  }
}

// --- Band 8.5–9.0 Model Answers Library ---
export async function fetchPublishedModelAnswers(): Promise<ModelAnswerItem[]> {
  try {
    const q = query(collection(db, 'modelAnswers'), where('published', '==', true), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ModelAnswerItem, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchAllModelAnswersAdmin(): Promise<ModelAnswerItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'modelAnswers'), limit(150)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ModelAnswerItem, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'modelAnswers');
  }
}

export async function saveModelAnswerAdmin(item: ModelAnswerItem): Promise<void> {
  const id = sanitizeId(item.id);
  try {
    await setDoc(doc(db, 'modelAnswers', id), {
      ...item,
      id,
      updatedAt: new Date().toISOString(),
      createdAt: item.createdAt || new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `modelAnswers/${id}`);
  }
}

export async function deleteModelAnswerAdmin(itemId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'modelAnswers', sanitizeId(itemId)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `modelAnswers/${itemId}`);
  }
}

export async function seedQuestionBankAndModelsAdmin(): Promise<void> {
  for (const q of QUESTION_BANK_SEED) {
    await saveQuestionBankItemAdmin(q);
  }
  for (const m of MODEL_ANSWERS_SEED) {
    await saveModelAnswerAdmin(m);
  }
}

// --- Personalized Practice Session Logs ---
export async function fetchPracticeHistory(
  uid: string
): Promise<import('../types/ielts').PracticeSessionLog[]> {
  try {
    const snap = await getDocs(
      query(collection(db, `users/${uid}/practiceHistory`), limit(200))
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<import('../types/ielts').PracticeSessionLog, 'id'>) }))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch {
    return [];
  }
}

export async function savePracticeSessionLog(
  uid: string,
  log: import('../types/ielts').PracticeSessionLog
): Promise<void> {
  try {
    await setDoc(doc(db, 'users', uid, 'practiceHistory', sanitizeId(log.id)), {
      ...log,
      userId: uid,
    });
  } catch {
    // Non-fatal metric write if rule update is pending
  }
}

// --- Full 320-Test IELTS Generated Bank & Resumable Progress ---
export interface StoredGeneratedTest {
  id: string;
  userId: string;
  module: 'listening' | 'reading' | 'writing' | 'speaking';
  title: string;
  topic: string;
  bandTier: string;
  questionCount: number;
  status: 'ready';
  payload: unknown;
  createdAt: string;
  updatedAt: string;
}

export async function fetchUserGeneratedTests(uid: string): Promise<StoredGeneratedTest[]> {
  try {
    const snap = await getDocs(query(collection(db, `users/${uid}/generatedTests`), limit(350)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StoredGeneratedTest, 'id'>) }));
  } catch {
    return [];
  }
}

export async function saveUserGeneratedTest(
  uid: string,
  test: Omit<StoredGeneratedTest, 'userId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const id = sanitizeId(test.id);
  const now = new Date().toISOString();
  await setDoc(doc(db, 'users', uid, 'generatedTests', id), {
    ...test,
    id,
    userId: uid,
    createdAt: now,
    updatedAt: now,
  });
}

export interface StoredTestProgress {
  testId: string;
  userId: string;
  module: 'listening' | 'reading' | 'writing' | 'speaking';
  title: string;
  answers: Record<string, string>;
  elapsedSec: number;
  submitted: boolean;
  rawScore?: number;
  estimatedBand?: number;
  updatedAt: string;
}

export async function fetchUserTestProgress(uid: string): Promise<StoredTestProgress[]> {
  try {
    const snap = await getDocs(query(collection(db, `users/${uid}/testProgress`), limit(200)));
    return snap.docs.map((d) => d.data() as StoredTestProgress);
  } catch {
    return [];
  }
}

export async function saveUserTestProgress(
  uid: string,
  progress: Omit<StoredTestProgress, 'userId' | 'updatedAt'>
): Promise<void> {
  const id = sanitizeId(progress.testId);
  try {
    await setDoc(doc(db, 'users', uid, 'testProgress', id), {
      ...progress,
      testId: id,
      userId: uid,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    // Non-fatal auto-save
  }
}


