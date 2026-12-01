import React from 'react';
import { Tag } from '@prep-scrapbook/shared';

interface StampProps {
  children: React.ReactNode;
  variant?: Tag | 'DONE' | 'SAVED' | 'INK' | 'TEAL';
  rotate?: boolean;
  className?: string;
}

const stampStyles: Record<string, string> = {
  MUST: 'border-[#c23a18] text-[#a72c0e] bg-[#fdeae4]/90 dark:border-[#f07b5c] dark:text-[#ffb49f] dark:bg-[#491d14]/80',
  GOOD: 'border-[#b77911] text-[#8f5b04] bg-[#fef3d6]/90 dark:border-[#f2b134] dark:text-[#ffd77e] dark:bg-[#3f2e0d]/80',
  BONUS: 'border-[#676472] text-[#4e4b59] bg-[#ece8df]/90 dark:border-[#9ca1b2] dark:text-[#d5d8e2] dark:bg-[#2d3247]/80',
  NEW: 'border-[#6d49a6] text-[#5c3994] bg-[#efe7fb]/90 dark:border-[#b393e6] dark:text-[#dbc6fc] dark:bg-[#31224d]/80',
  DONE: 'border-[#1d7d72] text-[#17685e] bg-[#dff5f1]/90 dark:border-[#4fd1c2] dark:text-[#9ef0e6] dark:bg-[#153b36]/80',
  SAVED: 'border-[#1d7d72] text-[#17685e] bg-[#dff5f1]/90 dark:border-[#4fd1c2] dark:text-[#9ef0e6] dark:bg-[#153b36]/80',
  TEAL: 'border-[#1d7d72] text-[#17685e] bg-[#dff5f1]/90 dark:border-[#4fd1c2] dark:text-[#9ef0e6] dark:bg-[#153b36]/80',
  INK: 'border-[var(--border-ink)] text-[var(--ink)] bg-[var(--surface-card-alt)]',
};

export function Stamp({ children, variant = 'INK', rotate = false, className = '' }: StampProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 font-stamp text-[11px] tracking-wider uppercase border-[1.5px] rounded-xs ${
        rotate ? 'scrap-rotate -rotate-2' : ''
      } ${stampStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
