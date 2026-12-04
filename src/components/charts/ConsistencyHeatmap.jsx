import React from 'react';

export default function ConsistencyHeatmap({ days = [], label = 'Last 30 Days Consistency' }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{label}</span>
        <div className="flex items-center gap-1.5 text-[10px]">
          <span>Less</span>
          <span className="h-2.5 w-2.5 rounded-sm bg-surface-subtle border border-surface-border" />
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/30" />
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/65" />
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
          <span>More</span>
        </div>
      </div>

      <div className="grid grid-cols-10 sm:grid-cols-[repeat(15,minmax(0,1fr))] gap-1.5">
        {days.map((d) => {
          let bg = 'bg-surface-subtle border-surface-border/70';
          if (d.minutes >= 120 || d.completedCount >= 3) bg = 'bg-emerald-500 border-emerald-400/50';
          else if (d.minutes >= 45 || d.completedCount >= 2) bg = 'bg-emerald-500/65 border-emerald-500/30';
          else if (d.minutes > 0 || d.active || d.completedCount >= 1) bg = 'bg-emerald-500/30 border-emerald-500/20';

          return (
            <div
              key={d.date}
              title={`${d.date}: ${d.minutes !== undefined ? `${d.minutes} mins` : d.active ? 'Completed' : 'No activity'}`}
              className={`h-5 rounded border transition-colors ${bg}`}
            />
          );
        })}
      </div>
    </div>
  );
}
