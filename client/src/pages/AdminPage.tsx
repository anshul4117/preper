import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AdminStatsDTO,
  RoadmapTemplateDTO,
  RoadmapTrack,
  slugify,
} from '@prep-scrapbook/shared';
import { apiFetch } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { PaperCard } from '../components/scrapbook/PaperCard';
import { PaperSkeleton } from '../components/scrapbook/PaperSkeleton';
import { Stamp } from '../components/scrapbook/Stamp';

export function AdminPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const { data: stats, isLoading: statsLoading } = useQuery<AdminStatsDTO>({
    queryKey: ['admin-stats'],
    queryFn: () => apiFetch<AdminStatsDTO>('/api/admin/stats'),
  });

  const { data: roadmap, isLoading: roadmapLoading } = useQuery<RoadmapTemplateDTO>({
    queryKey: ['admin-roadmap'],
    queryFn: () => apiFetch<RoadmapTemplateDTO>('/api/admin/roadmap'),
  });

  const [draftTracks, setDraftTracks] = useState<RoadmapTrack[]>([]);
  const [selectedTrackIdx, setSelectedTrackIdx] = useState(0);
  const [newItemLabel, setNewItemLabel] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (roadmap?.tracks) {
      setDraftTracks(structuredClone(roadmap.tracks));
    }
  }, [roadmap]);

  if (statsLoading || roadmapLoading || !stats) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-4">
        <PaperSkeleton lines={4} />
        <PaperSkeleton lines={4} />
      </div>
    );
  }

  const activeTrack = draftTracks[selectedTrackIdx];

  const movePhase = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (!activeTrack || nextIdx < 0 || nextIdx >= activeTrack.phases.length) return;
    const copy = structuredClone(draftTracks);
    const phases = copy[selectedTrackIdx].phases;
    [phases[idx], phases[nextIdx]] = [phases[nextIdx], phases[idx]];
    setDraftTracks(copy);
  };

  const renamePhase = (idx: number, title: string) => {
    const copy = structuredClone(draftTracks);
    copy[selectedTrackIdx].phases[idx].title = title;
    setDraftTracks(copy);
  };

  const addPhase = () => {
    if (!activeTrack) return;
    const copy = structuredClone(draftTracks);
    const id = `custom-${Date.now().toString(36)}`;
    copy[selectedTrackIdx].phases.push({
      id,
      title: 'New Custom Phase',
      weeks: 'Week 27+',
      whyNote: 'Added by admin',
      selfTest: '',
      groups: [
        {
          id: `${id}-core`,
          title: 'Core Topics',
          tag: 'GOOD',
          items: [{ id: `${id}-core-sample-topic`, label: 'Sample topic' }],
        },
      ],
    });
    setDraftTracks(copy);
  };

  const addItemToGroup = (phaseIdx: number, groupIdx: number) => {
    const key = `${phaseIdx}-${groupIdx}`;
    const label = (newItemLabel[key] || '').trim();
    if (!label) return;
    const copy = structuredClone(draftTracks);
    const group = copy[selectedTrackIdx].phases[phaseIdx].groups[groupIdx];
    const baseId = `${group.id}-${slugify(label)}`;
    group.items.push({ id: `${baseId}-${Date.now().toString(36).slice(-3)}`, label });
    setDraftTracks(copy);
    setNewItemLabel((prev) => ({ ...prev, [key]: '' }));
  };

  const renameItem = (phaseIdx: number, groupIdx: number, itemIdx: number, label: string) => {
    const copy = structuredClone(draftTracks);
    copy[selectedTrackIdx].phases[phaseIdx].groups[groupIdx].items[itemIdx].label = label;
    setDraftTracks(copy);
  };

  const handleSaveTemplate = async () => {
    setSaving(true);
    try {
      const updated = await apiFetch<RoadmapTemplateDTO>('/api/admin/roadmap', {
        method: 'PUT',
        body: { tracks: draftTracks },
      });
      void queryClient.invalidateQueries({ queryKey: ['roadmap'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-roadmap'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      pushToast('success', `Saved Roadmap Template v${updated.version}!`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to save template');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Stamp variant="MUST">Admin Workbench</Stamp>
          <h1 className="font-display text-4xl font-bold mt-1">
            Platform Stats &amp; Roadmap Editor
          </h1>
        </div>
        <span className="font-stamp text-xs text-[var(--ink-muted)]">
          Active Template: v{stats.templateVersion}
        </span>
      </div>

      {/* Aggregate Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <PaperCard variant="kraft" className="p-4 text-center">
          <div className="font-display text-4xl font-bold text-[#e4572e]">{stats.totalUsers}</div>
          <div className="font-stamp text-xs uppercase mt-1">Total Users</div>
        </PaperCard>
        <PaperCard variant="kraft" className="p-4 text-center">
          <div className="font-display text-4xl font-bold text-[#2a9d8f]">
            {stats.activeLast7Days}
          </div>
          <div className="font-stamp text-xs uppercase mt-1">Active Last 7 Days</div>
        </PaperCard>
        <PaperCard variant="kraft" className="p-4 text-center">
          <div className="font-display text-4xl font-bold text-[#8e6bbf]">
            v{stats.templateVersion}
          </div>
          <div className="font-stamp text-xs uppercase mt-1">Template Version</div>
        </PaperCard>
      </div>

      {/* Average Phase Completion + Most-Skipped Topics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <PaperCard variant="paper" className="p-5 space-y-3">
          <h2 className="font-display text-2xl font-bold">Average Completion per Phase</h2>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {stats.phaseCompletion.map((p) => (
              <div key={p.phaseId} className="text-sm">
                <div className="flex justify-between gap-2">
                  <span className="truncate">
                    [{p.trackName}] {p.title}
                  </span>
                  <span className="font-stamp text-xs">{p.avgPct}%</span>
                </div>
                <div className="h-2 rounded bg-[var(--surface-card-alt)] border border-[var(--border-soft)] overflow-hidden mt-0.5">
                  <div className="h-full bg-[#2a9d8f]" style={{ width: `${p.avgPct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </PaperCard>

        <PaperCard variant="paper" className="p-5 space-y-3">
          <h2 className="font-display text-2xl font-bold">Most-Skipped Topics</h2>
          <ul className="space-y-2 max-h-72 overflow-y-auto pr-1 text-sm">
            {stats.mostSkippedTopics.map((t) => (
              <li
                key={t.itemId}
                className="flex items-start justify-between gap-2 border-b border-dashed border-[var(--border-soft)] pb-1.5"
              >
                <div>
                  <span className="font-medium block">{t.label}</span>
                  <span className="font-stamp text-[10px] text-[var(--ink-muted)]">
                    {t.phaseTitle} · {t.tag}
                  </span>
                </div>
                <span className="font-stamp text-xs text-[#e4572e] whitespace-nowrap">
                  {t.completionPct}% done
                </span>
              </li>
            ))}
          </ul>
        </PaperCard>
      </div>

      {/* Template Editor */}
      {activeTrack && (
        <PaperCard variant="grid" tape="top" tapeColor="lilac" className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-3xl font-bold">Edit Roadmap Template</h2>
            <div className="flex flex-wrap gap-2">
              {draftTracks.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTrackIdx(idx)}
                  className={`px-3 py-1 rounded text-xs font-stamp border ${
                    selectedTrackIdx === idx
                      ? 'bg-[#2b2a33] text-white border-[#2b2a33] dark:bg-[#f4f1ea] dark:text-[#1b2236]'
                      : 'bg-[var(--paper)] border-[var(--border-soft)]'
                  }`}
                >
                  {t.name}
                </button>
              ))}
              <button
                type="button"
                onClick={addPhase}
                className="px-3 py-1 rounded text-xs font-stamp border border-[#2a9d8f] text-[#2a9d8f] bg-[var(--paper)]"
              >
                + Add Phase
              </button>
              <button
                type="button"
                onClick={handleSaveTemplate}
                disabled={saving}
                className="px-4 py-1 rounded bg-[#e4572e] text-white border border-[#2b2a33] font-stamp text-xs shadow-[2px_2px_0px_#2b2a33]"
              >
                {saving ? 'Saving...' : 'Publish New Version'}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {activeTrack.phases.map((phase, pIdx) => (
              <div
                key={phase.id}
                className="rounded-md border border-[var(--border-soft)] bg-[var(--paper)] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={phase.title}
                    onChange={(e) => renamePhase(pIdx, e.target.value)}
                    aria-label={`Phase title ${phase.title}`}
                    className="flex-1 min-w-52 px-2.5 py-1 rounded border border-[var(--border-soft)] bg-[var(--surface-card-alt)] font-display text-xl font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => movePhase(pIdx, -1)}
                    className="px-2 py-1 text-xs font-stamp border border-[var(--border-soft)] rounded"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => movePhase(pIdx, 1)}
                    className="px-2 py-1 text-xs font-stamp border border-[var(--border-soft)] rounded"
                  >
                    ↓
                  </button>
                </div>

                {phase.groups.map((group, gIdx) => (
                  <div key={group.id} className="pl-3 border-l-2 border-[var(--border-soft)] space-y-1.5">
                    <div className="font-stamp text-xs text-[var(--ink-muted)]">
                      {group.title} [{group.tag}]
                    </div>
                    {group.items.map((item, iIdx) => (
                      <input
                        key={item.id}
                        type="text"
                        value={item.label}
                        onChange={(e) => renameItem(pIdx, gIdx, iIdx, e.target.value)}
                        aria-label={`Item ${item.label}`}
                        className="w-full px-2.5 py-1 text-sm rounded border border-[var(--border-soft)]/70 bg-[var(--surface-card-alt)]"
                      />
                    ))}
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={newItemLabel[`${pIdx}-${gIdx}`] ?? ''}
                        onChange={(e) =>
                          setNewItemLabel((prev) => ({
                            ...prev,
                            [`${pIdx}-${gIdx}`]: e.target.value,
                          }))
                        }
                        placeholder="Add topic to this group..."
                        className="flex-1 px-2.5 py-1 text-sm rounded border border-dashed border-[var(--border-soft)] bg-[var(--paper)]"
                      />
                      <button
                        type="button"
                        onClick={() => addItemToGroup(pIdx, gIdx)}
                        className="px-2.5 py-1 text-xs font-stamp border border-[var(--border-ink)] rounded bg-[var(--surface-card-alt)]"
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </PaperCard>
      )}
    </div>
  );
}
