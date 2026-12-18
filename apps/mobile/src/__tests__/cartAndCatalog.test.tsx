import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged } from 'firebase/auth';
import { getDoc } from 'firebase/firestore';
import type { CatalogProduct } from '@aquapure/shared';
import App from '../../App';
import { subscribeToActiveProducts } from '../services/productService';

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
  auth: { currentUser: null },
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

const DEMO_PRODUCTS: CatalogProduct[] = [
  {
    id: 'aqp-ro-01',
    name: 'AquaPure PureFlow RO 8L',
    brand: 'AquaPure',
    category: 'RO',
    description: 'Demonstration 6-stage RO purifier.',
    price: 12999,
    originalPrice: 15999,
    imageUrl: '',
    features: ['6-stage RO filtration', '8L tank'],
    technology: 'RO',
    storageCapacity: '8L',
    warranty: '1 Year',
    stock: 2,
    isActive: true,
  },
  {
    id: 'aqp-uv-01',
    name: 'PureFlow Demo CrystalUV 7L',
    brand: 'PureFlow Demo',
    category: 'UV',
    description: 'Demonstration UV purifier.',
    price: 7499,
    originalPrice: 9499,
    imageUrl: '',
    features: ['11W UV-C lamp'],
    technology: 'UV',
    storageCapacity: '7L',
    warranty: '1 Year',
    stock: 5,
    isActive: true,
  },
];

describe('AquaPure Catalog & Cart Flows', () => {
  let onProductsData: ((items: CatalogProduct[]) => void) | null = null;

  beforeEach(() => {
    jest.clearAllMocks();
    onProductsData = null;
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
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
        onProductsData = onData;
        return jest.fn();
      }
    );
  });

  it('filters catalog by category & search, adds to cart respecting stock, and persists cart', async () => {
    const {
      getByText,
      getByLabelText,
      getByTestId,
      queryByText,
    } = await render(<App />);

    await waitFor(() => expect(onProductsData).not.toBeNull(), { timeout: 5000 });

    await act(async () => {
      onProductsData?.(DEMO_PRODUCTS);
    });

    await waitFor(
      () => {
        expect(getByText('AquaPure PureFlow RO 8L')).toBeTruthy();
        expect(getByText('PureFlow Demo CrystalUV 7L')).toBeTruthy();
      },
      { timeout: 5000 }
    );

    // Category filter
    fireEvent.press(getByText('UV Purifiers'));
    expect(queryByText('AquaPure PureFlow RO 8L')).toBeNull();
    expect(getByText('PureFlow Demo CrystalUV 7L')).toBeTruthy();

    // Search + clear
    fireEvent.press(getByText('All Products'));
    fireEvent.changeText(getByLabelText('Search products'), 'PureFlow RO');
    expect(getByText('AquaPure PureFlow RO 8L')).toBeTruthy();
    expect(queryByText('PureFlow Demo CrystalUV 7L')).toBeNull();

    fireEvent.press(getByLabelText('Clear search'));
    expect(getByText('PureFlow Demo CrystalUV 7L')).toBeTruthy();

    // Open Product Details
    fireEvent.press(getByText('AquaPure PureFlow RO 8L'));
    await waitFor(() => {
      expect(getByText('Product Details')).toBeTruthy();
      expect(getByText('6-stage RO filtration')).toBeTruthy();
    });

    // Increase qty up to stock (2) and try exceeding stock
    fireEvent.press(getByLabelText('Increase quantity'));
    expect(getByTestId('details-quantity').props.children).toBe(2);
    fireEvent.press(getByLabelText('Increase quantity'));
    expect(getByTestId('details-quantity').props.children).toBe(2);

    // Add to Cart and verify AsyncStorage persistence
    fireEvent.press(getByText('Add to Cart'));
    await waitFor(() => {
      expect(getByText('Added to cart.')).toBeTruthy();
    });

    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@aquapure/cart_cust-1',
      expect.stringContaining('"quantity":2')
    );

    // Open Cart from ProductDetailsScreen and verify subtotal & quantity controls
    fireEvent.press(getByLabelText('Shopping Cart, 2 items'));
    await waitFor(() => {
      expect(getByText('Shopping Cart')).toBeTruthy();
      expect(getByTestId('cart-total-quantity').props.children).toBe(2);
      expect(getByTestId('cart-subtotal').props.children).toBe('₹25,998');
    });

    // Decrement quantity
    fireEvent.press(getByLabelText('Decrease quantity of AquaPure PureFlow RO 8L'));
    await waitFor(() => {
      expect(getByTestId('cart-total-quantity').props.children).toBe(1);
      expect(getByTestId('cart-subtotal').props.children).toBe('₹12,999');
    });
  });
});
