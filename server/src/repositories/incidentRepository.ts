import { IncidentModel } from '../models/Incident.js';
import type { IIncidentDocument } from '../models/Incident.js';
import { normalizeString } from '../models/Incident.js';
import type { CreateIncidentInput, IncidentQuery, IncidentSummary, Status } from '../types/incident.js';

export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class IncidentRepository {
  async findUnresolvedByNormalized(
    rawTitle: string,
    rawService: string
  ): Promise<IIncidentDocument | null> {
    const normalizedTitle = normalizeString(rawTitle);
    const normalizedService = normalizeString(rawService);

    return IncidentModel.findOne({
      normalizedTitle,
      normalizedService,
      status: { $ne: 'resolved' },
    }).exec();
  }

  async create(input: CreateIncidentInput): Promise<IIncidentDocument> {
    const normalizedTitle = normalizeString(input.title);
    const normalizedService = normalizeString(input.service);

    const incident = new IncidentModel({
      title: input.title.trim(),
      normalizedTitle,
      service: input.service.trim(),
      normalizedService,
      severity: input.severity,
      status: 'open',
      version: 1,
    });

    return incident.save();
  }

  async findById(id: string): Promise<IIncidentDocument | null> {
    return IncidentModel.findById(id).exec();
  }

  async findWithFilters(query: IncidentQuery): Promise<IIncidentDocument[]> {
    const filter: Record<string, unknown> = {};

    if (query.search && query.search.trim()) {
      const sanitizedSearch = escapeRegex(query.search.trim().slice(0, 100));
      filter.title = { $regex: sanitizedSearch, $options: 'i' };
    }

    if (query.status) {
      filter.status = query.status;
    }

    if (query.severity) {
      filter.severity = query.severity;
    }

    return IncidentModel.find(filter).sort({ createdAt: -1 }).exec();
  }

  async getSummary(): Promise<IncidentSummary> {
    const [total, open, investigating, resolved, combinedP0P1] = await Promise.all([
      IncidentModel.countDocuments(),
      IncidentModel.countDocuments({ status: 'open' }),
      IncidentModel.countDocuments({ status: 'investigating' }),
      IncidentModel.countDocuments({ status: 'resolved' }),
      IncidentModel.countDocuments({ severity: { $in: ['P0', 'P1'] } }),
    ]);

    return {
      total,
      open,
      investigating,
      resolved,
      combinedP0P1,
    };
  }

  async updateStatusWithVersion(
    id: string,
    newStatus: Status,
    expectedVersion: number
  ): Promise<IIncidentDocument | null> {
    return IncidentModel.findOneAndUpdate(
      { _id: id, version: expectedVersion },
      {
        $set: { status: newStatus },
        $inc: { version: 1 },
      },
      { returnDocument: 'after' }
    ).exec();
  }
}

export const incidentRepository = new IncidentRepository();
