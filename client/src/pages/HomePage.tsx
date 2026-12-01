import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import {
  ActivityDay,
  HOW_TO_USE_POINTS,
  SEED_ROADMAP_TRACKS,
} from '@prep-scrapbook/shared';
import { useAuth } from '../context/AuthContext';
import { useRoadmap } from '../hooks/useRoadmap';
import { useTheme } from '../hooks/useTheme';
import { AvatarBadge } from '../components/scrapbook/AvatarBadge';
import { DoodleArrow } from '../components/scrapbook/DoodleArrow';
import { Heatmap } from '../components/scrapbook/Heatmap';
import { PaperCard } from '../components/scrapbook/PaperCard';
import { Polaroid } from '../components/scrapbook/Polaroid';
import { ProgressRing } from '../components/scrapbook/ProgressRing';
import { ScribbleUnderline } from '../components/scrapbook/ScribbleUnderline';
import { Stamp } from '../components/scrapbook/Stamp';
import { StickyNote } from '../components/scrapbook/StickyNote';

const DEMO_ITEMS = [
  'Window functions (ROW_NUMBER, RANK, LAG, LEAD)',
  'Deadlocks: necessary conditions and prevention',
  'JWT tokens & OAuth 2.0 flow',
  'Stream LLM responses via SSE or WebSockets',
];

const SAMPLE_DONUT = [
  { name: 'MUST', value: 68, color: '#e4572e' },
  { name: 'GOOD', value: 42, color: '#f2b134' },
  { name: 'NEW (AI)', value: 24, color: '#8e6bbf' },
  { name: 'Remaining', value: 137, color: '#d9c3a0' },
];

const SAMPLE_BARS = [
  { phase: 'P0', pct: 100 },
  { phase: 'P1', pct: 100 },
  { phase: 'P2', pct: 86 },
  { phase: 'P3', pct: 65 },
  { phase: 'P4', pct: 48 },
  { phase: 'P5', pct: 35 },
  { phase: 'P10 AI', pct: 55 },
];

const SAMPLE_HEATMAP: ActivityDay[] = Array.from({ length: 84 }).map((_, i) => {
  const dt = new Date();
  dt.setDate(dt.getDate() - (83 - i));
  const counts = [0, 1, 2, 0, 4, 3, 2, 5, 1, 0, 2, 3];
  return {
    day: dt.toISOString().slice(0, 10),
    count: counts[(i * 7 + (i % 5)) % counts.length],
  };
});

const FAQ_ITEMS = [
  {
    q: 'Why is this roadmap split into Track B and Track A?',
    a: 'Product and backend interviews test both coding patterns (Track A: DSA) and CS + backend + AI engineering (Track B). Running them in parallel stops last-minute cramming before placements.',
  },
  {
    q: 'Is my progress stored safely across devices?',
    a: 'Yes! Every topic tick, scratchpad note, DSA problem count, and daily streak is saved atomically to MongoDB under your account, and you can also export/import a full JSON backup anytime.',
  },
  {
    q: 'Why is AI included in a student interview roadmap?',
    a: 'Phase 10 focuses on production AI engineering—LLM APIs, streaming, RAG, vector search, evals, and prompt injection defence—which modern backend and full-stack teams increasingly ask about.',
  },
  {
    q: 'Can I customize the roadmap if I am an admin?',
    a: 'Yes, admins can edit, rename, add, or reorder phases and topics with automatic template versioning in /admin while keeping existing user progress intact.',
  },
];

