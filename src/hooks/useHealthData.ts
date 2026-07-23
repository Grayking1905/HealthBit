import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { useAuth } from '../context/AuthContext';
import { getHealthProvider } from '../integrations';
import { healthSyncService } from '../services/sync/HealthSyncService';
import type { SyncStatus } from '../types/api';
import type { DashboardMetrics, HealthPermissionStatus } from '../types/health';

interface UseHealthDataResult {
  metrics: DashboardMetrics;
  permissionStatus: HealthPermissionStatus;
  syncStatus: SyncStatus;
  isLoading: boolean;
  isRefreshing: boolean;
  isSyncing: boolean;
  error: string | null;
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
  heartRate: null,
  sleepHours: null,
  lastUpdated: null,
};

export function useHealthData(): UseHealthDataResult {
  const { isAuthenticated } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics>(emptyMetrics);
  const [permissionStatus, setPermissionStatus] =
    useState<HealthPermissionStatus>(defaultPermissionStatus);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    lastSyncedAt: null,
    lastAttemptAt: null,
    status: 'idle',
    accepted: 0,
    updated: 0,
    skipped: 0,
    conflicts: 0,
    error: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSyncStatus = useCallback(async () => {
    const status = await healthSyncService.getSyncStatus();
    setSyncStatus(status);
  }, []);

  const syncNow = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }

    setIsSyncing(true);
    try {
      const status = await healthSyncService.syncToBackend();
      setSyncStatus(status);

      if (status.status === 'success') {
        const dashboardMetrics = await healthSyncService.fetchDashboardMetrics();
        setMetrics(dashboardMetrics);
      }
    } catch (syncError) {
      setError(
        syncError instanceof Error ? syncError.message : 'Sync failed',
      );
    } finally {
      setIsSyncing(false);
    }
  }, [isAuthenticated]);

  const refresh = useCallback(async () => {
    const provider = getHealthProvider();
    if (!provider) {
      setMetrics(emptyMetrics);
      setPermissionStatus({
        isAvailable: false,
        isAuthorized: false,
        platform: 'unsupported',
      });
      return;
    }

    try {
      setError(null);
      const status = await provider.getPermissionStatus();
      setPermissionStatus(status);

      if (status.isAuthorized) {
        const dashboardMetrics = await healthSyncService.fetchDashboardMetrics();
        setMetrics(dashboardMetrics);

        if (isAuthenticated) {
          await syncNow();
        }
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
    }
  }, [isAuthenticated, loadSyncStatus, syncNow]);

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
        const dashboardMetrics = await healthSyncService.fetchDashboardMetrics();
        setMetrics(dashboardMetrics);

        if (isAuthenticated) {
          await syncNow();
        }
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
  }, [isAuthenticated, syncNow]);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      setIsLoading(true);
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
    requestPermissions,
    refresh: handleRefresh,
    syncNow,
  };
}
