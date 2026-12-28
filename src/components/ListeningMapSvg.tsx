export interface MapLandmark {
  letter: string;
  label: string;
}

const DEFAULT_LANDMARKS: MapLandmark[] = [
  { letter: 'A', label: 'Cafe' },
  { letter: 'B', label: 'Cinema' },
  { letter: 'C', label: 'North Corner' },
  { letter: 'D', label: 'East Junction' },
  { letter: 'E', label: 'South Walk' },
  { letter: 'F', label: 'Bus Stop' },
];

export function ListeningMapSvg({ landmarks }: { landmarks?: MapLandmark[] }) {
  const items = landmarks && landmarks.length >= 4 ? landmarks.slice(0, 6) : DEFAULT_LANDMARKS;
  const slots = [
    { x: 40, y: 38, w: 120, h: 42 },
    { x: 200, y: 38, w: 120, h: 42 },
    { x: 380, y: 30, w: 120, h: 42 },
    { x: 40, y: 140, w: 120, h: 42 },
    { x: 200, y: 140, w: 120, h: 42 },
    { x: 380, y: 148, w: 120, h: 42 },
  ];

  return (
    <div className="rounded-xl border border-[var(--glass-border-subtle)] bg-white/65 dark:bg-slate-900/70 p-4 space-y-2">
      <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span className="font-medium text-[var(--text-primary)]">Site Plan / Map Reference</span>
        <span className="font-mono">N ↑</span>
      </div>
      <svg viewBox="0 0 540 220" className="w-full h-52">
        {/* Main horizontal & vertical streets */}
        <rect x="0" y="96" width="540" height="30" rx="4" fill="currentColor" fillOpacity="0.08" />
        <rect x="338" y="0" width="28" height="220" rx="4" fill="currentColor" fillOpacity="0.08" />
        <text x="175" y="115" textAnchor="middle" className="fill-current opacity-65 text-[11px] font-medium">
          High Street
        </text>
        <text
          x="352"
          y="60"
          textAnchor="middle"
          className="fill-current opacity-65 text-[10px] font-medium"
          transform="rotate(-90 352 60)"
        >
          West St
        </text>
        <text
          x="352"
          y="170"
          textAnchor="middle"
          className="fill-current opacity-65 text-[10px] font-medium"
          transform="rotate(-90 352 170)"
        >
          East St
        </text>

        {items.map((lm, i) => {
          const s = slots[i];
          if (!s) return null;
          return (
            <g key={lm.letter}>
              <rect
                x={s.x}
                y={s.y}
                width={s.w}
                height={s.h}
                rx="8"
                fill="rgba(56, 189, 248, 0.14)"
                stroke="#38BDF8"
                strokeWidth="1.5"
              />
              <circle cx={s.x + 16} cy={s.y + s.h / 2} r="10" fill="#0284C7" />
              <text
                x={s.x + 16}
                y={s.y + s.h / 2 + 3.5}
                textAnchor="middle"
                fill="#ffffff"
                className="text-[10px] font-mono font-semibold"
              >
                {lm.letter}
              </text>
              <text
                x={s.x + 32}
                y={s.y + s.h / 2 + 3.5}
                className="fill-current text-[10.5px] font-medium"
              >
                {lm.label.slice(0, 14)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
