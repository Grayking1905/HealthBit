/**
 * HealthSyncService — Orchestrates the full sync pipeline
 *
 * Flow (from PRD §5.10.3):
 *   1. Read records from Health Connect / HealthKit via the provider
 *   2. Auto-register the health source with the backend if needed
 *   3. Transform records into the API payload format
 *   4. POST /health/sync to push records to the backend
 *   5. Store sync cursor (last recorded_at) for incremental sync
 *
 * Source: docs/prd.md §4.1 — "pull-then-push on a schedule"
 */

import { Platform } from 'react-native';
import {
  fetchBackendDashboard,
  registerHealthSource,
  syncHealthRecords as uploadHealthRecords,
  type SyncPayloadRecord,
  type SyncResponse,
} from '../api/healthApi';
import { getHealthProvider } from '../../integrations';
import {
  getSyncStatus,
  saveSyncStatus,
  setSyncCursor,
  getSyncCursor,
} from '../storage/syncStorage';
import type { SyncStatus } from '../../types/api';
import type { DashboardMetrics, HealthRecord } from '../../types/health';
import { toIsoString } from '../../utils/date';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SOURCE_ID_KEY = '@healthapp/registered_source_id';

export class HealthSyncService {
  /**
   * Ensure the health source is registered with the backend.
   * Returns the source_id for use in sync calls.
   * This is idempotent — re-registering returns the existing source.
   */
  private async ensureSourceRegistered(): Promise<string | null> {
    // Check if we already have a cached source_id
    const cached = await AsyncStorage.getItem(SOURCE_ID_KEY);
    if (cached) {
      return cached;
    }

    const platform: 'health_connect' | 'apple_health' =
      Platform.OS === 'android' ? 'health_connect' : 'apple_health';

    try {
      const response = await registerHealthSource(platform);
      await AsyncStorage.setItem(SOURCE_ID_KEY, response.id);
      return response.id;
    } catch (error) {
      console.warn('[HealthSync] Failed to register source:', error);
      return null;
    }
  }

  /**
   * Fetch dashboard metrics — tries backend first, falls back to local provider.
   * When dataOriginFilter is provided, skip backend (which doesn't filter by origin)
   * and go straight to local Health Connect with the filter applied.
   */
  async fetchDashboardMetrics(dataOriginFilter?: string[]): Promise<DashboardMetrics> {
    const provider = getHealthProvider();
    if (!provider) {
      return this.emptyMetrics();
    }

    // If filtering by specific app, go directly to local provider
    // because the backend doesn't store data origin info
    if (!dataOriginFilter) {
      try {
        const backendMetrics = await fetchBackendDashboard();
        if (this.hasMetrics(backendMetrics)) {
          return {
            ...this.emptyMetrics(),
            ...backendMetrics,
            stepHistory: backendMetrics.stepHistory ?? [],
            caloriesHistory: backendMetrics.caloriesHistory ?? [],
          };
        }
      } catch {
        // Fall back to local platform metrics when backend is unavailable.
      }
    }

    try {
      const localMetrics = await provider.fetchDashboardMetrics(dataOriginFilter);
      return {
        ...this.emptyMetrics(),
        ...localMetrics,
        stepHistory: localMetrics.stepHistory ?? [],
        caloriesHistory: localMetrics.caloriesHistory ?? [],
      };
    } catch {
      // If local provider also fails, return safe empty state
      return this.emptyMetrics();
    }
  }

  /**
   * Fetch recent records from the local health platform
   */
  async fetchRecentRecords(limit = 50): Promise<HealthRecord[]> {
    const provider = getHealthProvider();
    if (!provider) {
      return [];
    }

    return provider.fetchRecentRecords(limit);
  }

  /**
   * THE CORE SYNC METHOD — reads from Health Connect/HealthKit and pushes to backend
   *
   * Steps:
   * 1. Fetch records from the local health platform provider
   * 2. Register/retrieve the source_id from the backend
   * 3. Transform HealthRecord[] → SyncPayloadRecord[]
   * 4. POST /health/sync with the batch
   * 5. Update local sync status and cursor
   */
  async syncToBackend(): Promise<SyncStatus> {
    const previous = await getSyncStatus();
    const attemptAt = toIsoString(new Date());

    // Mark as syncing
    const syncingStatus: SyncStatus = {
      ...previous,
      lastAttemptAt: attemptAt,
      status: 'syncing',
      error: null,
    };
    await saveSyncStatus(syncingStatus);

    try {
      // ── Step 1: Fetch records from Health Connect / HealthKit ──────────────
      const provider = getHealthProvider();
      if (!provider) {
        throw new Error('No health platform available on this device');
      }

      const permissionStatus = await provider.getPermissionStatus();
      if (!permissionStatus.isAuthorized) {
        throw new Error('Health data permissions not granted. Please connect your health platform first.');
      }

      const records = await provider.fetchRecentRecords(200);
      if (records.length === 0) {
        const noDataStatus: SyncStatus = {
          lastSyncedAt: attemptAt,
          lastAttemptAt: attemptAt,
          status: 'success',
          inserted: 0,
          skippedDuplicates: 0,
          rejected: 0,
          error: null,
        };
        await saveSyncStatus(noDataStatus);
        return noDataStatus;
      }

      // ── Step 2: Ensure source is registered ───────────────────────────────
      const sourceId = await this.ensureSourceRegistered();
      if (!sourceId) {
        throw new Error('Failed to register health source with backend');
      }

      // ── Step 3: Transform records to API format ───────────────────────────
      const payload: SyncPayloadRecord[] = records.map(record => ({
        metric_type: record.metricType,
        value: record.value,
        unit: record.unit,
        recorded_at: record.startTime,
        raw_payload: record.metadata ?? undefined,
      }));

      // ── Step 4: Push to backend ───────────────────────────────────────────
      const result: SyncResponse = await uploadHealthRecords(sourceId, payload);

      // ── Step 5: Update sync cursor and status ─────────────────────────────
      await setSyncCursor(result.synced_at);

      const successStatus: SyncStatus = {
        lastSyncedAt: result.synced_at,
        lastAttemptAt: attemptAt,
        status: 'success',
        inserted: result.inserted,
        skippedDuplicates: result.skipped_duplicates,
        rejected: result.rejected.length,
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

  /**
   * Clear cached source ID (used on logout)
   */
  async clearSourceCache(): Promise<void> {
    await AsyncStorage.removeItem(SOURCE_ID_KEY);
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
      stepHistory: [],
      caloriesHistory: [],
      heartRate: null,
      heartRateHistory: [],
      sleepHours: null,
      sleepStages: [],
      sleepHistory: [],
      spo2: null,
      spo2History: [],
      exerciseMinutes: null,
      exerciseHistory: [],
      lastUpdated: null,
    };
  }
}

export const healthSyncService = new HealthSyncService();
