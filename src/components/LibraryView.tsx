import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Highlighter,
  Languages,
  Search,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { translateSentenceApi } from '../services/ai';
import { WordDictionaryPopup } from './WordDictionaryPopup';
import type { CefrLevel, LibraryBook } from '../types/ielts';

const HIGHLIGHT_STYLES: Record<'amber' | 'sage' | 'sky', string> = {
  amber: 'bg-[#F8E7C9] text-[#1E2320]',
  sage: 'bg-[#D6ECE1] text-[#1E2320]',
  sky: 'bg-[#D8E7F4] text-[#1E2320]',
};

const CEFR_TIERS: Array<{ id: 'All' | 'A1-A2' | 'B1-B2' | 'C1-C2' | CefrLevel; label: string }> = [
  { id: 'All', label: 'All CEFR' },
  { id: 'A1-A2', label: 'Beginner A1–A2' },
  { id: 'B1-B2', label: 'Intermediate B1–B2' },
  { id: 'C1-C2', label: 'Advanced C1–C2' },
];

export function LibraryView() {
  const {
    state,
    cloudBooks,
    readingProgress,
    bookmarks,
    addHighlight,
    removeHighlight,
    addBookmarkItem,
    updateBookProgress,
  } = useStore();

  const [collection, setCollection] = useState<'All' | 'Roadmap Originals' | 'English Classics' | 'Admin Uploads'>('All');
  const [cefrTier, setCefrTier] = useState<'All' | 'A1-A2' | 'B1-B2' | 'C1-C2' | CefrLevel>('All');
  const [query, setQuery] = useState('');
  const [selectedBook, setSelectedBook] = useState<LibraryBook | null>(null);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'scroll' | 'page'>('scroll');
  const [pageIdx, setPageIdx] = useState(0);
  const [inBookSearch, setInBookSearch] = useState('');
  const [banglaMode, setBanglaMode] = useState(true);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number | null>(null);
  const [activeColor, setActiveColor] = useState<'amber' | 'sage' | 'sky'>('amber');
  const [clickedWord, setClickedWord] = useState<{ word: string; sentence: string } | null>(null);
  const [aiTranslation, setAiTranslation] = useState<{
    bangla: string;
    patternNote: string;
    keywords: Array<{ word: string; meaningBangla: string; usage: string }>;
  } | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const filteredBooks = useMemo(() => {
    return cloudBooks.filter((b) => {
      if (collection !== 'All' && b.collection !== collection) return false;
      if (cefrTier === 'A1-A2' && !['A1', 'A2'].includes(b.cefr)) return false;
      if (cefrTier === 'B1-B2' && !['B1', 'B2'].includes(b.cefr)) return false;
      if (cefrTier === 'C1-C2' && !['C1', 'C2'].includes(b.cefr)) return false;
      if (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(cefrTier) && b.cefr !== cefrTier) {
        return false;
      }
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          b.title.toLowerCase().includes(q) ||
          b.genre.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.cefr.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cloudBooks, collection, cefrTier, query]);

  const openBook = (book: LibraryBook, resume = true) => {
    const prog = readingProgress[book.id];
    const startCh =
      resume && prog && prog.lastChapterIdx < book.chapters.length
        ? prog.lastChapterIdx
        : 0;
    setSelectedBook(book);
    setChapterIdx(startCh);
    setPageIdx(0);
    setActiveSentenceIdx(null);
    setAiTranslation(null);
    setInBookSearch('');
    const pct =
      book.chapters.length > 0
        ? Math.round(((startCh + 1) / book.chapters.length) * 100)
        : 100;
    updateBookProgress(book.id, book.title, startCh, pct);
  };

  const switchChapter = (book: LibraryBook, nextIdx: number) => {
    setChapterIdx(nextIdx);
    setPageIdx(0);
    setActiveSentenceIdx(null);
    setAiTranslation(null);
    const pct =
      book.chapters.length > 0
        ? Math.round(((nextIdx + 1) / book.chapters.length) * 100)
        : 100;
    updateBookProgress(book.id, book.title, nextIdx, pct);
  };

  const handleSelectSentence = async (idx: number, en: string, bookTitle: string) => {
    setActiveSentenceIdx(idx);
    setAiTranslation(null);
    if (!banglaMode) return;
    setLoadingAi(true);
    try {
      const res = await translateSentenceApi({ sentence: en, context: bookTitle });
      setAiTranslation(res);
    } catch {
      // Fallback stays silent because inline curated Bangla meaning is already rendered
    } finally {
      setLoadingAi(false);
    }
  };

  if (selectedBook) {
    const chapters = selectedBook.chapters.length > 0
      ? selectedBook.chapters
      : [{ title: selectedBook.title, sentences: [{ en: selectedBook.summary, bn: selectedBook.summaryBangla }] }];
    const chapter = chapters[chapterIdx] || chapters[0];
    const bookHighlights = state.highlights.filter(
      (h) => h.bookId === selectedBook.id && h.chapterIdx === chapterIdx
    );

    const searchLower = inBookSearch.trim().toLowerCase();
    const matchedSentences = chapter.sentences
      .map((s, idx) => ({ ...s, origIdx: idx }))
      .filter((s) =>
        !searchLower ||
        s.en.toLowerCase().includes(searchLower) ||
        s.bn.toLowerCase().includes(searchLower)
      );

    const sentencesPerPage = 4;
    const totalPages = Math.max(1, Math.ceil(matchedSentences.length / sentencesPerPage));
    const safePage = Math.min(pageIdx, totalPages - 1);
    const visibleSentences =
      viewMode === 'page'
        ? matchedSentences.slice(safePage * sentencesPerPage, (safePage + 1) * sentencesPerPage)
        : matchedSentences;

    const bookmarkRef = `${selectedBook.id}_ch${chapterIdx}`;
    const isBookmarked = bookmarks.some((b) => b.kind === 'page' && b.refId === bookmarkRef);

    return (
      <div className="space-y-6">
        {/* Reader Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8E4DC]">
          <button
            onClick={() => {
              setSelectedBook(null);
              setActiveSentenceIdx(null);
              setAiTranslation(null);
            }}
            className="inline-flex items-center gap-2 text-sm text-[#4B514D] hover:text-[#1E2320] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Library
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {selectedBook.pdfUrl && (
              <a
                href={selectedBook.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDD8CE] bg-white text-xs font-medium text-[#1E2320] hover:bg-[#F4F1EA] whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open PDF
              </a>
            )}

            <button
              onClick={() =>
                addBookmarkItem({
                  kind: 'page',
                  refId: bookmarkRef,
                  title: `${selectedBook.title} · Ch. ${chapterIdx + 1}`,
                  subtitle: chapter.title,
                })
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${
                isBookmarked
                  ? 'bg-[#EDF4F0] border-[#24473B] text-[#24473B]'
                  : 'bg-white border-[#DDD8CE] text-[#3F4541] hover:bg-[#F4F1EA]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              {isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>

            <div className="flex items-center p-0.5 bg-[#EFECE5] rounded-lg text-xs">
              <button
                onClick={() => setViewMode('scroll')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  viewMode === 'scroll' ? 'bg-white text-[#1E2320] font-medium' : 'text-[#616763]'
                }`}
              >
                Scroll
              </button>
              <button
                onClick={() => {
                  setViewMode('page');
                  setPageIdx(0);
                }}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  viewMode === 'page' ? 'bg-white text-[#1E2320] font-medium' : 'text-[#616763]'
                }`}
              >
                Page
              </button>
            </div>

            <div className="flex items-center gap-1 text-xs text-[#616763]">
              <Highlighter className="w-3.5 h-3.5" />
              {(['amber', 'sage', 'sky'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setActiveColor(c)}
                  className={`w-4 h-4 rounded-full border cursor-pointer ${
                    activeColor === c ? 'border-[#1E2320] scale-110' : 'border-transparent'
                  } ${c === 'amber' ? 'bg-[#F0D19B]' : c === 'sage' ? 'bg-[#B4DAC7]' : 'bg-[#B6D2EA]'}`}
                  aria-label={`Highlight color ${c}`}
                />
              ))}
            </div>

            <button
              onClick={() => setBanglaMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer font-bangla whitespace-nowrap ${
                banglaMode
                  ? 'bg-[#24473B] text-white border-[#24473B]'
                  : 'bg-white text-[#3F4541] border-[#DDD8CE]'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              {banglaMode ? 'বাংলা চালু' : 'বাংলা অর্থ'}
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Side Panel */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            <div className="bg-white border border-[#E8E4DC] rounded-xl p-5 space-y-3">
              <div className="text-xs text-[#616763]">
                {selectedBook.cefr} · {selectedBook.level} · {selectedBook.collection}
              </div>
              <h2 className="font-editorial text-2xl text-[#1E2320]">{selectedBook.title}</h2>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#7C827D] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={inBookSearch}
                  onChange={(e) => {
                    setInBookSearch(e.target.value);
                    setPageIdx(0);
                  }}
                  placeholder="Search inside chapter…"
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#DDD8CE] bg-[#FAF8F3] focus:outline-none focus:border-[#24473B]"
                />
              </div>

              {chapters.length > 1 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {chapters.map((ch, idx) => (
                    <button
                      key={`${ch.title}-${idx}`}
                      onClick={() => switchChapter(selectedBook, idx)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        chapterIdx === idx
                          ? 'bg-[#24473B] text-white'
                          : 'bg-[#F4F1EA] text-[#525854] hover:text-[#1E2320]'
                      }`}
                    >
                      Ch. {idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E8E4DC] rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#1E2320]">
                My highlights · {bookHighlights.length}
              </h3>
              {bookHighlights.length === 0 ? (
                <p className="text-xs text-[#616763] font-bangla">
                  যেকোনো শব্দে ক্লিক করে বাংলা ডিকশনারি দেখুন, অথবা বাক্যের ডানপাশে “বাংলা” বাটনে ক্লিক করে হাইলাইট সংরক্ষণ করুন।
                </p>
              ) : (
                <div className="space-y-2.5">
                  {bookHighlights.map((h) => (
                    <div
                      key={`${h.chapterIdx}-${h.sentenceIdx}`}
                      className="text-xs space-y-1 pb-2.5 border-b border-[#EFECE5] last:border-b-0"
                    >
                      <p className={`px-2 py-1 rounded ${HIGHLIGHT_STYLES[h.color]}`}>{h.text}</p>
                      <div className="flex items-center justify-between gap-2 text-[#616763]">
                        <span className="font-bangla truncate">{h.bn}</span>
                        <button
                          onClick={() => removeHighlight(h.bookId, h.chapterIdx, h.sentenceIdx)}
                          className="text-[11px] underline shrink-0 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* Main Book Page */}
          <article className="lg:col-span-8 bg-[#FFFEFB] border border-[#E8E4DC] rounded-2xl p-6 sm:p-11 space-y-7">
            <div className="text-center pb-5 border-b border-[#EFECE5]">
              <p className="text-xs text-[#7C827D] mb-2">
                {selectedBook.genre} · Level {selectedBook.cefr}
              </p>
              <h1 className="font-editorial text-3xl sm:text-4xl text-[#1E2320]">
                {chapter.title}
              </h1>
              <p className="text-xs text-[#7C827D] mt-2 font-bangla">
                Click any English word for dictionary popup · Click “Translate” for sentence meaning
              </p>
            </div>

            {visibleSentences.length === 0 ? (
              <p className="text-center text-sm text-[#616763] py-10">
                No matching sentences for “{inBookSearch}”.
              </p>
            ) : (
              <div className="space-y-5 font-editorial text-[19px] sm:text-[21px] leading-[1.8] text-[#222724]">
                {visibleSentences.map((s) => {
                  const idx = s.origIdx;
                  const hl = bookHighlights.find((h) => h.sentenceIdx === idx);
                  const isSelected = activeSentenceIdx === idx;
                  const tokens = s.en.split(/(\s+)/);

                  return (
                    <div key={idx} className="space-y-2">
                      <div
                        className={`rounded-lg px-2.5 py-1.5 -mx-2.5 transition-colors flex items-start justify-between gap-3 ${
                          hl
                            ? HIGHLIGHT_STYLES[hl.color]
                            : isSelected
                              ? 'bg-[#F3EFE6]'
                              : 'hover:bg-[#FAF7F2]'
                        }`}
                      >
                        <p className="flex-1 min-w-0">
                          {tokens.map((tok, tIdx) => {
                            if (/^\s+$/.test(tok)) return <span key={tIdx}>{tok}</span>;
                            const cleanWord = tok.replace(/^[^a-zA-Z0-9'-]+|[^a-zA-Z0-9'-]+$/g, '');
                            if (!cleanWord) return <span key={tIdx}>{tok}</span>;
                            return (
                              <span
                                key={tIdx}
                                onClick={() => setClickedWord({ word: cleanWord, sentence: s.en })}
                                className="hover:bg-[#E7F0EA] hover:text-[#1D3B31] hover:underline decoration-[#24473B]/40 underline-offset-4 rounded px-[1px] cursor-pointer transition-colors"
                              >
                                {tok}
                              </span>
                            );
                          })}
                        </p>
                        <button
                          onClick={() => handleSelectSentence(idx, s.en, selectedBook.title)}
                          className="font-sans text-[11px] font-medium px-2 py-1 rounded-md border border-[#E0DBD0] bg-white text-[#24473B] hover:bg-[#EDF4F0] shrink-0 mt-1.5 cursor-pointer whitespace-nowrap"
                          title="Translate & highlight sentence"
                        >
                          {isSelected ? 'Hide' : 'বাংলা'}
                        </button>
                      </div>

                      {isSelected && (
                        <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E4DFD4] font-sans text-sm space-y-3">
                          {banglaMode && (
                            <div className="space-y-1">
                              <p className="text-[11px] font-medium text-[#616763] font-bangla">
                                বাংলা অর্থ
                              </p>
                              <p className="font-bangla text-[15px] text-[#1D3B31] leading-relaxed">
                                {aiTranslation?.bangla || s.bn}
                              </p>
                            </div>
                          )}

                          {loadingAi && (
                            <p className="text-xs text-[#7C827D]">Analyzing sentence pattern…</p>
                          )}

                          {aiTranslation && (
                            <div className="space-y-2 pt-2 border-t border-[#E8E4DC]">
                              <p className="text-xs text-[#525854]">
                                <span className="font-semibold text-[#1E2320]">Pattern:</span>{' '}
                                {aiTranslation.patternNote}
                              </p>
                              {aiTranslation.keywords.length > 0 && (
                                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                                  {aiTranslation.keywords.map((kw) => (
                                    <button
                                      key={kw.word}
                                      onClick={() =>
                                        setClickedWord({ word: kw.word, sentence: s.en })
                                      }
                                      className="text-[#3F4541] hover:underline cursor-pointer"
                                    >
                                      <span className="font-semibold">{kw.word}</span>{' '}
                                      <span className="font-bangla text-[#24473B]">
                                        ({kw.meaningBangla})
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex items-center justify-between pt-1">
                            <button
                              onClick={() =>
                                hl
                                  ? removeHighlight(selectedBook.id, chapterIdx, idx)
                                  : addHighlight({
                                      bookId: selectedBook.id,
                                      bookTitle: selectedBook.title,
                                      chapterIdx,
                                      sentenceIdx: idx,
                                      color: activeColor,
                                      text: s.en,
                                      bn: s.bn,
                                    })
                              }
                              className="text-xs font-medium text-[#24473B] hover:underline cursor-pointer"
                            >
                              {hl ? 'Remove highlight' : 'Save highlight'}
                            </button>
                            <button
                              onClick={() => setActiveSentenceIdx(null)}
                              className="text-xs text-[#7C827D] hover:text-[#1E2320] cursor-pointer"
                            >
                              Close
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Page view pagination */}
            {viewMode === 'page' && totalPages > 1 && (
              <div className="pt-5 border-t border-[#EFECE5] flex items-center justify-between text-xs">
                <button
                  disabled={safePage === 0}
                  onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DDD8CE] bg-white disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Previous
                </button>
                <span className="font-mono tabular-nums text-[#616763]">
                  Page {safePage + 1} / {totalPages}
                </span>
                <button
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setPageIdx((p) => Math.min(totalPages - 1, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DDD8CE] bg-white disabled:opacity-40 cursor-pointer"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </article>
        </div>

        {clickedWord && (
          <WordDictionaryPopup
            word={clickedWord.word}
            sentence={clickedWord.sentence}
            onClose={() => setClickedWord(null)}
          />
        )}
      </div>
    );
  }

  const featured = cloudBooks[0];

  return (
    <div className="space-y-8">
      {/* Header & Collection Switch */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8E4DC]">
        <div>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-[#1E2320]">
            Roadmap <span className="italic font-normal text-[#24473B]">Library.</span>
          </h1>
          <p className="text-sm text-[#525854] mt-1.5 font-bangla">
            A1–C2 leveled books &amp; PDFs with click-any-word Bengali dictionary popup and cloud reading progress.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-lg self-start">
          {(['All', 'Roadmap Originals', 'English Classics', 'Admin Uploads'] as const).map((col) => (
            <button
              key={col}
              onClick={() => setCollection(col)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                collection === col ? 'bg-white text-[#1E2320] shadow-xs' : 'text-[#616763]'
              }`}
            >
              {col === 'All'
                ? 'All'
                : col === 'Roadmap Originals'
                  ? 'Originals'
                  : col === 'English Classics'
                    ? 'Classics'
                    : 'Resources'}
            </button>
          ))}
        </div>
      </div>

      {/* Featured Spotlight */}
      {featured && (
        <section className="bg-white border border-[#E8E4DC] rounded-2xl overflow-hidden grid md:grid-cols-12 items-stretch">
          <div className="md:col-span-4 bg-[#E6EFEF] min-h-[240px]">
            {featured.coverImage ? (
              <img
                src={featured.coverImage}
                alt={featured.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div
                className="w-full h-full p-8 flex flex-col justify-between"
                style={{ backgroundColor: featured.accentBg, color: featured.accentInk }}
              >
                <span className="text-xs opacity-80">{featured.cefr}</span>
                <p className="font-editorial text-3xl">{featured.title}</p>
              </div>
            )}
          </div>
          <div className="md:col-span-8 p-7 sm:p-9 flex flex-col justify-between">
            <div>
              <p className="text-xs text-[#616763]">
                Featured · {featured.cefr} · {featured.collection} · {featured.lengthLabel}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#1E2320] mt-2">
                {featured.title}
              </h2>
              <p className="text-sm text-[#525854] mt-3 max-w-xl leading-relaxed">
                {featured.summary}
              </p>
              {state.languageHint === 'en-bn' && (
                <p className="text-sm font-bangla text-[#24473B] mt-2 max-w-xl">
                  {featured.summaryBangla}
                </p>
              )}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={() => openBook(featured, true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#24473B] text-white text-sm font-medium hover:bg-[#1B372E] transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                {readingProgress[featured.id] ? 'Continue reading' : 'Read this book'}
              </button>
              {featured.pdfUrl && (
                <a
                  href={featured.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#DDD8CE] bg-white text-sm font-medium text-[#1E2320] hover:bg-[#F4F1EA]"
                >
                  <ExternalLink className="w-4 h-4" />
                  PDF Link
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Search & CEFR Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#7C827D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search story, CEFR (A1–C2), genre, or author…"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white focus:outline-none focus:border-[#24473B]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-lg self-start">
          {CEFR_TIERS.map((lv) => (
            <button
              key={lv.id}
              onClick={() => setCefrTier(lv.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                cefrTier === lv.id ? 'bg-white text-[#1E2320] shadow-xs' : 'text-[#616763]'
              }`}
            >
              {lv.label}
            </button>
          ))}
        </div>
      </div>

      {/* Book Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredBooks.map((book) => {
          const prog = readingProgress[book.id];
          return (
            <button
              key={book.id}
              onClick={() => openBook(book, true)}
              className="group text-left bg-white border border-[#E8E4DC] rounded-xl overflow-hidden hover:border-[#C7C0B2] transition-colors flex flex-col cursor-pointer"
            >
              <div
                className="aspect-[4/3] w-full overflow-hidden flex flex-col justify-between p-5"
                style={{ backgroundColor: book.accentBg, color: book.accentInk }}
              >
                {book.coverImage ? (
                  <img
                    src={book.coverImage}
                    alt={book.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover -m-5 min-w-[calc(100%+2.5rem)] min-h-[calc(100%+2.5rem)] group-hover:scale-[1.02] transition-transform duration-300"
                  />
                ) : (
                  <>
                    <span className="text-xs opacity-80">
                      {book.cefr} · {book.category.toUpperCase()}
                    </span>
                    <div>
                      <p className="font-editorial text-2xl leading-snug">{book.title}</p>
                      <p className="text-xs opacity-75 mt-1">{book.author}</p>
                    </div>
                  </>
                )}
              </div>
              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1">
                  <p className="text-xs text-[#616763]">
                    {book.cefr} · {book.level} · {book.lengthLabel}
                  </p>
                  <h3 className="font-editorial text-xl text-[#1E2320]">{book.title}</h3>
                  <p className="text-xs text-[#525854] line-clamp-2">{book.summary}</p>
                </div>

                {prog && (
                  <div className="pt-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[#24473B] font-medium">
                      <span>Continue · Ch. {prog.lastChapterIdx + 1}</span>
                      <span className="font-mono tabular-nums">{prog.percent}%</span>
                    </div>
                    <div className="h-1 rounded-full bg-[#EFECE5] overflow-hidden">
                      <div
                        className="h-full bg-[#24473B] rounded-full"
                        style={{ width: `${Math.min(100, Math.max(8, prog.percent))}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
