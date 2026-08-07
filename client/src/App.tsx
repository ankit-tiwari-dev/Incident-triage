import React from 'react';
import { useIncidents } from './hooks/useIncidents';
import { Navbar } from './components/Navbar';
import { SummaryCards } from './components/SummaryCards';
import { IncidentFilterBar } from './components/IncidentFilterBar';
import { IncidentTable } from './components/IncidentTable';
import { CreateIncidentModal } from './components/CreateIncidentModal';
import { NotificationBanner } from './components/NotificationBanner';

export const App: React.FC = () => {
  const {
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
  } = useIncidents();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased selection:bg-indigo-500 selection:text-white">
      {/* Header Navigation */}
      <Navbar onOpenCreateModal={openCreateModal} />

      {/* Main Content Dashboard */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Toast Notification Banner */}
        <NotificationBanner toast={toast} onClose={clearToast} />

        {/* Incident Metrics Summary */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              System Overview
            </h2>
          </div>
          <SummaryCards summary={summary} />
        </section>

        {/* Filter and Search Bar */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              Incidents Triage Queue ({incidents.length})
            </h2>
          </div>
          <IncidentFilterBar
            search={search}
            setSearch={setSearch}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            severityFilter={severityFilter}
            setSeverityFilter={setSeverityFilter}
          />
        </section>

        {/* Incidents Table */}
        <section>
          <IncidentTable
            incidents={incidents}
            loading={loading}
            onStatusUpdate={handleStatusUpdate}
          />
        </section>
      </main>

      {/* Create Incident Modal */}
      <CreateIncidentModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreate}
      />
    </div>
  );
};

export default App;
