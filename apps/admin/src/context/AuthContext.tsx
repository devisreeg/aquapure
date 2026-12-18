import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import type { UserProfile } from '@aquapure/shared';
import { auth } from '../services/firebase';
import {
  fetchUserProfile,
  mapFirebaseAuthError,
  signInAdmin,
  signOutAdmin,
} from '../services/authService';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  authError: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const profile = await fetchUserProfile(firebaseUser.uid);
        if (profile && profile.role === 'admin') {
          setUser(profile);
          setAuthError(null);
        } else {
          await signOutAdmin();
          setUser(null);
          setAuthError('Access denied. Administrator privileges are required.');
        }
      } catch (err) {
        await signOutAdmin();
        setUser(null);
        setAuthError(mapFirebaseAuthError(err));
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    setAuthError(null);
    setLoading(true);
    try {
      const profile = await signInAdmin(email, password);
      setUser(profile);
      return true;
    } catch (err) {
      setUser(null);
      setAuthError(mapFirebaseAuthError(err));
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOutAdmin();
    setUser(null);
  }, []);

  const clearError = useCallback(() => {
    setAuthError(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, authError, login, logout, clearError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
