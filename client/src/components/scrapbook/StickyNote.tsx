import React from 'react';
import { Tape } from './Tape';

interface StickyNoteProps {
  children: React.ReactNode;
  color?: 'yellow' | 'pink' | 'mint' | 'blue' | 'lilac';
  rotate?: string;
  taped?: boolean;
  className?: string;
}

const noteColors = {
  yellow:
    'bg-[#fef3c7] border-[#e6c970] text-[#3c2f0c] dark:bg-[#3a3118] dark:border-[#6e5c26] dark:text-[#fbeaa9]',
  pink:
    'bg-[#fce2e8] border-[#e3a3b2] text-[#451925] dark:bg-[#3e2230] dark:border-[#784158] dark:text-[#fad5df]',
  mint:
    'bg-[#dcf4ed] border-[#8fd2c1] text-[#113b32] dark:bg-[#193833] dark:border-[#327367] dark:text-[#c7f2e7]',
  blue:
    'bg-[#e0f1fb] border-[#96cbe9] text-[#11314a] dark:bg-[#1b314a] dark:border-[#396799] dark:text-[#cde8fa]',
  lilac:
    'bg-[#eee6fa] border-[#bfa6e3] text-[#2b1a47] dark:bg-[#2d2346] dark:border-[#5e4791] dark:text-[#e1d4f7]',
};

export function StickyNote({
  children,
  color = 'yellow',
  rotate = '-rotate-1',
  taped = true,
  className = '',
}: StickyNoteProps) {
  return (
    <div
      className={`relative border-[1.5px] rounded-xs p-4 shadow-[2px_4px_0px_rgba(43,42,51,0.14)] scrap-rotate ${noteColors[color]} ${rotate} ${className}`}
    >
      {taped && (
        <Tape
          color={color === 'pink' ? 'sky' : 'mustard'}
          className="absolute -top-2 left-5 -rotate-3 w-12"
        />
      )}
      {children}
    </div>
  );
}
