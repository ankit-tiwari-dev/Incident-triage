import type {
  Incident,
  IncidentSummary,
  CreateIncidentInput,
  Status,
  IncidentQuery,
  ApiErrorResponse,
} from '../types/incident';

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let errorData: ApiErrorResponse;
    try {
      errorData = await response.json();
    } catch {
      errorData = {
        code: 'UNKNOWN_ERROR',
        message: response.statusText || 'An unexpected network error occurred.',
      };
    }
    throw new ApiError(errorData.code, errorData.message, response.status);
  }
  return response.json();
}

export const api = {
  async getIncidents(query: IncidentQuery = {}): Promise<Incident[]> {
    const params = new URLSearchParams();
    if (query.search) params.append('search', query.search);
    if (query.status) params.append('status', query.status);
    if (query.severity) params.append('severity', query.severity);

    const url = `/api/incidents${params.toString() ? `?${params.toString()}` : ''}`;
    const res = await fetch(url);
    return handleResponse<Incident[]>(res);
  },

  async getSummary(): Promise<IncidentSummary> {
    const res = await fetch('/api/incidents/summary');
    return handleResponse<IncidentSummary>(res);
  },

  async createIncident(input: CreateIncidentInput): Promise<Incident> {
    const res = await fetch('/api/incidents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return handleResponse<Incident>(res);
  },

  async updateIncidentStatus(id: string, status: Status, version: number): Promise<Incident> {
    const res = await fetch(`/api/incidents/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, version }),
    });
    return handleResponse<Incident>(res);
  },
};
