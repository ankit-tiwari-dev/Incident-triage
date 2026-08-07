import React from 'react';
import type { Incident, Status } from '../types/incident';

interface IncidentTableProps {
  incidents: Incident[];
  loading: boolean;
  onStatusUpdate: (id: string, newStatus: Status, currentVersion: number) => Promise<void>;
}

export const IncidentTable: React.FC<IncidentTableProps> = ({
  incidents,
  loading,
  onStatusUpdate,
}) => {
  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'P0':
        return 'bg-rose-950 text-rose-300 border-rose-800 animate-pulse';
      case 'P1':
        return 'bg-orange-950 text-orange-300 border-orange-800';
      case 'P2':
        return 'bg-amber-950 text-amber-300 border-amber-800';
      case 'P3':
      default:
        return 'bg-blue-950 text-blue-300 border-blue-800';
    }
  };

  const getStatusBadge = (status: Status) => {
    switch (status) {
      case 'open':
        return 'bg-blue-950 text-blue-300 border-blue-800';
      case 'investigating':
        return 'bg-amber-950 text-amber-300 border-amber-800';
      case 'resolved':
        return 'bg-emerald-950 text-emerald-300 border-emerald-800';
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date);
    } catch {
      return dateStr;
    }
  };

  if (loading && incidents.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center shadow-sm">
        <div className="animate-pulse flex flex-col items-center space-y-4">
          <div className="h-6 bg-slate-800 rounded w-1/4"></div>
          <div className="h-4 bg-slate-800 rounded w-1/2"></div>
          <div className="h-32 bg-slate-800/50 rounded w-full"></div>
        </div>
      </div>
    );
  }

  if (incidents.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center shadow-sm flex flex-col items-center justify-center">
        <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center text-slate-500 mb-4">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h3 className="text-base font-bold text-slate-200">No Incidents Found</h3>
        <p className="text-xs text-slate-400 mt-1 max-w-sm">
          No incidents match your search query or filter parameters. Try adjusting your filters or report a new incident.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-950/80 text-xs font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-800">
            <tr>
              <th className="px-6 py-4">Incident & Service</th>
              <th className="px-6 py-4">Severity</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Version</th>
              <th className="px-6 py-4">Created At</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {incidents.map((incident) => (
              <tr key={incident.id} className="hover:bg-slate-800/30 transition-colors">
                {/* Title & Service */}
                <td className="px-6 py-4">
                  <div className="font-semibold text-slate-100">{incident.title}</div>
                  <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 font-mono">
                    <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                    {incident.service}
                  </div>
                </td>

                {/* Severity */}
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-extrabold border ${getSeverityBadge(
                      incident.severity
                    )}`}
                  >
                    {incident.severity}
                  </span>
                </td>

                {/* Status */}
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold border uppercase tracking-wider ${getStatusBadge(
                      incident.status
                    )}`}
                  >
                    {incident.status}
                  </span>
                </td>

                {/* Version */}
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-xs font-mono border border-slate-700">
                    v{incident.version}
                  </span>
                </td>

                {/* Created At */}
                <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-400">
                  {formatDate(incident.createdAt)}
                </td>

                {/* Actions */}
                <td className="px-6 py-4 whitespace-nowrap text-right">
                  {incident.status === 'open' && (
                    <button
                      onClick={() => onStatusUpdate(incident.id, 'investigating', incident.version)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      Investigate
                    </button>
                  )}

                  {incident.status === 'investigating' && (
                    <button
                      onClick={() => onStatusUpdate(incident.id, 'resolved', incident.version)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                      Resolve
                    </button>
                  )}

                  {incident.status === 'resolved' && (
                    <button
                      onClick={() => onStatusUpdate(incident.id, 'investigating', incident.version)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 shadow-sm transition-all cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Re-open
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
