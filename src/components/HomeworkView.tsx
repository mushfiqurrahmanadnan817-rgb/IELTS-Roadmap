import { useState } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function HomeworkView() {
  const { state, toggleHomework, setRoute } = useStore();
  const [tab, setTab] = useState<'daily' | 'weekly'>('daily');

  const items = state.homework.filter((h) => h.group === tab);
  const doneCount = state.homework.filter((h) => h.completed).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8E4DC]">
        <div>
          <h1 className="font-editorial text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.1] text-[#1E2320]">
            Homework
          </h1>
          <p className="text-sm text-[#525854] mt-1.5 tabular-nums">
            {doneCount} of {state.homework.length} assigned tasks completed this week.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg self-start">
          <button
            onClick={() => setTab('daily')}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'daily' ? 'bg-white text-[#1E2320] shadow-xs' : 'text-[#616763]'
            }`}
          >
            {state.languageHint === 'en-bn' ? 'প্রতিদিনের চর্চা' : 'Daily Tasks'}
          </button>
          <button
            onClick={() => setTab('weekly')}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'weekly' ? 'bg-white text-[#1E2320] shadow-xs' : 'text-[#616763]'
            }`}
          >
            IELTS Homework
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-white border border-[#E8E4DC] rounded-xl p-6 space-y-3">
        <div className="flex items-center justify-between text-xs text-[#616763]">
          <span className="font-medium text-[#1E2320]">Overall completion</span>
          <span className="font-mono tabular-nums">
            {Math.round((doneCount / state.homework.length) * 100)}%
          </span>
        </div>
        <div className="h-2 rounded-full bg-[#EFECE5] overflow-hidden">
          <div
            className="h-full bg-[#24473B] rounded-full transition-all"
            style={{ width: `${(doneCount / state.homework.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="bg-white border border-[#E8E4DC] rounded-xl divide-y divide-[#EFECE5]">
        {items.map((task) => (
          <div
            key={task.id}
            className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F6] transition-colors"
          >
            <button
              onClick={() => toggleHomework(task.id)}
              className="flex items-start gap-3.5 text-left min-w-0 cursor-pointer"
            >
              {task.completed ? (
                <CheckCircle2 className="w-5 h-5 text-[#3B6D59] shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-5 h-5 text-[#C7C1B5] shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p className="text-xs text-[#7C827D] capitalize">
                  {task.module} · {task.targetMin} min
                </p>
                <h3
                  className={`text-base font-medium mt-0.5 ${
                    task.completed ? 'line-through text-[#888E89]' : 'text-[#1E2320]'
                  }`}
                >
                  {task.title}
                </h3>
                <p className="text-xs text-[#616763] mt-0.5">{task.detail}</p>
              </div>
            </button>

            <button
              onClick={() => setRoute(task.route)}
              className="px-4 py-2 rounded-lg border border-[#DDD8CE] bg-white hover:bg-[#24473B] hover:text-white hover:border-[#24473B] text-xs font-medium text-[#1E2320] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
            >
              Open module
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
