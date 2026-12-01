import {
  ActivityDay,
  DashboardDTO,
  NextUpItem,
  PhaseStat,
  TrackStat,
} from '@prep-scrapbook/shared';
import { ActivityModel } from '../models/Activity.js';
import { ProgressModel } from '../models/Progress.js';
import { UserModel } from '../models/User.js';
import {
  addDaysToDayString,
  computeStreaks,
  formatDayInTimezone,
  startOfWeekDayString,
} from '../utils/dates.js';
import { AppError } from '../utils/errors.js';
import { getActiveRoadmap } from './roadmapService.js';

export async function computeUserDashboard(userId: string): Promise<DashboardDTO> {
  const [user, roadmapCached, progressDoc, activityDocs] = await Promise.all([
    UserModel.findById(userId)
      .select('profile.timezone profile.dailyGoalHours profile.interviewDate')
      .lean(),
    getActiveRoadmap(),
    ProgressModel.findOne({ userId })
      .select('done dsaSolved templateVersion')
      .lean(),
    ActivityModel.find({ userId, count: { $gt: 0 } })
      .select('day count -_id')
      .lean(),
  ]);

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const roadmap = roadmapCached.dto;
  const doneMap: Record<string, Date | string> = (progressDoc?.done as Record<string, Date | string>) ?? {};
  const dsaSolvedMap: Record<string, number> = (progressDoc?.dsaSolved as Record<string, number>) ?? {};
  const timezone = user.profile?.timezone || 'Asia/Kolkata';

  let overallDone = 0;
  let overallTotal = 0;
  const trackStats: TrackStat[] = [];
  const phaseStats: PhaseStat[] = [];
  const nextUp: NextUpItem[] = [];
  let dsaSolved = 0;
  let dsaTarget = 0;

  for (const track of roadmap.tracks) {
    let trackDone = 0;
    let trackTotal = 0;

    for (const phase of track.phases) {
      let phaseDone = 0;
      let phaseTotal = 0;

      if (track.id === 'trackA') {
        dsaSolved += dsaSolvedMap[phase.id] ?? 0;
        dsaTarget += phase.problemsTarget ?? 0;
      }

      for (const group of phase.groups) {
        for (const item of group.items) {
          phaseTotal++;
          const isDone = Boolean(doneMap[item.id]);
          if (isDone) {
            phaseDone++;
          } else if (group.tag === 'MUST' && nextUp.length < 5) {
            nextUp.push({
              trackId: track.id,
              trackName: track.shortName,
              phaseId: phase.id,
              phaseTitle: phase.title,
              groupTitle: group.title,
              itemId: item.id,
              label: item.label,
            });
          }
        }
      }

      trackDone += phaseDone;
      trackTotal += phaseTotal;

      phaseStats.push({
        trackId: track.id,
        trackName: track.shortName,
        phaseId: phase.id,
        title: phase.title,
        weeks: phase.weeks,
        done: phaseDone,
        total: phaseTotal,
        pct: phaseTotal > 0 ? Math.round((phaseDone / phaseTotal) * 100) : 0,
      });
    }

    overallDone += trackDone;
    overallTotal += trackTotal;

    trackStats.push({
      trackId: track.id,
      name: track.name,
      shortName: track.shortName,
      done: trackDone,
      total: trackTotal,
      pct: trackTotal > 0 ? Math.round((trackDone / trackTotal) * 100) : 0,
    });
  }

  const todayStr = formatDayInTimezone(new Date(), timezone);
  const weekStartStr = startOfWeekDayString(todayStr);

  // Items done this week (using actual done timestamps converted to user's timezone)
  let itemsThisWeek = 0;
  for (const val of Object.values(doneMap)) {
    if (!val) continue;
    const dt = new Date(val);
    if (!Number.isNaN(dt.getTime())) {
      const day = formatDayInTimezone(dt, timezone);
      if (day >= weekStartStr && day <= todayStr) {
        itemsThisWeek++;
      }
    }
  }

  // Activity map for 84-day (12-week) heatmap & streaks
  const activityByDay = new Map<string, number>();
  const activeDays: string[] = [];
  for (const doc of activityDocs) {
    if (doc.count > 0) {
      activityByDay.set(doc.day, doc.count);
      activeDays.push(doc.day);
    }
  }

  const heatmap: ActivityDay[] = [];
  for (let offset = -83; offset <= 0; offset++) {
    const day = addDaysToDayString(todayStr, offset);
    heatmap.push({ day, count: activityByDay.get(day) ?? 0 });
  }

  const { currentStreak, longestStreak } = computeStreaks(activeDays, todayStr);
  const dailyGoalHours = user.profile?.dailyGoalHours ?? 4;
  const dailyGoalItems = Math.max(2, Math.round(dailyGoalHours * 1.5));

  return {
    templateVersion: roadmap.version,
    overall: {
      done: overallDone,
      total: overallTotal,
      pct: overallTotal > 0 ? Math.round((overallDone / overallTotal) * 100) : 0,
    },
    tracks: trackStats,
    phases: phaseStats,
    heatmap,
    currentStreak,
    longestStreak,
    itemsThisWeek,
    dailyGoalItems,
    interviewDate: user.profile?.interviewDate ?? null,
    nextUp,
    dsaSummary: {
      solved: dsaSolved,
      target: dsaTarget,
    },
  };
}
