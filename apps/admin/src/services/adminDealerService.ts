import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { DealerStatus, UserProfile } from '@aquapure/shared';
import { db } from './firebase';
import { toIsoTimestamp } from '../utils/formatters';

function mapDealerDoc(uid: string, data: Record<string, unknown>): UserProfile {
  const rawAddress = (data.address ?? null) as Record<string, unknown> | null;

  return {
    uid: typeof data.uid === 'string' ? data.uid : uid,
    email: typeof data.email === 'string' ? data.email : '',
    displayName:
      typeof data.displayName === 'string'
        ? data.displayName
        : typeof data.name === 'string'
          ? data.name
          : 'Dealer',
    phone: typeof data.phone === 'string' ? data.phone : '',
    role: 'dealer',
    dealerStatus:
      data.dealerStatus === 'approved' ||
      data.dealerStatus === 'rejected' ||
      data.dealerStatus === 'pending'
        ? data.dealerStatus
        : 'pending',
    companyName: typeof data.companyName === 'string' ? data.companyName : null,
    gstNumber: typeof data.gstNumber === 'string' ? data.gstNumber : null,
    address: rawAddress
      ? {
          line1: typeof rawAddress.line1 === 'string' ? rawAddress.line1 : '',
          city: typeof rawAddress.city === 'string' ? rawAddress.city : '',
          state: typeof rawAddress.state === 'string' ? rawAddress.state : '',
          pincode: typeof rawAddress.pincode === 'string' ? rawAddress.pincode : '',
        }
      : null,
    createdAt: toIsoTimestamp(data.createdAt),
    updatedAt: toIsoTimestamp(data.updatedAt),
  };
}

/**
 * Subscribes to all dealer accounts (`role == 'dealer'`), sorted newest first client-side
 * to avoid requiring a composite Firestore index on `(role, createdAt)`.
 */
export function subscribeToDealers(
  onData: (dealers: UserProfile[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const dealersQuery = query(collection(db, 'users'), where('role', '==', 'dealer'));

  return onSnapshot(
    dealersQuery,
    (snapshot) => {
      const dealers = snapshot.docs
        .map((docSnap) => mapDealerDoc(docSnap.id, docSnap.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(dealers);
    },
    (error) => {
      onError(error instanceof Error ? error : new Error('Failed to load dealers.'));
    }
  );
}

/**
 * Approves or rejects a dealer application without modifying the user's role.
 */
export async function updateDealerStatus(
  uid: string,
  dealerStatus: Extract<DealerStatus, 'approved' | 'rejected'>
): Promise<void> {
  if (!uid) {
    throw new Error('Dealer user ID is required.');
  }
  if (dealerStatus !== 'approved' && dealerStatus !== 'rejected') {
    throw new Error(`Invalid dealer status: ${dealerStatus}`);
  }

  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, {
    dealerStatus,
    updatedAt: serverTimestamp(),
  });
}
