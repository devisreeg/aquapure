import { updateProfile } from 'firebase/auth';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import type { NotificationPreferences } from '@aquapure/shared';
import { normalizePhone } from '../utils/checkout';
import { auth, db } from './firebase';

export function validateProfileUpdate(name: string, phone: string): {
  name?: string;
  phone?: string;
} {
  const errors: { name?: string; phone?: string } = {};
  const trimmedName = name.trim();
  if (!trimmedName) {
    errors.name = 'Full name is required.';
  } else if (trimmedName.length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  }

  const trimmedPhone = phone.trim();
  if (trimmedPhone) {
    const cleaned = normalizePhone(trimmedPhone);
    if (!/^\+?\d{10,13}$/.test(cleaned)) {
      errors.phone = 'Enter a valid 10-digit phone number.';
    }
  }
  return errors;
}

export async function updateCustomerProfile(
  uid: string,
  { name, phone }: { name: string; phone: string }
): Promise<void> {
  const trimmedName = name.trim();
  const normalizedPhone = phone.trim() ? normalizePhone(phone.trim()) : '';

  await updateDoc(doc(db, 'users', uid), {
    name: trimmedName,
    displayName: trimmedName,
    phone: normalizedPhone,
    updatedAt: serverTimestamp(),
  });

  if (auth.currentUser && auth.currentUser.uid === uid) {
    try {
      await updateProfile(auth.currentUser, { displayName: trimmedName });
    } catch {
      // Non-fatal: Firestore profile holds canonical display name
    }
  }
}

export async function updateNotificationPreferences(
  uid: string,
  preferences: NotificationPreferences
): Promise<void> {
  await updateDoc(doc(db, 'users', uid), {
    notificationPreferences: preferences,
    updatedAt: serverTimestamp(),
  });
}
