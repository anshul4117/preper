import crypto from 'node:crypto';
import { RoadmapTemplateDTO, RoadmapTrack, SEED_ROADMAP_TRACKS } from '@prep-scrapbook/shared';
import { RoadmapTemplateModel } from '../models/RoadmapTemplate.js';

interface CachedRoadmap {
  dto: RoadmapTemplateDTO;
  etag: string;
}

let cachedRoadmap: CachedRoadmap | null = null;

function computeEtag(dto: RoadmapTemplateDTO): string {
  const hash = crypto.createHash('sha256').update(JSON.stringify(dto)).digest('hex').slice(0, 20);
  return `"roadmap-v${dto.version}-${hash}"`;
}

export function clearRoadmapCache(): void {
  cachedRoadmap = null;
}

export async function ensureSeededRoadmap(): Promise<RoadmapTemplateDTO> {
  const existing = await RoadmapTemplateModel.findOne({ isActive: true })
    .sort({ version: -1 })
    .lean();

  if (existing) {
    return {
      version: existing.version,
      tracks: existing.tracks as RoadmapTrack[],
      updatedAt: existing.updatedAt ? new Date(existing.updatedAt).toISOString() : new Date().toISOString(),
    };
  }

  const created = await RoadmapTemplateModel.create({
    version: 1,
    isActive: true,
    tracks: SEED_ROADMAP_TRACKS,
  });

  return {
    version: created.version,
    tracks: created.tracks as RoadmapTrack[],
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function getActiveRoadmap(): Promise<CachedRoadmap> {
  if (cachedRoadmap) {
    return cachedRoadmap;
  }

  const dto = await ensureSeededRoadmap();
  const etag = computeEtag(dto);
  cachedRoadmap = { dto, etag };
  return cachedRoadmap;
}

export async function saveNewRoadmapVersion(tracks: RoadmapTrack[]): Promise<CachedRoadmap> {
  const latest = await RoadmapTemplateModel.findOne().sort({ version: -1 }).select('version').lean();
  const nextVersion = (latest?.version ?? 0) + 1;

  await RoadmapTemplateModel.updateMany({ isActive: true }, { $set: { isActive: false } });
  const created = await RoadmapTemplateModel.create({
    version: nextVersion,
    isActive: true,
    tracks,
  });

  const dto: RoadmapTemplateDTO = {
    version: created.version,
    tracks: created.tracks as RoadmapTrack[],
    updatedAt: created.updatedAt.toISOString(),
  };
  const etag = computeEtag(dto);
  cachedRoadmap = { dto, etag };
  return cachedRoadmap;
}

export function getAllRoadmapItemIds(tracks: RoadmapTrack[]): Set<string> {
  const ids = new Set<string>();
  for (const track of tracks) {
    for (const phase of track.phases) {
      for (const group of phase.groups) {
        for (const item of group.items) {
          ids.add(item.id);
        }
      }
    }
  }
  return ids;
}
