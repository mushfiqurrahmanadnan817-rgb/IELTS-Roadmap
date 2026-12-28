import React, { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  LogOut,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import type { CefrLevel } from '../types/ielts';

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function ProfileView() {
  const { profile, bornomalaUrl, updateProfileInfo, logout } = useAuth();
  const {
    bookmarks,
    removeBookmarkItem,
    readingProgress,
    savedWords,
    mockAttempts,
    setRoute,
  } = useStore();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [mobileNumber, setMobileNumber] = useState(profile?.mobileNumber || '');
  const [institution, setInstitution] = useState(profile?.institution || '');
  const [proficiencyLevel, setProficiencyLevel] = useState<CefrLevel>(
    profile?.proficiencyLevel || 'B1'
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !mobileNumber.trim() || !institution.trim()) {
      setError('Full Name, Mobile Number, and Educational Institution are required.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await updateProfileInfo({
        fullName,
        mobileNumber,
        institution,
        proficiencyLevel,
      });
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 2600);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile right now.');
    } finally {
      setSaving(false);
    }
  };

  const progressEntries = Object.values(readingProgress).sort((a, b) =>
    (b.updatedAt || '').localeCompare(a.updatedAt || '')
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8E4DC]">
        <div>
          <p className="text-xs text-[#616763] font-mono tabular-nums">
            Account ID: {profile?.accountId || '—'} · {profile?.email}
          </p>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-[#1E2320] mt-1">
            Profile &amp; <span className="italic font-normal text-[#24473B]">Saved Library.</span>
          </h1>
        </div>
        <button
          onClick={logout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#DDD8CE] bg-white text-xs font-medium text-[#A63A3A] hover:bg-[#FDF2F2] cursor-pointer self-start"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>

      {/* Quick Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Account ID', value: profile?.accountId || '—', mono: true },
          { label: 'Saved Words', value: String(savedWords.length) },
          { label: 'Bookmarks', value: String(bookmarks.length) },
          { label: 'Mock Attempts', value: String(mockAttempts.filter((a) => a.status === 'submitted').length) },
        ].map((item) => (
          <div key={item.label} className="bg-white border border-[#E8E4DC] rounded-xl p-5">
            <p className="text-xs text-[#616763]">{item.label}</p>
            <p
              className={`mt-1.5 text-xl text-[#1E2320] tabular-nums ${
                item.mono ? 'font-mono font-semibold' : 'font-editorial text-2xl'
              }`}
            >
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Editable Profile Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-6 bg-white border border-[#E8E4DC] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-editorial text-2xl text-[#1E2320]">Account Information</h2>
          <p className="text-xs text-[#616763] font-bangla">
            আপনার তথ্য স্থায়ীভাবে ক্লাউড ডাটাবেসে সংরক্ষিত থাকে এবং সব ডিভাইসে সিঙ্ক হয়।
          </p>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#3F4541]">Gmail Address (Verified)</label>
            <input
              type="email"
              value={profile?.email || ''}
              disabled
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E8E4DC] bg-[#F4F1EA] text-[#616763]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#3F4541]">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#DDD8CE] bg-white focus:outline-none focus:border-[#24473B]"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#3F4541]">Mobile Number</label>
            <input
              type="tel"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#DDD8CE] bg-white focus:outline-none focus:border-[#24473B]"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#3F4541]">Current Educational Institution</label>
            <input
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#DDD8CE] bg-white focus:outline-none focus:border-[#24473B]"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#3F4541]">English Level (CEFR)</label>
            <select
              value={proficiencyLevel}
              onChange={(e) => setProficiencyLevel(e.target.value as CefrLevel)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#DDD8CE] bg-white focus:outline-none focus:border-[#24473B]"
            >
              {CEFR_LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  {lv} —{' '}
                  {lv === 'A1' || lv === 'A2'
                    ? 'Beginner'
                    : lv === 'B1' || lv === 'B2'
                      ? 'Intermediate'
                      : 'Advanced'}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-1 flex items-center justify-between text-xs text-[#616763]">
            <span>
              Bengali Font:{' '}
              <span className="font-bangla font-medium text-[#24473B]">
                {bornomalaUrl ? 'Bornomala (Custom URL)' : 'Noto Sans Bengali (Default)'}
              </span>
            </span>
          </div>

          {error && <p className="text-xs text-[#A63A3A]">{error}</p>}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-[#24473B] text-white text-sm font-medium hover:bg-[#1B372E] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            {savedMsg && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3B6D59]">
                <Check className="w-3.5 h-3.5" /> Saved to cloud
              </span>
            )}
          </div>
        </form>

        {/* Right column: Reading Progress & Bookmarks */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl text-[#1E2320] flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#24473B]" />
                Reading Progress
              </h2>
              <button
                onClick={() => setRoute('library')}
                className="text-xs font-medium text-[#24473B] hover:underline cursor-pointer"
              >
                Open Library →
              </button>
            </div>
            {progressEntries.length === 0 ? (
              <p className="text-xs text-[#616763]">
                Open any book in the Roadmap Library and your chapter progress will sync here automatically.
              </p>
            ) : (
              <div className="space-y-3">
                {progressEntries.map((p) => (
                  <div key={p.bookId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#1E2320] truncate">{p.bookTitle}</span>
                      <span className="font-mono tabular-nums text-[#616763]">
                        Ch. {p.lastChapterIdx + 1} · {p.percent}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#EFECE5] overflow-hidden">
                      <div
                        className="h-full bg-[#24473B] rounded-full transition-all"
                        style={{ width: `${Math.min(100, Math.max(5, p.percent))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 space-y-4">
            <h2 className="font-editorial text-2xl text-[#1E2320] flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-[#24473B]" />
              Saved Bookmarks
            </h2>
            {bookmarks.length === 0 ? (
              <p className="text-xs text-[#616763]">
                Bookmark book pages or dictionary words while reading to find them instantly here.
              </p>
            ) : (
              <div className="divide-y divide-[#F1EEE7]">
                {bookmarks.map((b) => (
                  <div key={b.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1E2320] truncate">{b.title}</p>
                      <p className="text-xs text-[#616763] font-bangla truncate">{b.subtitle}</p>
                      <p className="text-[11px] text-[#888E89] capitalize mt-0.5">{b.kind}</p>
                    </div>
                    <button
                      onClick={() => removeBookmarkItem(b.id)}
                      className="p-1.5 text-[#888E89] hover:text-[#A63A3A] cursor-pointer shrink-0"
                      aria-label="Remove bookmark"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
