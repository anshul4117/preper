import { Router } from 'express';
import argon2 from 'argon2';
import {
  changePasswordSchema,
  importProgressSchema,
  profileUpdateSchema,
} from '@prep-scrapbook/shared';
import { requireAuth } from '../middleware/auth.js';
import { ActivityModel } from '../models/Activity.js';
import { PasswordResetModel } from '../models/PasswordReset.js';
import { ProgressModel } from '../models/Progress.js';
import { RefreshTokenModel } from '../models/RefreshToken.js';
import { toPublicUser, UserModel } from '../models/User.js';
import { getActiveRoadmap, getAllRoadmapItemIds } from '../services/roadmapService.js';
import { AppError } from '../utils/errors.js';
import { getRefreshCookieClearOptions, REFRESH_COOKIE_NAME } from './auth.js';

export const profileRouter = Router();

profileRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const user = await UserModel.findById(req.user!.userId).select('-passwordHash').lean();
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }
    res.json({ user: toPublicUser(user) });
  } catch (err) {
    next(err);
  }
});

profileRouter.patch('/', requireAuth, async (req, res, next) => {
  try {
    const input = profileUpdateSchema.parse(req.body);
    const setOps: Record<string, unknown> = {};

    if (input.name !== undefined) setOps.name = input.name;
    if (input.avatar !== undefined) setOps['profile.avatar'] = input.avatar;
    if (input.college !== undefined) setOps['profile.college'] = input.college;
    if (input.graduationYear !== undefined) setOps['profile.graduationYear'] = input.graduationYear;
    if (input.targetRole !== undefined) setOps['profile.targetRole'] = input.targetRole;
    if (input.targetCompanies !== undefined)
      setOps['profile.targetCompanies'] = input.targetCompanies;
    if (input.companyType !== undefined) setOps['profile.companyType'] = input.companyType;
    if (input.interviewDate !== undefined) setOps['profile.interviewDate'] = input.interviewDate;
    if (input.dailyGoalHours !== undefined) setOps['profile.dailyGoalHours'] = input.dailyGoalHours;
    if (input.timezone !== undefined) setOps['profile.timezone'] = input.timezone;
    if (input.bio !== undefined) setOps['profile.bio'] = input.bio;
    if (input.theme !== undefined) setOps['profile.theme'] = input.theme;

    const updated = await UserModel.findByIdAndUpdate(
      req.user!.userId,
      { $set: setOps },
      { new: true }
    )
      .select('-passwordHash')
      .lean();

    if (!updated) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    res.json({ user: toPublicUser(updated) });
  } catch (err) {
    next(err);
  }
});

profileRouter.post('/password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    const user = await UserModel.findById(req.user!.userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    const valid = await argon2.verify(user.passwordHash, currentPassword);
    if (!valid) {
      throw new AppError(401, 'INVALID_PASSWORD', 'Current password is incorrect');
    }

    user.passwordHash = await argon2.hash(newPassword, { type: argon2.argon2id });
    await user.save();

    await RefreshTokenModel.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

profileRouter.get('/export', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const [user, progress, activity] = await Promise.all([
      UserModel.findById(userId).select('-passwordHash -failedLogins -lockUntil').lean(),
      ProgressModel.findOne({ userId })
        .select('templateVersion done notes dsaSolved phaseCompletedAt updatedAt -_id')
        .lean(),
      ActivityModel.find({ userId }).select('day count -_id').sort({ day: 1 }).lean(),
    ]);

    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    }

    res.json({
      exportedAt: new Date().toISOString(),
      version: 1,
      user: toPublicUser(user),
      progress: progress ?? {
        templateVersion: 1,
        done: {},
        notes: {},
        dsaSolved: {},
        phaseCompletedAt: {},
      },
      activity,
    });
  } catch (err) {
    next(err);
  }
});

profileRouter.post('/import', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    // Allow importing either raw progress payload or full export envelope { progress: {...} }
    const rawPayload =
      req.body && typeof req.body === 'object' && 'progress' in req.body
        ? req.body.progress
        : req.body;
    const input = importProgressSchema.parse(rawPayload);

    const { dto: roadmap } = await getActiveRoadmap();
    const validItems = getAllRoadmapItemIds(roadmap.tracks);
    const validPhases = new Set(roadmap.tracks.flatMap((t) => t.phases.map((p) => p.id)));

    const cleanDone: Record<string, Date> = {};
    for (const [k, v] of Object.entries(input.done)) {
      if (validItems.has(k)) {
        const dt = new Date(v);
        if (!Number.isNaN(dt.getTime())) cleanDone[k] = dt;
      }
    }

    const cleanNotes: Record<string, string> = {};
    for (const [k, v] of Object.entries(input.notes)) {
      if (validPhases.has(k)) cleanNotes[k] = v.slice(0, 5000);
    }

    const cleanDsa: Record<string, number> = {};
    for (const [k, v] of Object.entries(input.dsaSolved)) {
      if (validPhases.has(k)) cleanDsa[k] = v;
    }

    const cleanCompletedAt: Record<string, Date> = {};
    for (const [k, v] of Object.entries(input.phaseCompletedAt)) {
      if (validPhases.has(k)) {
        const dt = new Date(v);
        if (!Number.isNaN(dt.getTime())) cleanCompletedAt[k] = dt;
      }
    }

    await ProgressModel.updateOne(
      { userId },
      {
        $set: {
          templateVersion: input.templateVersion ?? roadmap.version,
          done: cleanDone,
          notes: cleanNotes,
          dsaSolved: cleanDsa,
          phaseCompletedAt: cleanCompletedAt,
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    res.json({ ok: true, importedItems: Object.keys(cleanDone).length });
  } catch (err) {
    next(err);
  }
});

profileRouter.delete('/', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    await Promise.all([
      ProgressModel.deleteMany({ userId }),
      ActivityModel.deleteMany({ userId }),
      RefreshTokenModel.deleteMany({ userId }),
      PasswordResetModel.deleteMany({ userId }),
      UserModel.findByIdAndDelete(userId),
    ]);

    res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieClearOptions());
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
