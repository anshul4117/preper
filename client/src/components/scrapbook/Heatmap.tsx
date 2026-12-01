import React from 'react';
import { ActivityDay } from '@prep-scrapbook/shared';

interface HeatmapProps {
  days: ActivityDay[]; // up to 84 days (12 weeks)
  title?: string;
}

function getCellColor(count: number): string {
  if (count <= 0) return 'bg-[var(--surface-card-alt)] border-[var(--border-soft)]';
  if (count === 1) return 'bg-[#bce5dc] border-[#7fc4b6] dark:bg-[#1e4c47] dark:border-[#2d7068]';
  if (count <= 3) return 'bg-[#6ec7b8] border-[#2a9d8f] dark:bg-[#246d64] dark:border-[#39a395]';
  if (count <= 5) return 'bg-[#2a9d8f] border-[#1c6d63] dark:bg-[#2a9d8f] dark:border-[#5cd6c7]';
  return 'bg-[#e4572e] border-[#a83817] dark:bg-[#e4572e] dark:border-[#ff8e6e]';
}

export function Heatmap({ days, title = '12-Week Study Heatmap' }: HeatmapProps) {
  // Group into columns of 7 days (12 weeks)
  const weeks: ActivityDay[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-xl font-bold text-[var(--ink)]">{title}</span>
        <div className="flex items-center gap-1 text-[11px] font-stamp text-[var(--ink-muted)]">
          <span>Less</span>
          <span className="w-3 h-3 rounded-xs border bg-[var(--surface-card-alt)] border-[var(--border-soft)]" />
          <span className="w-3 h-3 rounded-xs border bg-[#bce5dc] border-[#7fc4b6] dark:bg-[#1e4c47]" />
          <span className="w-3 h-3 rounded-xs border bg-[#6ec7b8] border-[#2a9d8f] dark:bg-[#246d64]" />
          <span className="w-3 h-3 rounded-xs border bg-[#2a9d8f] border-[#1c6d63]" />
          <span className="w-3 h-3 rounded-xs border bg-[#e4572e] border-[#a83817]" />
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-1.5" role="grid" aria-label={title}>
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1.5">
              {week.map((cell) => (
                <div
                  key={cell.day}
                  title={`${cell.day}: ${cell.count} topic${cell.count === 1 ? '' : 's'} ticked`}
                  aria-label={`${cell.day}: ${cell.count} topics ticked`}
                  className={`w-4 h-4 sm:w-4.5 sm:h-4.5 rounded-xs border transition-transform hover:scale-110 ${getCellColor(
                    cell.count
                  )}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
