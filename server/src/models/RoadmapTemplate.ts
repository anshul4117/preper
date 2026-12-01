import mongoose, { Document, Schema } from 'mongoose';
import { RoadmapTrack } from '@prep-scrapbook/shared';

export interface RoadmapTemplateDocument extends Document {
  version: number;
  isActive: boolean;
  tracks: RoadmapTrack[];
  updatedAt: Date;
  createdAt: Date;
}

const itemSchema = new Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
  },
  { _id: false }
);

const groupSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    tag: { type: String, enum: ['MUST', 'GOOD', 'BONUS', 'NEW'], required: true },
    items: { type: [itemSchema], default: [] },
  },
  { _id: false }
);

const phaseSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    weeks: { type: String, required: true },
    whyNote: { type: String, default: '' },
    selfTest: { type: String, default: '' },
    groups: { type: [groupSchema], default: [] },
    problemsTarget: { type: Number },
    classicsNote: { type: String },
  },
  { _id: false }
);

const trackSchema = new Schema(
  {
    id: { type: String, enum: ['trackB', 'trackA'], required: true },
    name: { type: String, required: true },
    shortName: { type: String, required: true },
    description: { type: String, default: '' },
    phases: { type: [phaseSchema], default: [] },
    skipNote: { type: String },
  },
  { _id: false }
);

const roadmapTemplateSchema = new Schema<RoadmapTemplateDocument>(
  {
    version: { type: Number, required: true, unique: true },
    isActive: { type: Boolean, default: true },
    tracks: { type: [trackSchema], required: true },
  },
  {
    collection: 'roadmapTemplates',
    timestamps: true,
  }
);

roadmapTemplateSchema.index({ isActive: 1, version: -1 });

export const RoadmapTemplateModel = mongoose.model<RoadmapTemplateDocument>(
  'RoadmapTemplate',
  roadmapTemplateSchema
);
