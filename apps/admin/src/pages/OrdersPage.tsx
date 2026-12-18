import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Eye,
  PackageCheck,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { Order, OrderStatus } from '@aquapure/shared';
import {
  ADMIN_ORDER_STATUS_OPTIONS,
  subscribeToAllOrders,
  updateOrderStatus,
} from '../services/adminOrderService';
import { StatusBadge } from '../components/StatusBadge';
import {
  formatCurrency,
  formatDateTime,
  formatPaymentMethod,
  getOrderStatusMeta,
  getPaymentStatusMeta,
} from '../utils/formatters';

type OrderFilter = 'all' | OrderStatus;

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderFilter>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAllOrders(
      (data) => {
        setOrders(data);
        setLoading(false);
      },
      (error) => {
        setErrorMessage(error.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const selectedOrder = useMemo(
    () => orders.find((order) => order.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const filteredOrders = useMemo(() => {
    const queryText = searchTerm.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) {
        return false;
      }
      if (!queryText) {
        return true;
      }
      return (
        order.orderNumber.toLowerCase().includes(queryText) ||
        order.customerSnapshot.name.toLowerCase().includes(queryText) ||
        order.customerSnapshot.phone.toLowerCase().includes(queryText) ||
        (order.customerSnapshot.companyName ?? '').toLowerCase().includes(queryText)
      );
    });
  }, [orders, searchTerm, statusFilter]);

  async function handleStatusChange(orderId: string, nextStatus: OrderStatus) {
    setActionError(null);
    setUpdatingOrderId(orderId);
    try {
      await updateOrderStatus(orderId, nextStatus);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update order status.'
      );
    } finally {
      setUpdatingOrderId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Order Management</h2>
          <p className="text-sm text-slate-500">
            Real-time order queue synchronized with customer mobile tracking.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search order #, customer, phone..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          />
        </div>
      </div>

      {/* Status Filter Pills */}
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
          All ({orders.length})
        </button>
        {ADMIN_ORDER_STATUS_OPTIONS.map((status) => {
          const meta = getOrderStatusMeta(status);
          const count = orders.filter((order) => order.status === status).length;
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

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-12 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">
              No matching orders
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              {orders.length === 0
                ? 'Orders placed from the AquaPure mobile app will appear here in real time.'
                : 'Try clearing your search or selecting a different status filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3.5">Order #</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const statusMeta = getOrderStatusMeta(order.status);
                  const paymentMeta = getPaymentStatusMeta(order.paymentStatus);
                  const isUpdating = updatingOrderId === order.id;

                  return (
                    <tr key={order.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                        {order.orderNumber}
                        <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                          {order.userRole}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-900">
                          {order.customerSnapshot.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {order.customerSnapshot.phone || 'No phone'}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                        {formatDateTime(order.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-xs font-medium text-slate-700">
                          {formatPaymentMethod(order.paymentMethod)}
                        </p>
                        <div className="mt-1">
                          <StatusBadge
                            label={paymentMeta.label}
                            tone={paymentMeta.tone}
                          />
                        </div>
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
                            aria-label={`Update status for ${order.orderNumber}`}
                            value={order.status}
                            disabled={isUpdating}
                            onChange={(e) =>
                              void handleStatusChange(
                                order.id,
                                e.target.value as OrderStatus
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-cyan-500 focus:outline-none disabled:opacity-60"
                          >
                            {ADMIN_ORDER_STATUS_OPTIONS.map((option) => (
                              <option key={option} value={option}>
                                {getOrderStatusMeta(option).label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrderId(order.id)}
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

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-details-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
                  Order Details
                </p>
                <h3
                  id="order-details-title"
                  className="text-lg font-bold text-slate-900"
                >
                  {selectedOrder.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close order details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Customer & Delivery
                  </p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    {selectedOrder.customerSnapshot.name}
                  </p>
                  {selectedOrder.customerSnapshot.companyName && (
                    <p className="text-xs font-medium text-slate-600">
                      {selectedOrder.customerSnapshot.companyName}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-600">
                    Phone: {selectedOrder.customerSnapshot.phone || '—'}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {selectedOrder.customerSnapshot.address.line1},{' '}
                    {selectedOrder.customerSnapshot.address.city},{' '}
                    {selectedOrder.customerSnapshot.address.state} -{' '}
                    {selectedOrder.customerSnapshot.address.pincode}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Order & Payment
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StatusBadge
                      label={getOrderStatusMeta(selectedOrder.status).label}
                      tone={getOrderStatusMeta(selectedOrder.status).tone}
                    />
                    <StatusBadge
                      label={
                        getPaymentStatusMeta(selectedOrder.paymentStatus).label
                      }
                      tone={
                        getPaymentStatusMeta(selectedOrder.paymentStatus).tone
                      }
                    />
                  </div>
                  <p className="mt-2.5 text-xs text-slate-600">
                    Method: {formatPaymentMethod(selectedOrder.paymentMethod)}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Placed: {formatDateTime(selectedOrder.createdAt)}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Updated: {formatDateTime(selectedOrder.updatedAt)}
                  </p>
                </div>
              </div>

              {selectedOrder.notes && (
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
                  <span className="font-semibold">Delivery Instructions: </span>
                  {selectedOrder.notes}
                </div>
              )}

              <div>
                <h4 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <PackageCheck className="h-4 w-4 text-cyan-700" />
                  Items ({selectedOrder.items.length})
                </h4>
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Product</th>
                        <th className="px-4 py-2.5 font-semibold">Unit Price</th>
                        <th className="px-4 py-2.5 font-semibold">Qty</th>
                        <th className="px-4 py-2.5 text-right font-semibold">
                          Subtotal
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedOrder.items.map((item) => (
                        <tr key={item.productId}>
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            {item.name}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {formatCurrency(item.unitPrice)}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {item.qty}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                            {formatCurrency(item.subtotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-slate-200 bg-slate-50/70">
                      <tr>
                        <td
                          colSpan={3}
                          className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-600"
                        >
                          Order Total
                        </td>
                        <td className="px-4 py-3 text-right text-sm font-bold text-slate-900">
                          {formatCurrency(selectedOrder.totalAmount)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  Update Status:
                  <select
                    value={selectedOrder.status}
                    disabled={updatingOrderId === selectedOrder.id}
                    onChange={(e) =>
                      void handleStatusChange(
                        selectedOrder.id,
                        e.target.value as OrderStatus
                      )
                    }
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-cyan-500 focus:outline-none"
                  >
                    {ADMIN_ORDER_STATUS_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {getOrderStatusMeta(option).label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => setSelectedOrderId(null)}
                  className="rounded-xl bg-[#082B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3B5E]"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
