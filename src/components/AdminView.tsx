import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Check,
  Database,
  Layers,
  Loader2,
  Plus,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  Type,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  deleteBookAdmin,
  deleteMockTestAdmin,
  fetchAllBooksAdmin,
  fetchAllMockTestsAdmin,
  fetchAllQuestionBankAdmin,
  fetchAllUsersAdmin,
  fetchUserMockAttempts,
  saveBookAdmin,
  saveMockTestAdmin,
  seedStarterContentAdmin,
  sendNotificationAdmin,
  toggleMockTestPublishedAdmin,
} from '../lib/firestoreStore';
import { AdminQuestionBankTab } from './AdminQuestionBankTab';
import type {
  CefrLevel,
  CloudMockAttempt,
  CloudMockQuestion,
  CloudMockTest,
  DifficultyLevel,
  LibraryBook,
  QuestionBankItem,
  RouteId,
  UserProfile,
} from '../types/ielts';

type AdminTab = 'analytics' | 'users' | 'notifications' | 'content' | 'mocks' | 'qbank';

export function AdminView() {
  const { isAdmin, bornomalaUrl, saveBornomalaUrl } = useAuth();
  const { refreshCatalog, refreshNotifications } = useStore();

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [mocks, setMocks] = useState<CloudMockTest[]>([]);
  const [qBank, setQBank] = useState<QuestionBankItem[]>([]);

  // User search + inspector
  const [userQuery, setUserQuery] = useState('');
  const [inspectedUser, setInspectedUser] = useState<UserProfile | null>(null);
  const [inspectedAttempts, setInspectedAttempts] = useState<CloudMockAttempt[]>([]);
  const [loadingUserAttempts, setLoadingUserAttempts] = useState(false);

  // Notification composer
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifTargetType, setNotifTargetType] = useState<'all' | 'user'>('all');
  const [notifTargetUid, setNotifTargetUid] = useState('');
  const [notifRoute, setNotifRoute] = useState<RouteId>('mocks');
  const [sendingNotif, setSendingNotif] = useState(false);

  // Font settings
  const [fontInput, setFontInput] = useState(bornomalaUrl);
  const [savingFont, setSavingFont] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // New book / PDF resource form
  const [bTitle, setBTitle] = useState('');
  const [bAuthor, setBAuthor] = useState('Roadmap Editorial');
  const [bCefr, setBCefr] = useState<CefrLevel>('B1');
  const [bCategory, setBCategory] = useState<LibraryBook['category']>('book');
  const [bPdfUrl, setBPdfUrl] = useState('');
  const [bSummary, setBSummary] = useState('');
  const [bSummaryBn, setBSummaryBn] = useState('');
  const [bChapterEn, setBChapterEn] = useState('');
  const [bChapterBn, setBChapterBn] = useState('');
  const [savingBook, setSavingBook] = useState(false);

  // New mock test form
  const [mTitle, setMTitle] = useState('');
  const [mModule, setMModule] = useState<CloudMockTest['module']>('reading');
  const [mLevel, setMLevel] = useState<DifficultyLevel>('Intermediate');
  const [mDuration, setMDuration] = useState(20);
  const [mPassage, setMPassage] = useState('');
  const [mQuestions, setMQuestions] = useState<
    Array<{ prompt: string; type: CloudMockQuestion['type']; optionsText: string; answer: string; expBn: string }>
  >([
    {
      prompt: '',
      type: 'mcq',
      optionsText: 'Option A|Option B|Option C|Option D',
      answer: 'Option A',
      expBn: '',
    },
  ]);
  const [savingMock, setSavingMock] = useState(false);

  const flash = (msg: string) => {
    setNotice(msg);
    setError(null);
    setTimeout(() => setNotice(null), 3200);
  };

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const [uList, bList, mList, qbList] = await Promise.all([
        fetchAllUsersAdmin(),
        fetchAllBooksAdmin(),
        fetchAllMockTestsAdmin(),
        fetchAllQuestionBankAdmin(),
      ]);
      setUsers(uList);
      setBooks(bList);
      setMocks(mList);
      setQBank(qbList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin records.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    setFontInput(bornomalaUrl);
  }, [bornomalaUrl]);

  if (!isAdmin) {
    return (
      <div className="bg-white border border-[#E8E4DC] rounded-2xl p-10 text-center space-y-3 max-w-lg mx-auto my-8">
        <ShieldAlert className="w-8 h-8 text-[#A63A3A] mx-auto" />
        <h1 className="font-editorial text-2xl text-[#1E2320]">Administrator Access Required</h1>
        <p className="text-sm text-[#616763] font-bangla">
          এই অ্যাডমিন প্যানেলটি শুধুমাত্র অনুমোদিত অ্যাডমিনিস্ট্রেটর অ্যাকাউন্টের জন্য সংরক্ষিত।
        </p>
      </div>
    );
  }

  const handleInspectUser = async (u: UserProfile) => {
    setInspectedUser(u);
    setLoadingUserAttempts(true);
    try {
      const list = await fetchUserMockAttempts(u.uid);
      setInspectedAttempts(list);
    } catch {
      setInspectedAttempts([]);
    } finally {
      setLoadingUserAttempts(false);
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifMessage.trim()) return;
    if (notifTargetType === 'user' && !notifTargetUid) {
      setError('Select a target user.');
      return;
    }
    setSendingNotif(true);
    try {
      await sendNotificationAdmin({
        title: notifTitle.trim(),
        message: notifMessage.trim(),
        targetType: notifTargetType,
        targetUserId: notifTargetType === 'user' ? notifTargetUid : undefined,
        linkRoute: notifRoute,
      });
      setNotifTitle('');
      setNotifMessage('');
      await refreshNotifications();
      flash(notifTargetType === 'all' ? 'Announcement sent to all learners.' : 'Direct notification sent.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send notification.');
    } finally {
      setSendingNotif(false);
    }
  };

  const handleSaveFont = async () => {
    setSavingFont(true);
    try {
      await saveBornomalaUrl(fontInput);
      flash('Bornomala font URL saved globally.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save font URL.');
    } finally {
      setSavingFont(false);
    }
  };

  const handleSeedStarter = async () => {
    setSeeding(true);
    try {
      await seedStarterContentAdmin();
      await loadAll();
      await refreshCatalog();
      flash('Starter books and Reading timed mini-mock published to Firestore.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Seeding failed.');
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim()) return;
    setSavingBook(true);
    try {
      const level: DifficultyLevel = ['A1', 'A2'].includes(bCefr)
        ? 'Beginner'
        : ['B1', 'B2'].includes(bCefr)
          ? 'Intermediate'
          : 'IELTS Level';
      const enLines = bChapterEn
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const bnLines = bChapterBn.split('\n').map((l) => l.trim());
      const sentences = enLines.length > 0
        ? enLines.map((en, i) => ({ en, bn: bnLines[i] || bSummaryBn || '' }))
        : [{ en: bSummary.trim() || bTitle.trim(), bn: bSummaryBn.trim() }];

      const book: LibraryBook = {
        id: `res_${Date.now()}`,
        title: bTitle.trim(),
        author: bAuthor.trim() || 'Roadmap Editorial',
        collection: 'Admin Uploads',
        level,
        cefr: bCefr,
        category: bCategory,
        genre: bCategory === 'pdf' ? 'PDF Material' : 'Study Resource',
        lengthLabel: bPdfUrl ? 'PDF + Text' : `${sentences.length} lines`,
        chaptersCount: 1,
        pdfUrl: bPdfUrl.trim() || undefined,
        accentBg: '#24473B',
        accentInk: '#FFFFFF',
        summary: bSummary.trim() || bTitle.trim(),
        summaryBangla: bSummaryBn.trim(),
        published: true,
        viewsCount: 0,
        chapters: [{ title: bTitle.trim(), sentences }],
      };

      await saveBookAdmin(book);
      setBTitle('');
      setBPdfUrl('');
      setBSummary('');
      setBSummaryBn('');
      setBChapterEn('');
      setBChapterBn('');
      await loadAll();
      await refreshCatalog();
      flash('Material published to Roadmap Library.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save material.');
    } finally {
      setSavingBook(false);
    }
  };

  const handleToggleBookPublish = async (book: LibraryBook) => {
    try {
      await saveBookAdmin({ ...book, published: !(book.published ?? true) });
      await loadAll();
      await refreshCatalog();
      flash(`Updated publish status for ${book.title}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDeleteBook = async (id: string) => {
    try {
      await deleteBookAdmin(id);
      await loadAll();
      await refreshCatalog();
      flash('Resource removed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleCreateMock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim() || mQuestions.every((q) => !q.prompt.trim())) return;
    setSavingMock(true);
    try {
      const id = `mock_${mModule}_${Date.now()}`;
      const validQuestions = mQuestions.filter((q) => q.prompt.trim());
      const questions: CloudMockQuestion[] = validQuestions.map((q, idx) => ({
        id: `q${idx + 1}`,
        section: `${mModule.charAt(0).toUpperCase() + mModule.slice(1)} Section`,
        prompt: q.prompt.trim(),
        type: q.type,
        ...(q.type === 'mcq'
          ? { options: q.optionsText.split('|').map((o) => o.trim()).filter(Boolean) }
          : q.type === 'tfng'
            ? { options: ['TRUE', 'FALSE', 'NOT GIVEN'] }
            : {}),
      }));

      const answers: Record<string, string> = {};
      const explanations: Record<string, { en: string; bn: string }> = {};
      validQuestions.forEach((q, idx) => {
        answers[`q${idx + 1}`] = q.answer.trim();
        explanations[`q${idx + 1}`] = { en: '', bn: q.expBn.trim() };
      });

      const test: CloudMockTest = {
        id,
        title: mTitle.trim(),
        module: mModule,
        level: mLevel,
        durationMin: Math.max(5, Number(mDuration) || 15),
        published: true,
        description: `${mLevel} ${mModule} timed mock exam with protected official answer key.`,
        ...(mModule === 'listening'
          ? { transcript: mPassage.trim() }
          : { passage: mPassage.trim() }),
        questions,
        attemptsCount: 0,
      };

      await saveMockTestAdmin(test, { testId: id, answers, explanations });
      setMTitle('');
      setMPassage('');
      setMQuestions([
        { prompt: '', type: 'mcq', optionsText: 'Option A|Option B|Option C|Option D', answer: 'Option A', expBn: '' },
      ]);
      await loadAll();
      await refreshCatalog();
      flash('Timed mock test & protected answer key created.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save mock test.');
    } finally {
      setSavingMock(false);
    }
  };

  const handleToggleMockPublish = async (test: CloudMockTest) => {
    try {
      await toggleMockTestPublishedAdmin(test.id, !test.published);
      await loadAll();
      await refreshCatalog();
      flash(`Mock test "${test.title}" ${!test.published ? 'published' : 'moved to draft'}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update mock publish status.');
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.fullName || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.accountId || '').toLowerCase().includes(q) ||
      (u.institution || '').toLowerCase().includes(q)
    );
  });

  const activeUsersCount = users.filter((u) => u.status !== 'suspended').length;
  const totalMocksCount = mocks.length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8E4DC]">
        <div>
          <p className="text-xs text-[#24473B] font-medium">Verified Administrator Console</p>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-[#1E2320] mt-0.5">
            Admin <span className="italic font-normal text-[#24473B]">Dashboard.</span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-lg self-start">
          {[
            { id: 'analytics', label: 'Analytics', icon: BarChart3 },
            { id: 'users', label: 'Users', icon: Users },
            { id: 'notifications', label: 'Notifications', icon: Bell },
            { id: 'content', label: 'Content & Font', icon: BookOpen },
            { id: 'qbank', label: 'Question Bank', icon: Database },
            { id: 'mocks', label: 'Mock Tests', icon: Layers },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as AdminTab)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === t.id ? 'bg-white text-[#1E2320] shadow-xs' : 'text-[#616763]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-xl bg-[#EDF4F0] text-[#1D3B31] text-sm font-medium flex items-center gap-2">
          <Check className="w-4 h-4" /> {notice}
        </div>
      )}
      {error && (
        <div className="px-4 py-3 rounded-xl bg-[#FDF2F2] text-[#A63A3A] text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#616763]">
          <Loader2 className="w-5 h-5 animate-spin text-[#24473B]" /> Loading platform data…
        </div>
      ) : (
        <>
          {/* TAB 1: ANALYTICS */}
          {tab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Registered Users', value: users.length },
                  { label: 'Active Learners', value: activeUsersCount },
                  { label: 'Cloud Books & PDFs', value: books.length },
                  { label: 'Question Bank Items', value: qBank.length },
                  { label: 'Published Mock Exams', value: totalMocksCount },
                ].map((stat) => (
                  <div key={stat.label} className="bg-white border border-[#E8E4DC] rounded-2xl p-6">
                    <p className="text-xs text-[#616763]">{stat.label}</p>
                    <p className="font-editorial text-4xl text-[#1E2320] mt-2 tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 space-y-4">
                <h2 className="font-editorial text-2xl text-[#1E2320]">Recent Registered Learners</h2>
                <div className="divide-y divide-[#F1EEE7]">
                  {users.slice(0, 6).map((u) => (
                    <div key={u.uid} className="py-3 flex items-center justify-between gap-4 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-[#1E2320] truncate">{u.fullName}</p>
                        <p className="text-xs text-[#616763] truncate">
                          {u.institution} · {u.email}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-[#24473B] shrink-0">
                        {u.accountId}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: USERS */}
          {tab === 'users' && (
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 bg-white border border-[#E8E4DC] rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-[#EFECE5] flex items-center gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#7C827D] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userQuery}
                      onChange={(e) => setUserQuery(e.target.value)}
                      placeholder="Search by name, Gmail, Account ID, or institution…"
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#DDD8CE] bg-[#FAF8F3] focus:outline-none focus:border-[#24473B]"
                    />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[600px]">
                    <thead className="border-b border-[#EFECE5] text-[#616763]">
                      <tr>
                        <th className="py-3 px-4 font-medium">ID</th>
                        <th className="py-3 px-4 font-medium">Name &amp; Gmail</th>
                        <th className="py-3 px-4 font-medium">Mobile</th>
                        <th className="py-3 px-4 font-medium">Institution</th>
                        <th className="py-3 px-4 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1EEE7]">
                      {filteredUsers.map((u) => (
                        <tr key={u.uid} className="hover:bg-[#FAF9F6]">
                          <td className="py-3 px-4 font-mono text-[#24473B] whitespace-nowrap">
                            {u.accountId}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-[#1E2320]">{u.fullName}</div>
                            <div className="text-[#616763]">{u.email}</div>
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-[#525854]">
                            {u.mobileNumber}
                          </td>
                          <td className="py-3 px-4 text-[#525854] max-w-[180px] truncate">
                            {u.institution}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => handleInspectUser(u)}
                              className="text-xs font-medium text-[#24473B] hover:underline cursor-pointer"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <aside className="lg:col-span-4 bg-white border border-[#E8E4DC] rounded-2xl p-5 space-y-4">
                <h3 className="font-editorial text-xl text-[#1E2320]">Student Inspector</h3>
                {!inspectedUser ? (
                  <p className="text-xs text-[#616763]">
                    Select a user row to inspect their registration details and mock exam history.
                  </p>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div className="pb-3 border-b border-[#EFECE5] space-y-1">
                      <p className="text-sm font-semibold text-[#1E2320]">{inspectedUser.fullName}</p>
                      <p className="font-mono text-[#24473B]">{inspectedUser.accountId}</p>
                      <p className="text-[#525854]">{inspectedUser.email}</p>
                      <p className="text-[#525854]">{inspectedUser.mobileNumber}</p>
                      <p className="text-[#525854]">{inspectedUser.institution}</p>
                      <p className="text-[#7C827D]">
                        Joined:{' '}
                        {inspectedUser.createdAt
                          ? new Date(inspectedUser.createdAt).toLocaleDateString()
                          : '—'}
                      </p>
                    </div>
                    <p className="font-semibold text-[#1E2320]">Mock Exam History</p>
                    {loadingUserAttempts ? (
                      <p className="text-[#7C827D]">Loading attempts…</p>
                    ) : inspectedAttempts.length === 0 ? (
                      <p className="text-[#616763]">No mock attempts recorded yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {inspectedAttempts.map((a) => (
                          <div key={a.id} className="p-2.5 rounded-lg bg-[#FAF8F3] space-y-0.5">
                            <p className="font-medium text-[#1E2320]">{a.testTitle}</p>
                            <p className="font-mono tabular-nums text-[#24473B]">
                              {a.status === 'submitted'
                                ? `${a.correctCount}/${a.totalQuestions} · Band ${a.estimatedBand.toFixed(1)}`
                                : 'In progress'}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </aside>
            </div>
          )}

          {/* TAB 3: NOTIFICATIONS */}
          {tab === 'notifications' && (
            <form
              onSubmit={handleSendNotification}
              className="bg-white border border-[#E8E4DC] rounded-2xl p-6 max-w-2xl space-y-4"
            >
              <h2 className="font-editorial text-2xl text-[#1E2320]">Send Announcement / Notification</h2>
              <p className="text-xs text-[#616763] font-bangla">
                সকল শিক্ষার্থীর কাছে অথবা নির্দিষ্ট কোনো শিক্ষার্থীর কাছে বাংলা ও ইংরেজিতে নোটিফিকেশন পাঠান।
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#3F4541]">Target Audience</label>
                  <select
                    value={notifTargetType}
                    onChange={(e) => setNotifTargetType(e.target.value as 'all' | 'user')}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                  >
                    <option value="all">All Registered Users</option>
                    <option value="user">Specific User</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#3F4541]">Link Destination</label>
                  <select
                    value={notifRoute}
                    onChange={(e) => setNotifRoute(e.target.value as RouteId)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                  >
                    <option value="mocks">Mock Tests</option>
                    <option value="library">Roadmap Library</option>
                    <option value="vocabulary">Vocabulary</option>
                    <option value="today">Today Dashboard</option>
                  </select>
                </div>
              </div>

              {notifTargetType === 'user' && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#3F4541]">Select Student</label>
                  <select
                    value={notifTargetUid}
                    onChange={(e) => setNotifTargetUid(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                  >
                    <option value="">Choose a user…</option>
                    {users.map((u) => (
                      <option key={u.uid} value={u.uid}>
                        {u.fullName} ({u.accountId}) — {u.email}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-medium text-[#3F4541]">Title</label>
                <input
                  type="text"
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="নতুন Reading মক টেস্ট প্রকাশিত হয়েছে!"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#DDD8CE] bg-white font-bangla"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[#3F4541]">Message</label>
                <textarea
                  rows={4}
                  value={notifMessage}
                  onChange={(e) => setNotifMessage(e.target.value)}
                  placeholder="Write your announcement in English or বাংলা…"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#DDD8CE] bg-white font-bangla"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={sendingNotif}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#24473B] text-white text-sm font-medium hover:bg-[#1B372E] disabled:opacity-60 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {sendingNotif ? 'Sending…' : 'Send Notification'}
              </button>
            </form>
          )}

          {/* TAB 4: CONTENT & BORNOMALA FONT */}
          {tab === 'content' && (
            <div className="space-y-6">
              {/* Bornomala Font URL Settings */}
              <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h2 className="font-editorial text-2xl text-[#1E2320] flex items-center gap-2">
                      <Type className="w-5 h-5 text-[#24473B]" />
                      Bornomala Bengali Font URL
                    </h2>
                    <p className="text-xs text-[#616763] mt-1 font-bangla">
                      আপনার Bornomala `.ttf` বা `.woff2` ফন্টের ডাইরেক্ট URL দিলে পুরো ওয়েবসাইটের সকল বাংলা লেখায় তা স্বয়ংক্রিয়ভাবে প্রয়োগ হবে।
                    </p>
                  </div>
                  <button
                    onClick={handleSeedStarter}
                    disabled={seeding}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#24473B] text-[#24473B] text-xs font-medium hover:bg-[#EDF4F0] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <Database className="w-3.5 h-3.5" />
                    {seeding ? 'Seeding…' : 'Seed Starter Books & Mock Test'}
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="url"
                    value={fontInput}
                    onChange={(e) => setFontInput(e.target.value)}
                    placeholder="https://your-host.com/fonts/Bornomala-Regular.ttf"
                    className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                  />
                  <button
                    onClick={handleSaveFont}
                    disabled={savingFont}
                    className="px-5 py-2.5 rounded-lg bg-[#24473B] text-white text-sm font-medium hover:bg-[#1B372E] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    {savingFont ? 'Saving…' : 'Apply Font URL'}
                  </button>
                </div>

                <p className="text-sm font-bangla text-[#24473B] bg-[#FAF8F3] px-4 py-3 rounded-xl">
                  প্রিভিউ: আমার সোনার বাংলা, আমি তোমায় ভালোবাসি। IELTS Roadmap-এ প্রতিদিন ইংরেজি শিখুন আত্মবিশ্বাসের সাথে।
                </p>
              </div>

              {/* Add Book / PDF Form */}
              <form
                onSubmit={handleCreateBook}
                className="bg-white border border-[#E8E4DC] rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-editorial text-2xl text-[#1E2320]">
                  Add Book, PDF Link, or Study Material
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <input
                    type="text"
                    value={bTitle}
                    onChange={(e) => setBTitle(e.target.value)}
                    placeholder="Title"
                    className="px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                    required
                  />
                  <input
                    type="text"
                    value={bAuthor}
                    onChange={(e) => setBAuthor(e.target.value)}
                    placeholder="Author"
                    className="px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                  />
                  <select
                    value={bCefr}
                    onChange={(e) => setBCefr(e.target.value as CefrLevel)}
                    className="px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                  >
                    {(['A1', 'A2', 'B1', 'B2', 'B2+', 'C1', 'C2'] as const).map((lv) => (
                      <option key={lv} value={lv}>
                        CEFR {lv}
                      </option>
                    ))}
                  </select>
                  <select
                    value={bCategory}
                    onChange={(e) => setBCategory(e.target.value as LibraryBook['category'])}
                    className="px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                  >
                    <option value="book">Book</option>
                    <option value="pdf">PDF Resource</option>
                    <option value="article">Article</option>
                    <option value="note">Grammar / Note</option>
                    <option value="reading">Reading Practice</option>
                    <option value="listening">Listening Material</option>
                    <option value="vocab">Vocabulary Sheet</option>
                  </select>
                </div>

                <input
                  type="url"
                  value={bPdfUrl}
                  onChange={(e) => setBPdfUrl(e.target.value)}
                  placeholder="Optional PDF / External Material URL (https://...)"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                />

                <div className="grid sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    value={bSummary}
                    onChange={(e) => setBSummary(e.target.value)}
                    placeholder="Short English description"
                    className="px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                  />
                  <input
                    type="text"
                    value={bSummaryBn}
                    onChange={(e) => setBSummaryBn(e.target.value)}
                    placeholder="বাংলা সংক্ষিপ্ত বিবরণ"
                    className="px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white font-bangla"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <textarea
                    rows={4}
                    value={bChapterEn}
                    onChange={(e) => setBChapterEn(e.target.value)}
                    placeholder="English sentences (one per line for interactive dictionary reading)…"
                    className="px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                  />
                  <textarea
                    rows={4}
                    value={bChapterBn}
                    onChange={(e) => setBChapterBn(e.target.value)}
                    placeholder="Corresponding Bangla lines (one per line, optional)…"
                    className="px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white font-bangla"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingBook}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#24473B] text-white text-sm font-medium hover:bg-[#1B372E] disabled:opacity-60 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {savingBook ? 'Publishing…' : 'Publish Resource'}
                </button>
              </form>

              {/* Existing Cloud Resources */}
              <div className="bg-white border border-[#E8E4DC] rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-[#EFECE5] font-editorial text-xl text-[#1E2320]">
                  Cloud Books &amp; Materials ({books.length})
                </div>
                {books.length === 0 ? (
                  <p className="p-6 text-xs text-[#616763]">
                    No Firestore books yet. Click “Seed Starter Books &amp; Mock Test” above or publish a new item.
                  </p>
                ) : (
                  <div className="divide-y divide-[#F1EEE7]">
                    {books.map((b) => (
                      <div key={b.id} className="px-6 py-3.5 flex items-center justify-between gap-4 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium text-[#1E2320] truncate">
                            {b.title} <span className="text-xs font-mono text-[#616763]">({b.cefr})</span>
                          </p>
                          <p className="text-xs text-[#616763]">
                            {b.category} · {b.published === false ? 'Draft' : 'Published'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleToggleBookPublish(b)}
                            className="px-2.5 py-1 rounded-md border border-[#DDD8CE] text-xs cursor-pointer"
                          >
                            {b.published === false ? 'Publish' : 'Unpublish'}
                          </button>
                          <button
                            onClick={() => handleDeleteBook(b.id)}
                            className="p-1.5 text-[#888E89] hover:text-[#A63A3A] cursor-pointer"
                            aria-label="Delete book"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: MOCK TESTS */}
          {tab === 'mocks' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateMock}
                className="bg-white border border-[#E8E4DC] rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-editorial text-2xl text-[#1E2320]">
                  Create Timed Mock Test (Protected Answer Key)
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <input
                    type="text"
                    value={mTitle}
                    onChange={(e) => setMTitle(e.target.value)}
                    placeholder="Mock exam title"
                    className="lg:col-span-2 px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                    required
                  />
                  <select
                    value={mModule}
                    onChange={(e) => setMModule(e.target.value as CloudMockTest['module'])}
                    className="px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                  >
                    <option value="reading">Reading</option>
                    <option value="listening">Listening</option>
                    <option value="writing">Writing</option>
                    <option value="speaking">Speaking</option>
                    <option value="full">Full Mock</option>
                  </select>
                  <select
                    value={mLevel}
                    onChange={(e) => setMLevel(e.target.value as DifficultyLevel)}
                    className="px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="IELTS Level">IELTS Level</option>
                  </select>
                </div>

                <div className="grid sm:grid-cols-4 gap-4">
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={mDuration}
                    onChange={(e) => setMDuration(Number(e.target.value))}
                    className="px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                    placeholder="Minutes"
                  />
                  <textarea
                    rows={3}
                    value={mPassage}
                    onChange={(e) => setMPassage(e.target.value)}
                    placeholder="Reading passage or Listening transcript…"
                    className="sm:col-span-3 px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#3F4541]">Questions &amp; Protected Answer Key</p>
                    <button
                      type="button"
                      onClick={() =>
                        setMQuestions((prev) => [
                          ...prev,
                          {
                            prompt: '',
                            type: 'mcq',
                            optionsText: 'Option A|Option B|Option C|Option D',
                            answer: '',
                            expBn: '',
                          },
                        ])
                      }
                      className="text-xs font-medium text-[#24473B] hover:underline cursor-pointer"
                    >
                      + Add question
                    </button>
                  </div>

                  {mQuestions.map((q, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E8E4DC] space-y-2.5">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={q.prompt}
                          onChange={(e) =>
                            setMQuestions((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, prompt: e.target.value } : item))
                            )
                          }
                          placeholder={`Q${idx + 1} prompt`}
                          className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-[#DDD8CE] bg-white"
                        />
                        <select
                          value={q.type}
                          onChange={(e) =>
                            setMQuestions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, type: e.target.value as CloudMockQuestion['type'] } : item
                              )
                            )
                          }
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-[#DDD8CE] bg-white"
                        >
                          <option value="mcq">MCQ</option>
                          <option value="tfng">T/F/NG</option>
                          <option value="short">Short Answer</option>
                        </select>
                      </div>
                      {q.type === 'mcq' && (
                        <input
                          type="text"
                          value={q.optionsText}
                          onChange={(e) =>
                            setMQuestions((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, optionsText: e.target.value } : item))
                            )
                          }
                          placeholder="Options separated by | (e.g. A|B|C|D)"
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#DDD8CE] bg-white"
                        />
                      )}
                      <div className="grid sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={q.answer}
                          onChange={(e) =>
                            setMQuestions((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, answer: e.target.value } : item))
                            )
                          }
                          placeholder="Exact correct answer"
                          className="px-3 py-1.5 text-xs rounded-lg border border-[#DDD8CE] bg-white"
                        />
                        <input
                          type="text"
                          value={q.expBn}
                          onChange={(e) =>
                            setMQuestions((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, expBn: e.target.value } : item))
                            )
                          }
                          placeholder="বাংলা ব্যাখ্যা (optional)"
                          className="px-3 py-1.5 text-xs rounded-lg border border-[#DDD8CE] bg-white font-bangla"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={savingMock}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#24473B] text-white text-sm font-medium hover:bg-[#1B372E] disabled:opacity-60 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {savingMock ? 'Saving…' : 'Publish Mock Test'}
                </button>
              </form>

              <div className="bg-white border border-[#E8E4DC] rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-[#EFECE5] font-editorial text-xl text-[#1E2320]">
                  Existing Cloud Mock Tests ({mocks.length})
                </div>
                {mocks.length === 0 ? (
                  <p className="p-6 text-xs text-[#616763]">No cloud mock tests yet.</p>
                ) : (
                  <div className="divide-y divide-[#F1EEE7]">
                    {mocks.map((t) => (
                      <div key={t.id} className="px-6 py-3.5 flex items-center justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium text-[#1E2320]">{t.title}</p>
                          <p className="text-xs text-[#616763] capitalize">
                            {t.module} · {t.level} · {t.durationMin} min · {t.questions.length} Qs
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleToggleMockPublish(t)}
                            className="px-2.5 py-1 rounded-md border border-[#DDD8CE] text-xs cursor-pointer"
                          >
                            {t.published ? 'Published' : 'Draft'}
                          </button>
                          <button
                            onClick={async () => {
                              await deleteMockTestAdmin(t.id);
                              await loadAll();
                              await refreshCatalog();
                              flash('Mock test deleted.');
                            }}
                            className="p-1.5 text-[#888E89] hover:text-[#A63A3A] cursor-pointer"
                            aria-label="Delete mock test"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          {/* TAB 6: QUESTION BANK CMS */}
          {tab === 'qbank' && (
            <AdminQuestionBankTab
              items={qBank}
              onChanged={async () => {
                await loadAll();
                await refreshCatalog();
              }}
              onFlash={flash}
              onError={(msg) => setError(msg)}
            />
          )}
        </>
      )}
    </div>
  );
}
