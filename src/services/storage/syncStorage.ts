import AsyncStorage from '@react-native-async-storage/async-storage';

import type { SyncStatus } from '../../types/api';

const SYNC_STATUS_KEY = '@healthapp/sync_status';
const SYNC_CURSOR_KEY = '@healthapp/sync_cursor';

const defaultSyncStatus: SyncStatus = {
  lastSyncedAt: null,
  lastAttemptAt: null,
  status: 'idle',
  accepted: 0,
  updated: 0,
  skipped: 0,
  conflicts: 0,
  error: null,
};

export async function getSyncStatus(): Promise<SyncStatus> {
  const raw = await AsyncStorage.getItem(SYNC_STATUS_KEY);
  return raw ? { ...defaultSyncStatus, ...(JSON.parse(raw) as SyncStatus) } : defaultSyncStatus;
}

export async function saveSyncStatus(status: SyncStatus): Promise<void> {
  await AsyncStorage.setItem(SYNC_STATUS_KEY, JSON.stringify(status));
}

export async function getSyncCursor(): Promise<string | null> {
  return AsyncStorage.getItem(SYNC_CURSOR_KEY);
}

export async function setSyncCursor(cursor: string): Promise<void> {
  await AsyncStorage.setItem(SYNC_CURSOR_KEY, cursor);
}

export async function clearSyncState(): Promise<void> {
  await AsyncStorage.removeMany([SYNC_STATUS_KEY, SYNC_CURSOR_KEY]);
}
