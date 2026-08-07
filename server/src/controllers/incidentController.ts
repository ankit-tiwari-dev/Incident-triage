import type { Request, Response, NextFunction } from 'express';
import { incidentService } from '../services/incidentService.js';
import type { CreateIncidentInput, IncidentQuery, UpdateStatusInput } from '../types/incident.js';

export class IncidentController {
  async createIncident(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input: CreateIncidentInput = req.body;
      const incident = await incidentService.createIncident(input);
      res.status(201).json(incident);
    } catch (error) {
      next(error);
    }
  }

  async getIncidents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query: IncidentQuery = {
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        status: typeof req.query.status === 'string' ? (req.query.status as IncidentQuery['status']) : undefined,
        severity: typeof req.query.severity === 'string' ? (req.query.severity as IncidentQuery['severity']) : undefined,
      };
      const incidents = await incidentService.getIncidents(query);
      res.status(200).json(incidents);
    } catch (error) {
      next(error);
    }
  }

  async getSummary(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const summary = await incidentService.getSummary();
      res.status(200).json(summary);
    } catch (error) {
      next(error);
    }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = (Array.isArray(req.params.id) ? req.params.id[0] : req.params.id) || '';
      if (!id) {
        res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Incident ID is required' });
        return;
      }
      const input: UpdateStatusInput = req.body;
      const updatedIncident = await incidentService.updateIncidentStatus(id, input);
      res.status(200).json(updatedIncident);
    } catch (error) {
      next(error);
    }
  }
}

export const incidentController = new IncidentController();
