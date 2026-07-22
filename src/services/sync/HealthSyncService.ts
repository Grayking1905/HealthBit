import {
  fetchBackendDashboard,
  syncHealthRecords as uploadHealthRecords,
} from '../api/healthApi';
import { getHealthProvider } from '../../integrations';
import {
  getSyncStatus,
  saveSyncStatus,
  setSyncCursor,
} from '../storage/syncStorage';
import type { SyncStatus } from '../../types/api';
import type { DashboardMetrics, HealthRecord } from '../../types/health';
import { toIsoString } from '../../utils/date';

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
      const records = await this.fetchRecentRecords(100);
      
      // In a real app, you would fetch the user's sources from the backend 
      // and match the platform (e.g. 'health_connect'). For this demo, we use 
      // the first seeded source.
      const sourceId = 1;

      const result = await uploadHealthRecords(sourceId, records);
      await setSyncCursor(result.syncedAt);

      const successStatus: SyncStatus = {
        lastSyncedAt: result.syncedAt,
        lastAttemptAt: attemptAt,
        status: 'success',
        accepted: result.accepted,
        updated: result.updated,
        skipped: result.skipped,
        error: null,
      };
      await saveSyncStatus(successStatus);
      return successStatus;
    } catch (error) {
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
    return getSyncStatus();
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
