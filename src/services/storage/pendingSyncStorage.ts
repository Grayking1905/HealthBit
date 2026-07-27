import AsyncStorage from '@react-native-async-storage/async-storage';

import type { HealthRecord } from '../../types/health';

const PENDING_SYNC_KEY = '@healthapp/pending_sync_records';

export async function getPendingRecords(): Promise<HealthRecord[]> {
  const raw = await AsyncStorage.getItem(PENDING_SYNC_KEY);
  return raw ? (JSON.parse(raw) as HealthRecord[]) : [];
}

export async function savePendingRecords(records: HealthRecord[]): Promise<void> {
  if (records.length === 0) {
    await AsyncStorage.removeItem(PENDING_SYNC_KEY);
    return;
  }

  await AsyncStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(records));
}

export async function clearPendingRecords(): Promise<void> {
  await AsyncStorage.removeItem(PENDING_SYNC_KEY);
}

export function mergeRecordsById(
  ...groups: HealthRecord[][]
): HealthRecord[] {
  const map = new Map<string, HealthRecord>();

  for (const group of groups) {
    for (const record of group) {
      map.set(record.id, record);
    }
  }

  return Array.from(map.values());
}
