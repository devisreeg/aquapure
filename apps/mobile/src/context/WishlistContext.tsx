import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { CatalogProduct, WishlistItem } from '@aquapure/shared';
import {
  addToWishlist,
  removeWishlistItem,
  subscribeToWishlist,
} from '../services/wishlistService';
import { useAuth } from './AuthContext';

interface WishlistContextValue {
  items: WishlistItem[];
  loading: boolean;
  error: string | null;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (product: CatalogProduct) => Promise<void>;
  removeFromWishlist: (productId: string) => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.uid) {
      setItems([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToWishlist(
      user.uid,
      (list) => {
        setItems(list);
        setLoading(false);
        setError(null);
      },
      (msg) => {
        setError(msg);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [user?.uid]);

  const isWishlisted = useCallback(
    (productId: string) => items.some((item) => item.productId === productId),
    [items]
  );

  const toggleWishlist = useCallback(
    async (product: CatalogProduct) => {
      if (!user?.uid) return;
      if (items.some((item) => item.productId === product.id)) {
        await removeWishlistItem(user.uid, product.id);
      } else {
        await addToWishlist(user.uid, product);
      }
    },
    [user?.uid, items]
  );

  const removeFromWishlist = useCallback(
    async (productId: string) => {
      if (!user?.uid) return;
      await removeWishlistItem(user.uid, productId);
    },
    [user?.uid]
  );

  return (
    <WishlistContext.Provider
      value={{
        items,
        loading,
        error,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider.');
  }
  return context;
}
