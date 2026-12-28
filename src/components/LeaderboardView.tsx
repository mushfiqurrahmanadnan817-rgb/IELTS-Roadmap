import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { ASSETS, LEADERBOARD_ENTRIES } from '../data/content';

export function LeaderboardView() {
  const { user, profile } = useAuth();
  const { state, overallBand, cloudLeaderboard } = useStore();

  const myName = profile?.fullName || state.studentName;
  const baseList =
    cloudLeaderboard.length > 0
      ? cloudLeaderboard.map((c) => ({
          uid: c.uid,
          name: c.uid === user?.uid ? `${c.displayName} (You)` : c.displayName,
          xp: c.xp,
          band: c.overallBand,
          streak: c.streakDays,
          initials: c.initials,
        }))
      : [
          ...LEADERBOARD_ENTRIES.map((e) => ({
            uid: `static-${e.name}`,
            name: e.name,
            xp: e.xp,
            band: e.band,
            streak: e.streak,
            initials: e.initials,
          })),
          {
            uid: user?.uid || 'me',
            name: `${myName} (You)`,
            xp: state.xp,
            band: overallBand,
            streak: state.streakDays,
            initials: myName.slice(0, 2).toUpperCase(),
          },
        ];

  const combined = baseList
    .sort((a, b) => b.xp - a.xp)
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

  const top3 = combined.slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Golden Scenic Podium Banner */}
      <section className="relative rounded-2xl overflow-hidden min-h-[300px] flex flex-col justify-end p-6 sm:p-10 border border-[#E8E4DC]">
        <img
          src={ASSETS.leaderboardBanner}
          alt="Golden hour historic university skyline reflected in river"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1E1A14]/85 via-[#1E1A14]/35 to-[#1E1A14]/20" />

        <div className="relative z-10 space-y-6 text-white">
          <div>
            <p className="text-xs text-white/80">
              {cloudLeaderboard.length > 0
                ? 'Live Cloud Community Rankings'
                : 'All-time & Weekly Community Rankings'}
            </p>
            <h1 className="font-editorial text-[clamp(2rem,3.4vw,3rem)] leading-[1.1] mt-1">
              {state.languageHint === 'en-bn' ? (
                <span className="font-bangla font-semibold">লিডারবোর্ড</span>
              ) : (
                'Leaderboard'
              )}
            </h1>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 items-end">
            {top3.map((p) => (
              <div
                key={p.uid}
                className="bg-white/14 backdrop-blur-md border border-white/20 rounded-xl p-5 text-center space-y-1.5"
              >
                <div className="text-xs font-mono text-amber-200 tabular-nums">#{p.rank}</div>
                <div className="w-11 h-11 rounded-full bg-white/90 text-[#1E2320] font-semibold text-sm flex items-center justify-center mx-auto">
                  {p.initials}
                </div>
                <p className="text-sm font-semibold truncate">{p.name}</p>
                <p className="font-mono text-xs text-amber-100 tabular-nums">
                  {p.xp.toLocaleString()} XP · Band {p.band.toFixed(1)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ranked Table */}
      <section className="bg-white border border-[#E8E4DC] rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[540px]">
          <thead className="border-b border-[#EFECE5] text-xs text-[#616763]">
            <tr>
              <th className="py-3.5 px-5 font-medium">Rank</th>
              <th className="py-3.5 px-5 font-medium">Learner</th>
              <th className="py-3.5 px-5 font-medium text-right">Band</th>
              <th className="py-3.5 px-5 font-medium text-right">Streak</th>
              <th className="py-3.5 px-5 font-medium text-right">Points</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1EEE7]">
            {combined.map((entry) => {
              const isMe = entry.name.includes('(You)');
              return (
                <tr
                  key={entry.uid}
                  className={isMe ? 'bg-[#EDF4F0]/65 font-medium' : 'hover:bg-[#FAF9F6]'}
                >
                  <td className="py-3.5 px-5 font-mono text-xs tabular-nums text-[#616763]">
                    #{entry.rank}
                  </td>
                  <td className="py-3.5 px-5 text-[#1E2320]">{entry.name}</td>
                  <td className="py-3.5 px-5 text-right font-mono tabular-nums text-[#24473B]">
                    {entry.band.toFixed(1)}
                  </td>
                  <td className="py-3.5 px-5 text-right tabular-nums text-[#616763]">
                    {entry.streak} days
                  </td>
                  <td className="py-3.5 px-5 text-right font-mono tabular-nums text-[#1E2320]">
                    {entry.xp.toLocaleString()} XP
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
