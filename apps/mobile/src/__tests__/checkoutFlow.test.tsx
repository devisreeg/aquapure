import { fireEvent, render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged } from 'firebase/auth';
import { getDoc } from 'firebase/firestore';
import type { CatalogProduct, Order } from '@aquapure/shared';
import App from '../../App';
import { subscribeToActiveProducts } from '../services/productService';
import {
  OrderPlacementError,
  placeCustomerOrder,
  subscribeToCustomerOrders,
} from '../services/orderService';

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  const frame = { x: 0, y: 0, width: 390, height: 844 };
  return {
    SafeAreaInsetsContext: React.createContext(insets),
    SafeAreaFrameContext: React.createContext(frame),
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) =>
      React.createElement(View, null, children),
    SafeAreaView: ({ children, ...props }: { children: React.ReactNode }) =>
      React.createElement(View, props, children),
    useSafeAreaInsets: () => insets,
    useSafeAreaFrame: () => frame,
    initialWindowMetrics: { insets, frame },
  };
});

jest.mock('expo-linear-gradient', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    LinearGradient: ({ children, ...props }: { children: React.ReactNode }) =>
      React.createElement(View, props, children),
  };
});

jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    Ionicons: ({ name }: { name: string }) => React.createElement(Text, null, name),
  };
});

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('../services/firebase', () => ({
  auth: { currentUser: { uid: 'cust-1' } },
  db: {},
}));

jest.mock('firebase/auth', () => ({
  onAuthStateChanged: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
  signOut: jest.fn(),
  updateProfile: jest.fn(),
  deleteUser: jest.fn(),
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn((_db: unknown, col: string, id: string) => ({ path: `${col}/${id}` })),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  serverTimestamp: jest.fn(() => 'SERVER_TIMESTAMP'),
}));

jest.mock('../services/productService', () => ({
  subscribeToActiveProducts: jest.fn(),
}));

jest.mock('../services/wishlistService', () => ({
  subscribeToWishlist: jest.fn((_uid: string, onData: (items: unknown[]) => void) => {
    onData([]);
    return jest.fn();
  }),
  addToWishlist: jest.fn(),
  removeWishlistItem: jest.fn(),
}));

jest.mock('../services/addressService', () => ({
  subscribeToSavedAddresses: jest.fn((_uid: string, onData: (items: unknown[]) => void) => {
    onData([]);
    return jest.fn();
  }),
}));

jest.mock('../services/orderService', () => {
  const actual = jest.requireActual('../services/orderService');
  return {
    ...actual,
    placeCustomerOrder: jest.fn(),
    subscribeToCustomerOrders: jest.fn(),
  };
});

const DEMO_PRODUCT: CatalogProduct = {
  id: 'aqp-ro-01',
  name: 'AquaPure PureFlow RO 8L',
  brand: 'AquaPure',
  category: 'RO',
  description: 'RO purifier',
  price: 12999,
  originalPrice: 15999,
  imageUrl: '',
  features: [],
  technology: 'RO',
  storageCapacity: '8L',
  warranty: '1 Year',
  stock: 5,
  isActive: true,
};

describe('Customer Checkout & Order Flows', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(
      JSON.stringify([{ product: DEMO_PRODUCT, quantity: 1 }])
    );
    (onAuthStateChanged as jest.Mock).mockImplementation(
      (_auth: unknown, cb: (user: { uid: string } | null) => Promise<void>) => {
        cb({ uid: 'cust-1' });
        return jest.fn();
      }
    );
    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({
        uid: 'cust-1',
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        role: 'customer',
      }),
    });
    (subscribeToActiveProducts as jest.Mock).mockImplementation(
      (onData: (items: CatalogProduct[]) => void) => {
        onData([DEMO_PRODUCT]);
        return jest.fn();
      }
    );
  });

  it('validates checkout form, keeps cart on failure, clears cart on success, and shows order history', async () => {
    const createdOrder: Order = {
      id: 'order-123',
      orderNumber: 'AQP-20261217-TEST01',
      userId: 'cust-1',
      userRole: 'customer',
      customerSnapshot: {
        name: 'Aarav Sharma',
        phone: '9876543210',
        companyName: null,
        address: {
          line1: '12 MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560001',
        },
      },
      items: [
        {
          productId: 'aqp-ro-01',
          name: 'AquaPure PureFlow RO 8L',
          unitPrice: 12999,
          qty: 1,
          subtotal: 12999,
        },
      ],
      totalAmount: 12999,
      status: 'pending',
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      createdAt: '2026-12-17T05:00:00.000Z',
      updatedAt: '2026-12-17T05:00:00.000Z',
    };

    (subscribeToCustomerOrders as jest.Mock).mockImplementation(
      (_uid: string, onData: (orders: Order[]) => void) => {
        onData([createdOrder]);
        return jest.fn();
      }
    );

    const { getByText, getByLabelText, getByTestId } = await render(<App />);

    await waitFor(
      () => expect(getByTestId('bottom-nav-cart')).toBeTruthy(),
      { timeout: 5000 }
    );

    // Go to Cart -> Checkout via bottom navigation bar
    fireEvent.press(getByTestId('bottom-nav-cart'));
    await waitFor(() => expect(getByText('Proceed to Checkout')).toBeTruthy());
    fireEvent.press(getByText('Proceed to Checkout'));

    await waitFor(() => expect(getByText('Delivery Details')).toBeTruthy());

    // Submit empty required fields -> validation errors
    fireEvent.press(getByText('Place Order • ₹12,999'));
    expect(getByText('Phone number is required.')).toBeTruthy();
    expect(getByText('Delivery address is required.')).toBeTruthy();

    // Fill valid delivery details
    fireEvent.changeText(getByLabelText('Phone Number'), '9876543210');
    fireEvent.changeText(getByLabelText('Delivery Address'), '12 MG Road');
    fireEvent.changeText(getByLabelText('City'), 'Bengaluru');
    fireEvent.changeText(getByLabelText('State'), 'Karnataka');
    fireEvent.changeText(getByLabelText('PIN Code'), '560001');

    // Failed order placement -> cart preserved, error displayed
    (placeCustomerOrder as jest.Mock).mockRejectedValueOnce(
      new OrderPlacementError('Network error while placing order.')
    );
    fireEvent.press(getByText('Place Order • ₹12,999'));
    await waitFor(() =>
      expect(getByText('Network error while placing order.')).toBeTruthy()
    );

    // Successful order placement -> cart cleared & navigates to OrderConfirmationScreen
    (placeCustomerOrder as jest.Mock).mockResolvedValueOnce(createdOrder);
    fireEvent.press(getByText('Place Order • ₹12,999'));
    await waitFor(() => {
      expect(getByText('Order Confirmed!')).toBeTruthy();
      expect(getByText('Order #AQP-20261217-TEST01')).toBeTruthy();
    });

    // Cart was cleared in AsyncStorage
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('@aquapure/cart_cust-1', '[]');

    // Navigate to Order History
    fireEvent.press(getByText('View Order History'));
    await waitFor(() => {
      expect(getByText('My Orders')).toBeTruthy();
      expect(getByText('AQP-20261217-TEST01')).toBeTruthy();
    });
  });
});
