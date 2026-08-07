import mongoose, { Schema, Document } from 'mongoose';
import type { Severity, Status } from '../types/incident.js';

export function normalizeString(str: string): string {
  return str.trim().toLowerCase();
}

export interface IIncidentDocument extends Document {
  title: string;
  normalizedTitle: string;
  service: string;
  normalizedService: string;
  severity: Severity;
  status: Status;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const incidentSchema = new Schema<IIncidentDocument>(
  {
    title: { type: String, required: true, trim: true },
    normalizedTitle: { type: String, required: true, index: true },
    service: { type: String, required: true, trim: true },
    normalizedService: { type: String, required: true, index: true },
    severity: {
      type: String,
      required: true,
      enum: ['P0', 'P1', 'P2', 'P3'],
    },
    status: {
      type: String,
      required: true,
      enum: ['open', 'investigating', 'resolved'],
      default: 'open',
    },
    version: {
      type: Number,
      required: true,
      default: 1,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc: unknown, ret: Record<string, unknown>) {
        ret['id'] = ret['_id'] ? ret['_id'].toString() : ret['id'];
        delete ret['_id'];
        delete ret['__v'];
        return ret;
      },
    },
  }
);

// Compound partial unique index to enforce database-level uniqueness for unresolved incidents
incidentSchema.index(
  { normalizedTitle: 1, normalizedService: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['open', 'investigating'] } },
  }
);

export const IncidentModel = mongoose.model<IIncidentDocument>('Incident', incidentSchema);
