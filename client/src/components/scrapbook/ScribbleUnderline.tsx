import React from 'react';

interface ScribbleUnderlineProps {
  children: React.ReactNode;
  color?: string;
  className?: string;
}

export function ScribbleUnderline({
  children,
  color = 'var(--tomato)',
  className = '',
}: ScribbleUnderlineProps) {
  return (
    <span className={`relative inline-block ${className}`}>
      <span className="relative z-10">{children}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 200 16"
        preserveAspectRatio="none"
        className="absolute left-0 -bottom-1.5 w-full h-3 pointer-events-none"
      >
        <path
          d="M 3 11 Q 50 3 102 9 T 197 7"
          fill="none"
          stroke={color}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
