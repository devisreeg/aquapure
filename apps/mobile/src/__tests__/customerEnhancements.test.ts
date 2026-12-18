import { Share } from 'react-native';
import { doc, setDoc, deleteDoc, writeBatch, getDocs } from 'firebase/firestore';
import type { CatalogProduct } from '@aquapure/shared';
import { getOrderTrackingTimeline } from '../utils/orderTracking';
import { validateProfileUpdate } from '../services/profileService';
import { shareProduct } from '../utils/share';
import { addToWishlist, removeWishlistItem } from '../services/wishlistService';
import { saveCustomerAddress, deleteCustomerAddress } from '../services/addressService';

jest.mock('../services/firebase', () => ({
  auth: { currentUser: { uid: 'cust-1' } },
  db: {},
}));

jest.mock('firebase/auth', () => ({
  updateProfile: jest.fn(),
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db: unknown, ...segs: string[]) => ({ path: segs.join('/') })),
  doc: jest.fn((colOrDb: unknown, ...segs: string[]) => ({
    id: segs[segs.length - 1] || 'auto-addr-1',
    path: segs.join('/'),
  })),
  setDoc: jest.fn(),
  deleteDoc: jest.fn(),
  getDocs: jest.fn(() => Promise.resolve({ docs: [] })),
  writeBatch: jest.fn(() => ({
    set: jest.fn(),
    update: jest.fn(),
    commit: jest.fn(() => Promise.resolve()),
  })),
  serverTimestamp: jest.fn(() => 'SERVER_TIMESTAMP'),
  onSnapshot: jest.fn(),
  updateDoc: jest.fn(),
}));

const SAMPLE_PRODUCT: CatalogProduct = {
  id: 'aqp-ro-01',
  name: 'AquaPure PureFlow RO 8L',
  brand: 'AquaPure',
  category: 'RO',
  description: '6-stage RO purifier',
  price: 12999,
  originalPrice: 15999,
  imageUrl: '',
  features: [],
  technology: 'RO',
  storageCapacity: '8L',
  warranty: '1 Year',
  stock: 10,
  isActive: true,
};

describe('Customer Account & Shopping Enhancements', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('builds accurate order tracking timelines including cancelled orders', () => {
    const shipped = getOrderTrackingTimeline('shipped');
    expect(shipped.isCancelled).toBe(false);
    expect(shipped.steps.map((s) => s.completed)).toEqual([
      true,
      true,
      true,
      true,
      false,
      false,
    ]);
    expect(shipped.steps.find((s) => s.current)?.key).toBe('shipped');

    const cancelled = getOrderTrackingTimeline('cancelled');
    expect(cancelled.isCancelled).toBe(true);
    expect(cancelled.steps.every((s) => !s.completed)).toBe(true);
  });

  it('validates customer profile updates', () => {
    expect(validateProfileUpdate('', '123')).toEqual({
      name: 'Full name is required.',
      phone: 'Enter a valid 10-digit phone number.',
    });
    expect(validateProfileUpdate('Aarav Sharma', '9876543210')).toEqual({});
  });

  it('shares product using native Share API without fake URLs', async () => {
    const spy = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
    const shared = await shareProduct(SAMPLE_PRODUCT);
    expect(shared).toBe(true);
    expect(spy).toHaveBeenCalledWith({
      title: 'AquaPure PureFlow RO 8L',
      message: 'AquaPure PureFlow RO 8L by AquaPure (RO) — ₹12,999 on AquaPure.',
    });
    spy.mockRestore();
  });

  it('persists and removes wishlist items under users/{uid}/wishlist/{productId}', async () => {
    await addToWishlist('cust-1', SAMPLE_PRODUCT);
    expect(doc).toHaveBeenCalledWith(expect.anything(), 'users', 'cust-1', 'wishlist', 'aqp-ro-01');
    expect(setDoc).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ productId: 'aqp-ro-01', name: 'AquaPure PureFlow RO 8L', price: 12999 })
    );

    await removeWishlistItem('cust-1', 'aqp-ro-01');
    expect(deleteDoc).toHaveBeenCalled();
  });

  it('saves and deletes addresses under users/{uid}/addresses', async () => {
    const batchSet = jest.fn();
    const batchCommit = jest.fn(() => Promise.resolve());
    (writeBatch as jest.Mock).mockReturnValue({
      set: batchSet,
      update: jest.fn(),
      commit: batchCommit,
    });
    (getDocs as jest.Mock).mockResolvedValue({ docs: [] });

    await saveCustomerAddress('cust-1', {
      label: 'Home',
      name: 'Aarav Sharma',
      phone: '9876543210',
      line1: '12 MG Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001',
      isDefault: true,
    });

    expect(batchSet).toHaveBeenCalled();
    expect(batchCommit).toHaveBeenCalled();

    await deleteCustomerAddress('cust-1', 'addr-1');
    expect(deleteDoc).toHaveBeenCalled();
  });
});
