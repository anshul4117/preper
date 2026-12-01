import React from 'react';
import { SCRAPBOOK_AVATARS } from '@prep-scrapbook/shared';

interface AvatarBadgeProps {
  avatar: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: 'w-8 h-8 text-base',
  md: 'w-11 h-11 text-xl',
  lg: 'w-16 h-16 text-3xl',
};

export function AvatarBadge({ avatar, name = 'User', size = 'sm' }: AvatarBadgeProps) {
  if (avatar && avatar.startsWith('data:image/')) {
    return (
      <img
        src={avatar}
        alt={`${name} avatar`}
        className={`${sizeClasses[size]} rounded-full object-cover border-2 border-[var(--border-ink)] bg-[var(--paper)] shrink-0`}
      />
    );
  }

  const found =
    SCRAPBOOK_AVATARS.find((s) => s.id === avatar) ?? SCRAPBOOK_AVATARS[4];

  return (
    <span
      title={found.label}
      aria-label={`${name} (${found.label})`}
      style={{ backgroundColor: found.bg }}
      className={`${sizeClasses[size]} inline-flex items-center justify-center rounded-full border-2 border-[var(--border-ink)] shadow-xs shrink-0 select-none`}
    >
      <span aria-hidden="true">{found.glyph}</span>
    </span>
  );
}
