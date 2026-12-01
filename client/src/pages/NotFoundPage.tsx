import React from 'react';
import { Link } from 'react-router-dom';
import { PaperCard } from '../components/scrapbook/PaperCard';
import { Stamp } from '../components/scrapbook/Stamp';

export function NotFoundPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center">
      <PaperCard variant="kraft" torn tape="top" tapeColor="pink" className="p-8 space-y-4">
        <Stamp variant="MUST">Page Missing · 404</Stamp>
        <h1 className="font-display text-5xl font-bold">This page got torn out!</h1>
        <p className="text-[var(--ink-muted)]">
          We couldn&apos;t find the scrapbook page you were looking for.
        </p>
        <Link
          to="/"
          className="inline-block px-5 py-2.5 rounded-md bg-[#2a9d8f] text-white border-2 border-[#2b2a33] shadow-[2px_3px_0px_#2b2a33]"
        >
          Back to Home
        </Link>
      </PaperCard>
    </div>
  );
}
