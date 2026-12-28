import { useState } from 'react';
import { Search } from 'lucide-react';
import { CAMBRIDGE_BOOKS } from '../data/content';
import { useStore } from '../context/StoreContext';

export function CambridgeFinderView() {
  const { setRoute } = useStore();
  const [query, setQuery] = useState('');
  const [selectedBook, setSelectedBook] = useState<number | 'all'>('all');

  const rows = CAMBRIDGE_BOOKS.flatMap((book) =>
    book.tests.map((test) => ({ book, test }))
  ).filter(({ book, test }) => {
    if (selectedBook !== 'all' && book.number !== selectedBook) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      book.title.toLowerCase().includes(q) ||
      test.readingTypes.some((t) => t.toLowerCase().includes(q)) ||
      test.listeningTypes.some((t) => t.toLowerCase().includes(q)) ||
      test.writingTask2.toLowerCase().includes(q) ||
      test.speakingPart2.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-[#E8E4DC]">
        <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-[#1E2320]">
          Cambridge <span className="italic font-normal text-[#24473B]">Finder.</span>
        </h1>
        <p className="text-sm text-[#525854] mt-1.5">
          Search across Cambridge IELTS 14–21 by question type, essay topic, or speaking cue card.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#7C827D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Map Labeling, T/F/NG, libraries, remote work…"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white focus:outline-none focus:border-[#24473B]"
          />
        </div>
        <select
          value={selectedBook}
          onChange={(e) => setSelectedBook(e.target.value === 'all' ? 'all' : Number(e.target.value))}
          className="px-3 py-2 text-sm rounded-lg border border-[#DDD8CE] bg-white self-start"
          aria-label="Filter by Cambridge book"
        >
          <option value="all">All books (14–21)</option>
          {CAMBRIDGE_BOOKS.map((b) => (
            <option key={b.number} value={b.number}>
              Cambridge {b.number} ({b.year})
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-[#E8E4DC] rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[700px]">
          <thead className="border-b border-[#EFECE5] text-xs text-[#616763]">
            <tr>
              <th className="py-3.5 px-5 font-medium">Book & Test</th>
              <th className="py-3.5 px-5 font-medium">Reading Types</th>
              <th className="py-3.5 px-5 font-medium">Listening Types</th>
              <th className="py-3.5 px-5 font-medium">Writing Task 2 Topic</th>
              <th className="py-3.5 px-5 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1EEE7]">
            {rows.map(({ book, test }) => (
              <tr key={`${book.number}-${test.testNo}`} className="hover:bg-[#FAF9F6]">
                <td className="py-4 px-5 whitespace-nowrap">
                  <div className="font-medium text-[#1E2320] tabular-nums">
                    C{book.number} · Test {test.testNo}
                  </div>
                  <div className="text-xs text-[#7C827D] tabular-nums">{book.year}</div>
                </td>
                <td className="py-4 px-5 text-xs text-[#3F4541]">
                  {test.readingTypes.join(' · ')}
                </td>
                <td className="py-4 px-5 text-xs text-[#3F4541]">
                  {test.listeningTypes.join(' · ')}
                </td>
                <td className="py-4 px-5 text-xs text-[#3F4541] max-w-xs">
                  {test.writingTask2}
                </td>
                <td className="py-4 px-5 text-right whitespace-nowrap">
                  <button
                    onClick={() => setRoute('writing')}
                    className="text-xs font-medium text-[#24473B] hover:underline cursor-pointer"
                  >
                    Practice →
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
