import { useCallback, useEffect, useState } from 'react';
import type { Order } from '@aquapure/shared';
import { subscribeToCustomerOrders } from '../services/orderService';

export function useOrders(userId?: string) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    if (!userId) {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToCustomerOrders(
      userId,
      (items) => {
        setOrders(items);
        setLoading(false);
        setError(null);
      },
      (message) => {
        setError(message);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [userId, retryToken]);

  const retry = useCallback(() => {
    setRetryToken((prev) => prev + 1);
  }, []);

  return { orders, loading, error, retry };
}
