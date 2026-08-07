import { useState, useEffect, useCallback } from 'react';
import type { Incident, IncidentSummary, CreateIncidentInput, Status, Severity } from '../types/incident';
import { api, ApiError } from '../services/api';

export function useIncidents() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [summary, setSummary] = useState<IncidentSummary>({
    total: 0,
    open: 0,
    investigating: 0,
    resolved: 0,
    combinedP0P1: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<Status | ''>('');
  const [severityFilter, setSeverityFilter] = useState<Severity | ''>('');

  // UI modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);

  const fetchIncidentsAndSummary = useCallback(async () => {
    setLoading(true);
    try {
      const [incidentsData, summaryData] = await Promise.all([
        api.getIncidents({
          search: search || undefined,
          status: statusFilter || undefined,
          severity: severityFilter || undefined,
        }),
        api.getSummary(),
      ]);
      setIncidents(incidentsData);
      setSummary(summaryData);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError({ message: err.message, code: err.code });
      } else {
        setError({ message: 'Failed to connect to backend service.' });
      }
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, severityFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchIncidentsAndSummary();
    }, 300); // 300ms debounce for search input

    return () => clearTimeout(timer);
  }, [fetchIncidentsAndSummary]);

  const handleCreate = async (input: CreateIncidentInput): Promise<boolean> => {
    try {
      await api.createIncident(input);
      setIsCreateModalOpen(false);
      await fetchIncidentsAndSummary();
      return true;
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError({ message: err.message, code: err.code });
      } else {
        setError({ message: 'Failed to create incident.' });
      }
      return false;
    }
  };

  const handleStatusUpdate = async (id: string, newStatus: Status, currentVersion: number) => {
    try {
      await api.updateIncidentStatus(id, newStatus, currentVersion);
      await fetchIncidentsAndSummary();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError({ message: err.message, code: err.code });
      } else {
        setError({ message: 'Failed to update incident status.' });
      }
    }
  };

  const clearError = () => setError(null);

  return {
    incidents,
    summary,
    loading,
    error,
    clearError,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    severityFilter,
    setSeverityFilter,
    isCreateModalOpen,
    setIsCreateModalOpen,
    handleCreate,
    handleStatusUpdate,
    refetch: fetchIncidentsAndSummary,
  };
}
