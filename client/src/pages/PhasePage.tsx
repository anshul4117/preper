import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useRoadmap } from '../hooks/useRoadmap';
import { useProgressTracker } from '../hooks/useProgressTracker';
import { PaperCard } from '../components/scrapbook/PaperCard';
import { PaperSkeleton } from '../components/scrapbook/PaperSkeleton';
import { PhaseCard } from '../components/scrapbook/PhaseCard';
import { Stamp } from '../components/scrapbook/Stamp';

export function PhasePage() {
  const { phaseId = '' } = useParams();
  const { data: roadmap, isLoading: rLoading } = useRoadmap();
  const {
    progress,
    isLoading: pLoading,
    saveState,
    toggleItem,
    updatePhaseNote,
    updatePhaseDsaSolved,
    updatePhaseCompletedDate,
  } = useProgressTracker(roadmap?.tracks);

  if (rLoading || pLoading || !roadmap || !progress) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <PaperSkeleton lines={5} />
      </div>
    );
  }

  let foundTrack = roadmap.tracks[0];
  let foundPhase = null;
  for (const t of roadmap.tracks) {
    const p = t.phases.find((ph) => ph.id === phaseId);
    if (p) {
      foundTrack = t;
      foundPhase = p;
      break;
    }
  }

  if (!foundPhase) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <PaperCard className="p-6 text-center space-y-3">
          <h1 className="font-display text-3xl font-bold">Phase not found</h1>
          <Link to="/dashboard" className="text-[#2a9d8f] underline">
            Return to Dashboard
          </Link>
        </PaperCard>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={`/track/${foundTrack.id}`}
          className="font-stamp text-xs text-[#2a9d8f] hover:underline"
        >
          ← Back to {foundTrack.name}
        </Link>
        {saveState === 'saved' && <Stamp variant="SAVED">Saved</Stamp>}
      </div>

      <PhaseCard
        phase={foundPhase}
        progress={progress}
        isDSA={foundTrack.id === 'trackA'}
        defaultOpen
        showPhaseLink={false}
        onToggleItem={toggleItem}
        onUpdateNote={updatePhaseNote}
        onUpdateDsaSolved={updatePhaseDsaSolved}
        onUpdateCompletedDate={updatePhaseCompletedDate}
      />
    </div>
  );
}
