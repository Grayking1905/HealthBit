import {
  fetchBackendDashboard,
  syncHealthRecords as uploadHealthRecords,
} from '../api/healthApi';
import { getHealthProvider } from '../../integrations';
import {
  clearPendingRecords,
  getPendingRecords,
  mergeRecordsById,
  savePendingRecords,
} from '../storage/pendingSyncStorage';
import {
  getSyncCursor,
  getSyncStatus,
  saveSyncStatus,
  setSyncCursor,
} from '../storage/syncStorage';
import type { SyncStatus } from '../../types/api';
import type { DashboardMetrics, HealthRecord } from '../../types/health';
import { startOfToday, toIsoString } from '../../utils/date';

function isNetworkError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  return (
    error.message.includes('Network request failed') ||
    error.message.includes('Failed to fetch') ||
    error.message.includes('fetch')
  );
}

export class HealthSyncService {
  async fetchDashboardMetrics(): Promise<DashboardMetrics> {
    const provider = getHealthProvider();
    if (!provider) {
      return this.emptyMetrics();
    }

    try {
      const backendMetrics = await fetchBackendDashboard();
      if (this.hasMetrics(backendMetrics)) {
        return backendMetrics;
      }
    } catch {
      // Fall back to local platform metrics when backend is unavailable.
    }

    return provider.fetchDashboardMetrics();
  }

  async fetchRecentRecords(limit = 50): Promise<HealthRecord[]> {
    const provider = getHealthProvider();
    if (!provider) {
      return [];
    }

    return provider.fetchRecentRecords(limit);
  }

  async syncToBackend(): Promise<SyncStatus> {
    const previous = await getSyncStatus();
    const attemptAt = toIsoString(new Date());

    const syncingStatus: SyncStatus = {
      ...previous,
      lastAttemptAt: attemptAt,
      status: 'syncing',
      error: null,
    };
    await saveSyncStatus(syncingStatus);

    try {
      const records = await this.collectRecordsForSync();
      const payload = records.map(record => ({
        ...record,
        syncedAt: toIsoString(new Date()),
      }));

      const result = await uploadHealthRecords(payload);
      await setSyncCursor(result.syncedAt);
      await clearPendingRecords();

      const successStatus: SyncStatus = {
        lastSyncedAt: result.syncedAt,
        lastAttemptAt: attemptAt,
        status: 'success',
        accepted: result.accepted,
        updated: result.updated,
        skipped: result.skipped,
        conflicts: result.conflicts.length,
        error: null,
      };
      await saveSyncStatus(successStatus);
      return successStatus;
    } catch (error) {
      if (isNetworkError(error)) {
        const records = await this.collectRecordsForSync();
        await savePendingRecords(records);
      }

      const errorStatus: SyncStatus = {
        ...previous,
        lastAttemptAt: attemptAt,
        status: 'error',
        error:
          error instanceof Error ? error.message : 'Backend sync failed',
      };
      await saveSyncStatus(errorStatus);
      return errorStatus;
    }
  }

  async getSyncStatus(): Promise<SyncStatus> {
    const status = await getSyncStatus();
    const pending = await getPendingRecords();

    if (pending.length > 0 && status.status !== 'syncing') {
      return {
        ...status,
        error: status.error ?? `${pending.length} records waiting to upload`,
      };
    }

    return status;
  }

  private async collectRecordsForSync(): Promise<HealthRecord[]> {
    const [cursor, pending, fresh] = await Promise.all([
      getSyncCursor(),
      getPendingRecords(),
      this.fetchRecentRecords(100),
    ]);

    const merged = mergeRecordsById(pending, fresh);

    if (!cursor) {
      return merged;
    }

    const todayStepsId = `steps-${startOfToday().toISOString().slice(0, 10)}`;

    return merged.filter(
      record =>
        record.id === todayStepsId ||
        record.startTime >= cursor ||
        (record.endTime ?? record.startTime) >= cursor,
    );
  }

  private hasMetrics(metrics: DashboardMetrics): boolean {
    return (
      metrics.steps !== null ||
      metrics.heartRate !== null ||
      metrics.sleepHours !== null
    );
  }

  private emptyMetrics(): DashboardMetrics {
    return {
      steps: null,
      heartRate: null,
      sleepHours: null,
      lastUpdated: null,
    };
  }
}

export const healthSyncService = new HealthSyncService();
