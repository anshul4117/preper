import { Router } from 'express';
import { batchItemsSchema, phaseUpdateSchema } from '@prep-scrapbook/shared';
import { requireAuth } from '../middleware/auth.js';
import { ActivityModel } from '../models/Activity.js';
import { ProgressModel } from '../models/Progress.js';
import { UserModel } from '../models/User.js';
import { getActiveRoadmap, getAllRoadmapItemIds } from '../services/roadmapService.js';
import { formatDayInTimezone } from '../utils/dates.js';
import { AppError } from '../utils/errors.js';

export const progressRouter = Router();

function serializeProgress(doc: {
  templateVersion: number;
  done?: Record<string, Date | string>;
  notes?: Record<string, string>;
  dsaSolved?: Record<string, number>;
  phaseCompletedAt?: Record<string, Date | string>;
  updatedAt?: Date;
}) {
  const done: Record<string, string> = {};
  for (const [k, v] of Object.entries(doc.done ?? {})) {
    if (v) done[k] = new Date(v).toISOString();
  }
  const phaseCompletedAt: Record<string, string> = {};
  for (const [k, v] of Object.entries(doc.phaseCompletedAt ?? {})) {
    if (v) phaseCompletedAt[k] = new Date(v).toISOString();
  }
  return {
    templateVersion: doc.templateVersion ?? 1,
    done,
    notes: doc.notes ?? {},
    dsaSolved: doc.dsaSolved ?? {},
    phaseCompletedAt,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

progressRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const existing = await ProgressModel.findOne({ userId })
      .select('templateVersion done notes dsaSolved phaseCompletedAt updatedAt -_id')
      .lean();

    if (existing) {
      res.json(serializeProgress(existing));
      return;
    }

    const roadmap = await getActiveRoadmap();
    const created = await ProgressModel.create({
      userId,
      templateVersion: roadmap.dto.version,
    });

    res.json(
      serializeProgress({
        templateVersion: created.templateVersion,
        done: created.done,
        notes: created.notes,
        dsaSolved: created.dsaSolved,
        phaseCompletedAt: created.phaseCompletedAt,
        updatedAt: created.updatedAt,
      })
    );
  } catch (err) {
    next(err);
  }
});

progressRouter.patch('/items', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const { updates, clientDay } = batchItemsSchema.parse(req.body);
    const { dto: roadmap } = await getActiveRoadmap();
    const validItemIds = getAllRoadmapItemIds(roadmap.tracks);

    for (const u of updates) {
      if (!validItemIds.has(u.itemId)) {
        throw new AppError(400, 'INVALID_ITEM_ID', `Unknown roadmap item: ${u.itemId}`);
      }
    }

    const [user, currentProgress] = await Promise.all([
      UserModel.findById(userId).select('profile.timezone').lean(),
      ProgressModel.findOne({ userId }).select('done phaseCompletedAt').lean(),
    ]);

    const now = new Date();
    const setOps: Record<string, unknown> = { updatedAt: now };
    const unsetOps: Record<string, 1> = {};

    const nextDone: Record<string, Date | string> = {
      ...((currentProgress?.done as Record<string, Date | string>) ?? {}),
    };
    let tickedCount = 0;

    for (const u of updates) {
      if (u.done) {
        if (!nextDone[u.itemId]) {
          tickedCount++;
        }
        setOps[`done.${u.itemId}`] = now;
        nextDone[u.itemId] = now;
      } else {
        unsetOps[`done.${u.itemId}`] = 1;
        delete nextDone[u.itemId];
      }
    }

    // Check which touched phases became complete or incomplete
    const touchedIds = new Set(updates.map((u) => u.itemId));
    const currentCompleted = (currentProgress?.phaseCompletedAt as Record<string, Date>) ?? {};
    const phaseCompletedAtOut: Record<string, string | null> = {};

    for (const track of roadmap.tracks) {
      for (const phase of track.phases) {
        const phaseItemIds: string[] = [];
        let touchesPhase = false;
        for (const group of phase.groups) {
          for (const item of group.items) {
            phaseItemIds.push(item.id);
            if (touchedIds.has(item.id)) touchesPhase = true;
          }
        }
        if (!touchesPhase || phaseItemIds.length === 0) continue;

        const allDone = phaseItemIds.every((id) => Boolean(nextDone[id]));
        if (allDone) {
          if (!currentCompleted[phase.id]) {
            setOps[`phaseCompletedAt.${phase.id}`] = now;
            phaseCompletedAtOut[phase.id] = now.toISOString();
          }
        } else if (currentCompleted[phase.id]) {
          unsetOps[`phaseCompletedAt.${phase.id}`] = 1;
          phaseCompletedAtOut[phase.id] = null;
        }
      }
    }

    const mongoUpdate: Record<string, unknown> = { $set: setOps };
    if (Object.keys(unsetOps).length > 0) {
      mongoUpdate.$unset = unsetOps;
    }

    await ProgressModel.updateOne(
      { userId },
      {
        ...mongoUpdate,
        $setOnInsert: { templateVersion: roadmap.version },
      },
      { upsert: true }
    );

    if (tickedCount > 0) {
      const tz = user?.profile?.timezone || 'Asia/Kolkata';
      const day = clientDay || formatDayInTimezone(now, tz);
      await ActivityModel.updateOne(
        { userId, day },
        { $inc: { count: tickedCount } },
        { upsert: true }
      );
    }

    res.json({
      ok: true,
      updatedAt: now.toISOString(),
      phaseCompletedAt: phaseCompletedAtOut,
    });
  } catch (err) {
    next(err);
  }
});

progressRouter.patch('/phase/:phaseId', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const { phaseId } = req.params;
    const input = phaseUpdateSchema.parse(req.body);
    const { dto: roadmap } = await getActiveRoadmap();

    const phaseExists = roadmap.tracks.some((t) => t.phases.some((p) => p.id === phaseId));
    if (!phaseExists) {
      throw new AppError(404, 'PHASE_NOT_FOUND', 'Roadmap phase not found');
    }

    const now = new Date();
    const setOps: Record<string, unknown> = { updatedAt: now };
    const unsetOps: Record<string, 1> = {};

    if (input.note !== undefined) {
      setOps[`notes.${phaseId}`] = input.note;
    }
    if (input.dsaSolved !== undefined) {
      setOps[`dsaSolved.${phaseId}`] = input.dsaSolved;
    }
    if (input.phaseCompletedAt !== undefined) {
      if (input.phaseCompletedAt === null) {
        unsetOps[`phaseCompletedAt.${phaseId}`] = 1;
      } else {
        const dt = new Date(input.phaseCompletedAt);
        if (Number.isNaN(dt.getTime())) {
          throw new AppError(400, 'INVALID_DATE', 'Invalid completion date');
        }
        setOps[`phaseCompletedAt.${phaseId}`] = dt;
      }
    }

    const mongoUpdate: Record<string, unknown> = {
      $set: setOps,
      $setOnInsert: { templateVersion: roadmap.version },
    };
    if (Object.keys(unsetOps).length > 0) {
      mongoUpdate.$unset = unsetOps;
    }

    await ProgressModel.updateOne({ userId }, mongoUpdate, { upsert: true });

    res.json({
      ok: true,
      updatedAt: now.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});
