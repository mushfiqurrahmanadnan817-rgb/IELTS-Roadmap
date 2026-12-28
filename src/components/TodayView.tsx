import { ArrowRight, Bell, BookOpen, CheckCircle2, Circle, Flame } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { ASSETS, VOCAB_ITEMS } from '../data/content';

const DECEMBER_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function TodayView() {
  const { profile } = useAuth();
  const {
    state,
    setRoute,
    toggleHomework,
    overallBand,
    readingProgress,
    savedWords,
    mockAttempts,
    notifications,
  } = useStore();
  const dailyWord = VOCAB_ITEMS[0];
  const dailyTasks = state.homework.filter((h) => h.group === 'daily');
  const completedCount = state.homework.filter((h) => h.completed).length;

  const latestProgress = Object.values(readingProgress).sort((a, b) =>
    (b.updatedAt || '').localeCompare(a.updatedAt || '')
  )[0];
  const submittedMocks = mockAttempts.filter((a) => a.status === 'submitted');
  const latestNotif = notifications[0];

  return (
    <div className="space-y-8">
      {/* Editorial Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#FAF8F3] border border-[#E8E4DC] grid lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between relative z-10">
          <div>
            <p className="text-xs font-medium text-[#616763] tracking-wide mb-3 font-mono tabular-nums">
              {profile?.accountId || 'Member'} · {profile?.proficiencyLevel || 'B1'} · Band {overallBand.toFixed(1)} · Goal {state.targetBand.toFixed(1)}
            </p>
            <h1 className="font-editorial text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.12] tracking-tight text-[#1E2320] text-balance">
              {state.languageHint === 'en-bn' ? (
                <span className="font-bangla font-semibold">আজ একটু এগিয়ে যাই</span>
              ) : (
                <>
                  One steady step <span className="italic font-normal text-[#24473B]">today.</span>
                </>
              )}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#525854] max-w-md font-bangla">
              {state.languageHint === 'en-bn'
                ? 'ছোট, নিয়মিত অনুশীলনই সবচেয়ে দ্রুত ব্যান্ড স্কোর বাড়ায়। আপনার সব অগ্রগতি স্বয়ংক্রিয়ভাবে ক্লাউডে সংরক্ষিত হচ্ছে।'
                : 'Short, focused daily sessions build lasting band gains. Your progress syncs automatically across devices.'}
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setRoute('roadmap')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#24473B] text-white text-sm font-medium hover:bg-[#1B372E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open My Roadmap
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setRoute('mocks')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#DDD8CE] bg-white text-[#2F3531] text-sm font-medium hover:bg-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Take Mock Test
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[240px] lg:min-h-[300px] bg-[#F2EFE8]">
          <img
            src={ASSETS.heroToday}
            alt="Open study journal, fountain pen, map, and ascending airplane representing IELTS study progress"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-right"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FAF8F3] via-[#FAF8F3]/25 to-transparent hidden lg:block" />
        </div>
      </section>

      {/* Latest Admin Announcement Banner (if available) */}
      {latestNotif && (
        <section className="bg-[#EDF4F0]/70 border border-[#CFE0D6] rounded-xl px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <Bell className="w-4 h-4 text-[#24473B] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1D3B31] font-bangla truncate">
                {latestNotif.title}
              </p>
              <p className="text-xs text-[#3B594C] font-bangla truncate">{latestNotif.message}</p>
            </div>
          </div>
          {latestNotif.linkRoute && (
            <button
              onClick={() => setRoute(latestNotif.linkRoute!)}
              className="text-xs font-medium text-[#24473B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open →
            </button>
          )}
        </section>
      )}

      {/* Two-Column Daily Focus + Study Calendar */}
      <section className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Today's Vocabulary Card */}
          <div className="bg-white border border-[#E8E4DC] rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#EFECE5]">
              <div>
                <p className="text-xs text-[#616763]">
                  Daily Word · {savedWords.length} dictionary words saved
                </p>
                <h2 className="font-editorial text-2xl text-[#1E2320] mt-0.5 font-bangla">
                  {state.languageHint === 'en-bn' ? 'আজকের Vocabulary' : 'Today’s Word'}
                </h2>
              </div>
              <button
                onClick={() => setRoute('vocabulary')}
                className="text-xs font-medium text-[#24473B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore Vocabulary →
              </button>
            </div>
            <div className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-baseline gap-2.5">
                  <span className="font-editorial text-3xl text-[#1E2320]">{dailyWord.word}</span>
                  <span className="text-xs text-[#7C827D] italic">{dailyWord.pos}</span>
                </div>
                <p className="text-sm font-bangla text-[#24473B] mt-1 font-medium">
                  {dailyWord.bangla}
                </p>
                <p className="text-sm text-[#525854] mt-2">“{dailyWord.example}”</p>
                <p className="text-xs text-[#7C827D] mt-2 tabular-nums">
                  Appears {dailyWord.cambridgeCount} times across Cambridge passages &amp; audio
                </p>
              </div>
              <button
                onClick={() => setRoute('vocabulary')}
                className="px-4 py-2 rounded-lg bg-[#24473B] text-white text-xs font-medium hover:bg-[#1B372E] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
              >
                Open Vocabulary
              </button>
            </div>
          </div>

          {/* Daily Checklist */}
          <div className="bg-white border border-[#E8E4DC] rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#EFECE5]">
              <div>
                <h2 className="font-editorial text-2xl text-[#1E2320]">Daily Practice</h2>
                <p className="text-xs text-[#616763] mt-0.5 tabular-nums">
                  {completedCount} of {state.homework.length} homework items complete · {submittedMocks.length} cloud mocks submitted
                </p>
              </div>
              <button
                onClick={() => setRoute('homework')}
                className="text-xs font-medium text-[#24473B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                View all →
              </button>
            </div>

            <div className="divide-y divide-[#F0EDE6]">
              {dailyTasks.map((task) => (
                <div key={task.id} className="py-3.5 flex items-center justify-between gap-4">
                  <button
                    onClick={() => toggleHomework(task.id)}
                    className="flex items-start gap-3 text-left min-w-0 cursor-pointer"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-[#3B6D59] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#C7C1B5] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          task.completed ? 'line-through text-[#888E89]' : 'text-[#1E2320]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-[#616763] mt-0.5">
                        {task.detail} · {task.targetMin} min
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => setRoute(task.route)}
                    className="text-xs font-medium text-[#24473B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Streak & Continue Reading */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E8E4DC] rounded-xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#EFECE5]">
              <div>
                <p className="text-xs text-[#616763]">Study Consistency</p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="font-editorial text-4xl text-[#1E2320] tabular-nums">
                    {state.streakDays}
                  </span>
                  <span className="text-sm text-[#616763]">day streak</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#FBF4EA] flex items-center justify-center text-[#A66E38]">
                <Flame className="w-5 h-5" />
              </div>
            </div>

            <div className="pt-4">
              <div className="flex items-center justify-between text-xs text-[#616763] mb-3">
                <span className="font-medium text-[#1E2320]">December 2026</span>
                <span className="tabular-nums">{state.activeStudyDays.length} active days</span>
              </div>
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-[#7C827D] mb-1.5">
                {WEEKDAYS.map((d, i) => (
                  <div key={i}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5 text-center">
                {DECEMBER_DAYS.map((day) => {
                  const active = state.activeStudyDays.includes(day);
                  const isToday = day === new Date().getDate();
                  return (
                    <div
                      key={day}
                      className={`h-8 rounded-md flex items-center justify-center text-xs tabular-nums transition-colors ${
                        isToday
                          ? 'bg-[#24473B] text-white font-semibold'
                          : active
                            ? 'bg-[#EDF4F0] text-[#24473B] font-medium'
                            : 'text-[#6D736F] hover:bg-[#F4F1EA]'
                      }`}
                    >
                      {day}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E8E4DC] rounded-xl p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[#616763]">
                  {latestProgress ? 'Continue Reading' : 'Roadmap Library'}
                </p>
                <h3 className="font-editorial text-xl text-[#1E2320] mt-1">
                  {latestProgress ? latestProgress.bookTitle : 'Build & Apply Reading'}
                </h3>
                <p className="text-xs text-[#525854] mt-1.5 leading-relaxed">
                  {latestProgress
                    ? `Resume at Chapter ${latestProgress.lastChapterIdx + 1} (${latestProgress.percent}% complete).`
                    : 'Read A1–C2 books and click any word for an instant English-to-Bengali dictionary popup.'}
                </p>
              </div>
              <BookOpen className="w-5 h-5 text-[#24473B] shrink-0 mt-1" />
            </div>
            {latestProgress && (
              <div className="h-1.5 rounded-full bg-[#EFECE5] overflow-hidden mt-3">
                <div
                  className="h-full bg-[#24473B] rounded-full"
                  style={{ width: `${Math.min(100, Math.max(8, latestProgress.percent))}%` }}
                />
              </div>
            )}
            <button
              onClick={() => setRoute('library')}
              className="mt-4 w-full py-2.5 px-4 rounded-lg border border-[#DDD8CE] bg-[#FAF8F3] hover:bg-[#F1EDE4] text-sm font-medium text-[#1E2320] transition-colors cursor-pointer"
            >
              {latestProgress ? 'Resume Book' : 'Open Roadmap Library'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
