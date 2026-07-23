import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { ApiError, setUnauthorizedHandler } from '../services/api/client';
import { getCurrentUser, login, register } from '../services/api/authApi';
import {
  clearAuthSession,
  getAuthToken,
  getAuthUser,
  setAuthSession,
  type StoredAuthUser,
} from '../services/storage/authStorage';
import { clearPendingRecords } from '../services/storage/pendingSyncStorage';
import { clearSyncState } from '../services/storage/syncStorage';

interface AuthContextValue {
  user: StoredAuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StoredAuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(async () => {
      await clearAuthSession();
      await clearSyncState();
      await clearPendingRecords();
      setUser(null);
    });

    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const token = await getAuthToken();
        if (!token) {
          return;
        }

        const storedUser = await getAuthUser();
        if (storedUser) {
          setUser(storedUser);
        }

        const currentUser = await getCurrentUser();
        setUser(currentUser);
      } catch {
        await clearAuthSession();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    bootstrap();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const response = await login(email, password);
    await setAuthSession(response.token, response.user);
    setUser(response.user);
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, name?: string) => {
      const response = await register(email, password, name);
      await setAuthSession(response.token, response.user);
      setUser(response.user);
    },
    [],
  );

  const signOut = useCallback(async () => {
    await clearAuthSession();
    await clearSyncState();
    await clearPendingRecords();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      signIn,
      signUp,
      signOut,
    }),
    [user, isLoading, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error) {
    if (
      error.message.includes('Network request failed') ||
      error.message.includes('Failed to fetch')
    ) {
      return `${error.message}. Ensure the backend is running (npm run backend:dev), your phone is on the same Wi‑Fi, and set DEV_API_HOST_OVERRIDE in src/config/devApiHost.ts to your PC IP if needed.`;
    }
    return error.message;
  }
  return 'Something went wrong';
}
