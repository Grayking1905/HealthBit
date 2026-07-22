import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_TOKEN_KEY = '@healthapp/auth_token';
const AUTH_USER_KEY = '@healthapp/auth_user';

export interface StoredAuthUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
}

export async function getAuthToken(): Promise<string | null> {
  return AsyncStorage.getItem(AUTH_TOKEN_KEY);
}

export async function setAuthSession(
  token: string,
  user: StoredAuthUser,
): Promise<void> {
  await AsyncStorage.multiSet([
    [AUTH_TOKEN_KEY, token],
    [AUTH_USER_KEY, JSON.stringify(user)],
  ]);
}

export async function getAuthUser(): Promise<StoredAuthUser | null> {
  const raw = await AsyncStorage.getItem(AUTH_USER_KEY);
  return raw ? (JSON.parse(raw) as StoredAuthUser) : null;
}

export async function clearAuthSession(): Promise<void> {
  await AsyncStorage.multiRemove([AUTH_TOKEN_KEY, AUTH_USER_KEY]);
}

export async function isAuthenticated(): Promise<boolean> {
  const token = await getAuthToken();
  return Boolean(token);
}
