import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cog,
  ShoppingBag,
  Users,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Order, ServiceRequest, UserProfile } from '@aquapure/shared';
import { useAuth } from '../context/AuthContext';
import { subscribeToAllOrders } from '../services/adminOrderService';
import { subscribeToDealers } from '../services/adminDealerService';
import { subscribeToServiceRequests } from '../services/adminServiceDeskService';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import {
  computeDashboardMetrics,
  formatCurrency,
  formatDateTime,
  getOrderStatusMeta,
} from '../utils/formatters';

export function DashboardPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [dealers, setDealers] = useState<UserProfile[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);

  const [ordersLoading, setOrdersLoading] = useState(true);
  const [dealersLoading, setDealersLoading] = useState(true);
  const [serviceLoading, setServiceLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const unsubOrders = subscribeToAllOrders(
      (data) => {
        setOrders(data);
        setOrdersLoading(false);
      },
      (error) => {
        setErrorMessage(error.message);
        setOrdersLoading(false);
      }
    );

    const unsubDealers = subscribeToDealers(
      (data) => {
        setDealers(data);
        setDealersLoading(false);
      },
      (error) => {
        setErrorMessage(error.message);
        setDealersLoading(false);
      }
    );

    const unsubService = subscribeToServiceRequests(
      (data) => {
        setServiceRequests(data);
        setServiceLoading(false);
      },
      (error) => {
        setErrorMessage(error.message);
        setServiceLoading(false);
      }
    );

    return () => {
      unsubOrders();
      unsubDealers();
      unsubService();
    };
  }, []);

  const metrics = useMemo(
    () => computeDashboardMetrics(orders, dealers, serviceRequests),
    [orders, dealers, serviceRequests]
  );

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);
  const pendingDealers = useMemo(
    () =>
      dealers
        .filter((dealer) => dealer.dealerStatus === 'pending' || dealer.dealerStatus === null)
        .slice(0, 4),
    [dealers]
  );

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#082B45] via-[#0B3B5E] to-[#0E5978] p-6 text-white shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-cyan-200">
          Operations Overview
        </p>
        <h2 className="mt-1.5 text-2xl font-bold tracking-tight">
          Welcome back, {user?.displayName || 'Administrator'}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-cyan-100/90">
          Live Firestore metrics across customer and dealer orders, dealer onboarding
          applications, and customer service desk tickets.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 6 Required KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Total Orders"
          value={metrics.totalOrders}
          helper="All customer & dealer orders"
          icon={ShoppingBag}
          accentClass="bg-cyan-50 text-cyan-700"
          to="/orders"
          loading={ordersLoading}
        />
        <StatCard
          label="Pending Orders"
          value={metrics.pendingOrders}
          helper="Awaiting confirmation"
          icon={Clock}
          accentClass="bg-amber-50 text-amber-700"
          to="/orders"
          loading={ordersLoading}
        />
        <StatCard
          label="Processing Orders"
          value={metrics.processingOrders}
          helper="Confirmed & in preparation"
          icon={Cog}
          accentClass="bg-indigo-50 text-indigo-700"
          to="/orders"
          loading={ordersLoading}
        />
        <StatCard
          label="Delivered Orders"
          value={metrics.deliveredOrders}
          helper="Completed deliveries"
          icon={CheckCircle2}
          accentClass="bg-emerald-50 text-emerald-700"
          to="/orders"
          loading={ordersLoading}
        />
        <StatCard
          label="Dealer Applications"
          value={metrics.pendingDealers}
          helper="Awaiting admin approval"
          icon={Users}
          accentClass="bg-sky-50 text-sky-700"
          to="/dealers"
          loading={dealersLoading}
        />
        <StatCard
          label="Pending Service Requests"
          value={metrics.pendingServiceRequests}
          helper="Open installation & repair tickets"
          icon={Wrench}
          accentClass="bg-rose-50 text-rose-700"
          to="/service-desk"
          loading={serviceLoading}
        />
      </div>

      {/* Live Queues Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Orders */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Recent Orders</h3>
              <p className="text-xs text-slate-500">Latest real-time orders from Firestore</p>
            </div>
            <Link
              to="/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
            >
              Manage orders <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {ordersLoading ? (
            <div className="space-y-3 py-6">
              {[1, 2, 3].map((row) => (
                <div key={row} className="h-12 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : recentOrders.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No orders placed yet. New mobile or dealer orders will appear here automatically.
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    <th className="py-2.5 pr-4">Order</th>
                    <th className="py-2.5 pr-4">Customer</th>
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Total</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((order) => {
                    const statusMeta = getOrderStatusMeta(order.status);
                    return (
                      <tr key={order.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-4 font-semibold text-slate-900">
                          {order.orderNumber}
                        </td>
                        <td className="py-3 pr-4 text-slate-700">
                          {order.customerSnapshot.name}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-500">
                          {formatDateTime(order.createdAt)}
                        </td>
                        <td className="py-3 pr-4 font-medium text-slate-900">
                          {formatCurrency(order.totalAmount)}
                        </td>
                        <td className="py-3">
                          <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Pending Dealer Applications */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Dealer Queue
              </h3>
              <p className="text-xs text-slate-500">Applications awaiting review</p>
            </div>
            <Link
              to="/dealers"
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
            >
              Review <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {dealersLoading ? (
            <div className="space-y-3 py-6">
              {[1, 2].map((row) => (
                <div key={row} className="h-14 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : pendingDealers.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No pending dealer applications.
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {pendingDealers.map((dealer) => (
                <li key={dealer.uid} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {dealer.companyName || dealer.displayName}
                    </p>
                    <p className="truncate text-xs text-slate-500">{dealer.email}</p>
                  </div>
                  <StatusBadge label="Pending" tone="amber" />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
