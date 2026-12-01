import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ActivityDocument extends Document {
  userId: Types.ObjectId;
  day: string; // YYYY-MM-DD in user's timezone
  count: number;
}

const activitySchema = new Schema<ActivityDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    day: { type: String, required: true },
    count: { type: Number, default: 0 },
  },
  {
    collection: 'activity',
  }
);

activitySchema.index({ userId: 1, day: 1 }, { unique: true });

export const ActivityModel = mongoose.model<ActivityDocument>('Activity', activitySchema);
