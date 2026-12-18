import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CatalogProduct } from '@aquapure/shared';
import { useAuth } from './AuthContext';

export interface CartItem {
  product: CatalogProduct;
  quantity: number;
}

export interface AddToCartResult {
  added: boolean;
  cappedAtStock: boolean;
  message: string;
}

interface CartContextValue {
  items: CartItem[];
  totalQuantity: number;
  subtotal: number;
  cartLoading: boolean;
  addToCart: (product: CatalogProduct, quantity?: number) => AddToCartResult;
  updateQuantity: (productId: string, quantity: number) => void;
  incrementQuantity: (productId: string) => boolean;
  decrementQuantity: (productId: string) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function getStorageKey(uid?: string): string {
  return `@aquapure/cart_${uid ?? 'guest'}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const storageKey = getStorageKey(user?.uid);

  const [items, setItems] = useState<CartItem[]>([]);
  const [cartLoading, setCartLoading] = useState(true);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setCartLoading(true);

    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (!active) return;
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as unknown;
            if (Array.isArray(parsed)) {
              const valid = parsed.filter(
                (entry): entry is CartItem =>
                  typeof entry === 'object' &&
                  entry !== null &&
                  typeof entry.quantity === 'number' &&
                  entry.quantity > 0 &&
                  typeof entry.product === 'object' &&
                  entry.product !== null &&
                  typeof entry.product.id === 'string'
              );
              setItems(valid);
            } else {
              setItems([]);
            }
          } catch {
            setItems([]);
          }
        } else {
          setItems([]);
        }
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) {
          setHydratedKey(storageKey);
          setCartLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [storageKey]);

  useEffect(() => {
    if (hydratedKey !== storageKey) return;
    AsyncStorage.setItem(storageKey, JSON.stringify(items)).catch(() => {
      // Non-fatal persistence failure
    });
  }, [items, storageKey, hydratedKey]);

  const addToCart = useCallback(
    (product: CatalogProduct, quantity = 1): AddToCartResult => {
      if (product.stock <= 0) {
        return {
          added: false,
          cappedAtStock: true,
          message: 'This product is currently out of stock.',
        };
      }

      const safeQty = Math.max(1, Math.floor(quantity));
      let result: AddToCartResult = {
        added: true,
        cappedAtStock: false,
        message: 'Added to cart.',
      };

      setItems((prev) => {
        const existingIndex = prev.findIndex((item) => item.product.id === product.id);
        if (existingIndex === -1) {
          const capped = Math.min(safeQty, product.stock);
          if (capped < safeQty) {
            result = {
              added: true,
              cappedAtStock: true,
              message: `Only ${product.stock} available in stock.`,
            };
          }
          return [...prev, { product, quantity: capped }];
        }

        const existing = prev[existingIndex];
        const desired = existing.quantity + safeQty;
        const maxStock = product.stock;

        if (existing.quantity >= maxStock) {
          result = {
            added: false,
            cappedAtStock: true,
            message: `Maximum available stock (${maxStock}) already in cart.`,
          };
          return prev;
        }

        const nextQty = Math.min(desired, maxStock);
        if (nextQty < desired) {
          result = {
            added: true,
            cappedAtStock: true,
            message: `Updated to maximum available stock (${maxStock}).`,
          };
        }

        return prev.map((item, idx) =>
          idx === existingIndex ? { product, quantity: nextQty } : item
        );
      });

      return result;
    },
    []
  );

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((item) => item.product.id !== productId);
      }
      return prev.map((item) => {
        if (item.product.id !== productId) return item;
        const capped = Math.min(Math.floor(quantity), Math.max(1, item.product.stock));
        return { ...item, quantity: capped };
      });
    });
  }, []);

  const incrementQuantity = useCallback((productId: string): boolean => {
    let incremented = false;
    setItems((prev) =>
      prev.map((item) => {
        if (item.product.id !== productId) return item;
        if (item.quantity >= item.product.stock) {
          return item;
        }
        incremented = true;
        return { ...item, quantity: item.quantity + 1 };
      })
    );
    return incremented;
  }, []);

  const decrementQuantity = useCallback((productId: string) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setItems((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalQuantity,
        subtotal,
        cartLoading,
        addToCart,
        updateQuantity,
        incrementQuantity,
        decrementQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider.');
  }
  return context;
}
