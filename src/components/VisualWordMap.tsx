import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import type { VisualVocabEntry } from '../data/visualVocabBank';

interface Props {
  entry: VisualVocabEntry;
  onSpeak: (text: string) => void;
}

interface ActiveNodeInfo {
  label: string;
  role: string;
  detail: string;
}

export function VisualWordMap({ entry, onSpeak }: Props) {
  const [selected, setSelected] = useState<ActiveNodeInfo>({
    label: entry.word,
    role: `${entry.pos} · ${entry.cefr}`,
    detail: `${entry.bangla} — ${entry.definition}`,
  });

  // Layout coordinates on 720x420 viewBox
  const cx = 360;
  const cy = 210;

  const synNodes = entry.synonyms.slice(0, 3).map((s, i) => ({
    x: 118,
    y: 86 + i * 76,
    label: s.word,
    role: 'Synonym',
    detail: `${s.bangla} — similar meaning to "${entry.word}"`,
  }));

  const antNodes = entry.antonyms.slice(0, 2).map((a, i) => ({
    x: 128,
    y: 318 + i * 54,
    label: a.word,
    role: 'Antonym',
    detail: `${a.bangla} — opposite meaning to "${entry.word}"`,
  }));

  const collNodes = entry.collocations.slice(0, 3).map((c, i) => ({
    x: 598,
    y: 88 + i * 72,
    label: c,
    role: 'Collocation',
    detail: `Natural high-band pairing used with "${entry.word}".`,
  }));

  const famEntries = Object.entries(entry.wordFamily).filter(([, v]) => Boolean(v)).slice(0, 3);
  const famNodes = famEntries.map(([k, v], i) => ({
    x: 592,
    y: 300 + i * 44,
    label: String(v),
    role: `Word Family (${k})`,
    detail: `${k.toUpperCase()} form of "${entry.word}".`,
  }));

  const drawCurve = (x1: number, y1: number, x2: number, y2: number) => {
    const midX = (x1 + x2) / 2;
    return `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
  };

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl glass-panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-3 text-xs text-[#526059] dark:text-[#A4B5AD]">
          <span>Click any connected node to hear pronunciation &amp; view meaning</span>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
            <span className="text-[#2A6E57] dark:text-[#5CD0A5]">Synonyms</span>
            <span>·</span>
            <span className="text-[#B54C44] dark:text-[#F4938C]">Antonyms</span>
            <span>·</span>
            <span className="text-[#3B6FA0] dark:text-[#7DB8EA]">Collocations</span>
            <span>·</span>
            <span className="text-[#8A5A2B] dark:text-[#E7B873]">Word Family</span>
          </div>
        </div>

        <svg
          viewBox="0 0 720 420"
          className="w-full h-auto max-h-[400px] select-none"
          role="img"
          aria-label={`Interactive word relationship map for ${entry.word}`}
        >
          {/* Connection Curves */}
          {synNodes.map((n, i) => (
            <path
              key={`sc-${i}`}
              d={drawCurve(cx - 72, cy - 10, n.x + 62, n.y)}
              fill="none"
              stroke="rgba(42, 110, 87, 0.42)"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
          ))}
          {antNodes.map((n, i) => (
            <path
              key={`ac-${i}`}
              d={drawCurve(cx - 64, cy + 28, n.x + 62, n.y)}
              fill="none"
              stroke="rgba(181, 76, 68, 0.42)"
              strokeWidth="2"
            />
          ))}
          {collNodes.map((n, i) => (
            <path
              key={`cc-${i}`}
              d={drawCurve(cx + 72, cy - 8, n.x - 86, n.y)}
              fill="none"
              stroke="rgba(59, 111, 160, 0.42)"
              strokeWidth="2"
            />
          ))}
          {famNodes.map((n, i) => (
            <path
              key={`fc-${i}`}
              d={drawCurve(cx + 66, cy + 28, n.x - 74, n.y)}
              fill="none"
              stroke="rgba(158, 104, 48, 0.42)"
              strokeWidth="2"
              strokeDasharray="3 3"
            />
          ))}

          {/* Synonym Nodes */}
          {synNodes.map((n, i) => (
            <g
              key={`sn-${i}`}
              onClick={() => {
                setSelected(n);
                onSpeak(n.label);
              }}
              className="cursor-pointer transition-transform hover:opacity-90"
            >
              <rect
                x={n.x - 68}
                y={n.y - 22}
                width="136"
                height="44"
                rx="14"
                fill="rgba(42, 110, 87, 0.14)"
                stroke="rgba(42, 110, 87, 0.45)"
                strokeWidth="1.2"
              />
              <text
                x={n.x}
                y={n.y - 2}
                textAnchor="middle"
                className="fill-[#17201C] dark:fill-[#EEF4F1] text-[12.5px] font-semibold"
              >
                {n.label}
              </text>
              <text
                x={n.x}
                y={n.y + 13}
                textAnchor="middle"
                className="fill-[#2A6E57] dark:fill-[#5CD0A5] text-[10px]"
              >
                Synonym
              </text>
            </g>
          ))}

          {/* Antonym Nodes */}
          {antNodes.map((n, i) => (
            <g
              key={`an-${i}`}
              onClick={() => {
                setSelected(n);
                onSpeak(n.label);
              }}
              className="cursor-pointer hover:opacity-90"
            >
              <rect
                x={n.x - 68}
                y={n.y - 20}
                width="136"
                height="40"
                rx="14"
                fill="rgba(181, 76, 68, 0.13)"
                stroke="rgba(181, 76, 68, 0.42)"
                strokeWidth="1.2"
              />
              <text
                x={n.x}
                y={n.y + 4}
                textAnchor="middle"
                className="fill-[#8E2A2A] dark:fill-[#F4938C] text-[12px] font-semibold"
              >
                {n.label}
              </text>
            </g>
          ))}

          {/* Collocation Nodes */}
          {collNodes.map((n, i) => (
            <g
              key={`cn-${i}`}
              onClick={() => {
                setSelected(n);
                onSpeak(n.label);
              }}
              className="cursor-pointer hover:opacity-90"
            >
              <rect
                x={n.x - 98}
                y={n.y - 20}
                width="196"
                height="40"
                rx="14"
                fill="rgba(59, 111, 160, 0.14)"
                stroke="rgba(59, 111, 160, 0.42)"
                strokeWidth="1.2"
              />
              <text
                x={n.x}
                y={n.y + 4}
                textAnchor="middle"
                className="fill-[#1E4266] dark:fill-[#9ED0F8] text-[11px] font-medium"
              >
                {n.label.length > 26 ? `${n.label.slice(0, 24)}…` : n.label}
              </text>
            </g>
          ))}

          {/* Word Family Nodes */}
          {famNodes.map((n, i) => (
            <g
              key={`fn-${i}`}
              onClick={() => {
                setSelected(n);
                onSpeak(n.label);
              }}
              className="cursor-pointer hover:opacity-90"
            >
              <rect
                x={n.x - 82}
                y={n.y - 17}
                width="164"
                height="34"
                rx="12"
                fill="rgba(158, 104, 48, 0.14)"
                stroke="rgba(158, 104, 48, 0.42)"
                strokeWidth="1.2"
              />
              <text
                x={n.x}
                y={n.y + 4}
                textAnchor="middle"
                className="fill-[#6E4920] dark:fill-[#E7B873] text-[11px] font-medium"
              >
                {n.label}
              </text>
            </g>
          ))}

          {/* Center Core Word Node */}
          <g
            onClick={() => {
              setSelected({
                label: entry.word,
                role: `${entry.pos} · ${entry.cefr}`,
                detail: `${entry.bangla} — ${entry.definition}`,
              });
              onSpeak(entry.word);
            }}
            className="cursor-pointer"
          >
            <rect
              x={cx - 88}
              y={cy - 52}
              width="176"
              height="104"
              rx="26"
              fill="#1E4D3E"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="2"
            />
            <text
              x={cx}
              y={cy - 10}
              textAnchor="middle"
              className="fill-white text-[20px] font-semibold"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {entry.word}
            </text>
            <text
              x={cx}
              y={cy + 12}
              textAnchor="middle"
              className="fill-[#BEE5D4] text-[11px] font-mono"
            >
              {entry.ipa}
            </text>
            <text
              x={cx}
              y={cy + 32}
              textAnchor="middle"
              className="fill-white/85 text-[10.5px]"
            >
              {entry.pos} · {entry.cefr}
            </text>
          </g>
        </svg>
      </div>

      {/* Selected Node Detail Bar */}
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-editorial text-xl text-[#1E2320] dark:text-[#EEF4F1]">
              {selected.label}
            </span>
            <span className="text-xs font-mono text-[#24473B] dark:text-[#5CD0A5]">
              {selected.role}
            </span>
          </div>
          <p className="font-bangla text-sm text-[#4D5B54] dark:text-[#B4C4BC]">
            {selected.detail}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSpeak(selected.label)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#24473B] text-white px-4 py-2 text-xs font-medium hover:bg-[#1B372E] cursor-pointer shrink-0"
        >
          <Volume2 className="w-3.5 h-3.5" />
          Pronounce
        </button>
      </div>
    </div>
  );
}
