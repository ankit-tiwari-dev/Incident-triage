import { z } from 'zod';

export const createIncidentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title cannot be empty'),
  service: z
    .string()
    .trim()
    .min(1, 'Service cannot be empty'),
  severity: z.enum(['P0', 'P1', 'P2', 'P3']),
});

export const updateStatusSchema = z.object({
  status: z.enum(['open', 'investigating', 'resolved']),
  version: z
    .number()
    .int('Version must be an integer')
    .min(1, 'Version must be at least 1'),
});

export const incidentIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Incident ID must be a valid MongoDB ObjectId');

export const queryIncidentSchema = z.object({
  search: z.string().max(100, 'Search query cannot exceed 100 characters').optional(),
  status: z.enum(['open', 'investigating', 'resolved']).optional(),
  severity: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
});
