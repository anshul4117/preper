import React from 'react';
import { Tape } from './Tape';

interface PaperCardProps {
  children: React.ReactNode;
  variant?: 'paper' | 'grid' | 'lined' | 'kraft';
  tape?: 'top' | 'corners' | 'none';
  tapeColor?: 'mustard' | 'pink' | 'teal' | 'sky' | 'kraft' | 'lilac';
  stitched?: boolean;
  torn?: boolean;
  pinColor?: 'tomato' | 'teal' | 'mustard' | 'none';
  className?: string;
}

const variantClasses = {
  paper: 'scrap-paper',
  grid: 'bg-grid-notebook border-[1.5px] border-[var(--border-soft)] shadow-[var(--shadow-paper)]',
  lined: 'bg-lined-paper border-[1.5px] border-[var(--border-soft)] shadow-[var(--shadow-paper)]',
  kraft:
    'bg-[#e9d8ba] dark:bg-[#2a2838] border-[1.5px] border-[#bfa67c] dark:border-[#494662] shadow-[var(--shadow-paper)]',
};

const pinColors = {
  tomato: 'bg-[#e4572e] border-[#9c2f10]',
  teal: 'bg-[#2a9d8f] border-[#18645b]',
  mustard: 'bg-[#f2b134] border-[#a87511]',
  none: '',
};

export function PaperCard({
  children,
  variant = 'paper',
  tape = 'none',
  tapeColor = 'mustard',
  stitched = false,
  torn = false,
  pinColor = 'none',
  className = '',
}: PaperCardProps) {
  return (
    <div
      className={`relative rounded-lg ${variantClasses[variant]} ${stitched ? 'stitched-box' : ''} ${
        torn ? 'torn-edge pb-6' : ''
      } ${className}`}
    >
      {tape === 'top' && (
        <Tape
          color={tapeColor}
          className="absolute -top-2 left-1/2 -translate-x-1/2 -rotate-2 z-10"
        />
      )}
      {tape === 'corners' && (
        <>
          <Tape color={tapeColor} className="absolute -top-2 -left-3 -rotate-12 w-12 z-10" />
          <Tape color={tapeColor} className="absolute -top-2 -right-3 rotate-12 w-12 z-10" />
        </>
      )}
      {pinColor !== 'none' && (
        <span
          aria-hidden="true"
          className={`absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full border-2 shadow-sm z-10 ${pinColors[pinColor]}`}
        />
      )}
      {children}
    </div>
  );
}
