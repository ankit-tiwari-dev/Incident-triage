export type Severity = 'P0' | 'P1' | 'P2' | 'P3';

export type Status = 'open' | 'investigating' | 'resolved';

export interface Incident {
  id: string;
  title: string;
  normalizedTitle: string;
  service: string;
  normalizedService: string;
  severity: Severity;
  status: Status;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateIncidentInput {
  title: string;
  service: string;
  severity: Severity;
}

export interface UpdateStatusInput {
  status: Status;
  version: number;
}

export interface IncidentQuery {
  search?: string;
  status?: Status;
  severity?: Severity;
}

export interface IncidentSummary {
  total: number;
  open: number;
  investigating: number;
  resolved: number;
  combinedP0P1: number;
}

export interface ApiErrorResponse {
  code: string;
  message: string;
  details?: unknown;
}

export interface ToastNotification {
  id: string;
  message: string;
  code?: string;
  type: 'error' | 'success' | 'warning';
}
