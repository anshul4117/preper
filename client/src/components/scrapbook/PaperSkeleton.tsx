import React from 'react';

export function PaperSkeleton({ lines = 3, className = '' }: { lines?: number; className?: string }) {
  return (
    <div className={`scrap-paper rounded-lg p-5 animate-pulse space-y-3 ${className}`}>
      <div className="h-5 w-1/3 rounded bg-[var(--border-soft)]/55" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className="h-3.5 rounded bg-[var(--border-soft)]/40"
          style={{ width: `${88 - idx * 11}%` }}
        />
      ))}
    </div>
  );
}
