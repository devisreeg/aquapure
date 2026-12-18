import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { UserProfile } from '@aquapure/shared';
import { auth, db } from './firebase';

export interface CustomerUserProfile extends Omit<UserProfile, 'createdAt' | 'updatedAt'> {
  name?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export class CustomerAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CustomerAuthError';
  }
}

export async function fetchCustomerProfile(uid: string): Promise<CustomerUserProfile | null> {
  const userRef = doc(db, 'users', uid);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    return null;
  }

  return snapshot.data() as CustomerUserProfile;
}

export async function signInCustomer(
  email: string,
  password: string
): Promise<CustomerUserProfile> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profile = await fetchCustomerProfile(credential.user.uid);

  if (!profile) {
    await signOut(auth);
    throw new CustomerAuthError(
      'Your customer profile was not found. Please register a new account or contact support.'
    );
  }

  if (profile.role !== 'customer') {
    await signOut(auth);
    throw new CustomerAuthError(
      'Access denied. This mobile portal is restricted to AquaPure customer accounts.'
    );
  }

  return profile;
}

export async function registerCustomer(
  name: string,
  email: string,
  password: string
): Promise<CustomerUserProfile> {
  const trimmedName = name.trim();
  const trimmedEmail = email.trim().toLowerCase();

  const credential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
  const { user } = credential;

  try {
    await updateProfile(user, { displayName: trimmedName });
  } catch {
    // Non-fatal: Firestore profile stores the canonical name
  }

  const profilePayload = {
    uid: user.uid,
    name: trimmedName,
    displayName: trimmedName,
    email: trimmedEmail,
    phone: '',
    role: 'customer' as const,
    dealerStatus: null,
    companyName: null,
    gstNumber: null,
    address: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', user.uid), profilePayload);
  } catch {
    // Clean up partial Auth account so user can retry without hitting email-already-in-use
    try {
      await deleteUser(user);
    } catch {
      await signOut(auth);
    }
    throw new CustomerAuthError(
      'Account setup could not be completed. Please check your connection and try again.'
    );
  }

  return {
    ...profilePayload,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function sendCustomerPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutCustomer(): Promise<void> {
  await signOut(auth);
}

export function mapFirebaseAuthError(error: unknown): string {
  if (error instanceof CustomerAuthError) {
    return error.message;
  }

  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String((error as { code: unknown }).code);
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'Incorrect email or password. Please try again.';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists. Try signing in instead.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/weak-password':
        return 'Password is too weak. Use at least 6 characters.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a few minutes and try again.';
      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection.';
      case 'auth/user-disabled':
        return 'This account has been disabled.';
      case 'permission-denied':
        return 'Permission denied by server security rules.';
      default:
        return `Authentication error (${code}).`;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'An unexpected error occurred. Please try again.';
}
