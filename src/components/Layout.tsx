import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BookOpen,
  BookMarked,
  Calculator,
  Calendar,
  Check,
  CheckSquare,
  Cloud,
  CloudOff,
  Compass,
  FileSearch,
  GraduationCap,
  Headphones,
  Home,
  Languages,
  Layers,
  Loader2,
  LogOut,
  Menu,
  Mic,
  Moon,
  PenTool,
  Quote,
  Search,
  ShieldCheck,
  Sparkles,
  SpellCheck,
  Sun,
  TrendingUp,
  Trophy,
  UserCircle,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { GlobalDictionaryListener } from './GlobalDictionaryListener';
import type { RouteId } from '../types/ielts';

interface NavItem {
  id: RouteId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: Array<{ title?: string; items: NavItem[] }> = [
  {
    items: [
      { id: 'today', label: 'Today', icon: Home },
      { id: 'roadmap', label: 'My Roadmap', icon: Compass },
      { id: 'cefr-hub', label: 'CEFR Levels', icon: GraduationCap },
      { id: 'library', label: 'Roadmap Library', icon: BookOpen },
      { id: 'circle', label: 'Roadmap Circle', icon: Users },
    ],
  },
  {
    title: 'Course',
    items: [{ id: 'homework', label: 'Homework', icon: CheckSquare }],
  },
  {
    title: 'IELTS Practice',
    items: [
      { id: 'cambridge-finder', label: 'Cambridge Finder', icon: FileSearch },
      { id: 'test-bank', label: '80×4 Test Bank', icon: Layers },
      { id: 'reading', label: 'Reading', icon: BookMarked },
      { id: 'listening', label: 'Listening', icon: Headphones },
      { id: 'writing', label: 'Writing', icon: PenTool },
      { id: 'speaking', label: 'Speaking', icon: Mic },
      { id: 'model-answers', label: 'Model Answers', icon: Sparkles },
      { id: 'mocks', label: 'Mock Tests', icon: Layers },
      { id: 'performance', label: 'Performance', icon: TrendingUp },
      { id: 'band-calculator', label: 'Band Calculator', icon: Calculator },
    ],
  },
  {
    title: 'Build Your English',
    items: [
      { id: 'vocabulary', label: 'Vocabulary', icon: Languages },
      { id: 'pronunciation', label: 'Pronunciation', icon: Volume2 },
      { id: 'phrasal-verbs', label: 'Phrasal Verbs', icon: BookOpen },
      { id: 'idioms', label: 'Idioms & Collocations', icon: Quote },
      { id: 'grammar', label: 'Grammar', icon: Calendar },
      { id: 'grammar-checker', label: 'Grammar Diagnostic', icon: SpellCheck },
    ],
  },
  {
    title: 'Insights',
    items: [
      { id: 'mistakes', label: 'Mistakes & Repairs', icon: AlertCircle },
      { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
      { id: 'profile', label: 'Profile & Saved', icon: UserCircle },
    ],
  },
];

const ROUTE_TITLES: Record<RouteId, string> = {
  today: 'Today',
  roadmap: 'My Roadmap',
  'cefr-hub': 'CEFR Levels',
  library: 'Roadmap Library',
  circle: 'Roadmap Circle',
  homework: 'Homework',
  'cambridge-finder': 'Cambridge Finder',
  'test-bank': '80×4 Official Test Bank',
  reading: 'Reading Practice',
  listening: 'Listening Practice',
  writing: 'Writing Studio',
  speaking: 'Speaking Studio',
  'model-answers': 'Model Answers (8.5–9)',
  mocks: 'Mock Tests',
  performance: 'Performance',
  'band-calculator': 'Band Calculator',
  vocabulary: 'Vocabulary',
  pronunciation: 'Pronunciation Studio',
  'phrasal-verbs': 'Phrasal Verbs',
  idioms: 'Idioms & Collocations',
  grammar: 'Grammar Practice',
  'grammar-checker': 'Grammar Diagnostic',
  mistakes: 'Mistakes & Repairs',
  leaderboard: 'Leaderboard',
  profile: 'Profile & Saved',
  admin: 'Admin Console',
};

export function Layout({ children }: { children: React.ReactNode }) {
  const { profile, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const {
    state,
    route,
    setRoute,
    syncStatus,
    activeTrack,
    setActiveTrack,
    notifications,
    unreadCount,
    markNotificationRead,
    toggleLanguageHint,
    overallBand,
  } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pushState, setPushState] = useState<'default' | 'granted' | 'denied' | 'unsupported'>('default');
  const notifRef = useRef<HTMLDivElement | null>(null);

  const openMistakesCount = state.mistakes.filter((m) => !m.repaired).length;

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPushState(Notification.permission);
    } else {
      setPushState('unsupported');
    }
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    if (notifOpen) {
      document.addEventListener('mousedown', onDocClick);
    }
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [notifOpen]);

