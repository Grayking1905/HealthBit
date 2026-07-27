export interface SyncStatus {
  lastSyncedAt: string | null;
  lastAttemptAt: string | null;
  status: 'idle' | 'syncing' | 'success' | 'error';
  inserted: number;
  skippedDuplicates: number;
  rejected: number;
  error: string | null;
}

/** Response from POST /health/sync */
export interface SyncResponse {
  inserted: number;
  skipped_duplicates: number;
  rejected: Array<{
    metric_type: string;
    recorded_at: string;
    reason: string;
  }>;
  synced_at: string;
}

/** Legacy compat — keep SyncRecordsResult for any remaining references */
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
  access_token?: string;
  refresh_token?: string;
}
