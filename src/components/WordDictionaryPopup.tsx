import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Loader2,
  Plus,
  Volume2,
  X,
} from 'lucide-react';
import { getCachedWord, saveCachedWord } from '../lib/firestoreStore';
import { lookupWordApi, type DictionaryLookupResult } from '../services/ai';
import { useStore } from '../context/StoreContext';

interface Props {
  word: string;
  sentence?: string;
  onClose: () => void;
}

export function WordDictionaryPopup({ word, sentence, onClose }: Props) {
  const { savedWords, saveDictionaryWord, bookmarks, addBookmarkItem } = useStore();
  const [entry, setEntry] = useState<DictionaryLookupResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [savingVocab, setSavingVocab] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [justBookmarked, setJustBookmarked] = useState(false);

  const normalized = word.replace(/^[^a-zA-Z'-]+|[^a-zA-Z'-]+$/g, '').trim();
  const alreadyInVocab = savedWords.some(
    (w) => w.word.toLowerCase() === normalized.toLowerCase()
  );
  const alreadyBookmarked = bookmarks.some(
    (b) => b.kind === 'word' && b.refId.toLowerCase() === normalized.toLowerCase()
  );

  useEffect(() => {
    if (!normalized) {
      setError('No valid word selected.');
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    setEntry(null);

    (async () => {
      try {
        const cached = await getCachedWord(normalized);
        // Only short-circuit cache if it already holds the upgraded rich fields
        if (cached && cached.explanationBangla && cached.wordFamily && !cancelled) {
          setEntry(cached);
          setLoading(false);
          return;
        }
        const fetched = await lookupWordApi({ word: normalized, sentence });
        if (!cancelled) {
          setEntry(fetched);
          setLoading(false);
          saveCachedWord(fetched).catch(() => {});
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to look up this word right now.');
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [normalized, sentence]);

  const speak = (text: string, lang: 'en-GB' | 'en-US') => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = 0.88;
      window.speechSynthesis.speak(u);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(entry?.word || normalized);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleSaveVocab = async () => {
    if (!entry) return;
    setSavingVocab(true);
    await saveDictionaryWord(entry);
    setSavingVocab(false);
    setJustSaved(true);
  };

  const handleBookmark = async () => {
    if (!entry) return;
    await addBookmarkItem({
      kind: 'word',
      refId: entry.word.toLowerCase(),
      title: entry.word,
      subtitle: `${entry.pos}${entry.cefr ? ` · ${entry.cefr}` : ''} · ${entry.bangla}`,
    });
    setJustBookmarked(true);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl glass-panel-strong rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col border border-[var(--glass-border-subtle)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-white/60 dark:bg-white/[0.04] border-b border-[var(--glass-border-subtle)] flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2 className="font-editorial text-3xl text-[#1E2320] dark:text-slate-100 truncate">
                {entry?.word || normalized}
              </h2>
              {entry?.pos && (
                <span className="text-xs italic text-[#616763] dark:text-slate-400">
                  {entry.pos}
                </span>
              )}
              {entry?.cefr && (
                <span className="text-[11px] font-mono font-semibold text-[#24473B] dark:text-emerald-300">
                  CEFR {entry.cefr}
                </span>
              )}
            </div>
            {(entry?.ipaUk || entry?.ipaUs || entry?.ipa) && (
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#616763] dark:text-slate-400">
                <span>UK {entry.ipaUk || entry.ipa}</span>
                {entry.ipaUs && <span>· US {entry.ipaUs}</span>}
              </div>
            )}
            {entry?.bangla && (
              <p className="font-bangla text-lg font-medium text-[#24473B] dark:text-emerald-400">
                {entry.bangla}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#616763] dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
            aria-label="Close dictionary popup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable 13-field Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {loading ? (
            <div className="py-14 flex flex-col items-center justify-center gap-3 text-sm text-[#616763] dark:text-slate-300">
              <Loader2 className="w-6 h-6 animate-spin text-[#24473B] dark:text-emerald-400" />
              <span className="font-bangla">শব্দের অর্থ, IPA, সমার্থক ও word family তৈরি হচ্ছে…</span>
            </div>
          ) : error ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-[#A63A3A] dark:text-rose-300">{error}</p>
              <button
                onClick={onClose}
                className="text-xs font-medium text-[#24473B] dark:text-emerald-400 underline cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : entry ? (
            <>
              {/* Definition & Bengali Explanation */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-[#7C827D] dark:text-slate-400 uppercase tracking-wider">
                    English Definition
                  </p>
                  <p className="text-sm text-[#1E2320] dark:text-slate-100 leading-relaxed">
                    {entry.definition}
                  </p>
                </div>
                {entry.explanationBangla && (
                  <div className="space-y-1">
                    <p className="text-[11px] font-medium text-[#7C827D] dark:text-slate-400 uppercase tracking-wider">
                      বাংলা ব্যাখ্যা
                    </p>
                    <p className="text-sm font-bangla text-[#1D3B31] dark:text-emerald-200 leading-relaxed">
                      {entry.explanationBangla}
                    </p>
                  </div>
                )}
              </div>

              {/* Example Sentence */}
              {entry.example && (
                <div className="p-4 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-[var(--glass-border-subtle)] space-y-1.5">
                  <p className="text-[11px] font-medium text-[#7C827D] dark:text-slate-400 uppercase tracking-wider">
                    Example in Context
                  </p>
                  <p className="text-sm italic text-[#1E2320] dark:text-slate-100 leading-relaxed">
                    “{entry.example}”
                  </p>
                  {entry.exampleBangla && (
                    <p className="text-sm font-bangla text-[#24473B] dark:text-emerald-400 leading-relaxed">
                      {entry.exampleBangla}
                    </p>
                  )}
                </div>
              )}

              {/* Synonyms & Antonyms */}
              {(entry.synonyms.length > 0 || entry.antonyms.length > 0) && (
                <div className="grid sm:grid-cols-2 gap-4">
                  {entry.synonyms.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-medium text-[#7C827D] dark:text-slate-400 uppercase tracking-wider">
                        Synonyms (সমার্থক)
                      </p>
                      <div className="space-y-1.5">
                        {entry.synonyms.map((s) => (
                          <div
                            key={s.word}
                            className="flex items-baseline justify-between gap-2 text-xs pb-1 border-b border-[var(--glass-border-subtle)] last:border-b-0"
                          >
                            <span className="font-medium text-[#1E2320] dark:text-slate-100">
                              {s.word}
                            </span>
                            <span className="font-bangla text-[#24473B] dark:text-emerald-400">
                              {s.bangla}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {entry.antonyms.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-medium text-[#7C827D] dark:text-slate-400 uppercase tracking-wider">
                        Antonyms (বিপরীত)
                      </p>
                      <div className="space-y-1.5">
                        {entry.antonyms.map((a) => (
                          <div
                            key={a.word}
                            className="flex items-baseline justify-between gap-2 text-xs pb-1 border-b border-[var(--glass-border-subtle)] last:border-b-0"
                          >
                            <span className="font-medium text-[#1E2320] dark:text-slate-100">
                              {a.word}
                            </span>
                            <span className="font-bangla text-[#8A5A2B] dark:text-amber-300">
                              {a.bangla}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Word Family */}
              {entry.wordFamily && entry.wordFamily.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-medium text-[#7C827D] dark:text-slate-400 uppercase tracking-wider">
                    Word Family &amp; Related Forms
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {entry.wordFamily.map((wf) => (
                      <div
                        key={`${wf.form}-${wf.pos}`}
                        className="flex items-baseline justify-between gap-2 px-3 py-2 rounded-lg bg-white/50 dark:bg-white/[0.04] border border-[var(--glass-border-subtle)] text-xs"
                      >
                        <span className="font-medium text-[#1E2320] dark:text-slate-100">
                          {wf.form}{' '}
                          <span className="italic font-normal text-[#616763] dark:text-slate-400">
                            ({wf.pos})
                          </span>
                        </span>
                        <span className="font-bangla text-[#24473B] dark:text-emerald-400">
                          {wf.bangla}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Collocations */}
              {entry.collocations.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-[#7C827D] dark:text-slate-400 uppercase tracking-wider">
                    Common Collocations
                  </p>
                  <p className="text-xs text-[#3F4541] dark:text-slate-200 leading-relaxed">
                    {entry.collocations.join('  ·  ')}
                  </p>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3.5 bg-white/60 dark:bg-white/[0.04] border-t border-[var(--glass-border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => speak(entry?.word || normalized, 'en-GB')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-control text-xs font-medium text-[#1E2320] dark:text-slate-100 cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-3.5 h-3.5" />
              UK
            </button>
            <button
              onClick={() => speak(entry?.word || normalized, 'en-US')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-control text-xs font-medium text-[#1E2320] dark:text-slate-100 cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-3.5 h-3.5" />
              US
            </button>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-control text-xs font-medium text-[#1E2320] dark:text-slate-100 cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#3B6D59]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleBookmark}
              disabled={!entry || alreadyBookmarked || justBookmarked}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-control text-xs font-medium text-[#1E2320] dark:text-slate-100 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Bookmark className="w-3.5 h-3.5" />
              {alreadyBookmarked || justBookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
            <button
              onClick={handleSaveVocab}
              disabled={!entry || savingVocab || alreadyInVocab || justSaved}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#24473B] dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-medium hover:bg-[#1B372E] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {alreadyInVocab || justSaved ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              {alreadyInVocab || justSaved ? 'Saved' : 'Save to Notebook'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
