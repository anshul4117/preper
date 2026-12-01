import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { DashboardDTO, HOW_TO_USE_POINTS } from '@prep-scrapbook/shared';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useRoadmap } from '../hooks/useRoadmap';
import { useProgressTracker } from '../hooks/useProgressTracker';
import { Heatmap } from '../components/scrapbook/Heatmap';
import { PaperCard } from '../components/scrapbook/PaperCard';
import { PaperSkeleton } from '../components/scrapbook/PaperSkeleton';
import { ProgressRing } from '../components/scrapbook/ProgressRing';
import { Stamp } from '../components/scrapbook/Stamp';
import { StickyNote } from '../components/scrapbook/StickyNote';

function getMotivationalNote(pct: number, streak: number): { title: string; body: string } {
  if (pct === 0) {
    return {
      title: 'Day One Energy!',
      body: 'Start with Phase 0 + S1 Arrays. One small tick today starts the snowball.',
    };
  }
  if (pct < 25) {
    return {
      title: streak >= 3 ? `${streak}-day streak! Keep rolling` : 'Building Foundations',
      body: 'Tools, OOP, and SQL are high-ROI early wins. Explain each topic out loud before ticking.',
    };
  }
  if (pct < 60) {
    return {
      title: 'Momentum Zone!',
      body: 'You are crossing the core CS + DSA hump. Keep revising on Day 1, 7, and 30.',
    };
  }
  if (pct < 90) {
    return {
      title: 'Interview-Ready Territory!',
      body: 'Shift more energy into mock interviews, system design on paper, and Project 1/2 polish.',
    };
  }
  return {
    title: 'Final Stretch Legend!',
    body: 'Almost every box is inked! Stay sharp with timed OAs and daily revision.',
  };
}

