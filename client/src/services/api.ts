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

async function safeFetch(url: string, options?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, options);
  } catch (_err) {
    throw new ApiError(
      'SERVER_OFFLINE',
      'Unable to connect to backend server. Please ensure the server is running on port 5000.',
      0
    );
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let errorData: ApiErrorResponse;
    try {
      errorData = await response.json();
    } catch {
      if (response.status === 502 || response.status === 503 || response.status === 504) {
        errorData = {
          code: 'SERVER_OFFLINE',
          message: 'Backend server is currently offline or starting up. Please ensure server is running on port 5000.',
        };
      } else {
        errorData = {
          code: 'SERVER_ERROR',
          message: `Server returned error (${response.status} ${response.statusText || ''}). Please try again.`,
        };
      }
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
    const res = await safeFetch(url);
    return handleResponse<Incident[]>(res);
  },

  async getSummary(): Promise<IncidentSummary> {
    const res = await safeFetch('/api/incidents/summary');
    return handleResponse<IncidentSummary>(res);
  },

  async createIncident(input: CreateIncidentInput): Promise<Incident> {
    const res = await safeFetch('/api/incidents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return handleResponse<Incident>(res);
  },

  async updateIncidentStatus(id: string, status: Status, version: number): Promise<Incident> {
    const res = await safeFetch(`/api/incidents/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, version }),
    });
    return handleResponse<Incident>(res);
  },
};
