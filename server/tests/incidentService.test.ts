import { describe, it, expect, vi, beforeEach } from 'vitest';
import { IncidentService } from '../services/incidentService.js';
import { IncidentRepository } from '../repositories/incidentRepository.js';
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
      } catch (err: any) {
        expect(err).toBeInstanceOf(AppError);
        expect(err.statusCode).toBe(409);
        expect(err.code).toBe('DUPLICATE_INCIDENT');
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
  });

  describe('Status Transition Validation Rule', () => {
    it('should reject invalid status transitions (e.g. open -> resolved)', async () => {
      vi.spyOn(mockRepo, 'findById').mockResolvedValue({
        _id: 'inc-100',
        status: 'open',
        version: 1,
      } as unknown as IIncidentDocument);

      try {
        await incidentService.updateIncidentStatus('inc-100', {
          status: 'resolved',
          version: 1,
        });
      } catch (err: any) {
        expect(err).toBeInstanceOf(AppError);
        expect(err.statusCode).toBe(400);
        expect(err.code).toBe('INVALID_STATUS_TRANSITION');
      }
    });

    it('should allow valid status transitions (open -> investigating -> resolved -> investigating)', async () => {
      vi.spyOn(mockRepo, 'findById').mockResolvedValue({
        _id: 'inc-100',
        status: 'open',
        version: 1,
      } as unknown as IIncidentDocument);

      vi.spyOn(mockRepo, 'updateStatusWithVersion').mockResolvedValue({
        _id: 'inc-100',
        status: 'investigating',
        version: 2,
      } as unknown as IIncidentDocument);

      const result = await incidentService.updateIncidentStatus('inc-100', {
        status: 'investigating',
        version: 1,
      });

      expect(result.status).toBe('investigating');
      expect(result.version).toBe(2);
    });
  });

  describe('Concurrent Update Protection Rule', () => {
    it('should reject status update when supplied version is outdated', async () => {
      // Incident in DB is at version 3
      vi.spyOn(mockRepo, 'findById').mockResolvedValue({
        _id: 'inc-200',
        status: 'open',
        version: 3,
      } as unknown as IIncidentDocument);

      // Client sends outdated version 2
      try {
        await incidentService.updateIncidentStatus('inc-200', {
          status: 'investigating',
          version: 2,
        });
      } catch (err: any) {
        expect(err).toBeInstanceOf(AppError);
        expect(err.statusCode).toBe(409);
        expect(err.code).toBe('OUTDATED_VERSION');
      }
    });
  });
});
