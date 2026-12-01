import React from 'react';

interface DoodleArrowProps {
  direction?: 'right' | 'down';
  className?: string;
}

export function DoodleArrow({ direction = 'right', className = '' }: DoodleArrowProps) {
  if (direction === 'down') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 36 52"
        className={`w-7 h-10 text-[var(--ink-muted)] ${className}`}
        fill="none"
      >
        <path
          d="M16 4 C22 18, 13 30, 18 45"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="4 3"
        />
        <path
          d="M11 37 L18 47 L25 36"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 32"
      className={`w-12 h-6 text-[var(--ink-muted)] ${className}`}
      fill="none"
    >
      <path
        d="M4 18 C22 8, 40 24, 57 14"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="4 3"
      />
      <path
        d="M49 8 L59 14 L51 22"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
