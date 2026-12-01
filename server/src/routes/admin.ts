import { Router } from 'express';
import { adminRoadmapUpdateSchema, Tag } from '@prep-scrapbook/shared';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ActivityModel } from '../models/Activity.js';
import { ProgressModel } from '../models/Progress.js';
import { UserModel } from '../models/User.js';
import { getActiveRoadmap, saveNewRoadmapVersion } from '../services/roadmapService.js';
import { addDaysToDayString, formatDayInTimezone } from '../utils/dates.js';
import { AppError } from '../utils/errors.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));

adminRouter.get('/stats', async (_req, res, next) => {
  try {
    const todayUtc = formatDayInTimezone(new Date(), 'UTC');
    const sevenDaysAgo = addDaysToDayString(todayUtc, -6);

    const [totalUsers, activeUserIds, roadmapCached, allProgress] = await Promise.all([
      UserModel.countDocuments(),
      ActivityModel.distinct('userId', { day: { $gte: sevenDaysAgo }, count: { $gt: 0 } }),
      getActiveRoadmap(),
      ProgressModel.find().select('done -_id').lean(),
    ]);

    const roadmap = roadmapCached.dto;
    const progressCount = allProgress.length;

    const itemCompletionCounts = new Map<string, number>();
    for (const p of allProgress) {
      const done = (p.done as Record<string, unknown>) ?? {};
      for (const itemId of Object.keys(done)) {
        if (done[itemId]) {
          itemCompletionCounts.set(itemId, (itemCompletionCounts.get(itemId) ?? 0) + 1);
        }
      }
    }

    const phaseCompletion: {
      phaseId: string;
      title: string;
      trackName: string;
      avgPct: number;
    }[] = [];

    const topicRates: {
      itemId: string;
      label: string;
      phaseTitle: string;
      tag: Tag;
      completionPct: number;
    }[] = [];

    for (const track of roadmap.tracks) {
      for (const phase of track.phases) {
        let phaseItemTotal = 0;
        let phaseTotalTicks = 0;

        for (const group of phase.groups) {
          for (const item of group.items) {
            phaseItemTotal++;
            const ticks = itemCompletionCounts.get(item.id) ?? 0;
            phaseTotalTicks += ticks;

            topicRates.push({
              itemId: item.id,
              label: item.label,
              phaseTitle: phase.title,
              tag: group.tag,
              completionPct:
                progressCount > 0 ? Math.round((ticks / progressCount) * 100) : 0,
            });
          }
        }

        const avgPct =
          progressCount > 0 && phaseItemTotal > 0
            ? Math.round((phaseTotalTicks / (progressCount * phaseItemTotal)) * 100)
            : 0;

        phaseCompletion.push({
          phaseId: phase.id,
          title: phase.title,
          trackName: track.shortName,
          avgPct,
        });
      }
    }

    topicRates.sort((a, b) => a.completionPct - b.completionPct);

    res.json({
      totalUsers,
      activeLast7Days: activeUserIds.length,
      templateVersion: roadmap.version,
      phaseCompletion,
      mostSkippedTopics: topicRates.slice(0, 10),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/roadmap', async (_req, res, next) => {
  try {
    const { dto } = await getActiveRoadmap();
    res.json(dto);
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/roadmap', async (req, res, next) => {
  try {
    const input = adminRoadmapUpdateSchema.parse(req.body);

    const seenIds = new Set<string>();
    for (const track of input.tracks) {
      for (const phase of track.phases) {
        for (const group of phase.groups) {
          for (const item of group.items) {
            if (seenIds.has(item.id)) {
              throw new AppError(400, 'DUPLICATE_ITEM_ID', `Duplicate item id: ${item.id}`);
            }
            seenIds.add(item.id);
          }
        }
      }
    }

    const updated = await saveNewRoadmapVersion(input.tracks);
    res.json(updated.dto);
  } catch (err) {
    next(err);
  }
});
