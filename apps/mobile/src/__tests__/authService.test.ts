import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  CustomerAuthError,
  mapFirebaseAuthError,
  registerCustomer,
  sendCustomerPasswordReset,
  signInCustomer,
} from '../services/authService';

jest.mock('../services/firebase', () => ({
  auth: { currentUser: null },
  db: {},
}));

jest.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
  signOut: jest.fn(),
  updateProfile: jest.fn(),
  deleteUser: jest.fn(),
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn((_db, col, id) => ({ path: `${col}/${id}` })),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  serverTimestamp: jest.fn(() => ({ _methodName: 'serverTimestamp' })),
}));

describe('authService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('signs in a verified customer and returns profile', async () => {
    const customerProfile = {
      uid: 'cust-1',
      name: 'Aarav',
      displayName: 'Aarav',
      email: 'aarav@example.com',
      role: 'customer',
      dealerStatus: null,
    };

    (signInWithEmailAndPassword as jest.Mock).mockResolvedValue({
      user: { uid: 'cust-1' },
    });
    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => customerProfile,
    });

    const result = await signInCustomer(' aarav@example.com ', 'secret123');
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
      expect.anything(),
      'aarav@example.com',
      'secret123'
    );
    expect(result).toEqual(customerProfile);
    expect(signOut).not.toHaveBeenCalled();
  });

  it('signs out and denies access when Firestore profile is missing', async () => {
    (signInWithEmailAndPassword as jest.Mock).mockResolvedValue({
      user: { uid: 'missing-1' },
    });
    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => false,
    });

    await expect(signInCustomer('missing@example.com', 'secret123')).rejects.toThrow(
      CustomerAuthError
    );
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('signs out and denies access when role is not customer (e.g. admin or dealer)', async () => {
    (signInWithEmailAndPassword as jest.Mock).mockResolvedValue({
      user: { uid: 'admin-1' },
    });
    (getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({ uid: 'admin-1', role: 'admin' }),
    });

    await expect(signInCustomer('admin@example.com', 'secret123')).rejects.toThrow(
      'Access denied. This mobile portal is restricted to AquaPure customer accounts.'
    );
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('maps incorrect password error cleanly', () => {
    expect(mapFirebaseAuthError({ code: 'auth/invalid-credential' })).toBe(
      'Incorrect email or password. Please try again.'
    );
    expect(mapFirebaseAuthError({ code: 'auth/email-already-in-use' })).toBe(
      'An account with this email already exists. Try signing in instead.'
    );
  });

  it('registers customer with hardcoded role "customer" and no plaintext password', async () => {
    const mockUser = { uid: 'new-cust-1' };
    (createUserWithEmailAndPassword as jest.Mock).mockResolvedValue({ user: mockUser });
    (updateProfile as jest.Mock).mockResolvedValue(undefined);
    (setDoc as jest.Mock).mockResolvedValue(undefined);

    const profile = await registerCustomer('Priya Nair', 'Priya@Example.com', 'secret123');

    expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(
      expect.anything(),
      'priya@example.com',
      'secret123'
    );
    expect(setDoc).toHaveBeenCalledTimes(1);
    const [, payload] = (setDoc as jest.Mock).mock.calls[0];
    expect(payload).toMatchObject({
      uid: 'new-cust-1',
      name: 'Priya Nair',
      email: 'priya@example.com',
      role: 'customer',
      dealerStatus: null,
    });
    expect(payload).not.toHaveProperty('password');
    expect(serverTimestamp).toHaveBeenCalled();
    expect(profile.role).toBe('customer');
  });

  it('rolls back Auth user if Firestore profile creation fails during registration', async () => {
    const mockUser = { uid: 'partial-1' };
    (createUserWithEmailAndPassword as jest.Mock).mockResolvedValue({ user: mockUser });
    (updateProfile as jest.Mock).mockResolvedValue(undefined);
    (setDoc as jest.Mock).mockRejectedValue(new Error('permission-denied'));
    (deleteUser as jest.Mock).mockResolvedValue(undefined);

    await expect(
      registerCustomer('Priya Nair', 'priya@example.com', 'secret123')
    ).rejects.toThrow(
      'Account setup could not be completed. Please check your connection and try again.'
    );

    expect(deleteUser).toHaveBeenCalledWith(mockUser);
  });

  it('calls sendPasswordResetEmail with trimmed email', async () => {
    (sendPasswordResetEmail as jest.Mock).mockResolvedValue(undefined);
    await sendCustomerPasswordReset('  user@example.com  ');
    expect(sendPasswordResetEmail).toHaveBeenCalledWith(
      expect.anything(),
      'user@example.com'
    );
  });
});
