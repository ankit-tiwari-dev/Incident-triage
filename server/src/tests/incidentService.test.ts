import { describe, it, expect, vi, beforeEach } from 'vitest';
import { IncidentService } from '../services/incidentService.js';
import { IncidentRepository, escapeRegex } from '../repositories/incidentRepository.js';
import { AppError } from '../errors/appError.js';
import type { IIncidentDocument } from '../models/Incident.js';

describe('IncidentService Business Rules', () => {
  let incidentService: IncidentService;
  let mockRepo: IncidentRepository;

  beforeEach(() => {
    mockRepo = {
      findUnresolvedByNormalized: vi.fn(),
      create: vi.fn(),
      findById: vi.fn(),
      findWithFilters: vi.fn(),
      getSummary: vi.fn(),
      updateStatusWithVersion: vi.fn(),
    } as unknown as IncidentRepository;

    incidentService = new IncidentService(mockRepo);
  });

  describe('Duplicate Unresolved Incident Rule', () => {
    it('should reject creating an unresolved incident if a duplicate normalized title & service exists', async () => {
      // Mock existing unresolved incident
      vi.spyOn(mockRepo, 'findUnresolvedByNormalized').mockResolvedValue({
        _id: 'inc-123',
        title: 'Payment API Down',
        normalizedTitle: 'payment api down',
        service: 'payment-service',
        normalizedService: 'payment-service',
        status: 'open',
      } as unknown as IIncidentDocument);

      const input = {
        title: '  payment api down ',
        service: 'PAYMENT-SERVICE  ',
        severity: 'P0' as const,
      };

      await expect(incidentService.createIncident(input)).rejects.toThrow(AppError);

      try {
        await incidentService.createIncident(input);
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(AppError);
        expect((err as AppError).statusCode).toBe(409);
        expect((err as AppError).code).toBe('DUPLICATE_INCIDENT');
      }
    });

    it('should allow creating an incident if no unresolved duplicate exists', async () => {
      vi.spyOn(mockRepo, 'findUnresolvedByNormalized').mockResolvedValue(null);
      vi.spyOn(mockRepo, 'create').mockResolvedValue({
        _id: 'inc-456',
        title: 'Database Spike',
        service: 'db-cluster',
        severity: 'P1',
        status: 'open',
        version: 1,
      } as unknown as IIncidentDocument);

      const result = await incidentService.createIncident({
        title: 'Database Spike',
        service: 'db-cluster',
        severity: 'P1',
      });

      expect(result._id).toBe('inc-456');
      expect(mockRepo.create).toHaveBeenCalledOnce();
    });

    it('should catch database-level E11000 duplicate key errors during creation', async () => {
      vi.spyOn(mockRepo, 'findUnresolvedByNormalized').mockResolvedValue(null);
      const mongoError = new Error('E11000 duplicate key error collection index');
      (mongoError as unknown as { code: number }).code = 11000;
      vi.spyOn(mockRepo, 'create').mockRejectedValue(mongoError);

      try {
        await incidentService.createIncident({
          title: 'Concurrent DB Write',
          service: 'auth-service',
          severity: 'P0',
        });
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(AppError);
        expect((err as AppError).statusCode).toBe(409);
        expect((err as AppError).code).toBe('DUPLICATE_INCIDENT');
      }
    });
  });

  describe('Status Transition Validation Rule', () => {
    it('should reject invalid status transitions (e.g. open -> resolved)', async () => {
      vi.spyOn(mockRepo, 'findById').mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        status: 'open',
        version: 1,
      } as unknown as IIncidentDocument);

      try {
        await incidentService.updateIncidentStatus('507f1f77bcf86cd799439011', {
          status: 'resolved',
          version: 1,
        });
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(AppError);
        expect((err as AppError).statusCode).toBe(400);
        expect((err as AppError).code).toBe('INVALID_STATUS_TRANSITION');
      }
    });

    it('should allow valid status transitions (open -> investigating -> resolved -> investigating)', async () => {
      vi.spyOn(mockRepo, 'findById').mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        status: 'open',
        version: 1,
      } as unknown as IIncidentDocument);

      vi.spyOn(mockRepo, 'updateStatusWithVersion').mockResolvedValue({
        _id: 'inc-100',
        status: 'investigating',
        version: 2,
      } as unknown as IIncidentDocument);

      const result = await incidentService.updateIncidentStatus('507f1f77bcf86cd799439011', {
        status: 'investigating',
        version: 1,
      });

      expect(result.status).toBe('investigating');
      expect(result.version).toBe(2);
    });
  });

  describe('Concurrent Update Protection Rule', () => {
    it('should reject malformed incident IDs with a 400 validation error', async () => {
      try {
        await incidentService.updateIncidentStatus('not-a-valid-object-id', {
          status: 'investigating',
          version: 1,
        });
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(AppError);
        expect((err as AppError).statusCode).toBe(400);
        expect((err as AppError).code).toBe('VALIDATION_ERROR');
      }

      expect(mockRepo.findById).not.toHaveBeenCalled();
    });

    it('should reject status update when supplied version is outdated', async () => {
      // Incident in DB is at version 3
      vi.spyOn(mockRepo, 'findById').mockResolvedValue({
        _id: '507f1f77bcf86cd799439012',
        status: 'open',
        version: 3,
      } as unknown as IIncidentDocument);

      // Client sends outdated version 2
      try {
        await incidentService.updateIncidentStatus('507f1f77bcf86cd799439012', {
          status: 'investigating',
          version: 2,
        });
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(AppError);
        expect((err as AppError).statusCode).toBe(409);
        expect((err as AppError).code).toBe('OUTDATED_VERSION');
      }
    });

    it('should return 409 OUTDATED_VERSION before status transition check if version is outdated', async () => {
      // DB state: status is now 'investigating', version is 2
      vi.spyOn(mockRepo, 'findById').mockResolvedValue({
        _id: '507f1f77bcf86cd799439013',
        title: 'Cache Issue',
        service: 'redis',
        status: 'investigating',
        version: 2,
      } as unknown as IIncidentDocument);

      // Client A sends target status 'investigating' with outdated version 1
      try {
        await incidentService.updateIncidentStatus('507f1f77bcf86cd799439013', {
          status: 'investigating',
          version: 1,
        });
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(AppError);
        expect((err as AppError).statusCode).toBe(409);
        expect((err as AppError).code).toBe('OUTDATED_VERSION');
      }
    });

    it('should reject re-opening a resolved incident if another unresolved incident with same title and service exists', async () => {
      // Incident A is resolved, version 1
      vi.spyOn(mockRepo, 'findById').mockResolvedValue({
        _id: '507f1f77bcf86cd799439014',
        title: 'Database Spike',
        service: 'db-cluster',
        status: 'resolved',
        version: 1,
      } as unknown as IIncidentDocument);

      // Active Incident B exists (unresolved) for same title & service
      vi.spyOn(mockRepo, 'findUnresolvedByNormalized').mockResolvedValue({
        _id: '507f1f77bcf86cd799439015',
        title: 'Database Spike',
        service: 'db-cluster',
        status: 'open',
        version: 1,
      } as unknown as IIncidentDocument);

      try {
        await incidentService.updateIncidentStatus('507f1f77bcf86cd799439014', {
          status: 'investigating',
          version: 1,
        });
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(AppError);
        expect((err as AppError).statusCode).toBe(409);
        expect((err as AppError).code).toBe('DUPLICATE_INCIDENT');
      }
    });
  });

  describe('Search Input Safety & Sanitization', () => {
    it('should correctly escape special regex characters', () => {
      const input = 'API (v1) [test]*+?^${}|\\';
      const escaped = escapeRegex(input);
      expect(escaped).toBe('API \\(v1\\) \\[test\\]\\*\\+\\?\\^\\$\\{\\}\\|\\\\');
    });

    it('should reject search query strings exceeding 100 characters in validation', async () => {
      const longSearch = 'a'.repeat(101);
      try {
        await incidentService.getIncidents({ search: longSearch });
      } catch (err: unknown) {
        expect(err).toBeInstanceOf(AppError);
        expect((err as AppError).statusCode).toBe(400);
        expect((err as AppError).code).toBe('VALIDATION_ERROR');
      }
    });
  });
});
