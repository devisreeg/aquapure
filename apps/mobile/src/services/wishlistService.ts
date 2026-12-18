import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import type { CatalogProduct, ProductCategory, WishlistItem } from '@aquapure/shared';
import { db } from './firebase';

export function subscribeToWishlist(
  uid: string,
  onData: (items: WishlistItem[]) => void,
  onError: (message: string) => void
): () => void {
  return onSnapshot(
    collection(db, 'users', uid, 'wishlist'),
    (snapshot) => {
      const list: WishlistItem[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        return {
          productId: typeof data.productId === 'string' ? data.productId : docSnap.id,
          name: typeof data.name === 'string' ? data.name : 'Product',
          brand: typeof data.brand === 'string' ? data.brand : 'AquaPure',
          category: (typeof data.category === 'string'
            ? data.category
            : 'RO') as ProductCategory,
          price: typeof data.price === 'number' ? data.price : 0,
          originalPrice:
            typeof data.originalPrice === 'number' ? data.originalPrice : null,
          imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
          stock: typeof data.stock === 'number' ? data.stock : 0,
          isActive: data.isActive !== false,
        };
      });
      onData(list);
    },
    () => {
      onError('Could not load your wishlist.');
    }
  );
}

export async function addToWishlist(
  uid: string,
  product: CatalogProduct
): Promise<void> {
  await setDoc(doc(db, 'users', uid, 'wishlist', product.id), {
    productId: product.id,
    name: product.name,
    brand: product.brand,
    category: product.category,
    price: product.price,
    originalPrice: product.originalPrice ?? null,
    imageUrl: product.imageUrl ?? '',
    stock: product.stock,
    isActive: product.isActive,
    addedAt: serverTimestamp(),
  });
}

export async function removeWishlistItem(
  uid: string,
  productId: string
): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'wishlist', productId));
}
