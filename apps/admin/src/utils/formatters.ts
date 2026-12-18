import type {
  DealerStatus,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ServiceIssueType,
  ServiceRequest,
  ServiceRequestStatus,
  UserProfile,
} from '@aquapure/shared';

export interface FirestoreTimestampLike {
  toDate?: () => Date;
  seconds?: number;
}

export type BadgeTone =
  | 'slate'
  | 'amber'
  | 'sky'
  | 'indigo'
  | 'teal'
  | 'emerald'
  | 'rose';

export interface StatusMeta {
  label: string;
  tone: BadgeTone;
}

export interface DashboardMetrics {
  totalOrders: number;
  pendingOrders: number;
  processingOrders: number;
  deliveredOrders: number;
  pendingDealers: number;
  pendingServiceRequests: number;
}

/**
 * Formats a numeric amount in Indian Rupees (INR).
 */
export function formatCurrency(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safeAmount);
}

/**
 * Converts a Firestore Timestamp, ISO string, or Date into an ISO string.
 */
export function toIsoTimestamp(value: unknown): string {
  if (!value) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  const ts = value as FirestoreTimestampLike;
  if (typeof ts.toDate === 'function') {
    return ts.toDate().toISOString();
  }
  if (typeof ts.seconds === 'number') {
    return new Date(ts.seconds * 1000).toISOString();
  }
  return '';
}

/**
 * Formats a timestamp string or Firestore Timestamp for readable admin tables.
 */
export function formatDateTime(value: unknown): string {
  const iso = toIsoTimestamp(value);
  if (!iso) {
    return '—';
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

const ORDER_STATUS_META: Record<OrderStatus, StatusMeta> = {
  pending: { label: 'Pending', tone: 'amber' },
  confirmed: { label: 'Confirmed', tone: 'sky' },
  processing: { label: 'Processing', tone: 'indigo' },
  shipped: { label: 'Shipped', tone: 'teal' },
  out_for_delivery: { label: 'Out for Delivery', tone: 'teal' },
  dispatched: { label: 'Dispatched', tone: 'teal' },
  delivered: { label: 'Delivered', tone: 'emerald' },
  cancelled: { label: 'Cancelled', tone: 'rose' },
};

export function getOrderStatusMeta(status: OrderStatus): StatusMeta {
  return ORDER_STATUS_META[status] ?? { label: status, tone: 'slate' };
}

const DEALER_STATUS_META: Record<DealerStatus, StatusMeta> = {
  pending: { label: 'Pending Review', tone: 'amber' },
  approved: { label: 'Approved', tone: 'emerald' },
  rejected: { label: 'Rejected', tone: 'rose' },
};

export function getDealerStatusMeta(status: DealerStatus | null): StatusMeta {
  if (!status) {
    return { label: 'Pending Review', tone: 'amber' };
  }
  return DEALER_STATUS_META[status] ?? { label: status, tone: 'slate' };
}

const SERVICE_STATUS_META: Record<ServiceRequestStatus, StatusMeta> = {
  pending: { label: 'Pending', tone: 'amber' },
  in_progress: { label: 'In Progress', tone: 'indigo' },
  resolved: { label: 'Resolved', tone: 'emerald' },
  cancelled: { label: 'Cancelled', tone: 'rose' },
};

export function getServiceStatusMeta(status: ServiceRequestStatus): StatusMeta {
  return SERVICE_STATUS_META[status] ?? { label: status, tone: 'slate' };
}

const PAYMENT_STATUS_META: Record<PaymentStatus, StatusMeta> = {
  pending: { label: 'Payment Pending', tone: 'amber' },
  paid: { label: 'Paid', tone: 'emerald' },
  failed: { label: 'Failed', tone: 'rose' },
};

export function getPaymentStatusMeta(status: PaymentStatus): StatusMeta {
  return PAYMENT_STATUS_META[status] ?? { label: status, tone: 'slate' };
}

export function formatPaymentMethod(method: PaymentMethod): string {
  switch (method) {
    case 'cod':
      return 'Cash on Delivery';
    case 'upi_manual':
      return 'UPI';
    case 'bank_transfer':
      return 'Bank Transfer';
    case 'razorpay_test':
      return 'Razorpay (Test)';
    default:
      return method;
  }
}

const ISSUE_TYPE_LABELS: Record<ServiceIssueType, string> = {
  installation: 'Installation',
  filter_replacement: 'Filter Replacement',
  repair: 'Repair',
  amc: 'AMC / Maintenance',
  other: 'Other',
};

export function formatIssueType(issueType: ServiceIssueType): string {
  return ISSUE_TYPE_LABELS[issueType] ?? issueType;
}

/**
 * Computes live overview KPI counts from Firestore-backed collections.
 */
export function computeDashboardMetrics(
  orders: Order[],
  dealers: UserProfile[],
  serviceRequests: ServiceRequest[]
): DashboardMetrics {
  return {
    totalOrders: orders.length,
    pendingOrders: orders.filter((order) => order.status === 'pending').length,
    processingOrders: orders.filter(
      (order) => order.status === 'confirmed' || order.status === 'processing'
    ).length,
    deliveredOrders: orders.filter((order) => order.status === 'delivered').length,
    pendingDealers: dealers.filter(
      (dealer) => dealer.dealerStatus === 'pending' || dealer.dealerStatus === null
    ).length,
    pendingServiceRequests: serviceRequests.filter((req) => req.status === 'pending').length,
  };
}
