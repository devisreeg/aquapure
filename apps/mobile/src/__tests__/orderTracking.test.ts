const mockOnSnapshot = jest.fn();

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  doc: jest.fn((_db: unknown, col: string, id: string) => ({ col, id })),
  onSnapshot: (...args: unknown[]) => mockOnSnapshot(...args),
  query: jest.fn(),
  runTransaction: jest.fn(),
  serverTimestamp: jest.fn(),
  where: jest.fn(),
}));

jest.mock('../services/firebase', () => ({
  db: { __mockDb: true },
}));

import { subscribeToOrderById } from '../services/orderService';
import {
  getOrderTrackingTimeline,
  normalizeOrderStatus,
} from '../utils/orderTracking';

describe('Order tracking status mapping & ownership enforcement', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('maps every admin order status to the 6-stage customer timeline', () => {
    expect(normalizeOrderStatus('dispatched')).toBe('shipped');

    const delivered = getOrderTrackingTimeline('delivered');
    expect(delivered.isCancelled).toBe(false);
    expect(delivered.steps.every((step) => step.completed)).toBe(true);
    expect(delivered.steps[5].current).toBe(true);

    const cancelled = getOrderTrackingTimeline('cancelled');
    expect(cancelled.isCancelled).toBe(true);
    expect(cancelled.steps.every((step) => !step.completed && !step.current)).toBe(true);
  });

  it('enforces customer ownership in subscribeToOrderById', () => {
    type MockSnap = {
      exists: () => boolean;
      id: string;
      data: () => Record<string, unknown>;
    };
    let snapshotCb: ((snap: MockSnap) => void) | undefined;
    mockOnSnapshot.mockImplementation((_ref, onNext: (snap: MockSnap) => void) => {
      snapshotCb = onNext;
      return jest.fn();
    });

    const onData = jest.fn();
    const onError = jest.fn();

    subscribeToOrderById('order-99', onData, onError, 'cust-1');

    if (!snapshotCb) {
      throw new Error('Expected onSnapshot callback to be registered');
    }
    snapshotCb({
      exists: () => true,
      id: 'order-99',
      data: () => ({
        orderNumber: 'AQP-20261218-0099',
        userId: 'cust-other',
        status: 'shipped',
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        items: [],
        totalAmount: 12999,
        customerSnapshot: {
          name: 'Other',
          phone: '9999999999',
          companyName: null,
          address: { line1: '1', city: 'C', state: 'S', pincode: '560001' },
        },
        courierName: 'Delhivery',
        trackingNumber: 'DLV-999',
      }),
    });

    expect(onData).toHaveBeenCalledWith(null);
    expect(onError).toHaveBeenCalledWith('Access denied for this order.');
  });

  it('streams matching customer order with courier and tracking fields', () => {
    type MockSnap = {
      exists: () => boolean;
      id: string;
      data: () => Record<string, unknown>;
    };
    let snapshotCb: ((snap: MockSnap) => void) | undefined;
    mockOnSnapshot.mockImplementation((_ref, onNext: (snap: MockSnap) => void) => {
      snapshotCb = onNext;
      return jest.fn();
    });

    const onData = jest.fn();
    const onError = jest.fn();

    subscribeToOrderById('order-1', onData, onError, 'cust-1');

    if (!snapshotCb) {
      throw new Error('Expected onSnapshot callback to be registered');
    }
    snapshotCb({
      exists: () => true,
      id: 'order-1',
      data: () => ({
        orderNumber: 'AQP-20261218-0001',
        userId: 'cust-1',
        status: 'out_for_delivery',
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        items: [],
        totalAmount: 12999,
        customerSnapshot: {
          name: 'Aarav',
          phone: '9876543210',
          companyName: null,
          address: { line1: '12 MG Road', city: 'Bengaluru', state: 'KA', pincode: '560001' },
        },
        courierName: 'BlueDart',
        trackingNumber: 'BD-101',
      }),
    });

    expect(onError).not.toHaveBeenCalled();
    expect(onData).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'order-1',
        status: 'out_for_delivery',
        courierName: 'BlueDart',
        trackingNumber: 'BD-101',
      })
    );
  });
});
