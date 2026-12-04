import React, { useState } from 'react';
import { Clock } from 'lucide-react';

export default function StudyActivityChart({ data = [], emptyMessage = 'Log your first learning session to see daily study activity.' }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const hasData = data.some((d) => d.minutes > 0);
  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center text-xs text-slate-500">
        <Clock className="h-6 w-6 text-slate-600 mb-2" />
        <p>{emptyMessage}</p>
      </div>
    );
  }

  const maxMinutes = Math.max(60, ...data.map((d) => d.minutes));

  return (
    <div className="space-y-3">
      <div className="relative h-44 flex items-end gap-1.5 sm:gap-2 pt-6 pb-2 border-b border-surface-border/70">
        {data.map((day, idx) => {
          const heightPct = day.minutes > 0 ? Math.max(8, Math.round((day.minutes / maxMinutes) * 100)) : 2;
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={day.date}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="relative flex-1 h-full flex flex-col justify-end items-center group cursor-pointer"
            >
              {/* Tooltip */}
              {isHovered && (
                <div className="absolute -top-2 -translate-y-full z-20 whitespace-nowrap rounded-lg border border-surface-border bg-surface-elevated px-2.5 py-1.5 text-[11px] shadow-xl pointer-events-none">
                  <div className="font-mono font-semibold text-white">{day.date}</div>
                  <div className="text-indigo-300">
                    {day.hours} hrs ({day.minutes}m) • {day.sessions} sessions
                  </div>
                </div>
              )}

              {/* Bar */}
              <div
                className={`w-full max-w-[26px] rounded-t-md transition-all duration-200 ${
                  day.minutes > 0
                    ? isHovered
                      ? 'bg-indigo-400'
                      : 'bg-indigo-500/85'
                    : 'bg-surface-border/50'
                }`}
                style={{ height: `${heightPct}%` }}
              />
            </div>
          );
        })}
      </div>

      {/* X-axis dates */}
      <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
        <span>{data[0]?.label}</span>
        <span>{data[Math.floor(data.length / 2)]?.label}</span>
        <span>{data[data.length - 1]?.label} (Today)</span>
      </div>
    </div>
  );
}
