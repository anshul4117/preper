import mongoose, { Document, Schema } from 'mongoose';
import { PublicUser, UserProfile, UserRole } from '@prep-scrapbook/shared';

export interface UserDocument extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  profile: UserProfile;
  failedLogins: number;
  lockUntil: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const profileSchema = new Schema<UserProfile>(
  {
    avatar: { type: String, default: 'sticker:notebook' },
    college: { type: String, default: '' },
    graduationYear: { type: Number, default: null },
    targetRole: { type: String, enum: ['Backend', 'Full-Stack', 'SWE'], default: 'SWE' },
    targetCompanies: { type: [String], default: [] },
    companyType: { type: String, enum: ['Service', 'Product', 'Startup'], default: 'Product' },
    interviewDate: { type: String, default: null },
    dailyGoalHours: { type: Number, default: 4 },
    timezone: { type: String, default: 'Asia/Kolkata' },
    bio: { type: String, default: '' },
    theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
  },
  { _id: false }
);

const userSchema = new Schema<UserDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    profile: { type: profileSchema, default: () => ({}) },
    failedLogins: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
  },
  {
    collection: 'users',
    timestamps: true,
  }
);

userSchema.index({ createdAt: -1 });

export function toPublicUser(user: UserDocument | (Record<string, unknown> & { _id: unknown })): PublicUser {
  const u = user as unknown as UserDocument;
  return {
    id: String(u._id),
    name: u.name,
    email: u.email,
    role: u.role,
    profile: {
      avatar: u.profile?.avatar ?? 'sticker:notebook',
      college: u.profile?.college ?? '',
      graduationYear: u.profile?.graduationYear ?? null,
      targetRole: u.profile?.targetRole ?? 'SWE',
      targetCompanies: u.profile?.targetCompanies ?? [],
      companyType: u.profile?.companyType ?? 'Product',
      interviewDate: u.profile?.interviewDate ?? null,
      dailyGoalHours: u.profile?.dailyGoalHours ?? 4,
      timezone: u.profile?.timezone ?? 'Asia/Kolkata',
      bio: u.profile?.bio ?? '',
      theme: u.profile?.theme ?? 'system',
    },
    createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString(),
  };
}

export const UserModel = mongoose.model<UserDocument>('User', userSchema);
