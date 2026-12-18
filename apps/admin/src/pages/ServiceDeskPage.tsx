import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Eye,
  Search,
  Wrench,
  X,
} from 'lucide-react';
import {
  SERVICE_REQUEST_STATUSES,
  type ServiceRequest,
  type ServiceRequestStatus,
} from '@aquapure/shared';
import {
  subscribeToServiceRequests,
  updateServiceRequestStatus,
} from '../services/adminServiceDeskService';
import { StatusBadge } from '../components/StatusBadge';
import {
  formatDateTime,
  formatIssueType,
  getServiceStatusMeta,
} from '../utils/formatters';

type ServiceFilter = 'all' | ServiceRequestStatus;

export function ServiceDeskPage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ServiceFilter>('all');
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [draftNotes, setDraftNotes] = useState('');
  const [draftStatus, setDraftStatus] = useState<ServiceRequestStatus>('pending');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToServiceRequests(
      (data) => {
        setRequests(data);
        setLoading(false);
      },
      (error) => {
        setErrorMessage(error.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const selectedRequest = useMemo(
    () => requests.find((req) => req.id === selectedRequestId) ?? null,
    [requests, selectedRequestId]
  );

  useEffect(() => {
    if (selectedRequest) {
      setDraftStatus(selectedRequest.status);
      setDraftNotes(selectedRequest.adminNotes ?? '');
    }
  }, [selectedRequest]);

  const filteredRequests = useMemo(() => {
    const queryText = searchTerm.trim().toLowerCase();
    return requests.filter((req) => {
      if (statusFilter !== 'all' && req.status !== statusFilter) {
        return false;
      }
      if (!queryText) {
        return true;
      }
      return (
        req.customerName.toLowerCase().includes(queryText) ||
        req.customerEmail.toLowerCase().includes(queryText) ||
        req.customerPhone.toLowerCase().includes(queryText) ||
        req.productName.toLowerCase().includes(queryText) ||
        req.description.toLowerCase().includes(queryText)
      );
    });
  }, [requests, searchTerm, statusFilter]);

  async function handleQuickStatusChange(
    requestId: string,
    status: ServiceRequestStatus
  ) {
    setActionError(null);
    setUpdatingId(requestId);
    try {
      await updateServiceRequestStatus(requestId, status);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Unable to update service request status.'
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleSaveDetails() {
    if (!selectedRequest) {
      return;
    }
    setActionError(null);
    setUpdatingId(selectedRequest.id);
    try {
      await updateServiceRequestStatus(selectedRequest.id, draftStatus, draftNotes);
      setSelectedRequestId(null);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Unable to save service request update.'
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Service Desk</h2>
          <p className="text-sm text-slate-500">
            Track customer installation, filter replacement, and repair requests.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search customer, product, issue..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          />
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            statusFilter === 'all'
              ? 'bg-[#082B45] text-white'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          All ({requests.length})
        </button>
        {SERVICE_REQUEST_STATUSES.map((status) => {
          const meta = getServiceStatusMeta(status);
          const count = requests.filter((req) => req.status === status).length;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === status
                  ? 'bg-[#082B45] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {meta.label} ({count})
            </button>
          );
        })}
      </div>

      {(errorMessage || actionError) && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMessage || actionError}</span>
        </div>
      )}

      {/* Service Requests Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-12 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Wrench className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">
              No service requests found
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              {requests.length === 0
                ? 'Customer installation, maintenance, and warranty requests will appear here.'
                : 'Try clearing your search or selecting another status filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Product & Issue</th>
                  <th className="px-5 py-3.5">Submitted</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRequests.map((req) => {
                  const statusMeta = getServiceStatusMeta(req.status);
                  const isUpdating = updatingId === req.id;

                  return (
                    <tr key={req.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {req.customerName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {req.customerPhone || req.customerEmail || '—'}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-900">
                          {req.productName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatIssueType(req.issueType)}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                        {formatDateTime(req.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1.5">
                          <div>
                            <StatusBadge
                              label={statusMeta.label}
                              tone={statusMeta.tone}
                            />
                          </div>
                          <select
                            aria-label={`Update status for ${req.customerName}`}
                            value={req.status}
                            disabled={isUpdating}
                            onChange={(e) =>
                              void handleQuickStatusChange(
                                req.id,
                                e.target.value as ServiceRequestStatus
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-cyan-500 focus:outline-none disabled:opacity-60"
                          >
                            {SERVICE_REQUEST_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {getServiceStatusMeta(status).label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedRequestId(req.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-cyan-300 hover:text-cyan-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Service Request Details Modal */}
      {selectedRequest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-details-title"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
                  Service Ticket
                </p>
                <h3
                  id="service-details-title"
                  className="text-base font-bold text-slate-900"
                >
                  {selectedRequest.productName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRequestId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close service ticket details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-sm">
              <dl className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-slate-500">Customer</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {selectedRequest.customerName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Phone</dt>
                  <dd className="mt-0.5 text-slate-800">
                    {selectedRequest.customerPhone || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Email</dt>
                  <dd className="mt-0.5 text-slate-800">
                    {selectedRequest.customerEmail || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Issue Type</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">
                    {formatIssueType(selectedRequest.issueType)}
                  </dd>
                </div>
              </dl>

              <div>
                <p className="text-xs font-medium text-slate-500">
                  Customer Description
                </p>
                <p className="mt-1 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700">
                  {selectedRequest.description || 'No description provided.'}
                </p>
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-4">
                <div>
                  <label
                    htmlFor="service-status-select"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Ticket Status
                  </label>
                  <select
                    id="service-status-select"
                    value={draftStatus}
                    onChange={(e) =>
                      setDraftStatus(e.target.value as ServiceRequestStatus)
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-cyan-500 focus:outline-none"
                  >
                    {SERVICE_REQUEST_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {getServiceStatusMeta(status).label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="service-admin-notes"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Admin / Technician Notes
                  </label>
                  <textarea
                    id="service-admin-notes"
                    rows={3}
                    value={draftNotes}
                    onChange={(e) => setDraftNotes(e.target.value)}
                    placeholder="Add technician assignment, visit schedule, or resolution notes..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedRequestId(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={updatingId === selectedRequest.id}
                  onClick={() => void handleSaveDetails()}
                  className="rounded-xl bg-[#082B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3B5E] disabled:opacity-60"
                >
                  {updatingId === selectedRequest.id ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
