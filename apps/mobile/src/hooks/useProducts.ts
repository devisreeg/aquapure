import { useCallback, useEffect, useState } from 'react';
import type { CatalogProduct } from '@aquapure/shared';
import { subscribeToActiveProducts } from '../services/productService';

export function useProducts() {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToActiveProducts(
      (items) => {
        setProducts(items);
        setLoading(false);
        setError(null);
      },
      (message) => {
        setError(message);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [retryToken]);

  const retry = useCallback(() => {
    setRetryToken((prev) => prev + 1);
  }, []);

  return { products, loading, error, retry };
}
