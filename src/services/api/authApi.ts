import { apiRequest } from './client';
import type { AuthResponse } from '../../types/api';

export async function register(
  email: string,
  password: string,
  name?: string,
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: { email, password, name },
    authenticated: false,
  });
}

export async function login(
  email: string,
  password: string,
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
    authenticated: false,
  });
}

export async function getCurrentUser(): Promise<AuthResponse['user']> {
  const response = await apiRequest<{ user: AuthResponse['user'] }>('/auth/me');
  return response.user;
}
