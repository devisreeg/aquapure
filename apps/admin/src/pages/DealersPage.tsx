import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  Eye,
  Search,
  Users,
  X,
} from 'lucide-react';
import type { DealerStatus, UserProfile } from '@aquapure/shared';
import {
  subscribeToDealers,
  updateDealerStatus,
} from '../services/adminDealerService';
import { StatusBadge } from '../components/StatusBadge';
import { formatDateTime, getDealerStatusMeta } from '../utils/formatters';

type DealerFilter = 'all' | DealerStatus;

export function DealersPage() {
  const [dealers, setDealers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<DealerFilter>('all');
  const [selectedDealerId, setSelectedDealerId] = useState<string | null>(null);
  const [updatingDealerId, setUpdatingDealerId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToDealers(
      (data) => {
        setDealers(data);
        setLoading(false);
      },
      (error) => {
        setErrorMessage(error.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const selectedDealer = useMemo(
    () => dealers.find((dealer) => dealer.uid === selectedDealerId) ?? null,
    [dealers, selectedDealerId]
  );

  const filteredDealers = useMemo(() => {
    const queryText = searchTerm.trim().toLowerCase();
    return dealers.filter((dealer) => {
      const normalizedStatus = dealer.dealerStatus ?? 'pending';
      if (statusFilter !== 'all' && normalizedStatus !== statusFilter) {
        return false;
      }
      if (!queryText) {
        return true;
      }
      return (
        dealer.displayName.toLowerCase().includes(queryText) ||
        dealer.email.toLowerCase().includes(queryText) ||
        dealer.phone.toLowerCase().includes(queryText) ||
        (dealer.companyName ?? '').toLowerCase().includes(queryText) ||
        (dealer.gstNumber ?? '').toLowerCase().includes(queryText)
      );
    });
  }, [dealers, searchTerm, statusFilter]);

  async function handleDealerDecision(
    uid: string,
    decision: Extract<DealerStatus, 'approved' | 'rejected'>
  ) {
    setActionError(null);
    setUpdatingDealerId(uid);
    try {
      await updateDealerStatus(uid, decision);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Unable to update dealer application status.'
      );
    } finally {
      setUpdatingDealerId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Dealer Management</h2>
          <p className="text-sm text-slate-500">
            Review wholesale dealer applications and manage approval status.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search company, name, GST..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          />
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => {
          const count =
            status === 'all'
              ? dealers.length
              : dealers.filter(
                  (d) => (d.dealerStatus ?? 'pending') === status
                ).length;
          const label =
            status === 'all'
              ? 'All Dealers'
              : getDealerStatusMeta(status).label;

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
              {label} ({count})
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

      {/* Dealers Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-12 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : filteredDealers.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">
              No dealer applications found
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              {dealers.length === 0
                ? 'Registered dealer accounts will appear here for admin verification.'
                : 'Try adjusting your search or filter criteria.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3.5">Company / Dealer</th>
                  <th className="px-5 py-3.5">Contact</th>
                  <th className="px-5 py-3.5">GSTIN</th>
                  <th className="px-5 py-3.5">Applied</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDealers.map((dealer) => {
                  const statusMeta = getDealerStatusMeta(dealer.dealerStatus);
                  const isUpdating = updatingDealerId === dealer.uid;
                  const normalizedStatus = dealer.dealerStatus ?? 'pending';

                  return (
                    <tr key={dealer.uid} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {dealer.companyName || dealer.displayName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {dealer.displayName}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-xs font-medium text-slate-800">
                          {dealer.email}
                        </p>
                        <p className="text-xs text-slate-500">
                          {dealer.phone || 'No phone'}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-slate-700">
                        {dealer.gstNumber || '—'}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                        {formatDateTime(dealer.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge
                          label={statusMeta.label}
                          tone={statusMeta.tone}
                        />
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {normalizedStatus !== 'approved' && (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() =>
                                void handleDealerDecision(dealer.uid, 'approved')
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </button>
                          )}
                          {normalizedStatus !== 'rejected' && (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() =>
                                void handleDealerDecision(dealer.uid, 'rejected')
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedDealerId(dealer.uid)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-cyan-300 hover:text-cyan-700"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dealer Details Modal */}
      {selectedDealer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dealer-details-title"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
                    Dealer Application
                  </p>
                  <h3
                    id="dealer-details-title"
                    className="text-base font-bold text-slate-900"
                  >
                    {selectedDealer.companyName || selectedDealer.displayName}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDealerId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close dealer details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-xs font-semibold uppercase text-slate-500">
                  Current Status
                </span>
                <StatusBadge
                  label={getDealerStatusMeta(selectedDealer.dealerStatus).label}
                  tone={getDealerStatusMeta(selectedDealer.dealerStatus).tone}
                />
              </div>

              <dl className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-slate-500">Contact Name</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {selectedDealer.displayName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Phone</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">
                    {selectedDealer.phone || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Email</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">
                    {selectedDealer.email}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">GST Number</dt>
                  <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-800">
                    {selectedDealer.gstNumber || 'Not provided'}
                  </dd>
                </div>
              </dl>

              <div>
                <p className="text-xs font-medium text-slate-500">Business Address</p>
                <p className="mt-1 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700">
                  {selectedDealer.address
                    ? `${selectedDealer.address.line1}, ${selectedDealer.address.city}, ${selectedDealer.address.state} - ${selectedDealer.address.pincode}`
                    : 'No address provided.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-4">
                {selectedDealer.dealerStatus !== 'rejected' && (
                  <button
                    type="button"
                    disabled={updatingDealerId === selectedDealer.uid}
                    onClick={() =>
                      void handleDealerDecision(selectedDealer.uid, 'rejected')
                    }
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                  >
                    Reject Application
                  </button>
                )}
                {selectedDealer.dealerStatus !== 'approved' && (
                  <button
                    type="button"
                    disabled={updatingDealerId === selectedDealer.uid}
                    onClick={() =>
                      void handleDealerDecision(selectedDealer.uid, 'approved')
                    }
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    Approve Dealer
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedDealerId(null)}
                  className="rounded-xl bg-[#082B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3B5E]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
