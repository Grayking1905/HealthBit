import { apiRequest } from './client';
import type { AuthResponse } from '../../types/api';

export async function register(
  email: string,
  password: string,
  name?: string,
  dateOfBirth?: string,
): Promise<AuthResponse> {
  const response = await apiRequest<any>('/auth/register', {
    method: 'POST',
    body: { email, password, full_name: name, date_of_birth: dateOfBirth },
    authenticated: false,
  });
  return {
    user: response.user,
    token: response.access_token,
  };
}

export async function login(
  email: string,
  password: string,
): Promise<AuthResponse> {
  const response = await apiRequest<any>('/auth/login', {
    method: 'POST',
    body: { email, password },
    authenticated: false,
  });
  return {
    user: response.user,
    token: response.access_token,
  };
}

export async function getCurrentUser(): Promise<AuthResponse['user']> {
  const response = await apiRequest<{ user: AuthResponse['user'] }>('/auth/me');
  return response.user;
}
