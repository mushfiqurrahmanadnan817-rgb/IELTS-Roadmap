import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { WordDictionaryPopup } from './WordDictionaryPopup';

const IGNORE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'OPTION', 'BUTTON', 'SVG', 'PATH']);

function extractCleanWord(raw: string): string | null {
  const cleaned = raw.trim().replace(/^[^a-zA-Z]+|[^a-zA-Z'-]+$/g, '');
  if (!cleaned || cleaned.length < 2 || cleaned.length > 36) return null;
  if (!/^[a-zA-Z][a-zA-Z'-]*$/.test(cleaned)) return null;
  return cleaned;
}

export function GlobalDictionaryListener() {
  const [chip, setChip] = useState<{ word: string; sentence: string; x: number; y: number } | null>(null);
  const [activeLookup, setActiveLookup] = useState<{ word: string; sentence: string } | null>(null);

  useEffect(() => {
    const onMouseUp = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-dict-ignore="true"]')) return;
      if (IGNORE_TAGS.has(target.tagName) || target.closest('input, textarea, select')) return;

      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        setChip(null);
        return;
      }
      const text = sel.toString();
      // Only show single-word or hyphenated-word quick lookup
      if (text.trim().split(/\s+/).length > 2) {
        setChip(null);
        return;
      }
      const word = extractCleanWord(text);
      if (!word) {
        setChip(null);
        return;
      }

      const range = sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
      const rect = range?.getBoundingClientRect();
      const contextNode = sel.anchorNode?.textContent || '';
      const x = rect ? Math.min(window.innerWidth - 130, Math.max(12, rect.left + rect.width / 2 - 58)) : e.clientX;
      const y = rect ? Math.max(12, rect.top - 44) : Math.max(12, e.clientY - 44);
      setChip({ word, sentence: contextNode.slice(0, 260), x, y });
    };

    const onDoubleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-dict-ignore="true"]')) return;
      if (IGNORE_TAGS.has(target.tagName) || target.closest('input, textarea, select, button, a')) return;
      const sel = window.getSelection();
      const word = sel ? extractCleanWord(sel.toString()) : null;
      if (!word) return;
      const contextNode = sel?.anchorNode?.textContent || '';
      setChip(null);
      setActiveLookup({ word, sentence: contextNode.slice(0, 260) });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setChip(null);
        setActiveLookup(null);
      }
    };

    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('dblclick', onDoubleClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('dblclick', onDoubleClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <>
      {chip && !activeLookup && (
        <button
          type="button"
          data-dict-ignore="true"
          onClick={() => {
            setActiveLookup({ word: chip.word, sentence: chip.sentence });
            setChip(null);
          }}
          style={{ left: chip.x, top: chip.y }}
          className="fixed z-[65] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#24473B] text-white dark:bg-emerald-500 dark:text-slate-950 text-xs font-medium shadow-lg border border-white/25 cursor-pointer transition-transform hover:scale-105"
        >
          <BookOpen className="w-3.5 h-3.5" />
          Define “{chip.word}”
        </button>
      )}

      {activeLookup && (
        <div data-dict-ignore="true">
          <WordDictionaryPopup
            word={activeLookup.word}
            sentence={activeLookup.sentence}
            onClose={() => setActiveLookup(null)}
          />
        </div>
      )}
    </>
  );
}
