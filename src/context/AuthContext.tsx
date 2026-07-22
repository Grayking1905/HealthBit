import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { ApiError } from '../services/api/client';
import { getCurrentUser, login, register } from '../services/api/authApi';
import {
  clearAuthSession,
  getAuthToken,
  getAuthUser,
  setAuthSession,
  type StoredAuthUser,
} from '../services/storage/authStorage';
import { clearSyncState } from '../services/storage/syncStorage';

interface AuthContextValue {
  user: StoredAuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name?: string, dateOfBirth?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StoredAuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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

        // Removed getCurrentUser call to avoid 404 error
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
    async (email: string, password: string, name?: string, dateOfBirth?: string) => {
      try {
        console.log('[AUTH DEBUG] Calling register API...');
        const response = await register(email, password, name, dateOfBirth);
        
        console.log('[AUTH DEBUG] Register successful, setting auth session...');
        await setAuthSession(response.token, response.user);
        
        console.log('[AUTH DEBUG] Session set, updating user state...');
        setUser(response.user);
        console.log('[AUTH DEBUG] State updated!');
      } catch (err) {
        console.error('[AUTH DEBUG] Error caught inside signUp:', err);
        throw err;
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    await clearAuthSession();
    await clearSyncState();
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
    return error.message;
  }
  return 'Something went wrong';
}
