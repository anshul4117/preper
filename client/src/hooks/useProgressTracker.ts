import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import { ProgressDTO, RoadmapTrack } from '@prep-scrapbook/shared';
import { apiFetch } from '../lib/api';
import { useToast } from '../context/ToastContext';

export type SaveIndicatorState = 'idle' | 'saving' | 'saved' | 'error';

function shouldTriggerMotion(): boolean {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useProgressTracker(tracks: RoadmapTrack[] | undefined) {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const [saveState, setSaveState] = useState<SaveIndicatorState>('idle');

  const pendingTicks = useRef<Map<string, boolean>>(new Map());
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedResetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noteTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const progressQuery = useQuery<ProgressDTO>({
    queryKey: ['progress'],
    queryFn: () => apiFetch<ProgressDTO>('/api/progress'),
    staleTime: 30 * 1000,
  });

  const markSavedBrief = useCallback(() => {
    setSaveState('saved');
    if (savedResetTimer.current) clearTimeout(savedResetTimer.current);
    savedResetTimer.current = setTimeout(() => setSaveState('idle'), 2400);
  }, []);

  const flushTicks = useCallback(async () => {
    if (pendingTicks.current.size === 0) return;

    const batch = Array.from(pendingTicks.current.entries()).map(([itemId, done]) => ({
      itemId,
      done,
    }));
    pendingTicks.current.clear();

    const snapshot = queryClient.getQueryData<ProgressDTO>(['progress']);
    setSaveState('saving');

    try {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');

      const res = await apiFetch<{
        ok: boolean;
        updatedAt: string;
        phaseCompletedAt: Record<string, string | null>;
      }>('/api/progress/items', {
        method: 'PATCH',
        body: { updates: batch, clientDay: `${y}-${m}-${d}` },
      });

      queryClient.setQueryData<ProgressDTO>(['progress'], (curr) => {
        if (!curr) return curr;
        const nextCompleted = { ...curr.phaseCompletedAt };
        for (const [phaseId, dt] of Object.entries(res.phaseCompletedAt || {})) {
          if (dt === null) {
            delete nextCompleted[phaseId];
          } else {
            nextCompleted[phaseId] = dt;
          }
        }
        return { ...curr, updatedAt: res.updatedAt, phaseCompletedAt: nextCompleted };
      });

      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      markSavedBrief();
    } catch (err) {
      // Rollback optimistic update on failure
      if (snapshot) {
        queryClient.setQueryData(['progress'], snapshot);
      } else {
        void queryClient.invalidateQueries({ queryKey: ['progress'] });
      }
      setSaveState('error');
      const message = err instanceof Error ? err.message : 'Failed to save progress';
      pushToast('error', `Could not save changes — rolled back (${message})`);
    }
  }, [markSavedBrief, pushToast, queryClient]);

  useEffect(() => {
    const timers = noteTimers.current;
    return () => {
      if (flushTimer.current) clearTimeout(flushTimer.current);
      if (savedResetTimer.current) clearTimeout(savedResetTimer.current);
      for (const t of timers.values()) clearTimeout(t);
    };
  }, []);

  const toggleItem = useCallback(
    (itemId: string) => {
      const current = queryClient.getQueryData<ProgressDTO>(['progress']);
      if (!current) return;

      const wasDone = Boolean(current.done[itemId]);
      const nextDoneState = !wasDone;
      const nowIso = new Date().toISOString();

      // Check if this tick completes a phase
      let newlyCompletedPhase = false;
      const nextDoneMap = { ...current.done };
      if (nextDoneState) {
        nextDoneMap[itemId] = nowIso;
      } else {
        delete nextDoneMap[itemId];
      }

      const nextCompletedAt = { ...current.phaseCompletedAt };
      if (tracks) {
        for (const track of tracks) {
          for (const phase of track.phases) {
            const ids = phase.groups.flatMap((g) => g.items.map((i) => i.id));
            if (!ids.includes(itemId)) continue;
            const allDone = ids.length > 0 && ids.every((id) => Boolean(nextDoneMap[id]));
            if (allDone && !nextCompletedAt[phase.id]) {
              nextCompletedAt[phase.id] = nowIso;
              newlyCompletedPhase = true;
            } else if (!allDone && nextCompletedAt[phase.id]) {
              delete nextCompletedAt[phase.id];
            }
          }
        }
      }

      // Optimistic cache update
      queryClient.setQueryData<ProgressDTO>(['progress'], {
        ...current,
        done: nextDoneMap,
        phaseCompletedAt: nextCompletedAt,
      });

      if (newlyCompletedPhase && shouldTriggerMotion()) {
        confetti({
          particleCount: 65,
          spread: 60,
          origin: { y: 0.72 },
          colors: ['#e4572e', '#f2b134', '#2a9d8f', '#4ea8de', '#8e6bbf'],
        });
      }

      pendingTicks.current.set(itemId, nextDoneState);
      setSaveState('saving');
      if (flushTimer.current) clearTimeout(flushTimer.current);
      flushTimer.current = setTimeout(() => {
        void flushTicks();
      }, 500);
    },
    [flushTicks, queryClient, tracks]
  );

  const updatePhaseNote = useCallback(
    (phaseId: string, note: string) => {
      queryClient.setQueryData<ProgressDTO>(['progress'], (curr) =>
        curr ? { ...curr, notes: { ...curr.notes, [phaseId]: note } } : curr
      );

      setSaveState('saving');
      const existingTimer = noteTimers.current.get(phaseId);
      if (existingTimer) clearTimeout(existingTimer);

      const timer = setTimeout(async () => {
        try {
          await apiFetch(`/api/progress/phase/${phaseId}`, {
            method: 'PATCH',
            body: { note },
          });
          markSavedBrief();
        } catch (err) {
          setSaveState('error');
          pushToast('error', err instanceof Error ? err.message : 'Failed to save note');
        }
      }, 600);

      noteTimers.current.set(phaseId, timer);
    },
    [markSavedBrief, pushToast, queryClient]
  );

  const updatePhaseDsaSolved = useCallback(
    async (phaseId: string, dsaSolved: number) => {
      const prev = queryClient.getQueryData<ProgressDTO>(['progress']);
      queryClient.setQueryData<ProgressDTO>(['progress'], (curr) =>
        curr ? { ...curr, dsaSolved: { ...curr.dsaSolved, [phaseId]: dsaSolved } } : curr
      );
      setSaveState('saving');
      try {
        await apiFetch(`/api/progress/phase/${phaseId}`, {
          method: 'PATCH',
          body: { dsaSolved },
        });
        void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
        markSavedBrief();
      } catch (err) {
        if (prev) queryClient.setQueryData(['progress'], prev);
        setSaveState('error');
        pushToast('error', err instanceof Error ? err.message : 'Failed to save problem count');
      }
    },
    [markSavedBrief, pushToast, queryClient]
  );

  const updatePhaseCompletedDate = useCallback(
    async (phaseId: string, isoDate: string | null) => {
      const prev = queryClient.getQueryData<ProgressDTO>(['progress']);
      queryClient.setQueryData<ProgressDTO>(['progress'], (curr) => {
        if (!curr) return curr;
        const nextDates = { ...curr.phaseCompletedAt };
        if (isoDate) nextDates[phaseId] = isoDate;
        else delete nextDates[phaseId];
        return { ...curr, phaseCompletedAt: nextDates };
      });
      setSaveState('saving');
      try {
        await apiFetch(`/api/progress/phase/${phaseId}`, {
          method: 'PATCH',
          body: { phaseCompletedAt: isoDate },
        });
        markSavedBrief();
      } catch (err) {
        if (prev) queryClient.setQueryData(['progress'], prev);
        setSaveState('error');
        pushToast('error', err instanceof Error ? err.message : 'Failed to update completion date');
      }
    },
    [markSavedBrief, pushToast, queryClient]
  );

  return {
    progress: progressQuery.data,
    isLoading: progressQuery.isLoading,
    error: progressQuery.error,
    saveState,
    toggleItem,
    updatePhaseNote,
    updatePhaseDsaSolved,
    updatePhaseCompletedDate,
  };
}
