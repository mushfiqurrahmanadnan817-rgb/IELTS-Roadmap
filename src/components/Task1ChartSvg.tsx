export interface Task1ChartData {
  chartType: string;
  unit?: string;
  labels: string[];
  series: Array<{ name: string; values: number[] }>;
}

const PALETTE = ['#38BDF8', '#10B981', '#A78BFA', '#F59E0B', '#F472B6'];

export function Task1ChartSvg({ data }: { data: Task1ChartData }) {
  const labels = data.labels?.length ? data.labels : ['2015', '2018', '2021', '2024'];
  const series = data.series?.length ? data.series : [{ name: 'Metric', values: [30, 48, 62, 75] }];
  const allVals = series.flatMap((s) => s.values || [0]);
  const maxVal = Math.max(10, ...allVals);
  const typeLower = (data.chartType || '').toLowerCase();

  if (typeLower.includes('table')) {
    return (
      <div className="overflow-x-auto rounded-xl border border-[var(--glass-border-subtle)] bg-white/60 dark:bg-slate-900/60">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[var(--glass-border-subtle)] text-left text-[var(--text-muted)]">
              <th className="px-3 py-2 font-medium">Category {data.unit ? `(${data.unit})` : ''}</th>
              {labels.map((l) => (
                <th key={l} className="px-3 py-2 font-mono font-medium tabular-nums">
                  {l}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--glass-border-subtle)]">
            {series.map((s) => (
              <tr key={s.name}>
                <td className="px-3 py-2 font-medium text-[var(--text-primary)]">{s.name}</td>
                {labels.map((_, i) => (
                  <td key={i} className="px-3 py-2 font-mono tabular-nums text-[var(--text-secondary)]">
                    {s.values[i] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (typeLower.includes('pie')) {
    const first = series[0]?.values || [];
    const total = Math.max(1, first.reduce((a, b) => a + Math.max(0, b), 0));
    let acc = 0;
    const radius = 56;
    const circ = 2 * Math.PI * radius;
    return (
      <div className="flex flex-wrap items-center justify-center gap-6 rounded-xl border border-[var(--glass-border-subtle)] bg-white/60 dark:bg-slate-900/60 p-5">
        <svg viewBox="0 0 160 160" className="w-40 h-40">
          {labels.map((label, i) => {
            const val = Math.max(0, first[i] || 0);
            const frac = val / total;
            const dash = frac * circ;
            const offset = -acc * circ;
            acc += frac;
            return (
              <circle
                key={label}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={PALETTE[i % PALETTE.length]}
                strokeWidth="26"
                strokeDasharray={`${dash} ${circ}`}
                strokeDashoffset={offset}
                transform="rotate(-90 80 80)"
              />
            );
          })}
          <text x="80" y="84" textAnchor="middle" className="fill-current text-[11px] font-mono">
            100%
          </text>
        </svg>
        <div className="space-y-1.5 text-xs">
          {labels.map((label, i) => {
            const val = Math.max(0, first[i] || 0);
            const pct = Math.round((val / total) * 100);
            return (
              <div key={label} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: PALETTE[i % PALETTE.length] }} />
                <span className="text-[var(--text-primary)]">{label}</span>
                <span className="font-mono tabular-nums text-[var(--text-muted)]">{pct}%</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (typeLower.includes('line')) {
    const W = 520;
    const H = 200;
    const padL = 40;
    const padR = 16;
    const padT = 16;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    return (
      <div className="rounded-xl border border-[var(--glass-border-subtle)] bg-white/60 dark:bg-slate-900/60 p-4 space-y-2">
        <div className="flex flex-wrap gap-3 text-[11px] text-[var(--text-muted)]">
          {series.map((s, si) => (
            <span key={s.name} className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 rounded" style={{ backgroundColor: PALETTE[si % PALETTE.length] }} />
              {s.name}
            </span>
          ))}
          {data.unit && <span className="ml-auto font-mono">{data.unit}</span>}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48 overflow-visible">
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padT + plotH * (1 - t);
            return (
              <g key={t}>
                <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="currentColor" strokeOpacity="0.1" />
                <text x={padL - 6} y={y + 4} textAnchor="end" className="fill-current opacity-60 text-[10px] font-mono">
                  {Math.round(maxVal * t)}
                </text>
              </g>
            );
          })}
          {labels.map((l, i) => {
            const x = padL + (labels.length > 1 ? (i / (labels.length - 1)) * plotW : plotW / 2);
            return (
              <text key={l} x={x} y={H - 8} textAnchor="middle" className="fill-current opacity-70 text-[10px] font-mono">
                {l}
              </text>
            );
          })}
          {series.map((s, si) => {
            const pts = labels
              .map((_, i) => {
                const x = padL + (labels.length > 1 ? (i / (labels.length - 1)) * plotW : plotW / 2);
                const y = padT + plotH * (1 - (s.values[i] || 0) / maxVal);
                return `${x},${y}`;
              })
              .join(' ');
            return (
              <g key={s.name}>
                <polyline fill="none" stroke={PALETTE[si % PALETTE.length]} strokeWidth="2.5" strokeLinejoin="round" points={pts} />
                {labels.map((_, i) => {
                  const x = padL + (labels.length > 1 ? (i / (labels.length - 1)) * plotW : plotW / 2);
                  const y = padT + plotH * (1 - (s.values[i] || 0) / maxVal);
                  return <circle key={i} cx={x} cy={y} r="3.5" fill={PALETTE[si % PALETTE.length]} />;
                })}
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  // Default: Bar Chart (works for Bar, Mixed, Map/Process summary fallback)
  const W = 520;
  const H = 200;
  const padL = 40;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const groupW = plotW / Math.max(1, labels.length);
  const barW = Math.min(26, (groupW * 0.72) / Math.max(1, series.length));

  return (
    <div className="rounded-xl border border-[var(--glass-border-subtle)] bg-white/60 dark:bg-slate-900/60 p-4 space-y-2">
      <div className="flex flex-wrap gap-3 text-[11px] text-[var(--text-muted)]">
        {series.map((s, si) => (
          <span key={s.name} className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: PALETTE[si % PALETTE.length] }} />
            {s.name}
          </span>
        ))}
        {data.unit && <span className="ml-auto font-mono">{data.unit}</span>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="currentColor" strokeOpacity="0.1" />
              <text x={padL - 6} y={y + 4} textAnchor="end" className="fill-current opacity-60 text-[10px] font-mono">
                {Math.round(maxVal * t)}
              </text>
            </g>
          );
        })}
        {labels.map((l, i) => {
          const gx = padL + i * groupW + (groupW - barW * series.length) / 2;
          return (
            <g key={l}>
              {series.map((s, si) => {
                const v = Math.max(0, s.values[i] || 0);
                const h = (v / maxVal) * plotH;
                return (
                  <rect
                    key={s.name}
                    x={gx + si * barW}
                    y={padT + plotH - h}
                    width={Math.max(4, barW - 2)}
                    height={h}
                    rx="3"
                    fill={PALETTE[si % PALETTE.length]}
                  />
                );
              })}
              <text
                x={padL + i * groupW + groupW / 2}
                y={H - 8}
                textAnchor="middle"
                className="fill-current opacity-70 text-[10px] font-mono"
              >
                {l}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
