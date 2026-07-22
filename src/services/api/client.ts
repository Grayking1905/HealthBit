import { API_BASE_URL } from '../../config/api';
import { getAuthToken } from '../storage/authStorage';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  authenticated?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (options.authenticated !== false) {
    const token = await getAuthToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  let payload: any = {};
  try {
    payload = await response.json();
  } catch (err) {
    // Ignore JSON parse errors for empty or non-JSON responses
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    if (payload?.error) {
      if (typeof payload.error === 'string') {
        message = payload.error;
      } else if (typeof payload.error.message === 'string') {
        message = payload.error.message;
      }
    }
    throw new ApiError(message, response.status);
  }

  return payload as T;
}
