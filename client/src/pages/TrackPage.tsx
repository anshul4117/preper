import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useRoadmap } from '../hooks/useRoadmap';
import { useProgressTracker } from '../hooks/useProgressTracker';
import { PaperCard } from '../components/scrapbook/PaperCard';
import { PaperSkeleton } from '../components/scrapbook/PaperSkeleton';
import { PhaseCard, phaseMatchesFilter, StatusFilter, TagFilter } from '../components/scrapbook/PhaseCard';
import { Stamp } from '../components/scrapbook/Stamp';
import { StickyNote } from '../components/scrapbook/StickyNote';

const STATUS_OPTS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'done', label: 'Done' },
];

const TAG_OPTS: { value: TagFilter; label: string }[] = [
  { value: 'ALL', label: 'All Tags' },
  { value: 'MUST', label: 'MUST' },
  { value: 'GOOD', label: 'GOOD' },
  { value: 'BONUS', label: 'BONUS' },
  { value: 'NEW', label: 'NEW' },
];

export function TrackPage() {
  const { trackId = 'trackB' } = useParams();
  const { data: roadmap, isLoading: roadmapLoading } = useRoadmap();
  const {
    progress,
    isLoading: progressLoading,
    saveState,
    toggleItem,
    updatePhaseNote,
    updatePhaseDsaSolved,
    updatePhaseCompletedDate,
  } = useProgressTracker(roadmap?.tracks);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [tagFilter, setTagFilter] = useState<TagFilter>('ALL');

  const tracks = roadmap?.tracks ?? [];
  const activeTrack = tracks.find((t) => t.id === trackId) ?? tracks[0];
  const otherTrack = tracks.find((t) => activeTrack && t.id !== activeTrack.id);
  const isDSA = activeTrack?.id === 'trackA';

  const otherTrackMatches = useMemo(() => {
    if (!otherTrack || !progress || !searchQuery.trim()) return [];
    return otherTrack.phases.filter((p) =>
      phaseMatchesFilter(p, progress, statusFilter, tagFilter, searchQuery)
    );
  }, [otherTrack, progress, statusFilter, tagFilter, searchQuery]);

  if (roadmapLoading || progressLoading || !activeTrack || !progress) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        <PaperSkeleton lines={3} />
        <PaperSkeleton lines={4} />
        <PaperSkeleton lines={4} />
      </div>
    );
  }

  const totalTopics = activeTrack.phases.reduce(
    (s, p) => s + p.groups.reduce((gs, g) => gs + g.items.length, 0),
    0
  );
  const doneTopics = activeTrack.phases.reduce(
    (s, p) =>
      s +
      p.groups.reduce((gs, g) => gs + g.items.filter((i) => Boolean(progress.done[i.id])).length, 0),
    0
  );
  const trackPct = totalTopics > 0 ? Math.round((doneTopics / totalTopics) * 100) : 0;

  const dsaTarget = activeTrack.phases.reduce((s, p) => s + (p.problemsTarget ?? 0), 0);
  const dsaSolved = activeTrack.phases.reduce((s, p) => s + (progress.dsaSolved[p.id] ?? 0), 0);

  const matchedPhases = activeTrack.phases.filter((phase) =>
    phaseMatchesFilter(phase, progress, statusFilter, tagFilter, searchQuery)
  );

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setTagFilter('ALL');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 sm:py-8 space-y-5">
      {/* Track Masthead */}
      <PaperCard variant="kraft" tape="corners" tapeColor="mustard" className="p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Stamp variant={isDSA ? 'MUST' : 'NEW'}>{activeTrack.shortName}</Stamp>
              {saveState === 'saving' && (
                <span className="font-stamp text-xs text-[var(--ink-muted)]">Saving...</span>
              )}
              {saveState === 'saved' && <Stamp variant="SAVED">Saved</Stamp>}
            </div>
            <h1 className="font-display text-4xl font-bold mt-1">{activeTrack.name}</h1>
            <p className="text-[var(--ink-muted)]">{activeTrack.description}</p>
          </div>

          <div className="text-right">
            <div className="font-display text-4xl font-bold text-[#e4572e] tabular-nums">
              {trackPct}%
            </div>
            <div className="font-stamp text-xs text-[var(--ink-muted)] tabular-nums">
              {doneTopics}/{totalTopics} topics
            </div>
            {isDSA && (
              <div className="font-stamp text-xs text-[#2a9d8f] mt-0.5">
                {dsaSolved}/{dsaTarget} problems solved
              </div>
            )}
          </div>
        </div>

        {/* Track switcher tabs */}
        <div className="flex flex-wrap gap-2 pt-1">
          {tracks.map((t) => (
            <Link
              key={t.id}
              to={`/track/${t.id}`}
              className={`px-3 py-1 rounded-md text-xs font-stamp border transition-colors ${
                t.id === activeTrack.id
                  ? 'bg-[#2b2a33] text-[#fbf5e6] border-[#2b2a33] dark:bg-[#f4f1ea] dark:text-[#1b2236]'
                  : 'bg-[var(--paper)] border-[var(--border-soft)] hover:border-[var(--border-ink)]'
              }`}
            >
              {t.shortName}: {t.name}
            </Link>
          ))}
        </div>
      </PaperCard>

      {/* DSA Skip-list Sticky Note */}
      {isDSA && activeTrack.skipNote && (
        <StickyNote color="blue" rotate="-rotate-0.5">
          <p className="text-sm">
            <span className="font-stamp text-xs uppercase mr-2">You can skip:</span>
            {activeTrack.skipNote}
          </p>
        </StickyNote>
      )}

      {/* Global Search + Filter Chips */}
      <div className="space-y-3">
        <div className="relative">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Global search across all phases and both tracks..."
            aria-label="Global search across all items"
            className="w-full px-4 py-2.5 pr-9 rounded-lg scrap-paper focus:ring-2 focus:ring-[#e4572e] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 font-stamp text-sm text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              ×
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filters">
          {STATUS_OPTS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={statusFilter === opt.value}
              onClick={() => setStatusFilter(opt.value)}
              className={`px-3 py-1 rounded-md text-xs font-stamp border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e] ${
                statusFilter === opt.value
                  ? 'bg-[#2b2a33] text-[#fbf5e6] border-[#2b2a33] dark:bg-[#f4f1ea] dark:text-[#1b2236]'
                  : 'bg-[var(--paper)] border-[var(--border-soft)] hover:border-[var(--border-ink)]'
              }`}
            >
              {opt.label}
            </button>
          ))}

          <span className="w-px h-5 bg-[var(--border-soft)] mx-1" aria-hidden="true" />

          {TAG_OPTS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={tagFilter === opt.value}
              onClick={() => setTagFilter(opt.value)}
              className={`px-2.5 py-1 rounded-md text-xs font-stamp border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e] ${
                tagFilter === opt.value
                  ? 'ring-2 ring-[#e4572e] ring-offset-1 bg-[var(--surface-card-alt)] border-[var(--border-ink)]'
                  : 'bg-[var(--paper)] border-[var(--border-soft)] hover:border-[var(--border-ink)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Phases list */}
      {matchedPhases.length === 0 ? (
        <PaperCard className="p-8 text-center space-y-3">
          <p className="text-[var(--ink-muted)]">
            No topics in {activeTrack.name} match your active filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-4 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--surface-card-alt)] font-stamp text-xs"
          >
            Clear filters
          </button>
        </PaperCard>
      ) : (
        <div className="space-y-3.5">
          {matchedPhases.map((phase) => (
            <PhaseCard
              key={phase.id}
              phase={phase}
              progress={progress}
              isDSA={isDSA}
              statusFilter={statusFilter}
              tagFilter={tagFilter}
              searchQuery={searchQuery}
              forceOpen={Boolean(searchQuery.trim())}
              onToggleItem={toggleItem}
              onUpdateNote={updatePhaseNote}
              onUpdateDsaSolved={updatePhaseDsaSolved}
              onUpdateCompletedDate={updatePhaseCompletedDate}
            />
          ))}
        </div>
      )}

      {/* Global search matches from the OTHER track */}
      {otherTrack && otherTrackMatches.length > 0 && (
        <div className="pt-4 border-t-2 border-dashed border-[var(--border-soft)] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold">
              Also found in {otherTrack.shortName}: {otherTrack.name}
            </h2>
            <Link
              to={`/track/${otherTrack.id}`}
              className="font-stamp text-xs text-[#2a9d8f] hover:underline"
            >
              Open {otherTrack.shortName} →
            </Link>
          </div>
          {otherTrackMatches.map((phase) => (
            <PhaseCard
              key={phase.id}
              phase={phase}
              progress={progress}
              isDSA={otherTrack.id === 'trackA'}
              statusFilter={statusFilter}
              tagFilter={tagFilter}
              searchQuery={searchQuery}
              forceOpen
              onToggleItem={toggleItem}
              onUpdateNote={updatePhaseNote}
              onUpdateDsaSolved={updatePhaseDsaSolved}
              onUpdateCompletedDate={updatePhaseCompletedDate}
            />
          ))}
        </div>
      )}
    </div>
  );
}