function getCountdownLabel(interviewDate: string | null): string | null {
  if (!interviewDate) return null;
  const target = new Date(`${interviewDate}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays > 0) return `${diffDays} day${diffDays === 1 ? '' : 's'} left`;
  if (diffDays === 0) return 'Interview day is today!';
  return `${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? '' : 's'} past`;
}

export function DashboardPage() {
  const { user } = useAuth();
  const { data: roadmap } = useRoadmap();
  const { progress, toggleItem, saveState } = useProgressTracker(roadmap?.tracks);

  const { data: dash, isLoading, error } = useQuery<DashboardDTO>({
    queryKey: ['dashboard'],
    queryFn: () => apiFetch<DashboardDTO>('/api/dashboard'),
  });

  const motivational = useMemo(
    () => getMotivationalNote(dash?.overall.pct ?? 0, dash?.currentStreak ?? 0),
    [dash?.overall.pct, dash?.currentStreak]
  );

  if (isLoading || !dash) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-5">
        <PaperSkeleton lines={4} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <PaperSkeleton lines={3} />
          <PaperSkeleton lines={3} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <PaperCard className="p-6 text-center text-[#e4572e]">
          Could not load your dashboard right now. Please refresh and try again.
        </PaperCard>
      </div>
    );
  }

  const countdown = getCountdownLabel(dash.interviewDate);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      {/* Top greeting + countdown + save stamp */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold">
            {user?.name ? `${user.name}'s Prep Scrapbook` : 'My Prep Scrapbook'}
          </h1>
          <p className="text-[var(--ink-muted)] text-base">
            Track your CS, Backend, AI, and DSA mastery in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {countdown && (
            <StickyNote color="pink" rotate="-rotate-1" taped={false} className="py-1.5 px-3">
              <span className="font-stamp text-xs">Placement Countdown: {countdown}</span>
            </StickyNote>
          )}
          {saveState === 'saved' && <Stamp variant="SAVED">Saved</Stamp>}
        </div>
      </div>

      {/* Main Grid: Overall Ring + Tracks + Motivational Sticky */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <PaperCard variant="grid" tape="top" tapeColor="teal" className="lg:col-span-8 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <ProgressRing
              value={dash.overall.pct}
              size={146}
              label={`${dash.overall.done}/${dash.overall.total} topics`}
            />

            <div className="flex-1 w-full space-y-3">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-3xl font-bold">Tracks Overview</h2>
                <span className="font-stamp text-xs text-[var(--ink-muted)]">
                  DSA: {dash.dsaSummary.solved}/{dash.dsaSummary.target} problems
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {dash.tracks.map((tr) => (
                  <Link
                    key={tr.trackId}
                    to={`/track/${tr.trackId}`}
                    className="block rounded-md border-[1.5px] border-[var(--border-soft)] bg-[var(--paper)] hover:border-[var(--border-ink)] p-3.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e]"
                  >
                    <div className="flex justify-between items-baseline mb-1.5">
                      <span className="font-display text-xl font-bold">{tr.name}</span>
                      <span className="font-stamp text-xs text-[var(--ink-muted)] tabular-nums">
                        {tr.done}/{tr.total} ({tr.pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-sm bg-[var(--surface-card-alt)] border border-[var(--border-soft)] overflow-hidden">
                      <div
                        className="h-full transition-all duration-500"
                        style={{
                          width: `${tr.pct}%`,
                          backgroundColor: tr.trackId === 'trackB' ? 'var(--lilac)' : 'var(--tomato)',
                        }}
                      />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </PaperCard>

        <div className="lg:col-span-4 space-y-4">
          <StickyNote color="yellow" rotate="rotate-1">
            <Stamp variant="INK">Daily Note</Stamp>
            <h3 className="font-display text-2xl font-bold mt-2">{motivational.title}</h3>
            <p className="text-base mt-1">{motivational.body}</p>
          </StickyNote>

          <div className="grid grid-cols-3 gap-2.5">
            <PaperCard variant="kraft" className="p-3 text-center">
              <div className="font-display text-3xl font-bold text-[#e4572e] tabular-nums">
                {dash.currentStreak}d
              </div>
              <div className="font-stamp text-[10px] uppercase">Streak</div>
            </PaperCard>
            <PaperCard variant="kraft" className="p-3 text-center">
              <div className="font-display text-3xl font-bold text-[#2a9d8f] tabular-nums">
                {dash.longestStreak}d
              </div>
              <div className="font-stamp text-[10px] uppercase">Best</div>
            </PaperCard>
            <PaperCard variant="kraft" className="p-3 text-center">
              <div className="font-display text-3xl font-bold text-[#4ea8de] tabular-nums">
                {dash.itemsThisWeek}/{dash.dailyGoalItems * 7}
              </div>
              <div className="font-stamp text-[10px] uppercase">This week</div>
            </PaperCard>
          </div>
        </div>
      </div>

      {/* Next Up + 12-Week Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <PaperCard variant="lined" tape="corners" tapeColor="pink" className="lg:col-span-5 p-5 pl-12 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-3xl font-bold">Next Up</h2>
            <Stamp variant="MUST">Top 5 MUST</Stamp>
          </div>

          {dash.nextUp.length === 0 ? (
            <p className="text-base text-[#2a9d8f] font-semibold">
              Every MUST topic is checked off! Keep revising and practicing mocks.
            </p>
          ) : (
            <ul className="space-y-2">
              {dash.nextUp.map((item) => {
                const isDone = Boolean(progress?.done[item.itemId]);
                return (
                  <li key={item.itemId}>
                    <label
                      htmlFor={`dash-next-${item.itemId}`}
                      className={`flex items-start gap-2.5 py-1.5 px-2 rounded cursor-pointer hover:bg-[var(--surface-card-alt)]/70 transition-colors focus-within:ring-2 focus-within:ring-[#e4572e] ${
                        isDone ? 'opacity-55 line-through' : ''
                      }`}
                    >
                      <input
                        id={`dash-next-${item.itemId}`}
                        type="checkbox"
                        checked={isDone}
                        onChange={() => toggleItem(item.itemId)}
                        className="mt-1 w-5 h-5 min-w-5 min-h-5 accent-[#2a9d8f] cursor-pointer"
                      />
                      <div className="min-w-0">
                        <span className="text-base leading-snug block">{item.label}</span>
                        <span className="font-stamp text-[10px] text-[var(--ink-muted)]">
                          {item.trackName} · {item.phaseTitle}
                        </span>
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </PaperCard>

        <PaperCard variant="grid" tape="top" tapeColor="sky" className="lg:col-span-7 p-5 space-y-4">
          <Heatmap days={dash.heatmap} />
          <p className="font-stamp text-xs text-[var(--ink-muted)]">
            A day lights up whenever you tick at least one topic in your timezone.
          </p>
        </PaperCard>
      </div>

      {/* Per-Phase Horizontal Progress Bars + How-To-Use */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <PaperCard variant="paper" className="lg:col-span-8 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-3xl font-bold">Phase-by-Phase Progress</h2>
            <span className="font-stamp text-xs text-[var(--ink-muted)]">
              {dash.phases.filter((p) => p.pct === 100).length}/{dash.phases.length} complete
            </span>
          </div>

          <div className="space-y-2.5 max-h-[26rem] overflow-y-auto pr-1">
            {dash.phases.map((ps) => (
              <Link
                key={ps.phaseId}
                to={`/phase/${ps.phaseId}`}
                className="block rounded px-2 py-1 hover:bg-[var(--surface-card-alt)]/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e]"
              >
                <div className="flex justify-between text-sm mb-1 gap-2">
                  <span className="truncate">
                    <span className="font-stamp text-[11px] text-[var(--ink-muted)] mr-1.5">
                      [{ps.trackName}]
                    </span>
                    {ps.title}
                  </span>
                  <span className="font-stamp text-xs text-[var(--ink-muted)] whitespace-nowrap tabular-nums">
                    {ps.done}/{ps.total} ({ps.pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-sm bg-[var(--surface-card-alt)] border border-[var(--border-soft)] overflow-hidden">
                  <div
                    className="h-full transition-all duration-500"
                    style={{
                      width: `${ps.pct}%`,
                      backgroundColor: ps.pct === 100 ? 'var(--teal)' : 'var(--mustard)',
                    }}
                  />
                </div>
              </Link>
            ))}
          </div>
        </PaperCard>

        <StickyNote color="mint" rotate="-rotate-1" className="lg:col-span-4 space-y-2">
          <h3 className="font-display text-2xl font-bold">How to Use</h3>
          <ul className="space-y-1.5 text-sm">
            {HOW_TO_USE_POINTS.map((pt) => (
              <li key={pt}>✓ {pt}</li>
            ))}
          </ul>
        </StickyNote>
      </div>
    </div>
  );
}
