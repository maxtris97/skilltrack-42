import React from 'react';
import { Star, TrendingUp } from 'lucide-react';

export default function WeeklyProductivityChart({ data = [] }) {
  const hasData = data.some((d) => d.minutes > 0);
  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center text-xs text-slate-500">
        <TrendingUp className="h-6 w-6 text-slate-600 mb-2" />
        <p>Log daily study sessions with productivity ratings to view your 7-day trend.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {data.map((day) => {
        const ratingPct = day.avgRating ? Math.round((day.avgRating / 5) * 100) : 0;
        const barColor =
          day.avgRating >= 4
            ? 'bg-emerald-500'
            : day.avgRating >= 3
            ? 'bg-indigo-500'
            : day.avgRating > 0
            ? 'bg-amber-500'
            : 'bg-surface-border';

        return (
          <div key={day.date} className="grid grid-cols-12 items-center gap-2 text-xs">
            <span className="col-span-3 sm:col-span-2 font-mono text-[11px] text-slate-400">
              {day.label}
            </span>
            <div className="col-span-6 sm:col-span-7 h-2 rounded-full bg-surface-subtle overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                style={{ width: `${ratingPct}%` }}
              />
            </div>
            <div className="col-span-3 flex items-center justify-end gap-1 font-mono text-[11px] text-slate-300">
              {day.minutes > 0 ? (
                <>
                  <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                  <span>{day.avgRating}</span>
                  <span className="text-slate-500">({day.hours}h)</span>
                </>
              ) : (
                <span className="text-slate-600">—</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
