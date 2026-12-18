import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Order, ServiceRequest, UserProfile } from '@aquapure/shared';

const { mockDoc, mockUpdateDoc, mockServerTimestamp } = vi.hoisted(() => ({
  mockDoc: vi.fn((_db: unknown, col: string, id: string) => ({ col, id })),
  mockUpdateDoc: vi.fn(async () => undefined),
  mockServerTimestamp: vi.fn(() => 'MOCK_SERVER_TIMESTAMP'),
}));

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  doc: mockDoc,
  onSnapshot: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  serverTimestamp: mockServerTimestamp,
  updateDoc: mockUpdateDoc,
  where: vi.fn(),
}));

vi.mock('../services/firebase', () => ({
  db: { __mockDb: true },
}));

import {
  ADMIN_ORDER_STATUS_OPTIONS,
  updateOrderStatus,
} from '../services/adminOrderService';
import { updateDealerStatus } from '../services/adminDealerService';
import { updateServiceRequestStatus } from '../services/adminServiceDeskService';
import {
  computeDashboardMetrics,
  formatCurrency,
  getDealerStatusMeta,
  getOrderStatusMeta,
  getServiceStatusMeta,
} from '../utils/formatters';

describe('Admin formatters & dashboard KPI aggregation', () => {
  it('formats INR currency cleanly', () => {
    expect(formatCurrency(12999)).toBe('₹12,999');
    expect(formatCurrency(0)).toBe('₹0');
  });

  it('computes accurate dashboard metrics from live collections', () => {
    const orders = [
      { id: '1', status: 'pending' },
      { id: '2', status: 'confirmed' },
      { id: '3', status: 'processing' },
      { id: '4', status: 'delivered' },
      { id: '5', status: 'delivered' },
    ] as unknown as Order[];

    const dealers = [
      { uid: 'd1', role: 'dealer', dealerStatus: 'pending' },
      { uid: 'd2', role: 'dealer', dealerStatus: null },
      { uid: 'd3', role: 'dealer', dealerStatus: 'approved' },
    ] as unknown as UserProfile[];

    const serviceRequests = [
      { id: 's1', status: 'pending' },
      { id: 's2', status: 'in_progress' },
      { id: 's3', status: 'resolved' },
    ] as unknown as ServiceRequest[];

    expect(computeDashboardMetrics(orders, dealers, serviceRequests)).toEqual({
      totalOrders: 5,
      pendingOrders: 1,
      processingOrders: 2,
      deliveredOrders: 2,
      pendingDealers: 2,
      pendingServiceRequests: 1,
    });
  });

  it('returns status badge metadata for order, dealer, and service statuses', () => {
    expect(getOrderStatusMeta('out_for_delivery').label).toBe('Out for Delivery');
    expect(getDealerStatusMeta('approved').tone).toBe('emerald');
    expect(getServiceStatusMeta('in_progress').label).toBe('In Progress');
  });
});

describe('Admin Firestore mutation services', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates order status for all supported admin lifecycle statuses', async () => {
    expect(ADMIN_ORDER_STATUS_OPTIONS).toEqual([
      'pending',
      'confirmed',
      'processing',
      'shipped',
      'out_for_delivery',
      'delivered',
      'cancelled',
    ]);

    await updateOrderStatus('order-123', 'shipped');

    expect(mockDoc).toHaveBeenCalledWith({ __mockDb: true }, 'orders', 'order-123');
    expect(mockUpdateDoc).toHaveBeenCalledWith(
      { col: 'orders', id: 'order-123' },
      {
        status: 'shipped',
        updatedAt: 'MOCK_SERVER_TIMESTAMP',
      }
    );
  });

  it('rejects empty order IDs or unsupported order statuses', async () => {
    await expect(updateOrderStatus('', 'confirmed')).rejects.toThrow(
      'Order ID is required.'
    );
    await expect(
      updateOrderStatus('order-1', 'dispatched')
    ).rejects.toThrow('Unsupported order status');
  });

  it('approves and rejects dealer applications without altering user role', async () => {
    await updateDealerStatus('dealer-uid-1', 'approved');
    expect(mockDoc).toHaveBeenCalledWith(
      { __mockDb: true },
      'users',
      'dealer-uid-1'
    );
    expect(mockUpdateDoc).toHaveBeenCalledWith(
      { col: 'users', id: 'dealer-uid-1' },
      {
        dealerStatus: 'approved',
        updatedAt: 'MOCK_SERVER_TIMESTAMP',
      }
    );

    await updateDealerStatus('dealer-uid-2', 'rejected');
    expect(mockUpdateDoc).toHaveBeenLastCalledWith(
      { col: 'users', id: 'dealer-uid-2' },
      {
        dealerStatus: 'rejected',
        updatedAt: 'MOCK_SERVER_TIMESTAMP',
      }
    );
  });

  it('updates service request status and trims admin notes', async () => {
    await updateServiceRequestStatus(
      'req-42',
      'in_progress',
      '  Technician scheduled for tomorrow 10 AM  '
    );

    expect(mockDoc).toHaveBeenCalledWith(
      { __mockDb: true },
      'serviceRequests',
      'req-42'
    );
    expect(mockUpdateDoc).toHaveBeenCalledWith(
      { col: 'serviceRequests', id: 'req-42' },
      {
        status: 'in_progress',
        adminNotes: 'Technician scheduled for tomorrow 10 AM',
        updatedAt: 'MOCK_SERVER_TIMESTAMP',
      }
    );
  });
});