export function HomePage() {
  const { user } = useAuth();
  const { resolved, setTheme } = useTheme();
  const { data: roadmapData } = useRoadmap();
  const tracks = roadmapData?.tracks ?? SEED_ROADMAP_TRACKS;

  const trackB = tracks.find((t) => t.id === 'trackB') ?? tracks[0];
  const trackA = tracks.find((t) => t.id === 'trackA') ?? tracks[1];

  const [demoTickStep, setDemoTickStep] = useState(1);
  const [selectedPinIdx, setSelectedPinIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Auto-tick loop for Hero mini-dashboard polaroid
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDemoTickStep(2);
      return;
    }
    const id = setInterval(() => {
      setDemoTickStep((s) => (s + 1) % (DEMO_ITEMS.length + 1));
    }, 1500);
    return () => clearInterval(id);
  }, []);

  const stats = useMemo(() => {
    const totalPhases = tracks.reduce((s, t) => s + t.phases.length, 0);
    const totalTopics = tracks.reduce(
      (s, t) =>
        s + t.phases.reduce((ps, p) => ps + p.groups.reduce((gs, g) => gs + g.items.length, 0), 0),
      0
    );
    const dsaTarget = trackA.phases.reduce((s, p) => s + (p.problemsTarget ?? 0), 0);
    return { totalPhases, totalTopics, dsaTarget };
  }, [tracks, trackA.phases]);

  const activePinPhase = trackB.phases[selectedPinIdx] ?? trackB.phases[0];
  const activePinTopicCount = activePinPhase.groups.reduce((s, g) => s + g.items.length, 0);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 sm:py-12 space-y-20">
      {/* 1. HERO SECTION */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-6 space-y-5"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <Stamp variant="TEAL" rotate>
              Placement &amp; Off-Campus Fieldbook
            </Stamp>

            <div
              className="inline-flex items-center rounded-md border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card-alt)] p-0.5 text-xs font-stamp"
              role="group"
              aria-label="Scrapbook appearance mode"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={resolved === 'light'}
                className={`px-2.5 py-1 rounded-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e] ${
                  resolved === 'light'
                    ? 'bg-[#fbf5e6] text-[#2b2a33] border border-[#cbb896] font-bold shadow-xs'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Cream Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={resolved === 'dark'}
                className={`px-2.5 py-1 rounded-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e] ${
                  resolved === 'dark'
                    ? 'bg-[#1b2236] text-[#f4f1ea] border border-[#4b5a82] font-bold shadow-xs'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Night Dark
              </button>
            </div>
          </div>

          <h1 className="font-display text-5xl sm:text-6xl font-bold leading-[1.03] text-[var(--ink)]">
            Crack your placements,{' '}
            <ScribbleUnderline color="var(--tomato)">one tick at a time</ScribbleUnderline>
          </h1>

          <p className="text-lg sm:text-xl text-[var(--ink-muted)] max-w-xl">
            A handmade study scrapbook for final-year CS students preparing for SWE, Backend, and
            Full-Stack interviews. Track CS fundamentals, production AI, and 145+ DSA problems with
            permanent cloud sync.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2.5 px-5 py-3 rounded-lg bg-[#2a9d8f] text-white border-2 border-[#2b2a33] font-medium text-lg shadow-[3px_4px_0px_#2b2a33] hover:translate-y-[-2px] transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2b2a33]"
              >
                <AvatarBadge avatar={user.profile.avatar} name={user.name} size="sm" />
                <span>Go to dashboard →</span>
              </Link>
            ) : (
              <Link
                to="/register"
                className="px-6 py-3 rounded-lg bg-[#e4572e] text-white border-2 border-[#2b2a33] font-medium text-lg shadow-[3px_4px_0px_#2b2a33] hover:translate-y-[-2px] transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2b2a33]"
              >
                Start free
              </Link>
            )}

            <a
              href="#how-it-works"
              className="px-5 py-3 rounded-lg bg-[var(--paper)] border-2 border-[var(--border-ink)] text-[var(--ink)] font-medium text-lg shadow-[3px_4px_0px_rgba(43,42,51,0.16)] hover:bg-[var(--surface-card-alt)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e]"
            >
              See how it works
            </a>
          </div>
        </motion.div>

        {/* Live-looking Mini Dashboard Collage */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1 }}
          className="lg:col-span-6 relative"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
            <Polaroid caption="Live progress gauge" rotate="-rotate-2" tapeColor="pink">
              <div className="p-4 flex flex-col items-center gap-3 bg-grid-notebook">
                <ProgressRing
                  value={Math.round((demoTickStep / DEMO_ITEMS.length) * 100)}
                  size={122}
                  label="Sprint goal"
                />
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#fef3c7] border border-[#e6c970] text-[#3c2f0c] font-stamp text-xs">
                    🔥 12-day streak
                  </span>
                </div>
              </div>
            </Polaroid>

            <StickyNote color="yellow" rotate="rotate-2" className="sm:mt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="font-display text-2xl font-bold">Today&apos;s Checklist</span>
                <Stamp variant="MUST">MUST</Stamp>
              </div>
              <ul className="space-y-2 text-sm">
                {DEMO_ITEMS.map((label, idx) => {
                  const checked = idx < demoTickStep;
                  return (
                    <li
                      key={label}
                      className={`flex items-start gap-2 transition-opacity ${
                        checked ? 'opacity-60 line-through' : ''
                      }`}
                    >
                      <span
                        className={`mt-0.5 inline-flex items-center justify-center w-4 h-4 rounded-xs border border-[#2b2a33] shrink-0 text-[11px] font-bold ${
                          checked ? 'bg-[#2a9d8f] text-white' : 'bg-[#fbf5e6]'
                        }`}
                      >
                        {checked ? '✓' : ''}
                      </span>
                      <span>{label}</span>
                    </li>
                  );
                })}
              </ul>
            </StickyNote>
          </div>
        </motion.div>
      </section>

      {/* 2. HOW IT WORKS (4 steps with doodle arrows) */}
      <section id="how-it-works" className="space-y-8 scroll-mt-20">
        <div className="text-center space-y-2">
          <Stamp variant="INK">4 Simple Steps</Stamp>
          <h2 className="font-display text-4xl sm:text-5xl font-bold">
            How <span className="marker-highlight">Prep Scrapbook</span> Works
          </h2>
        </div>

        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          {[
            {
              step: 'Step 1',
              title: 'Create your account & profile',
              desc: 'Pick a scrapbook avatar, set your target role, companies, and placement date.',
              rotate: '-rotate-1',
              tape: 'mustard' as const,
              doodle: (
                <svg viewBox="0 0 64 48" className="w-12 h-10 mx-auto text-[#e4572e]" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="32" cy="17" r="9" />
                  <path d="M16 41 c3-10 29-10 32 0" strokeLinecap="round" />
                </svg>
              ),
            },
            {
              step: 'Step 2',
              title: 'Follow the roadmap in order',
              desc: 'Work through CS/Backend/AI and DSA tracks in a battle-tested sequence.',
              rotate: 'rotate-1',
              tape: 'teal' as const,
              doodle: (
                <svg viewBox="0 0 64 48" className="w-12 h-10 mx-auto text-[#2a9d8f]" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M10 36 Q24 12 36 26 T54 12" strokeLinecap="round" strokeDasharray="4 3" />
                  <circle cx="54" cy="12" r="4" fill="currentColor" />
                </svg>
              ),
            },
            {
              step: 'Step 3',
              title: 'Tick topics & solve problems',
              desc: 'Check items only when you can explain them without looking; log DSA counts.',
              rotate: '-rotate-1',
              tape: 'pink' as const,
              doodle: (
                <svg viewBox="0 0 64 48" className="w-12 h-10 mx-auto text-[#4ea8de]" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <rect x="16" y="10" width="28" height="28" rx="4" />
                  <path d="M23 24 l6 6 l12 -13" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ),
            },
            {
              step: 'Step 4',
              title: 'Watch progress & streak grow',
              desc: 'Spot weak phases early on your 12-week heatmap and hit interview day ready.',
              rotate: 'rotate-1',
              tape: 'sky' as const,
              doodle: (
                <svg viewBox="0 0 64 48" className="w-12 h-10 mx-auto text-[#8e6bbf]" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M12 38 L24 26 L35 31 L52 12" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M44 12 H52 V20" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ),
            },
          ].map((item, idx) => (
            <React.Fragment key={item.step}>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                className="w-full lg:w-56"
              >
                <Polaroid caption={item.step} rotate={item.rotate} tapeColor={item.tape}>
                  <div className="p-4 text-center space-y-2 bg-[var(--paper)]">
                    {item.doodle}
                    <h3 className="font-display text-2xl font-bold leading-tight">{item.title}</h3>
                    <p className="text-sm text-[var(--ink-muted)]">{item.desc}</p>
                  </div>
                </Polaroid>
              </motion.div>
              {idx < 3 && (
                <>
                  <DoodleArrow direction="right" className="hidden lg:block shrink-0" />
                  <DoodleArrow direction="down" className="lg:hidden shrink-0" />
                </>
              )}
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* 3. INTERACTIVE TREASURE MAP (13 Phases: Phase 0 to Phase 12) */}
      <section className="space-y-6">
        <div className="text-center space-y-2">
          <Stamp variant="NEW">Interactive Treasure Map</Stamp>
          <h2 className="font-display text-4xl sm:text-5xl font-bold">
            13 Phases from Setup to Off-Campus Launch
          </h2>
          <p className="text-[var(--ink-muted)]">
            Tap or hover any pin along the trail to inspect weeks, topic count, and order rationale.
          </p>
        </div>

        <PaperCard variant="grid" tape="top" tapeColor="teal" className="p-5 sm:p-8 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {trackB.phases.map((phase, idx) => {
              const selected = idx === selectedPinIdx;
              const isAiPhase = phase.id === 'b-phase-10';
              const count = phase.groups.reduce((s, g) => s + g.items.length, 0);
              return (
                <button
                  key={phase.id}
                  type="button"
                  onMouseEnter={() => setSelectedPinIdx(idx)}
                  onClick={() => setSelectedPinIdx(idx)}
                  className={`relative text-left p-3 rounded-lg border-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e4572e] ${
                    selected
                      ? 'bg-[#fef3c7] dark:bg-[#3a3118] border-[#e4572e] -translate-y-0.5 shadow-[2px_3px_0px_#2b2a33]'
                      : 'bg-[var(--paper)] border-[var(--border-soft)] hover:border-[var(--border-ink)]'
                  }`}
                >
                  {isAiPhase && (
                    <span className="absolute -top-2.5 right-2">
                      <Stamp variant="NEW">NEW</Stamp>
                    </span>
                  )}
                  <div className="flex items-center gap-1.5 mb-1">
                    <span
                      className={`inline-block w-3 h-3 rounded-full border border-[#2b2a33] ${
                        selected ? 'bg-[#e4572e]' : 'bg-[#2a9d8f]'
                      }`}
                    />
                    <span className="font-stamp text-[11px] text-[var(--ink-muted)]">
                      Phase {idx}
                    </span>
                  </div>
                  <p className="font-display text-lg font-bold leading-tight text-[var(--ink)] line-clamp-2">
                    {phase.title.replace(/^Phase \d+:\s*/, '')}
                  </p>
                  <p className="font-stamp text-[10px] text-[var(--ink-muted)] mt-1">
                    {count} topics
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active pin preview slip */}
          <div className="rounded-lg border-2 border-dashed border-[var(--border-ink)] bg-[var(--paper)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Stamp variant={activePinPhase.id === 'b-phase-10' ? 'NEW' : 'MUST'}>
                  {activePinPhase.weeks}
                </Stamp>
                <span className="font-stamp text-xs text-[var(--ink-muted)]">
                  {activePinTopicCount} topics
                </span>
              </div>
              <h3 className="font-display text-3xl font-bold">{activePinPhase.title}</h3>
              <p className="text-base text-[var(--ink-muted)]">{activePinPhase.whyNote}</p>
            </div>
            <Link
              to={user ? `/phase/${activePinPhase.id}` : '/register'}
              className="shrink-0 px-4 py-2 rounded-md bg-[#2a9d8f] text-white border-[1.5px] border-[#2b2a33] font-stamp text-xs uppercase tracking-wider shadow-[2px_2px_0px_#2b2a33]"
            >
              {user ? 'Open Phase →' : 'Start Tracking →'}
            </Link>
          </div>
        </PaperCard>
      </section>

      {/* 4. TWO TRACKS SIDE BY SIDE AS NOTEBOOK PAGES */}
      <section className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className="font-display text-4xl sm:text-5xl font-bold">
            Two Tracks, <span className="marker-highlight">One Study Routine</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <PaperCard variant="lined" tape="corners" tapeColor="sky" className="p-6 pl-12 space-y-3">
            <Stamp variant="NEW">Track B</Stamp>
            <h3 className="font-display text-3xl font-bold">{trackB.name}</h3>
            <p className="text-[var(--ink-muted)]">{trackB.description}</p>
            <ul className="space-y-1.5 text-base pt-2">
              <li>• Phases 0–4: Git, Linux, OOP, SQL, OS, Networks</li>
              <li>• Phases 5–8: FastAPI/Django, Security, Caching, System Design</li>
              <li>• Phase 9–10: Observability + Production AI (RAG, Agents, MCP)</li>
              <li>• Phases 11–12: Full-stack deployment, Resume &amp; Off-campus launch</li>
            </ul>
          </PaperCard>

          <PaperCard variant="grid" tape="corners" tapeColor="pink" className="p-6 space-y-4">
            <Stamp variant="MUST">Track A</Stamp>
            <h3 className="font-display text-3xl font-bold">{trackA.name}</h3>
            <p className="text-[var(--ink-muted)]">{trackA.description}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <StickyNote color="pink" rotate="-rotate-1" taped={false}>
                <Stamp variant="MUST">Tier 1</Stamp>
                <p className="text-sm font-semibold mt-1">~115 problems</p>
                <p className="text-xs opacity-85">Arrays, Hash, Binary Search, Trees, Graphs, 1D DP</p>
              </StickyNote>
              <StickyNote color="yellow" rotate="rotate-1" taped={false}>
                <Stamp variant="GOOD">Tier 2</Stamp>
                <p className="text-sm font-semibold mt-1">~30 problems</p>
                <p className="text-xs opacity-85">Heaps, Greedy, Sorting, 2D DP &amp; Topo Sort</p>
              </StickyNote>
              <StickyNote color="blue" rotate="-rotate-1" taped={false}>
                <Stamp variant="BONUS">Tier 3</Stamp>
                <p className="text-sm font-semibold mt-1">Optional</p>
                <p className="text-xs opacity-85">Tries, Edit Distance, Dijkstra, Union-Find</p>
              </StickyNote>
            </div>
          </PaperCard>
        </div>
      </section>

      {/* 5. ANIMATED STATS STRIP + SAMPLE CHARTS */}
      <section className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <PaperCard variant="kraft" className="p-5 text-center">
            <div className="font-display text-5xl font-bold text-[#e4572e]">
              {stats.totalPhases}
            </div>
            <p className="font-stamp text-xs uppercase tracking-wider mt-1">
              Structured Phases &amp; Stages
            </p>
          </PaperCard>
          <PaperCard variant="kraft" className="p-5 text-center">
            <div className="font-display text-5xl font-bold text-[#2a9d8f]">
              {stats.totalTopics}
            </div>
            <p className="font-stamp text-xs uppercase tracking-wider mt-1">
              Checkable Interview Topics
            </p>
          </PaperCard>
          <PaperCard variant="kraft" className="p-5 text-center">
            <div className="font-display text-5xl font-bold text-[#8e6bbf]">
              {stats.dsaTarget}+
            </div>
            <p className="font-stamp text-xs uppercase tracking-wider mt-1">
              Curated DSA Problem Targets
            </p>
          </PaperCard>
        </div>

        <PaperCard variant="grid" tape="top" tapeColor="mustard" className="p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-3xl font-bold">
              Charts &amp; Streak Heatmap Preview
            </h3>
            <Stamp variant="INK">sample data</Stamp>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={SAMPLE_DONUT}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {SAMPLE_DONUT.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="#2b2a33" strokeWidth={1.5} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={SAMPLE_BARS}>
                  <XAxis dataKey="phase" stroke="currentColor" fontSize={12} />
                  <YAxis stroke="currentColor" fontSize={12} domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="pct" fill="#2a9d8f" radius={[4, 4, 0, 0]} stroke="#2b2a33" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pt-2 border-t border-dashed border-[var(--border-soft)]">
            <Heatmap days={SAMPLE_HEATMAP} title="12-Week Study Heatmap (sample data)" />
          </div>
        </PaperCard>
      </section>

      {/* 6. WHY THIS ORDER? */}
      <section className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className="font-display text-4xl sm:text-5xl font-bold">Why This Order?</h2>
          <p className="text-[var(--ink-muted)]">
            Every phase builds directly on what came right before it.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <StickyNote color="yellow" rotate="-rotate-1">
            <h3 className="font-display text-2xl font-bold">OOP first</h3>
            <p className="text-base mt-1">
              Easy momentum early on—and asked in nearly every campus and off-campus round.
            </p>
          </StickyNote>
          <StickyNote color="blue" rotate="rotate-1">
            <h3 className="font-display text-2xl font-bold">SQL before OS</h3>
            <p className="text-base mt-1">
              Joins, indexing, and transactions immediately help when building backend projects.
            </p>
          </StickyNote>
          <StickyNote color="pink" rotate="-rotate-1">
            <h3 className="font-display text-2xl font-bold">Security right after Auth</h3>
            <p className="text-base mt-1">
              Learn CSRF, XSS, CORS, and password hashing while JWT &amp; sessions are fresh.
            </p>
          </StickyNote>
          <StickyNote color="mint" rotate="rotate-1">
            <h3 className="font-display text-2xl font-bold">System design after Scaling</h3>
            <p className="text-base mt-1">
              URL shorteners and rate limiters click once caching, sharding, and queues are clear.
            </p>
          </StickyNote>
          <StickyNote color="lilac" rotate="-rotate-1" className="sm:col-span-2 lg:col-span-2">
            <h3 className="font-display text-2xl font-bold">AI for Backend Engineers</h3>
            <p className="text-base mt-1">
              Focused on production AI integration—RAG, streaming SSE, tool calling, circuit
              breakers, and prompt-injection safety—not training ML models from scratch.
            </p>
          </StickyNote>
        </div>
      </section>

      {/* 7. FEATURES GRID + HOW TO USE */}
      <section className="space-y-8">
        <div className="text-center">
          <h2 className="font-display text-4xl sm:text-5xl font-bold">
            Everything Inside Your Notebook
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: 'Atomic Progress Sync', desc: 'Ticks batch cleanly to MongoDB with instant optimistic UI.' },
            { title: 'Streaks & 12-Week Heatmap', desc: 'Daily study activity tracked in your own timezone.' },
            { title: 'Priority Tag Stamps', desc: 'MUST, GOOD, BONUS, and NEW tags highlight what matters most.' },
            { title: 'Ruled Phase Notes', desc: 'Lined scratchpad notes autosaved for every phase.' },
            { title: 'Self-Test Questions', desc: 'Check your mastery before ticking a phase complete.' },
            { title: 'JSON Export & Import', desc: 'Download your complete prep history or restore anytime.' },
            { title: 'Night Scrapbook Mode', desc: 'Warm paper by day, deep navy construction paper at night.' },
            { title: 'Hardened Accounts', desc: 'Argon2 hashes, rotating refresh cookies, and user isolation.' },
          ].map((feat) => (
            <PaperCard key={feat.title} variant="paper" stitched className="p-4 space-y-1">
              <h3 className="font-display text-2xl font-bold">{feat.title}</h3>
              <p className="text-sm text-[var(--ink-muted)]">{feat.desc}</p>
            </PaperCard>
          ))}
        </div>

        <PaperCard variant="lined" tape="top" tapeColor="mustard" className="p-6 pl-12 space-y-2">
          <h3 className="font-display text-3xl font-bold">Daily Study Rules</h3>
          <ul className="space-y-1.5 text-base">
            {HOW_TO_USE_POINTS.map((pt) => (
              <li key={pt}>✓ {pt}</li>
            ))}
          </ul>
        </PaperCard>
      </section>

      {/* 8. FAQ ACCORDION + CTA + FOOTER */}
      <section className="space-y-6 max-w-3xl mx-auto">
        <h2 className="font-display text-4xl font-bold text-center">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <PaperCard key={item.q} variant="paper" className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 font-display text-2xl font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#e4572e]"
                >
                  <span>{item.q}</span>
                  <span className="font-stamp text-sm">{isOpen ? '−' : '+'}</span>
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-1 border-t border-dashed border-[var(--border-soft)] text-[var(--ink-muted)]">
                    {item.a}
                  </div>
                )}
              </PaperCard>
            );
          })}
        </div>
      </section>

      <PaperCard variant="kraft" torn tape="corners" tapeColor="pink" className="p-8 text-center space-y-4">
        <h2 className="font-display text-4xl sm:text-5xl font-bold">
          Ready to open your Prep Scrapbook?
        </h2>
        <p className="text-lg text-[var(--ink-muted)] max-w-xl mx-auto">
          Create your free account in 20 seconds and keep your placement prep organized forever.
        </p>
        <div className="pt-1">
          <Link
            to={user ? '/dashboard' : '/register'}
            className="inline-block px-7 py-3 rounded-lg bg-[#e4572e] text-white border-2 border-[#2b2a33] font-medium text-lg shadow-[3px_4px_0px_#2b2a33] hover:translate-y-[-2px] transition-transform"
          >
            {user ? 'Open My Dashboard' : 'Start Free Now'}
          </Link>
        </div>
      </PaperCard>

      <footer className="border-t-2 border-dashed border-[var(--border-soft)] pt-6 pb-10 flex flex-wrap items-center justify-between gap-4 text-sm text-[var(--ink-muted)]">
        <span className="font-display text-xl font-bold text-[var(--ink)]">
          Prep Scrapbook · Built for Final-Year CS Placements
        </span>
        <div className="flex flex-wrap gap-4 font-stamp text-xs">
          <Link to="/about-roadmap" className="hover:underline">
            Roadmap Overview
          </Link>
          <Link to="/login" className="hover:underline">
            Log in
          </Link>
          <Link to="/register" className="hover:underline">
            Register
          </Link>
        </div>
      </footer>
    </div>
  );
}
