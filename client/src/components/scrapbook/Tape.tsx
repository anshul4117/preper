import React from 'react';

interface TapeProps {
  color?: 'mustard' | 'pink' | 'teal' | 'sky' | 'kraft' | 'lilac';
  className?: string;
}

const tapeColors = {
  mustard: 'bg-[#f2b134]/55 border-[#c78b1b]/35',
  pink: 'bg-[#f4a7b9]/55 border-[#c76e86]/35',
  teal: 'bg-[#2a9d8f]/40 border-[#1b7065]/35',
  sky: 'bg-[#4ea8de]/45 border-[#2c77a6]/35',
  kraft: 'bg-[#d9c3a0]/70 border-[#a98f65]/40',
  lilac: 'bg-[#8e6bbf]/45 border-[#624391]/35',
};

export function Tape({ color = 'mustard', className = '' }: TapeProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-4 w-16 border-x border-dashed shadow-xs backdrop-blur-[1px] pointer-events-none select-none scrap-rotate ${tapeColors[color]} ${className}`}
    />
  );
}
