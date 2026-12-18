import { fireEvent, render } from '@testing-library/react-native';
import type { Order } from '@aquapure/shared';
import { BottomNavBar } from '../components/BottomNavBar';
import { OrderDetailsScreen } from '../screens/OrderDetailsScreen';
import { CheckoutScreen } from '../screens/CheckoutScreen';
import {
  formatEstimatedDelivery,
  formatOrderStatusLabel,
  getOrderTrackingTimeline,
} from '../utils/orderTracking';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const mockReplace = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
    replace: mockReplace,
  }),
}));

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: ({ children, ...props }: { children: unknown }) => (
      <View {...props}>{children}</View>
    ),
  };
});

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

jest.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      uid: 'cust-1',
      name: 'Test Customer',
      displayName: 'Test Customer',
      email: 'customer@aquapure.example',
      phone: '9876543210',
      role: 'customer',
    },
  }),
}));

jest.mock('../context/CartContext', () => ({
  useCart: () => ({
    items: [
      {
        product: {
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
        },
        quantity: 2,
      },
    ],
    totalQuantity: 2,
    subtotal: 25998,
    clearCart: jest.fn(),
  }),
}));

jest.mock('../hooks/useAddresses', () => ({
  useAddresses: () => ({
    addresses: [],
  }),
}));

jest.mock('../services/orderService', () => ({
  OrderPlacementError: class OrderPlacementError extends Error {},
  placeCustomerOrder: jest.fn(),
  subscribeToOrderById: jest.fn(() => () => {}),
}));

const BASE_ORDER: Order = {
  id: 'order-1',
  orderNumber: 'AQP-20261218-0001',
  userId: 'cust-1',
  userRole: 'customer',
  customerSnapshot: {
    name: 'Test Customer',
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
  status: 'processing',
  paymentMethod: 'cod',
  paymentStatus: 'pending',
  createdAt: '2026-12-18T08:00:00.000Z',
  updatedAt: '2026-12-18T08:30:00.000Z',
};

describe('BottomNavBar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders Home, Orders, Cart, and Profile tabs with cart badge and navigates on tap', () => {
    const { getByText, getByTestId } = render(<BottomNavBar activeTab="Catalog" />);

    expect(getByText('Home')).toBeTruthy();
    expect(getByText('Orders')).toBeTruthy();
    expect(getByText('Cart')).toBeTruthy();
    expect(getByText('Profile')).toBeTruthy();
    expect(getByText('2')).toBeTruthy();

    fireEvent.press(getByTestId('bottom-nav-orders'));
    expect(mockNavigate).toHaveBeenCalledWith('OrderHistory');

    fireEvent.press(getByTestId('bottom-nav-cart'));
    expect(mockNavigate).toHaveBeenCalledWith('Cart');

    fireEvent.press(getByTestId('bottom-nav-profile'));
    expect(mockNavigate).toHaveBeenCalledWith('Account');
  });

  it('does not re-navigate when pressing the already-active tab', () => {
    const { getByTestId } = render(<BottomNavBar activeTab="Catalog" />);
    fireEvent.press(getByTestId('bottom-nav-home'));
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

describe('Order tracking timeline and estimated delivery', () => {
  it('uses the 6 required step labels including Processing / Packed', () => {
    const timeline = getOrderTrackingTimeline('processing');
    expect(timeline.steps.map((s) => s.label)).toEqual([
      'Order Placed',
      'Order Confirmed',
      'Processing / Packed',
      'Shipped',
      'Out for Delivery',
      'Delivered',
    ]);
    expect(timeline.steps[2].current).toBe(true);
    expect(formatOrderStatusLabel('processing')).toBe('PROCESSING / PACKED');
  });

  it('formats estimatedDelivery only when a valid date is provided', () => {
    expect(formatEstimatedDelivery(null)).toBeNull();
    expect(formatEstimatedDelivery('')).toBeNull();
    expect(formatEstimatedDelivery('invalid-date')).toBeNull();
    expect(formatEstimatedDelivery('2026-12-24T00:00:00.000Z')).toContain('2026');
  });

  it('displays Estimated Delivery on OrderDetailsScreen only when available', () => {
    const navProp = { navigate: mockNavigate, goBack: mockGoBack } as never;

    const withoutEta = render(
      <OrderDetailsScreen
        navigation={navProp}
        route={{
          key: 'od-1',
          name: 'OrderDetails',
          params: { orderId: 'order-1', initialOrder: BASE_ORDER },
        }}
      />
    );
    expect(withoutEta.queryByText(/Estimated Delivery:/)).toBeNull();
    expect(withoutEta.queryByText('Courier Partner')).toBeNull();
    expect(withoutEta.queryByText('Tracking Number')).toBeNull();
    expect(withoutEta.getByText('Processing / Packed')).toBeTruthy();

    const withEta = render(
      <OrderDetailsScreen
        navigation={navProp}
        route={{
          key: 'od-2',
          name: 'OrderDetails',
          params: {
            orderId: 'order-1',
            initialOrder: {
              ...BASE_ORDER,
              estimatedDelivery: '2026-12-24T00:00:00.000Z',
              courierName: 'BlueDart',
              trackingNumber: 'BD123456789',
            },
          },
        }}
      />
    );
    expect(withEta.getByText(/Estimated Delivery:/)).toBeTruthy();
    expect(withEta.getByText('BlueDart')).toBeTruthy();
    expect(withEta.getByText('BD123456789')).toBeTruthy();
  });

  it('does not expose an order belonging to a different user', () => {
    const navProp = { navigate: mockNavigate, goBack: mockGoBack } as never;
    const otherUsersOrder = render(
      <OrderDetailsScreen
        navigation={navProp}
        route={{
          key: 'od-3',
          name: 'OrderDetails',
          params: {
            orderId: 'order-other',
            initialOrder: {
              ...BASE_ORDER,
              id: 'order-other',
              userId: 'cust-other',
            },
          },
        }}
      />
    );
    expect(otherUsersOrder.queryByText('AQP-20261218-0001')).toBeNull();
    expect(otherUsersOrder.getByText('Loading order details...')).toBeTruthy();
  });
});

describe('Checkout payment-method UI', () => {
  it('renders COD, UPI, Credit/Debit Cards, and Net Banking and shows honest gateway notice for online methods', () => {
    const navProp = {
      navigate: mockNavigate,
      goBack: mockGoBack,
      replace: mockReplace,
    } as never;

    const { getByText, getByTestId, queryByTestId } = render(
      <CheckoutScreen
        navigation={navProp}
        route={{ key: 'co-1', name: 'Checkout', params: undefined }}
      />
    );

    expect(getByText('Cash on Delivery (COD)')).toBeTruthy();
    expect(getByText('UPI')).toBeTruthy();
    expect(getByText('Credit / Debit Cards')).toBeTruthy();
    expect(getByText('Net Banking')).toBeTruthy();
    expect(queryByTestId('online-payment-notice')).toBeNull();

    fireEvent.press(getByTestId('payment-option-upi'));
    expect(getByTestId('online-payment-notice')).toBeTruthy();
    expect(getByText('Select COD to Place Order')).toBeTruthy();

    fireEvent.press(getByTestId('payment-option-cod'));
    expect(queryByTestId('online-payment-notice')).toBeNull();
  });
});
