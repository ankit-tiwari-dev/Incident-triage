import { IncidentRepository, incidentRepository as defaultRepo } from '../repositories/incidentRepository.js';
import type { CreateIncidentInput, IncidentQuery, IncidentSummary, Status, UpdateStatusInput } from '../types/incident.js';
import { createIncidentSchema, queryIncidentSchema, updateStatusSchema } from '../validation/incidentValidation.js';
import { AppError } from '../errors/appError.js';
import type { IIncidentDocument } from '../models/Incident.js';

export class IncidentService {
  constructor(private repo: IncidentRepository = defaultRepo) { }

  private validateStatusTransition(currentStatus: Status, targetStatus: Status): void {
    const validTransitions: Record<Status, Status[]> = {
      open: ['investigating'],
      investigating: ['resolved'],
      resolved: ['investigating'],
    };

    const allowed = validTransitions[currentStatus] || [];
    if (!allowed.includes(targetStatus)) {
      throw new AppError(
        400,
        'INVALID_STATUS_TRANSITION',
        `Invalid status transition from '${currentStatus}' to '${targetStatus}'.`
      );
    }
  }

  async createIncident(rawInput: CreateIncidentInput): Promise<IIncidentDocument> {
    const validationResult = createIncidentSchema.safeParse(rawInput);
    if (!validationResult.success) {
      const issue = validationResult.error.issues[0];
      throw new AppError(400, 'VALIDATION_ERROR', issue?.message || 'Invalid incident input');
    }

    const input = validationResult.data;

    // Check for duplicate unresolved incident with normalized title & service
    const existingUnresolved = await this.repo.findUnresolvedByNormalized(input.title, input.service);
    if (existingUnresolved) {
      throw new AppError(
        409,
        'DUPLICATE_INCIDENT',
        'An unresolved incident already exists for this service with the same title.'
      );
    }

    return this.repo.create(input);
  }

  async getIncidents(rawQuery: IncidentQuery): Promise<IIncidentDocument[]> {
    const validationResult = queryIncidentSchema.safeParse(rawQuery);
    if (!validationResult.success) {
      const issue = validationResult.error.issues[0];
      throw new AppError(400, 'VALIDATION_ERROR', issue?.message || 'Invalid query parameters');
    }

    return this.repo.findWithFilters(validationResult.data);
  }

  async getSummary(): Promise<IncidentSummary> {
    return this.repo.getSummary();
  }

  async updateIncidentStatus(id: string, rawInput: UpdateStatusInput): Promise<IIncidentDocument> {
    const validationResult = updateStatusSchema.safeParse(rawInput);
    if (!validationResult.success) {
      const issue = validationResult.error.issues[0];
      throw new AppError(400, 'VALIDATION_ERROR', issue?.message || 'Invalid status update input');
    }

    const { status: targetStatus, version: expectedVersion } = validationResult.data;

    const incident = await this.repo.findById(id);
    if (!incident) {
      throw new AppError(404, 'INCIDENT_NOT_FOUND', 'Incident not found');
    }

    // Validate transition state rule
    this.validateStatusTransition(incident.status, targetStatus);

    // Validate optimistic concurrency version
    if (incident.version !== expectedVersion) {
      throw new AppError(
        409,
        'OUTDATED_VERSION',
        'This incident has been modified by another request. Please refresh and try again.'
      );
    }

    const updated = await this.repo.updateStatusWithVersion(id, targetStatus, expectedVersion);
    if (!updated) {
      throw new AppError(
        409,
        'OUTDATED_VERSION',
        'This incident was modified concurrently by another request.'
      );
    }

    return updated;
  }
}

export const incidentService = new IncidentService();
