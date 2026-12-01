import React from 'react';
import { Link } from 'react-router-dom';
import { SEED_ROADMAP_TRACKS } from '@prep-scrapbook/shared';
import { useRoadmap } from '../hooks/useRoadmap';
import { PaperCard } from '../components/scrapbook/PaperCard';
import { Stamp } from '../components/scrapbook/Stamp';

export function AboutRoadmapPage() {
  const { data } = useRoadmap();
  const tracks = data?.tracks ?? SEED_ROADMAP_TRACKS;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Stamp variant="TEAL">Curriculum Guide</Stamp>
          <h1 className="font-display text-4xl sm:text-5xl font-bold mt-2">
            Full Placement Roadmap
          </h1>
        </div>
        <Link
          to="/register"
          className="px-4 py-2 rounded-md bg-[#e4572e] text-white border-[1.5px] border-[#2b2a33] shadow-[2px_2px_0px_#2b2a33] text-sm font-medium"
        >
          Track This Roadmap
        </Link>
      </div>

      {tracks.map((track) => (
        <PaperCard key={track.id} variant="lined" tape="top" className="p-6 pl-12 space-y-4">
          <div className="flex items-center gap-2">
            <Stamp variant={track.id === 'trackB' ? 'NEW' : 'MUST'}>{track.shortName}</Stamp>
            <h2 className="font-display text-3xl font-bold">{track.name}</h2>
          </div>
          <p className="text-[var(--ink-muted)]">{track.description}</p>
          <div className="space-y-3 pt-2">
            {track.phases.map((p) => (
              <div
                key={p.id}
                className="border-b border-dashed border-[var(--border-soft)] pb-2 flex flex-wrap items-baseline justify-between gap-2"
              >
                <div>
                  <span className="font-display text-xl font-bold">{p.title}</span>
                  <p className="text-sm text-[var(--ink-muted)]">{p.whyNote}</p>
                </div>
                <span className="font-stamp text-xs text-[var(--ink-muted)]">{p.weeks}</span>
              </div>
            ))}
          </div>
        </PaperCard>
      ))}
    </div>
  );
}
