import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { getHealthProvider } from '../integrations';
import { healthSyncService } from '../services/sync/HealthSyncService';
import type { SyncStatus } from '../types/api';
import type { DashboardMetrics, HealthPermissionStatus } from '../types/health';
import { getSourceById } from '../config/healthSources';

interface UseHealthDataResult {
  metrics: DashboardMetrics;
  permissionStatus: HealthPermissionStatus;
  syncStatus: SyncStatus;
  isLoading: boolean;
  isRefreshing: boolean;
  isSyncing: boolean;
  error: string | null;
  selectedSourceId: string;
  setSelectedSourceId: (id: string) => void;
  requestPermissions: () => Promise<void>;
  refresh: () => Promise<void>;
  syncNow: () => Promise<void>;
}

const defaultPermissionStatus: HealthPermissionStatus = {
  isAvailable: Platform.OS === 'ios' || Platform.OS === 'android',
  isAuthorized: false,
  platform:
    Platform.OS === 'ios'
      ? 'ios'
      : Platform.OS === 'android'
        ? 'android'
        : 'unsupported',
};

const emptyMetrics: DashboardMetrics = {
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

/** Minimum interval between fetches to prevent rapid-fire re-renders (ms) */
const FETCH_THROTTLE_MS = 2000;

export function useHealthData(): UseHealthDataResult {
  const [metrics, setMetrics] = useState<DashboardMetrics>(emptyMetrics);
  const [permissionStatus, setPermissionStatus] =
    useState<HealthPermissionStatus>(defaultPermissionStatus);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    lastSyncedAt: null,
    lastAttemptAt: null,
    status: 'idle',
    inserted: 0,
    skippedDuplicates: 0,
    rejected: 0,
    error: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSourceId, setSelectedSourceId] = useState('all');

  // Throttle: track last successful fetch time
  const lastFetchRef = useRef<number>(0);
  const fetchInProgressRef = useRef<boolean>(false);

  const loadSyncStatus = useCallback(async () => {
    const status = await healthSyncService.getSyncStatus();
    setSyncStatus(status);
  }, []);

  const syncNow = useCallback(async () => {
    if (isSyncing) return; // Prevent double-sync
    setIsSyncing(true);
    try {
      const status = await healthSyncService.syncToBackend();
      setSyncStatus(status);

      if (status.status === 'success') {
        const source = getSourceById(selectedSourceId);
        const dashboardMetrics = await healthSyncService.fetchDashboardMetrics(
          source.packageNames ?? undefined,
        );
        setMetrics(dashboardMetrics);
        lastFetchRef.current = Date.now();
      }
    } catch (syncError) {
      setError(
        syncError instanceof Error ? syncError.message : 'Sync failed',
      );
    } finally {
      setIsSyncing(false);
    }
  }, [selectedSourceId, isSyncing]);

  const refresh = useCallback(async () => {
    // Throttle: skip if another fetch is in progress or was just done
    if (fetchInProgressRef.current) return;
    const now = Date.now();
    if (now - lastFetchRef.current < FETCH_THROTTLE_MS) return;

    fetchInProgressRef.current = true;

    const provider = getHealthProvider();
    if (!provider) {
      setMetrics(emptyMetrics);
      setPermissionStatus({
        isAvailable: false,
        isAuthorized: false,
        platform: 'unsupported',
      });
      fetchInProgressRef.current = false;
      return;
    }

    try {
      setError(null);
      const status = await provider.getPermissionStatus();
      setPermissionStatus(status);

      if (status.isAuthorized) {
        const source = getSourceById(selectedSourceId);
        const dashboardMetrics = await healthSyncService.fetchDashboardMetrics(
          source.packageNames ?? undefined,
        );
        setMetrics(dashboardMetrics);
        lastFetchRef.current = Date.now();
      } else {
        setMetrics(emptyMetrics);
      }

      await loadSyncStatus();
    } catch (refreshError) {
      setError(
        refreshError instanceof Error
          ? refreshError.message
          : 'Failed to load health data',
      );
    } finally {
      fetchInProgressRef.current = false;
    }
  }, [loadSyncStatus, selectedSourceId]);

  const requestPermissions = useCallback(async () => {
    const provider = getHealthProvider();
    if (!provider) {
      return;
    }

    setIsLoading(true);
    try {
      setError(null);
      const status = await provider.requestPermissions();
      setPermissionStatus(status);

      if (status.isAuthorized) {
        const source = getSourceById(selectedSourceId);
        const dashboardMetrics = await healthSyncService.fetchDashboardMetrics(
          source.packageNames ?? undefined,
        );
        setMetrics(dashboardMetrics);
        lastFetchRef.current = Date.now();
      }
    } catch (permissionError) {
      setError(
        permissionError instanceof Error
          ? permissionError.message
          : 'Failed to request permissions',
      );
    } finally {
      setIsLoading(false);
    }
  }, [selectedSourceId]);

  // Re-fetch when source changes
  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      setIsLoading(true);
      // Reset throttle on source change so we always fetch fresh data
      lastFetchRef.current = 0;
      await refresh();
      if (isMounted) {
        setIsLoading(false);
      }
    };

    load();

    return () => {
      isMounted = false;
    };
  }, [refresh]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    // Reset throttle for manual pull-to-refresh
    lastFetchRef.current = 0;
    await refresh();
    setIsRefreshing(false);
  }, [refresh]);

  return {
    metrics,
    permissionStatus,
    syncStatus,
    isLoading,
    isRefreshing,
    isSyncing,
    error,
    selectedSourceId,
    setSelectedSourceId,
    requestPermissions,
    refresh: handleRefresh,
    syncNow,
  };
}
