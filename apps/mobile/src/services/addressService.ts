import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import type { AddressLabel, SavedAddress } from '@aquapure/shared';
import { normalizePhone } from '../utils/checkout';
import { db } from './firebase';

export interface SaveAddressInput {
  label: AddressLabel;
  name: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export function subscribeToSavedAddresses(
  uid: string,
  onData: (addresses: SavedAddress[]) => void,
  onError: (message: string) => void
): () => void {
  return onSnapshot(
    collection(db, 'users', uid, 'addresses'),
    (snapshot) => {
      const list: SavedAddress[] = snapshot.docs
        .map((docSnap) => {
          const data = docSnap.data() as Record<string, unknown>;
          return {
            id: docSnap.id,
            label: (typeof data.label === 'string' ? data.label : 'Home') as AddressLabel,
            name: typeof data.name === 'string' ? data.name : '',
            phone: typeof data.phone === 'string' ? data.phone : '',
            line1: typeof data.line1 === 'string' ? data.line1 : '',
            city: typeof data.city === 'string' ? data.city : '',
            state: typeof data.state === 'string' ? data.state : '',
            pincode: typeof data.pincode === 'string' ? data.pincode : '',
            isDefault: data.isDefault === true,
          };
        })
        .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
      onData(list);
    },
    () => {
      onError('Could not load saved addresses.');
    }
  );
}

export async function saveCustomerAddress(
  uid: string,
  input: SaveAddressInput,
  existingId?: string
): Promise<string> {
  const colRef = collection(db, 'users', uid, 'addresses');
  const targetRef = existingId ? doc(colRef, existingId) : doc(colRef);
  const batch = writeBatch(db);

  if (input.isDefault) {
    const existingSnaps = await getDocs(colRef);
    existingSnaps.docs.forEach((snap) => {
      if (snap.id !== targetRef.id && snap.data().isDefault === true) {
        batch.update(snap.ref, { isDefault: false, updatedAt: serverTimestamp() });
      }
    });
  }

  const payload = {
    label: input.label,
    name: input.name.trim(),
    phone: normalizePhone(input.phone),
    line1: input.line1.trim(),
    city: input.city.trim(),
    state: input.state.trim(),
    pincode: input.pincode.trim(),
    isDefault: input.isDefault,
    updatedAt: serverTimestamp(),
    ...(existingId ? {} : { createdAt: serverTimestamp() }),
  };

  batch.set(targetRef, payload, { merge: true });
  await batch.commit();
  return targetRef.id;
}

export async function setDefaultCustomerAddress(
  uid: string,
  addressId: string
): Promise<void> {
  const colRef = collection(db, 'users', uid, 'addresses');
  const existingSnaps = await getDocs(colRef);
  const batch = writeBatch(db);

  existingSnaps.docs.forEach((snap) => {
    const shouldBeDefault = snap.id === addressId;
    if (snap.data().isDefault !== shouldBeDefault) {
      batch.update(snap.ref, {
        isDefault: shouldBeDefault,
        updatedAt: serverTimestamp(),
      });
    }
  });

  await batch.commit();
}

export async function deleteCustomerAddress(
  uid: string,
  addressId: string
): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
}
