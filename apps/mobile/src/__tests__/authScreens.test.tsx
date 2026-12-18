import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { getDoc, setDoc } from 'firebase/firestore';
import App from '../../App';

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

jest.mock('../services/productService', () => ({
  subscribeToActiveProducts: jest.fn((onData: (items: unknown[]) => void) => {
    onData([]);
    return jest.fn();
  }),
}));

jest.mock('../services/wishlistService', () => ({
  subscribeToWishlist: jest.fn((_uid: string, onData: (items: unknown[]) => void) => {
    onData([]);
    return jest.fn();
  }),
  addToWishlist: jest.fn(),
  removeWishlistItem: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('../services/firebase', () => ({
  auth: { currentUser: null },
  db: {},
}));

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

describe('AquaPure Mobile Customer Auth Flows', () => {
  let authCallback: ((user: { uid: string } | null) => Promise<void>) | null = null;

  beforeEach(() => {
    jest.clearAllMocks();
    authCallback = null;
    (onAuthStateChanged as jest.Mock).mockImplementation(
      (_auth: unknown, cb: (user: { uid: string } | null) => Promise<void>) => {
      authCallback = cb;
      cb(null);
      return jest.fn();
    });
  });

  it('renders Login screen, validates empty/invalid fields, and toggles password visibility', async () => {
    const { getByText, getByLabelText, queryByText } = await render(<App />);

    await waitFor(() => {
      expect(getByText('Welcome Back')).toBeTruthy();
      expect(getByText('Pure water. Better living.')).toBeTruthy();
    });

    // Empty fields
    fireEvent.press(getByText('Sign In'));
    expect(getByText('Email address is required.')).toBeTruthy();
    expect(getByText('Password is required.')).toBeTruthy();

    // Invalid email
    fireEvent.changeText(getByLabelText('Email Address'), 'invalid-email');
    fireEvent.changeText(getByLabelText('Password'), 'secret123');
    fireEvent.press(getByText('Sign In'));
    expect(getByText('Please enter a valid email address.')).toBeTruthy();
    expect(queryByText('Password is required.')).toBeNull();

    // Password show/hide toggle
    const passwordInput = getByLabelText('Password');
    expect(passwordInput.props.secureTextEntry).toBe(true);
    fireEvent.press(getByLabelText('Show Password'));
    expect(getByLabelText('Password').props.secureTextEntry).toBe(false);
    fireEvent.press(getByLabelText('Hide Password'));
    expect(getByLabelText('Password').props.secureTextEntry).toBe(true);
  });

  it('authenticates customer and navigates to CustomerHomeScreen', async () => {
    (signInWithEmailAndPassword as jest.Mock).mockResolvedValue({
      user: { uid: 'cust-1' },
    });
    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({
        uid: 'cust-1',
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        role: 'customer',
      }),
    });

    const { getByText, getByLabelText } = await render(<App />);
    await waitFor(() => expect(getByText('Welcome Back')).toBeTruthy());

    fireEvent.changeText(getByLabelText('Email Address'), 'aarav@example.com');
    fireEvent.changeText(getByLabelText('Password'), 'secret123');
    fireEvent.press(getByText('Sign In'));

    await waitFor(() => {
      expect(getByText('Hi, Aarav Sharma')).toBeTruthy();
      expect(getByText('All Products')).toBeTruthy();
    });
  });

  it('navigates between Login, Register, and ForgotPassword and executes flows', async () => {
    (createUserWithEmailAndPassword as jest.Mock).mockResolvedValue({
      user: { uid: 'cust-2' },
    });
    (setDoc as jest.Mock).mockResolvedValue(undefined);
    (sendPasswordResetEmail as jest.Mock).mockResolvedValue(undefined);

    const { getByText, getByLabelText, getByRole } = await render(<App />);
    fireEvent.press(getByLabelText('Forgot Password'));
    await waitFor(() => expect(getByText('Reset Password')).toBeTruthy());

    fireEvent.changeText(getByLabelText('Email Address'), 'reset@example.com');
    fireEvent.press(getByText('Send Reset Link'));
    await waitFor(() => {
      expect(sendPasswordResetEmail).toHaveBeenCalledWith(
        expect.anything(),
        'reset@example.com'
      );
      expect(
        getByText(
          'Password reset instructions sent to reset@example.com. Please check your inbox.'
        )
      ).toBeTruthy();
    });

    // Navigate back to Login, then to Register
    fireEvent.press(getByLabelText('Back to Sign In'));
    await waitFor(() => expect(getByText('Welcome Back')).toBeTruthy());

    fireEvent.press(getByLabelText('Create Account'));
    await waitFor(() => expect(getByText('Full Name')).toBeTruthy());

    // Password mismatch check
    fireEvent.changeText(getByLabelText('Full Name'), 'Priya Nair');
    fireEvent.changeText(getByLabelText('Email Address'), 'priya@example.com');
    fireEvent.changeText(getByLabelText('Password'), 'secret123');
    fireEvent.changeText(getByLabelText('Confirm Password'), 'mismatch123');
    fireEvent.press(getByRole('button', { name: 'Create Account' }));
    expect(getByText('Passwords do not match.')).toBeTruthy();

    // Valid registration
    fireEvent.changeText(getByLabelText('Confirm Password'), 'secret123');
    fireEvent.press(getByRole('button', { name: 'Create Account' }));
    await waitFor(() => {
      expect(getByText('Hi, Priya Nair')).toBeTruthy();
      expect(getByText('All Products')).toBeTruthy();
    });
  });

  it('restores customer session on app restart and blocks non-customer sessions', async () => {
    (getDoc as jest.Mock).mockResolvedValueOnce({
      exists: () => true,
      data: () => ({
        uid: 'dealer-1',
        name: 'Dealer User',
        email: 'dealer@example.com',
        role: 'dealer',
      }),
    });

    const { getByText } = await render(<App />);

    await act(async () => {
      await authCallback?.({ uid: 'dealer-1' });
    });

    await waitFor(() => {
      expect(signOut).toHaveBeenCalled();
      expect(getByText('Access denied. This app is restricted to AquaPure customer accounts.')).toBeTruthy();
    });

    (getDoc as jest.Mock).mockResolvedValueOnce({
      exists: () => true,
      data: () => ({
        uid: 'cust-persisted',
        name: 'Persisted Customer',
        email: 'persisted@example.com',
        role: 'customer',
      }),
    });

    await act(async () => {
      await authCallback?.({ uid: 'cust-persisted' });
    });

    await waitFor(() => {
      expect(getByText('Hi, Persisted Customer')).toBeTruthy();
    });
  });
});
