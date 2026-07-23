export interface SyncStatus {
  lastSyncedAt: string | null;
  lastAttemptAt: string | null;
  status: 'idle' | 'syncing' | 'success' | 'error';
  accepted: number;
  updated: number;
  skipped: number;
  conflicts: number;
  error: string | null;
}

export interface SyncRecordsResult {
  accepted: number;
  updated: number;
  skipped: number;
  conflicts: Array<{
    clientRecordId: string;
    reason: string;
  }>;
  syncedAt: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}
