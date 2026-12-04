import React from 'react';
import { PieChart } from 'lucide-react';

const PALETTE = [
  '#6366F1',
  '#22C55E',
  '#F59E0B',
  '#0EA5E9',
  '#8B5CF6',
  '#EC4899',
  '#14B8A6',
  '#EF4444',
];

export default function SkillDistributionChart({ data = [], emptyMessage = 'No skill study hours recorded yet.' }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center text-xs text-slate-500">
        <PieChart className="h-6 w-6 text-slate-600 mb-2" />
        <p>{emptyMessage}</p>
      </div>
    );
  }

  const topItems = data.slice(0, 6);

  return (
    <div className="space-y-4">
      {/* Stacked proportional horizontal bar */}
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-subtle">
        {topItems.map((item, idx) => (
          <div
            key={item.skill}
            style={{
              width: `${Math.max(item.percentage, 3)}%`,
              backgroundColor: PALETTE[idx % PALETTE.length],
            }}
            title={`${item.skill}: ${item.hours} hrs (${item.percentage}%)`}
            className="h-full transition-all duration-300 border-r border-canvas/40 last:border-r-0"
          />
        ))}
      </div>

      {/* Legend & Breakdown Rows */}
      <div className="space-y-2.5">
        {topItems.map((item, idx) => (
          <div key={item.skill} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                />
                <span className="font-medium text-slate-200 truncate">{item.skill}</span>
              </div>
              <span className="font-mono text-[11px] text-slate-400 shrink-0 ml-2">
                {item.hours}h ({item.percentage}%)
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${item.percentage}%`,
                  backgroundColor: PALETTE[idx % PALETTE.length],
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
