import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import type { UserProfile } from '@aquapure/shared';
import { auth, db } from './firebase';

export class AdminAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AdminAuthError';
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const userRef = doc(db, 'users', uid);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    return null;
  }

  return snapshot.data() as UserProfile;
}

export async function signInAdmin(email: string, password: string): Promise<UserProfile> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profile = await fetchUserProfile(credential.user.uid);

  if (!profile) {
    await signOut(auth);
    throw new AdminAuthError(
      'Account profile not found. Contact your system administrator to provision access.'
    );
  }

  if (profile.role !== 'admin') {
    await signOut(auth);
    throw new AdminAuthError(
      'Access denied. Only authorized administrators can sign in to this portal.'
    );
  }

  return profile;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export function mapFirebaseAuthError(error: unknown): string {
  if (error instanceof AdminAuthError) {
    return error.message;
  }

  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String((error as { code: unknown }).code);
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'Invalid email or password. Please check your credentials and try again.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/too-many-requests':
        return 'Too many failed login attempts. Please wait a moment and try again.';
      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection.';
      case 'auth/user-disabled':
        return 'This account has been disabled.';
      default:
        return `Authentication failed (${code}).`;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'An unexpected error occurred during authentication.';
}
