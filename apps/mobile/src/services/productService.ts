import { collection, onSnapshot, query, where } from 'firebase/firestore';
import type { CatalogProduct, ProductCategory } from '@aquapure/shared';
import { db } from './firebase';

function parseTimestamp(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: unknown }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

function mapProductDoc(id: string, data: Record<string, unknown>): CatalogProduct {
  const price = typeof data.price === 'number' ? data.price : Number(data.price ?? 0);
  const rawOriginal = data.originalPrice;
  const originalPrice =
    typeof rawOriginal === 'number' && rawOriginal > 0 ? rawOriginal : null;

  return {
    id,
    name: typeof data.name === 'string' ? data.name : 'Unnamed Product',
    brand: typeof data.brand === 'string' ? data.brand : 'AquaPure',
    category: (typeof data.category === 'string'
      ? data.category
      : 'RO') as ProductCategory,
    description: typeof data.description === 'string' ? data.description : '',
    price: Number.isFinite(price) ? price : 0,
    originalPrice,
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    features: Array.isArray(data.features)
      ? data.features.filter((f): f is string => typeof f === 'string')
      : [],
    technology: typeof data.technology === 'string' ? data.technology : '',
    storageCapacity:
      typeof data.storageCapacity === 'string' ? data.storageCapacity : '',
    warranty: typeof data.warranty === 'string' ? data.warranty : '',
    stock:
      typeof data.stock === 'number' && Number.isFinite(data.stock)
        ? Math.max(0, Math.floor(data.stock))
        : 0,
    isActive: data.isActive === true,
    createdAt: parseTimestamp(data.createdAt),
    updatedAt: parseTimestamp(data.updatedAt),
  };
}

export function subscribeToActiveProducts(
  onData: (products: CatalogProduct[]) => void,
  onError: (message: string) => void
): () => void {
  const productsQuery = query(
    collection(db, 'products'),
    where('isActive', '==', true)
  );

  return onSnapshot(
    productsQuery,
    (snapshot) => {
      const items = snapshot.docs
        .map((docSnap) =>
          mapProductDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
        )
        .sort((a, b) => {
          if (a.createdAt && b.createdAt && a.createdAt !== b.createdAt) {
            return b.createdAt.localeCompare(a.createdAt);
          }
          return a.name.localeCompare(b.name);
        });
      onData(items);
    },
    (error) => {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'permission-denied') {
        onError('Unable to load products due to server security rules.');
      } else {
        onError('Could not load products. Please check your connection and try again.');
      }
    }
  );
}
