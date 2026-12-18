import { useCallback, useEffect, useState } from 'react';
import type { SavedAddress } from '@aquapure/shared';
import { subscribeToSavedAddresses } from '../services/addressService';

export function useAddresses(uid?: string) {
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    if (!uid) {
      setAddresses([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToSavedAddresses(
      uid,
      (list) => {
        setAddresses(list);
        setLoading(false);
        setError(null);
      },
      (msg) => {
        setError(msg);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [uid, retryToken]);

  const retry = useCallback(() => {
    setRetryToken((p) => p + 1);
  }, []);

  return { addresses, loading, error, retry };
}
