import { useState, useEffect, useCallback } from 'react';
import type { Incident, IncidentSummary, CreateIncidentInput, Status, Severity, ToastNotification } from '../types/incident';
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
  const [toast, setToast] = useState<ToastNotification | null>(null);

  // Filters
  const [search, setSearchState] = useState<string>('');
  const [statusFilter, setStatusFilterState] = useState<Status | ''>('');
  const [severityFilter, setSeverityFilterState] = useState<Severity | ''>('');

  // UI modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);

  // Auto-dismiss toast after 5 seconds (4-6s specification)
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, 5000);

    return () => clearTimeout(timer);
  }, [toast]);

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
        setToast({ id: Date.now().toString(), message: err.message, code: err.code, type: 'error' });
      } else {
        setToast({ id: Date.now().toString(), message: 'Failed to connect to backend service.', type: 'error' });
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

  // Action 1: User changes search -> clear previous toast
  const setSearch = (value: string) => {
    setToast(null);
    setSearchState(value);
  };

  // Action 2: User changes status filter -> clear previous toast
  const setStatusFilter = (value: Status | '') => {
    setToast(null);
    setStatusFilterState(value);
  };

  // Action 3: User changes severity filter -> clear previous toast
  const setSeverityFilter = (value: Severity | '') => {
    setToast(null);
    setSeverityFilterState(value);
  };

  // Action 4: User opens create modal -> clear previous toast
  const openCreateModal = () => {
    setToast(null);
    setIsCreateModalOpen(true);
  };

  // Action 5: Create Incident
  const handleCreate = async (input: CreateIncidentInput): Promise<boolean> => {
    setToast(null); // Clear previous toast on new action start
    try {
      await api.createIncident(input);
      setIsCreateModalOpen(false);
      await fetchIncidentsAndSummary();
      setToast({
        id: Date.now().toString(),
        message: `Incident '${input.title}' created successfully!`,
        type: 'success',
      });
      return true;
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setToast({ id: Date.now().toString(), message: err.message, code: err.code, type: 'error' });
      } else {
        setToast({ id: Date.now().toString(), message: 'Failed to create incident.', type: 'error' });
      }
      return false;
    }
  };

  // Action 6: Update Incident Status
  const handleStatusUpdate = async (id: string, newStatus: Status, currentVersion: number) => {
    setToast(null); // Clear previous toast on new action start
    try {
      await api.updateIncidentStatus(id, newStatus, currentVersion);
      await fetchIncidentsAndSummary();
      setToast({
        id: Date.now().toString(),
        message: `Incident status updated to '${newStatus}'.`,
        type: 'success',
      });
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setToast({ id: Date.now().toString(), message: err.message, code: err.code, type: 'error' });
      } else {
        setToast({ id: Date.now().toString(), message: 'Failed to update incident status.', type: 'error' });
      }
    }
  };

  const clearToast = () => setToast(null);

  return {
    incidents,
    summary,
    loading,
    toast,
    clearToast,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    severityFilter,
    setSeverityFilter,
    isCreateModalOpen,
    setIsCreateModalOpen,
    openCreateModal,
    handleCreate,
    handleStatusUpdate,
    refetch: fetchIncidentsAndSummary,
  };
}
