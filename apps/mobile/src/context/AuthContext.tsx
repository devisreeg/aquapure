import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase';
import {
  fetchCustomerProfile,
  mapFirebaseAuthError,
  registerCustomer,
  sendCustomerPasswordReset,
  signInCustomer,
  signOutCustomer,
  type CustomerUserProfile,
} from '../services/authService';

interface AuthContextValue {
  user: CustomerUserProfile | null;
  initializing: boolean;
  authLoading: boolean;
  authError: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CustomerUserProfile | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setInitializing(false);
        return;
      }

      try {
        const profile = await fetchCustomerProfile(firebaseUser.uid);
        if (profile && profile.role === 'customer') {
          setUser(profile);
          setAuthError(null);
        } else {
          await signOutCustomer();
          setUser(null);
          setAuthError(
            profile
              ? 'Access denied. This app is restricted to AquaPure customer accounts.'
              : 'Your customer profile was not found. Please register again.'
          );
        }
      } catch (err) {
        await signOutCustomer();
        setUser(null);
        setAuthError(mapFirebaseAuthError(err));
      } finally {
        setInitializing(false);
      }
    });

    return unsubscribe;
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const profile = await signInCustomer(email, password);
      setUser(profile);
      return true;
    } catch (err) {
      setUser(null);
      setAuthError(mapFirebaseAuthError(err));
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string): Promise<boolean> => {
      setAuthError(null);
      setAuthLoading(true);
      try {
        const profile = await registerCustomer(name, email, password);
        setUser(profile);
        return true;
      } catch (err) {
        setUser(null);
        setAuthError(mapFirebaseAuthError(err));
        return false;
      } finally {
        setAuthLoading(false);
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await sendCustomerPasswordReset(email);
      return true;
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOutCustomer();
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) return;
    const profile = await fetchCustomerProfile(currentUid);
    if (profile && profile.role === 'customer') {
      setUser(profile);
    }
  }, []);

  const clearError = useCallback(() => {
    setAuthError(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        initializing,
        authLoading,
        authError,
        login,
        register,
        sendPasswordReset,
        logout,
        refreshProfile,
        clearError,
      }}
    >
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
