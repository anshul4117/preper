import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProgressDTO, RoadmapPhase, Tag } from '@prep-scrapbook/shared';
import { PaperCard } from './PaperCard';
import { Stamp } from './Stamp';
import { StickyNote } from './StickyNote';

export type StatusFilter = 'all' | 'pending' | 'done';
export type TagFilter = Tag | 'ALL';

interface PhaseCardProps {
  phase: RoadmapPhase;
  progress: ProgressDTO;
  isDSA: boolean;
  statusFilter?: StatusFilter;
  tagFilter?: TagFilter;
  searchQuery?: string;
  defaultOpen?: boolean;
  forceOpen?: boolean;
  showPhaseLink?: boolean;
  onToggleItem: (itemId: string) => void;
  onUpdateNote: (phaseId: string, note: string) => void;
  onUpdateDsaSolved: (phaseId: string, count: number) => void;
  onUpdateCompletedDate: (phaseId: string, isoDate: string | null) => void;
}

function highlightMatch(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  if (parts.length === 1) return text;
  return parts.map((part, idx) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark key={idx} className="bg-[#f2b134]/60 text-inherit px-0.5 rounded-xs">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export function phaseMatchesFilter(
  phase: RoadmapPhase,
  progress: ProgressDTO,
  statusFilter: StatusFilter,
  tagFilter: TagFilter,
  searchQuery: string
): boolean {
  const q = searchQuery.trim().toLowerCase();
  if (!q && statusFilter === 'all' && tagFilter === 'ALL') return true;
  return phase.groups.some((g) => {
    if (tagFilter !== 'ALL' && g.tag !== tagFilter) return false;
    return g.items.some((item) => {
      const done = Boolean(progress.done[item.id]);
      if (statusFilter === 'done' && !done) return false;
      if (statusFilter === 'pending' && done) return false;
      if (q && !item.label.toLowerCase().includes(q)) return false;
      return true;
    });
  });
}

export function PhaseCard({
  phase,
  progress,
  isDSA,
  statusFilter = 'all',
  tagFilter = 'ALL',
  searchQuery = '',
  defaultOpen = false,
  forceOpen = false,
  showPhaseLink = true,
  onToggleItem,
  onUpdateNote,
  onUpdateDsaSolved,
  onUpdateCompletedDate,
}: PhaseCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    if (forceOpen) setOpen(true);
  }, [forceOpen]);

  const totalItems = phase.groups.reduce((s, g) => s + g.items.length, 0);
  const doneItems = phase.groups.reduce(
    (s, g) => s + g.items.filter((i) => Boolean(progress.done[i.id])).length,
    0
  );
  const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;
  const isComplete = totalItems > 0 && doneItems === totalItems;
  const completedIso = progress.phaseCompletedAt[phase.id];
  const completedDateInputValue = completedIso ? completedIso.slice(0, 10) : '';

  const q = searchQuery.trim().toLowerCase();
  const hasFilter = Boolean(q) || statusFilter !== 'all' || tagFilter !== 'ALL';

  const filteredGroups = phase.groups
    .filter((g) => tagFilter === 'ALL' || g.tag === tagFilter)
    .map((g) => {
      const items = g.items.filter((it) => {
        const isDone = Boolean(progress.done[it.id]);
        if (statusFilter === 'done' && !isDone) return false;
        if (statusFilter === 'pending' && isDone) return false;
        if (q && !it.label.toLowerCase().includes(q)) return false;
        return true;
      });
      return { ...g, items };
    })
    .filter((g) => g.items.length > 0);

  if (hasFilter && filteredGroups.length === 0) return null;

  return (
    <PaperCard variant="paper" className="overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full text-left px-4 py-3.5 sm:px-5 sm:py-4 flex items-start gap-3 hover:bg-[var(--surface-card-alt)]/55 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#e4572e]"
      >
        <svg
          className={`w-4 h-4 mt-1.5 shrink-0 text-[var(--ink-muted)] transition-transform duration-200 ${
            open ? 'rotate-90' : ''
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-2xl font-bold text-[var(--ink)] leading-tight">
              {phase.title}
            </h3>
            <div className="flex items-center gap-2">
              {isComplete && (
                <Stamp variant="DONE" rotate>
                  Phase complete
                </Stamp>
              )}
              <span className="font-stamp text-xs px-2 py-0.5 rounded bg-[var(--surface-card-alt)] border border-[var(--border-soft)] text-[var(--ink-muted)]">
                {phase.weeks}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 mt-2.5">
            <div className="flex-1 h-2.5 rounded-sm bg-[var(--surface-card-alt)] border border-[var(--border-soft)] overflow-hidden">
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${pct}%`,
                  backgroundColor: isComplete ? 'var(--teal)' : 'var(--tomato)',
                }}
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
            <span className="font-stamp text-xs text-[var(--ink-muted)] whitespace-nowrap tabular-nums">
              {doneItems}/{totalItems}
            </span>
          </div>
        </div>
      </button>

      {open && (
        <div className="px-4 pb-5 sm:px-6 border-t border-dashed border-[var(--border-soft)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
            {phase.whyNote && (
              <p className="font-display text-xl text-[var(--ink-muted)] leading-snug">
                Why this order: {phase.whyNote}
              </p>
            )}
            {showPhaseLink && (
              <Link
                to={`/phase/${phase.id}`}
                className="font-stamp text-xs text-[#2a9d8f] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2a9d8f] rounded px-1"
              >
                Open full page →
              </Link>
            )}
          </div>

          {phase.selfTest && (
            <StickyNote color="yellow" rotate="-rotate-0.5">
              <p className="font-stamp text-[11px] uppercase tracking-wider opacity-75 mb-0.5">
                Self-test question
              </p>
              <p className="text-base font-medium">{phase.selfTest}</p>
            </StickyNote>
          )}

          {isDSA && phase.problemsTarget != null && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label
                htmlFor={`dsa-solved-${phase.id}`}
                className="font-stamp text-xs uppercase tracking-wide text-[var(--ink-muted)]"
              >
                Problems solved:
              </label>
              <input
                id={`dsa-solved-${phase.id}`}
                type="number"
                min={0}
                max={5000}
                value={progress.dsaSolved[phase.id] ?? 0}
                onChange={(e) =>
                  onUpdateDsaSolved(phase.id, Math.max(0, parseInt(e.target.value, 10) || 0))
                }
                className="w-24 px-2.5 py-1 font-stamp text-sm rounded border border-[var(--border-soft)] bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#e4572e] focus:outline-none tabular-nums"
              />
              <span className="font-stamp text-xs text-[var(--ink-muted)]">
                / {phase.problemsTarget} target
              </span>
            </div>
          )}

          {isDSA && phase.classicsNote && (
            <div className="rounded-md border-l-4 border-[#f2b134] bg-[var(--surface-card-alt)] px-3.5 py-2.5 text-sm">
              <span className="font-stamp text-xs uppercase tracking-wider text-[#b77911] dark:text-[#f2b134] mr-2">
                Classics:
              </span>
              <span>{phase.classicsNote}</span>
            </div>
          )}

          {/* Topic Groups */}
          <div className="space-y-4">
            {filteredGroups.map((group) => (
              <div key={group.id}>
                <div className="flex items-center gap-2 pb-1 mb-1.5 border-b border-[var(--border-soft)]/70">
                  <h4 className="font-display text-xl font-bold text-[var(--ink)]">
                    {group.title}
                  </h4>
                  <Stamp variant={group.tag}>{group.tag}</Stamp>
                </div>

                <div className="space-y-1">
                  {group.items.map((item) => {
                    const checked = Boolean(progress.done[item.id]);
                    const checkboxId = `chk-${phase.id}-${item.id}`;
                    return (
                      <label
                        key={item.id}
                        htmlFor={checkboxId}
                        className={`flex items-start gap-3 py-2 px-2.5 rounded-md cursor-pointer select-none hover:bg-[var(--surface-card-alt)]/75 transition-colors focus-within:ring-2 focus-within:ring-[#e4572e] ${
                          checked ? 'opacity-60' : ''
                        }`}
                      >
                        <span className="relative mt-0.5 inline-flex items-center justify-center shrink-0">
                          <input
                            id={checkboxId}
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleItem(item.id)}
                            className="peer appearance-none w-5 h-5 min-w-5 min-h-5 rounded-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)] checked:bg-[#2a9d8f] checked:border-[#1d7d72] cursor-pointer transition-colors"
                          />
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            className="pointer-events-none absolute w-3.5 h-3.5 text-white opacity-0 scale-50 peer-checked:opacity-100 peer-checked:scale-100 transition-all duration-150"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M4 10.5 L8.2 14.5 L16 5.5" />
                          </svg>
                        </span>

                        <span
                          className={`text-base leading-snug ${
                            checked ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink)]'
                          }`}
                        >
                          {highlightMatch(item.label, searchQuery)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Per-phase completion date + lined notes */}
          <div className="pt-3 border-t border-dashed border-[var(--border-soft)] space-y-3">
            {isComplete && (
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-stamp text-[#1d7d72] dark:text-[#7ce6d8]">
                <label htmlFor={`done-date-${phase.id}`}>Completed on:</label>
                <input
                  id={`done-date-${phase.id}`}
                  type="date"
                  value={completedDateInputValue}
                  onChange={(e) =>
                    onUpdateCompletedDate(
                      phase.id,
                      e.target.value ? new Date(`${e.target.value}T12:00:00Z`).toISOString() : null
                    )
                  }
                  className="px-2 py-1 text-xs rounded border border-[#2a9d8f]/60 bg-[var(--surface-card-alt)] focus:ring-2 focus:ring-[#2a9d8f] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor={`notes-${phase.id}`}
                className="font-stamp text-xs uppercase tracking-wider text-[var(--ink-muted)] block mb-1"
              >
                Phase Notes
              </label>
              <textarea
                id={`notes-${phase.id}`}
                value={progress.notes[phase.id] ?? ''}
                onChange={(e) => onUpdateNote(phase.id, e.target.value)}
                rows={3}
                placeholder="Write key takeaways, gotchas, or links to revisit..."
                className="w-full px-3 py-1.5 text-base rounded-md border border-[var(--border-soft)] ruled-textarea focus:ring-2 focus:ring-[#e4572e] focus:outline-none resize-y"
              />
            </div>
          </div>
        </div>
      )}
    </PaperCard>
  );
}
