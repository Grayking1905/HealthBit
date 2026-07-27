/**
 * ConnectSourcesScreen — Manage connected platforms & sync controls
 * Source: pages.md A6
 *
 * Features:
 * - Shows connected health data sources with live status
 * - "Sync Now" button to manually trigger health data sync
 * - Auto-sync toggle with interval selector
 * - Live sync status feedback (last sync time, record counts, errors)
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CleanCard } from '../components/CleanCard';
import { PrimaryButton } from '../components/PrimaryButton';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { palette } from '../theme/colors';
import { healthSyncService } from '../services/sync/HealthSyncService';
import { syncScheduler, type SyncInterval } from '../services/sync/SyncScheduler';
import { getHealthProvider } from '../integrations';
import type { SyncStatus } from '../types/api';
import type { HealthPermissionStatus } from '../types/health';
import { formatRelativeTime } from '../utils/date';

const SYNC_INTERVALS: Array<{ label: string; value: SyncInterval }> = [
  { label: 'Manual', value: 'manual' },
  { label: '15 min', value: '15min' },
  { label: '30 min', value: '30min' },
  { label: '1 hour', value: '1hour' },
  { label: '4 hours', value: '4hours' },
];

export function ConnectSourcesScreen() {
  const { colors, radii } = useTheme();
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<HealthPermissionStatus | null>(null);
  const [selectedInterval, setSelectedInterval] = useState<SyncInterval>('manual');

  // Load initial state
  useEffect(() => {
    const load = async () => {
      const status = await healthSyncService.getSyncStatus();
      setSyncStatus(status);

      const provider = getHealthProvider();
      if (provider) {
        const perm = await provider.getPermissionStatus();
        setPermissionStatus(perm);
      }

      setSelectedInterval(syncScheduler.getInterval());
    };
    load();
  }, []);

  // Handle manual sync
  const handleSyncNow = useCallback(async () => {
    setIsSyncing(true);
    try {
      const status = await healthSyncService.syncToBackend();
      setSyncStatus(status);
    } catch (error) {
      console.error('[ConnectSources] Sync error:', error);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  // Handle connecting health platform
  const handleConnect = useCallback(async () => {
    const provider = getHealthProvider();
    if (!provider) {
      return;
    }

    const status = await provider.requestPermissions();
    setPermissionStatus(status);

    if (status.isAuthorized) {
      // Auto-trigger first sync after connecting
      handleSyncNow();
    }
  }, [handleSyncNow]);

  // Handle interval change
  const handleIntervalChange = useCallback((interval: SyncInterval) => {
    setSelectedInterval(interval);
    syncScheduler.start(interval, (status) => {
      setSyncStatus(status);
    });
  }, []);

  const isConnected = permissionStatus?.isAuthorized ?? false;
  const platformName = permissionStatus?.platform === 'ios' ? 'Apple HealthKit' : 'Health Connect';
  const platformIcon = permissionStatus?.platform === 'ios' ? '🍎' : '💚';

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
            Manage your connected health data sources
          </Text>

          {/* ── Health Platform Connection Card ────────────────────────────── */}
          <CleanCard static>
            <View style={styles.sourceRow}>
              <View style={[styles.sourceIcon, { backgroundColor: palette.accentActivity + '20' }]}>
                <Text style={styles.sourceIconText}>{platformIcon}</Text>
              </View>
              <View style={styles.sourceInfo}>
                <Text style={[styles.sourceName, { color: colors.inkPrimary }]}>
                  {platformName}
                </Text>
                <Text style={[styles.sourceStatus, { color: colors.inkSecondary }]}>
                  {isConnected
                    ? `Connected · Last sync: ${formatRelativeTime(syncStatus?.lastSyncedAt ?? null)}`
                    : 'Not connected'}
                </Text>
              </View>
              <View style={[styles.statusDot, {
                backgroundColor: isConnected ? palette.success : palette.error,
              }]} />
            </View>

            {!isConnected && (
              <PrimaryButton
                title="Connect"
                onPress={handleConnect}
                style={styles.connectButton}
              />
            )}
          </CleanCard>

          {/* ── Sync Controls Card ────────────────────────────────────────── */}
          {isConnected && (
            <CleanCard static>
              <Text style={[styles.sectionTitle, { color: colors.inkPrimary }]}>
                Sync Controls
              </Text>

              {/* Sync Now Button */}
              <PrimaryButton
                title={isSyncing ? 'Syncing...' : '🔄 Sync Now'}
                onPress={handleSyncNow}
                isLoading={isSyncing}
                style={styles.syncButton}
              />

              {/* Auto-Sync Interval Selector */}
              <Text style={[styles.intervalLabel, { color: colors.inkSecondary }]}>
                Auto-sync interval
              </Text>
              <View style={styles.intervalRow}>
                {SYNC_INTERVALS.map(({ label, value }) => (
                  <Pressable
                    key={value}
                    onPress={() => handleIntervalChange(value)}
                    style={[
                      styles.intervalChip,
                      {
                        backgroundColor: selectedInterval === value
                          ? colors.primary
                          : colors.surfaceElevated + '60',
                        borderRadius: radii.md,
                      },
                    ]}>
                    <Text style={[
                      styles.intervalChipText,
                      {
                        color: selectedInterval === value ? '#FFFFFF' : colors.inkSecondary,
                      },
                    ]}>
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </CleanCard>
          )}

          {/* ── Sync Status Card ──────────────────────────────────────────── */}
          {syncStatus && syncStatus.status !== 'idle' && (
            <CleanCard static>
              <Text style={[styles.sectionTitle, { color: colors.inkPrimary }]}>
                Last Sync Result
              </Text>

              {/* Status Badge */}
              <View style={styles.statusRow}>
                <View style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      syncStatus.status === 'success' ? palette.success + '20' :
                      syncStatus.status === 'error' ? palette.error + '20' :
                      syncStatus.status === 'syncing' ? colors.primary + '20' :
                      colors.surfaceElevated,
                  },
                ]}>
                  {syncStatus.status === 'syncing' ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Text style={styles.statusEmoji}>
                      {syncStatus.status === 'success' ? '✅' : syncStatus.status === 'error' ? '❌' : '⏳'}
                    </Text>
                  )}
                  <Text style={[styles.statusText, { color: colors.inkPrimary }]}>
                    {syncStatus.status === 'success' ? 'Sync successful' :
                     syncStatus.status === 'error' ? 'Sync failed' :
                     syncStatus.status === 'syncing' ? 'Syncing...' : 'Idle'}
                  </Text>
                </View>
              </View>

              {/* Sync Metrics */}
              {syncStatus.status === 'success' && (
                <View style={styles.metricsGrid}>
                  <View style={styles.metricItem}>
                    <Text style={[styles.metricValue, { color: palette.success }]}>
                      {syncStatus.inserted}
                    </Text>
                    <Text style={[styles.metricLabel, { color: colors.inkSecondary }]}>
                      Inserted
                    </Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={[styles.metricValue, { color: colors.primary }]}>
                      {syncStatus.skippedDuplicates}
                    </Text>
                    <Text style={[styles.metricLabel, { color: colors.inkSecondary }]}>
                      Duplicates
                    </Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={[styles.metricValue, { color: palette.error }]}>
                      {syncStatus.rejected}
                    </Text>
                    <Text style={[styles.metricLabel, { color: colors.inkSecondary }]}>
                      Rejected
                    </Text>
                  </View>
                </View>
              )}

              {/* Error Message */}
              {syncStatus.status === 'error' && syncStatus.error && (
                <Text style={[styles.errorText, { color: palette.error }]}>
                  {syncStatus.error}
                </Text>
              )}

              {/* Timestamps */}
              <View style={styles.timestampRow}>
                <Text style={[styles.timestampLabel, { color: colors.inkSecondary }]}>
                  Last synced: {formatRelativeTime(syncStatus.lastSyncedAt)}
                </Text>
                <Text style={[styles.timestampLabel, { color: colors.inkSecondary }]}>
                  Last attempt: {formatRelativeTime(syncStatus.lastAttemptAt)}
                </Text>
              </View>
            </CleanCard>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  content: { padding: 20, gap: 16 },
  subtitle: { ...typography.body, marginBottom: 4 },
  sourceRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  sourceIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceIconText: { fontSize: 22 },
  sourceInfo: { flex: 1 },
  sourceName: { ...typography.bodyBold },
  sourceStatus: { ...typography.caption, marginTop: 2 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  connectButton: { marginTop: 14 },
  sectionTitle: {
    ...typography.bodyBold,
    fontSize: 16,
    marginBottom: 12,
  },
  syncButton: { marginBottom: 16 },
  intervalLabel: {
    ...typography.caption,
    marginBottom: 8,
  },
  intervalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  intervalChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  intervalChipText: {
    ...typography.caption,
    fontWeight: '600',
  },
  statusRow: { marginBottom: 12 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusEmoji: { fontSize: 16 },
  statusText: {
    ...typography.bodyBold,
    fontSize: 14,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  metricLabel: {
    ...typography.caption,
    marginTop: 4,
  },
  errorText: {
    ...typography.caption,
    marginBottom: 12,
    padding: 10,
    borderRadius: 8,
  },
  timestampRow: {
    gap: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  timestampLabel: {
    ...typography.caption,
    fontSize: 11,
  },
});
