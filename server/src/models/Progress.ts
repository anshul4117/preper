import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ProgressDocument extends Document {
  userId: Types.ObjectId;
  templateVersion: number;
  done: Record<string, Date>;
  notes: Record<string, string>;
  dsaSolved: Record<string, number>;
  phaseCompletedAt: Record<string, Date>;
  updatedAt: Date;
  createdAt: Date;
}

const progressSchema = new Schema<ProgressDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    templateVersion: { type: Number, default: 1 },
    done: { type: Schema.Types.Mixed, default: {} },
    notes: { type: Schema.Types.Mixed, default: {} },
    dsaSolved: { type: Schema.Types.Mixed, default: {} },
    phaseCompletedAt: { type: Schema.Types.Mixed, default: {} },
  },
  {
    collection: 'progress',
    timestamps: true,
    minimize: false,
  }
);

export const ProgressModel = mongoose.model<ProgressDocument>('Progress', progressSchema);