  const handleNav = (id: RouteId) => {
    setRoute(id);
    setMobileOpen(false);
    setNotifOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnableBrowserAlerts = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setPushState(perm);
      if (perm === 'granted') {
        new Notification('IELTS Roadmap', {
          body: 'Browser alerts are now enabled for new mock tests and announcements.',
        });
      }
    } catch {
      // Ignore permission dialog cancellation
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full glass-nav border-r">
      <div className="flex items-center justify-between px-5 h-16 border-b border-black/5 dark:border-white/10 shrink-0">
        <button
          onClick={() => handleNav('today')}
          className="font-editorial text-[20px] font-semibold tracking-tight text-[#1E2320] dark:text-[#EEF4F1] whitespace-nowrap shrink-0 cursor-pointer"
        >
          IELTS <span className="italic font-normal text-[#24473B] dark:text-[#5CD0A5]">Roadmap</span>
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-[#616763] hover:text-[#1E2320] cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group, gi) => (
          <div key={gi} className="space-y-0.5">
            {group.title && (
              <div className="px-3 pb-1.5 text-[11px] font-medium text-[#7C827D] tracking-wide">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13.5px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EDF4F0] text-[#1D3B31] font-semibold'
                      : 'text-[#4B514D] hover:bg-[#F4F1EA] hover:text-[#1E2320] font-normal'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#24473B]' : 'text-[#7C827D]'
                      }`}
                    />
                    <span className="truncate whitespace-nowrap">{item.label}</span>
                  </span>
                  {item.id === 'mistakes' && openMistakesCount > 0 && (
                    <span className="text-[11px] font-mono tabular-nums text-[#A66E38] ml-2">
                      {openMistakesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}

        {isAdmin && (
          <div className="space-y-0.5 pt-2 border-t border-[#EFECE5]">
            <div className="px-3 pb-1.5 text-[11px] font-medium text-[#7C827D] tracking-wide">
              Administration
            </div>
            <button
              onClick={() => handleNav('admin')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13.5px] transition-colors cursor-pointer ${
                route === 'admin'
                  ? 'bg-[#24473B] text-white font-semibold'
                  : 'text-[#24473B] bg-[#F4F7F5] hover:bg-[#E7EFEA] font-medium'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span className="truncate whitespace-nowrap">Admin Console</span>
            </button>
          </div>
        )}
      </nav>

      <div className="p-3 border-t border-[#EFECE5] shrink-0 space-y-2">
        <button
          onClick={() => handleNav('profile')}
          className="w-full text-left flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-[#F9F8F5] hover:bg-[#F1EEE7] transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-[#1E2320] truncate">
              {profile?.fullName || state.studentName}
            </div>
            <div className="text-[11px] text-[#616763] font-mono tabular-nums whitespace-nowrap">
              {profile?.accountId || 'Member'} · Band {overallBand.toFixed(1)}
            </div>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-[#24473B] font-medium shrink-0">
            {state.xp.toLocaleString()} XP
          </span>
        </button>

        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[#616763] hover:text-[#9E3A3A] hover:bg-[#FDF2F2] transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen flex text-[#17201C] dark:text-[#EEF4F1]">
      {/* Animated Liquid Glass Ambient Background */}
      <div className="ambient-canvas" aria-hidden="true">
        <div className="ambient-orb ambient-orb-1" />
        <div className="ambient-orb ambient-orb-2" />
        <div className="ambient-orb ambient-orb-3" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 sticky top-0 h-screen z-20">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-[276px] max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-15 sm:h-16 glass-nav border-b px-4 sm:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#4B514D] hover:bg-[#EFECE5] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden md:inline text-[#7C827D] whitespace-nowrap shrink-0">
                IELTS Roadmap
              </span>
              <span className="hidden md:inline text-[#C9C3B8]" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-[#1E2320] truncate whitespace-nowrap">
                {ROUTE_TITLES[route]}
              </span>
            </div>

            {/* Subtle Sync Status */}
            {syncStatus !== 'idle' && (
              <span
                className={`hidden sm:inline-flex items-center gap-1 text-[11px] font-medium ml-2 whitespace-nowrap shrink-0 ${
                  syncStatus === 'error'
                    ? 'text-[#A63A3A]'
                    : syncStatus === 'saving'
                      ? 'text-[#616763]'
                      : 'text-[#3B6D59]'
                }`}
                title="Cloud sync status"
              >
                {syncStatus === 'saving' && <Loader2 className="w-3 h-3 animate-spin" />}
                {syncStatus === 'saved' && <Cloud className="w-3 h-3" />}
                {syncStatus === 'error' && <CloudOff className="w-3 h-3" />}
                {syncStatus === 'saving' ? 'Saving…' : syncStatus === 'saved' ? 'Saved' : 'Sync error'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Global Track A / Track B Switcher */}
            <div
              className="hidden xl:flex items-center p-0.5 glass-control rounded-lg text-[11px] font-mono"
              title="Switch IELTS target track across modules"
            >
              <button
                type="button"
                onClick={() => setActiveTrack('track-a')}
                className={`px-2 py-1 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeTrack === 'track-a'
                    ? 'bg-[#24473B] text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                    : 'text-[#616763] dark:text-slate-300'
                }`}
              >
                Track A · 6.0–7.5
              </button>
              <button
                type="button"
                onClick={() => setActiveTrack('track-b')}
                className={`px-2 py-1 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeTrack === 'track-b'
                    ? 'bg-[#7A5119] text-white dark:bg-amber-400 dark:text-slate-950 font-semibold'
                    : 'text-[#616763] dark:text-slate-300'
                }`}
              >
                Track B · 8.0–9.0
              </button>
            </div>

            {/* Light / Dark Liquid Glass Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg glass-control text-[#3F4541] dark:text-[#DCE8E2] hover:scale-105 transition-all cursor-pointer"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-[#E7B873]" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-lg glass-control text-[#3F4541] dark:text-[#DCE8E2] hover:scale-105 transition-all cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#A63A3A] text-white text-[10px] font-mono tabular-nums flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[320px] max-w-[90vw] bg-white border border-[#E8E4DC] rounded-xl shadow-lg z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#EFECE5] flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#1E2320]">
                      Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
                    </span>
                    {pushState === 'default' && (
                      <button
                        onClick={handleEnableBrowserAlerts}
                        className="text-[11px] font-medium text-[#24473B] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Enable alerts
                      </button>
                    )}
                  </div>
                  <div className="max-h-[340px] overflow-y-auto divide-y divide-[#F1EEE7]">
                    {notifications.length === 0 ? (
                      <p className="p-5 text-xs text-[#616763] text-center font-bangla">
                        কোনো নতুন নোটিফিকেশন নেই। You are all caught up.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-4 space-y-1.5 ${n.read ? 'bg-white' : 'bg-[#F5F9F6]'}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-[#1E2320] font-bangla leading-snug">
                              {n.title}
                            </p>
                            {!n.read && (
                              <button
                                onClick={() => markNotificationRead(n.id)}
                                className="text-[#24473B] hover:text-[#1D3B31] shrink-0 cursor-pointer"
                                title="Mark as read"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="text-xs text-[#525854] font-bangla leading-relaxed">
                            {n.message}
                          </p>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[10.5px] text-[#888E89] tabular-nums">
                              {n.createdAt ? new Date(n.createdAt).toLocaleDateString() : ''}
                            </span>
                            {n.linkRoute && (
                              <button
                                onClick={() => {
                                  markNotificationRead(n.id);
                                  handleNav(n.linkRoute!);
                                }}
                                className="text-[11px] font-medium text-[#24473B] hover:underline cursor-pointer"
                              >
                                Open →
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={toggleLanguageHint}
              className="hidden sm:inline-flex px-3 py-1.5 text-xs font-medium rounded-lg border border-[#DDD8CE] bg-white text-[#3F4541] hover:bg-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bangla"
              title="Toggle Bangla study hints"
            >
              {state.languageHint === 'en-bn' ? 'EN + বাংলা' : 'EN Only'}
            </button>
            <button
              onClick={() => handleNav('cambridge-finder')}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#DDD8CE] bg-white text-[#3F4541] hover:bg-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[#7C827D]" />
              Finder
            </button>
            <button
              onClick={() => handleNav('mocks')}
              className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#24473B] text-white hover:bg-[#1B372E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start Mock
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1160px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Website-wide EN–BN 13-field word dictionary listener */}
      <GlobalDictionaryListener />
    </div>
  );
}
