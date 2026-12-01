import React from 'react';
import { Tape } from './Tape';

interface PolaroidProps {
  children: React.ReactNode;
  caption?: string;
  rotate?: string;
  tapeColor?: 'mustard' | 'pink' | 'teal' | 'sky' | 'kraft';
  className?: string;
}

export function Polaroid({
  children,
  caption,
  rotate = '-rotate-1',
  tapeColor = 'pink',
  className = '',
}: PolaroidProps) {
  return (
    <div
      className={`relative scrap-polaroid p-3 pb-5 rounded-sm scrap-rotate transition-transform ${rotate} ${className}`}
    >
      <Tape
        color={tapeColor}
        className="absolute -top-2 left-1/2 -translate-x-1/2 -rotate-2 z-10"
      />
      <div className="bg-[var(--surface-desk)]/60 border border-[var(--border-soft)] rounded-xs overflow-hidden">
        {children}
      </div>
      {caption && (
        <p className="font-display text-lg text-center mt-2 text-[var(--ink)] leading-tight">
          {caption}
        </p>
      )}
    </div>
  );
}
