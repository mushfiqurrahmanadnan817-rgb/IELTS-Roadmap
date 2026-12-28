import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ASSETS } from '../data/content';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, profile, authReady, authError, signInWithGoogle, completeOnboarding, logout } =
    useAuth();

  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [institution, setInstitution] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F9F8F5] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="font-editorial text-2xl text-[#1E2320]">
            IELTS <span className="italic font-normal text-[#24473B]">Roadmap</span>
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-[#616763]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Loading your workspace…
          </div>
        </div>
      </div>
    );
  }

  // Step 1: Unauthenticated Sign-In Screen matching editorial reference video aesthetic
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F9F8F5] text-[#1E2320] flex flex-col">
        <header className="h-16 px-6 sm:px-10 border-b border-[#E8E4DC] flex items-center justify-between">
          <span className="font-editorial text-[21px] font-semibold tracking-tight whitespace-nowrap shrink-0">
            IELTS <span className="italic font-normal text-[#24473B]">Roadmap</span>
          </span>
          <button
            onClick={signInWithGoogle}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-[#24473B] text-white hover:bg-[#1B372E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign in with Google
          </button>
        </header>

        <main className="flex-1 max-w-[1160px] w-full mx-auto px-6 sm:px-10 py-12 lg:py-16 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-medium text-[#616763] tracking-wide">
              Personalised English & IELTS Learning Ecosystem
            </p>
            <h1 className="font-editorial text-[clamp(2.4rem,4.4vw,3.75rem)] leading-[1.08] tracking-tight text-balance">
              Calm, guided preparation for your{' '}
              <span className="italic font-normal text-[#24473B]">highest band.</span>
            </h1>
            <p className="font-bangla text-[15.5px] leading-relaxed text-[#4F5551] max-w-lg">
              নিজের লেভেল অনুযায়ী A1–C2 ডিজিটাল বই পড়ুন, যেকোনো শব্দ বা বাক্যে ক্লিক করে বাংলা অর্থ ও সমার্থক শব্দ দেখুন, সময়বদ্ধ IELTS মক টেস্ট দিন এবং সব অগ্রগতি স্থায়ীভাবে আপনার অ্যাকাউন্টে সংরক্ষণ করুন।
            </p>

            <div className="space-y-2.5 text-sm text-[#3F4541] pt-1">
              {[
                'Cross-device saved scores, vocabulary, bookmarks & reading progress',
                'Interactive English-to-Bengali dictionary inside every book',
                'Timed IELTS mock exams with protected post-submit answer keys',
              ].map((pt) => (
                <div key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#3B6D59] shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 space-y-3">
              <button
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-3 px-6 py-3 rounded-lg bg-[#24473B] text-white text-sm font-medium hover:bg-[#1B372E] transition-colors cursor-pointer"
              >
                Continue with Google
                <ArrowRight className="w-4 h-4" />
              </button>
              {authError && (
                <p className="text-xs text-[#9B2C2C] bg-[#FDF2F2] border border-[#F2CCCC] rounded-lg px-3.5 py-2 max-w-md">
                  {authError}
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-[#E8E4DC] bg-[#F4F1EA] aspect-[16/11]">
              <img
                src={ASSETS.heroToday}
                alt="Editorial notebook, fountain pen, map, and airplane"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Step 2: Mandatory 4-Field Introductory Registration Form
  if (!profile || !profile.onboardingComplete) {
    const prefilledName = fullName || user.displayName || '';

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setFormError(null);
      const finalName = (fullName || user.displayName || '').trim();
      if (finalName.length < 2) {
        setFormError('Please enter your full name.');
        return;
      }
      if (mobileNumber.trim().length < 7) {
        setFormError('Please enter a valid mobile number.');
        return;
      }
      if (institution.trim().length < 2) {
        setFormError('Please enter your current educational institution.');
        return;
      }
      setSubmitting(true);
      try {
        await completeOnboarding({
          fullName: finalName,
          mobileNumber: mobileNumber.trim(),
          institution: institution.trim(),
        });
      } catch (err) {
        setFormError(err instanceof Error ? err.message : 'Unable to save registration.');
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="min-h-screen bg-[#F9F8F5] text-[#1E2320] flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-xl bg-white border border-[#E8E4DC] rounded-2xl p-7 sm:p-10 space-y-6">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#EFECE5]">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs text-[#24473B] font-medium">
                <BookOpen className="w-3.5 h-3.5" />
                One-time Registration · এককালীন নিবন্ধন
              </div>
              <h1 className="font-editorial text-3xl text-[#1E2320]">
                Complete your <span className="italic font-normal text-[#24473B]">profile.</span>
              </h1>
              <p className="font-bangla text-xs text-[#525854]">
                মূল প্ল্যাটফর্ম ও মক টেস্টে প্রবেশের আগে নিচের ৪টি তথ্য পূরণ করুন। আপনার অ্যাকাউন্টটি স্থায়ীভাবে সংরক্ষিত থাকবে।
              </p>
            </div>
            <button
              onClick={logout}
              className="text-xs text-[#616763] hover:text-[#1E2320] underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign out
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#2F3531]">
                Full Name <span className="font-bangla text-[#616763]">(পূর্ণ নাম)</span> *
              </label>
              <input
                type="text"
                required
                value={prefilledName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Rahim Uddin"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#DDD8CE] bg-[#FAF9F6] focus:outline-none focus:border-[#24473B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#2F3531]">
                Mobile Number <span className="font-bangla text-[#616763]">(মোবাইল নম্বর)</span> *
              </label>
              <input
                type="tel"
                required
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="e.g. +880 17XX-XXXXXX"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#DDD8CE] bg-[#FAF9F6] focus:outline-none focus:border-[#24473B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#2F3531]">
                Gmail Address <span className="font-bangla text-[#616763]">(জিমেইল ঠিকানা)</span> *
              </label>
              <input
                type="email"
                readOnly
                value={user.email || ''}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E6E2D9] bg-[#F2EFE8] text-[#525854] cursor-not-allowed"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#2F3531]">
                Current Educational Institution{' '}
                <span className="font-bangla text-[#616763]">(বর্তমান শিক্ষাপ্রতিষ্ঠান)</span> *
              </label>
              <input
                type="text"
                required
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="e.g. Dhaka University / Notre Dame College"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#DDD8CE] bg-[#FAF9F6] focus:outline-none focus:border-[#24473B]"
              />
            </div>

            {formError && (
              <p className="text-xs text-[#9B2C2C] bg-[#FDF2F2] border border-[#F2CCCC] rounded-lg px-3.5 py-2">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-lg bg-[#24473B] text-white text-sm font-medium hover:bg-[#1B372E] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Creating account…' : 'Create account & enter platform'}
            </button>
          </form>

          <div className="flex items-center gap-2 text-[11.5px] text-[#7C827D] pt-2">
            <ShieldCheck className="w-4 h-4 text-[#3B6D59] shrink-0" />
            <span>
              Your contact details are stored privately under your account and only visible to you and authorized administrators.
            </span>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
