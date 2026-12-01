export type Tag = 'MUST' | 'GOOD' | 'BONUS' | 'NEW';

export type TrackId = 'trackB' | 'trackA';

export type UserRole = 'user' | 'admin';

export type TargetRole = 'Backend' | 'Full-Stack' | 'SWE';

export type CompanyType = 'Service' | 'Product' | 'Startup';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface RoadmapItem {
  id: string;
  label: string;
}

export interface RoadmapGroup {
  id: string;
  title: string;
  tag: Tag;
  items: RoadmapItem[];
}

export interface RoadmapPhase {
  id: string;
  title: string;
  weeks: string;
  whyNote: string;
  selfTest: string;
  groups: RoadmapGroup[];
  problemsTarget?: number;
  classicsNote?: string;
}

export interface RoadmapTrack {
  id: TrackId;
  name: string;
  shortName: string;
  description: string;
  phases: RoadmapPhase[];
  skipNote?: string;
}

export interface RoadmapTemplateDTO {
  version: number;
  tracks: RoadmapTrack[];
  updatedAt: string;
}

export interface UserProfile {
  avatar: string;
  college: string;
  graduationYear: number | null;
  targetRole: TargetRole;
  targetCompanies: string[];
  companyType: CompanyType;
  interviewDate: string | null;
  dailyGoalHours: number;
  timezone: string;
  bio: string;
  theme: ThemePreference;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  profile: UserProfile;
  createdAt: string;
}

export interface ProgressDTO {
  templateVersion: number;
  done: Record<string, string>; // itemId -> ISO timestamp
  notes: Record<string, string>; // phaseId -> text
  dsaSolved: Record<string, number>; // stageId -> solved count
  phaseCompletedAt: Record<string, string>; // phaseId -> ISO date/timestamp
  updatedAt: string;
}

export interface ActivityDay {
  day: string; // YYYY-MM-DD
  count: number;
}

export interface PhaseStat {
  trackId: TrackId;
  trackName: string;
  phaseId: string;
  title: string;
  weeks: string;
  done: number;
  total: number;
  pct: number;
}

export interface TrackStat {
  trackId: TrackId;
  name: string;
  shortName: string;
  done: number;
  total: number;
  pct: number;
}

export interface NextUpItem {
  trackId: TrackId;
  trackName: string;
  phaseId: string;
  phaseTitle: string;
  groupTitle: string;
  itemId: string;
  label: string;
}

export interface DashboardDTO {
  templateVersion: number;
  overall: {
    done: number;
    total: number;
    pct: number;
  };
  tracks: TrackStat[];
  phases: PhaseStat[];
  heatmap: ActivityDay[]; // 84 days (12 weeks)
  currentStreak: number;
  longestStreak: number;
  itemsThisWeek: number;
  dailyGoalItems: number;
  interviewDate: string | null;
  nextUp: NextUpItem[];
  dsaSummary: {
    solved: number;
    target: number;
  };
}

export interface AdminStatsDTO {
  totalUsers: number;
  activeLast7Days: number;
  templateVersion: number;
  phaseCompletion: {
    phaseId: string;
    title: string;
    trackName: string;
    avgPct: number;
  }[];
  mostSkippedTopics: {
    itemId: string;
    label: string;
    phaseTitle: string;
    tag: Tag;
    completionPct: number;
  }[];
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
  };
}
