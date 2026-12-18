import { collection, doc, runTransaction } from 'firebase/firestore';
import type { CatalogProduct } from '@aquapure/shared';
import { OrderPlacementError, placeCustomerOrder } from '../services/orderService';

jest.mock('../services/firebase', () => ({
  auth: { currentUser: { uid: 'cust-1' } },
  db: {},
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db: unknown, name: string) => ({ path: name })),
  doc: jest.fn((colOrDb: unknown, idOrCol?: string, maybeId?: string) => {
    if (typeof idOrCol === 'string' && typeof maybeId === 'string') {
      return { path: `${idOrCol}/${maybeId}`, id: maybeId };
    }
    return { path: 'orders/order-auto-1', id: 'order-auto-1' };
  }),
  runTransaction: jest.fn(),
  serverTimestamp: jest.fn(() => 'SERVER_TIMESTAMP'),
  query: jest.fn(),
  where: jest.fn(),
  onSnapshot: jest.fn(),
}));

const SAMPLE_PRODUCT: CatalogProduct = {
  id: 'aqp-ro-01',
  name: 'AquaPure PureFlow RO 8L',
  brand: 'AquaPure',
  category: 'RO',
  description: 'RO purifier',
  price: 100, // tampered client price to verify server price is used
  originalPrice: 15999,
  imageUrl: '',
  features: [],
  technology: 'RO',
  storageCapacity: '8L',
  warranty: '1 Year',
  stock: 10,
  isActive: true,
};

const VALID_DETAILS = {
  name: 'Aarav Sharma',
  phone: '9876543210',
  line1: '12 MG Road',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560001',
  notes: 'Call on arrival',
};

describe('orderService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('places an order transactionally using authoritative Firestore prices and decrements stock', async () => {
    const txUpdate = jest.fn();
    const txSet = jest.fn();
    const txGet = jest.fn().mockResolvedValue({
      exists: () => true,
      data: () => ({
        name: 'AquaPure PureFlow RO 8L',
        price: 12999,
        stock: 10,
        isActive: true,
      }),
    });

    (runTransaction as jest.Mock).mockImplementation(
      async (_db: unknown, updateFn: (tx: unknown) => Promise<unknown>) => {
        return updateFn({ get: txGet, update: txUpdate, set: txSet });
      }
    );

    const order = await placeCustomerOrder({
      userId: 'cust-1',
      cartItems: [{ product: SAMPLE_PRODUCT, quantity: 2 }],
      customerDetails: VALID_DETAILS,
    });

    expect(collection).toHaveBeenCalledWith(expect.anything(), 'orders');
    expect(doc).toHaveBeenCalled();
    expect(txUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'aqp-ro-01' }),
      expect.objectContaining({ stock: 8, lastOrderId: 'order-auto-1' })
    );
    expect(txSet).toHaveBeenCalledTimes(1);

    // Must use Firestore's 12999, NOT client's 100
    expect(order.totalAmount).toBe(25998);
    expect(order.items[0].unitPrice).toBe(12999);
    expect(order.status).toBe('pending');
    expect(order.paymentStatus).toBe('pending');
    expect(order.userId).toBe('cust-1');
  });

  it('aborts transaction when stock is insufficient', async () => {
    const txGet = jest.fn().mockResolvedValue({
      exists: () => true,
      data: () => ({
        name: 'AquaPure PureFlow RO 8L',
        price: 12999,
        stock: 1,
        isActive: true,
      }),
    });

    (runTransaction as jest.Mock).mockImplementation(
      async (_db: unknown, updateFn: (tx: unknown) => Promise<unknown>) => {
        return updateFn({ get: txGet, update: jest.fn(), set: jest.fn() });
      }
    );

    await expect(
      placeCustomerOrder({
        userId: 'cust-1',
        cartItems: [{ product: SAMPLE_PRODUCT, quantity: 2 }],
        customerDetails: VALID_DETAILS,
      })
    ).rejects.toThrow('Only 1 unit(s) of AquaPure PureFlow RO 8L left in stock.');
  });

  it('rejects empty cart and permission-denied errors cleanly', async () => {
    await expect(
      placeCustomerOrder({
        userId: 'cust-1',
        cartItems: [],
        customerDetails: VALID_DETAILS,
      })
    ).rejects.toThrow(OrderPlacementError);

    (runTransaction as jest.Mock).mockRejectedValue({ code: 'permission-denied' });
    await expect(
      placeCustomerOrder({
        userId: 'cust-1',
        cartItems: [{ product: SAMPLE_PRODUCT, quantity: 1 }],
        customerDetails: VALID_DETAILS,
      })
    ).rejects.toThrow('Order could not be placed due to server security rules.');
  });
});
