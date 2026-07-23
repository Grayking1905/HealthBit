import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { SyncStatus } from '../../../types/api';
import { colors } from '../../../theme/colors';
import { formatRelativeTime } from '../../../utils/date';

interface SyncStatusCardProps {
  syncStatus: SyncStatus;
  isSyncing: boolean;
  onSyncNow: () => void;
}

function statusLabel(status: SyncStatus['status']): string {
  switch (status) {
    case 'syncing':
      return 'Syncing...';
    case 'success':
      return 'Synced';
    case 'error':
      return 'Sync failed';
    default:
      return 'Not synced yet';
  }
}

export function SyncStatusCard({
  syncStatus,
  isSyncing,
  onSyncNow,
}: SyncStatusCardProps) {
  const statusColor =
    syncStatus.status === 'error'
      ? colors.error
      : syncStatus.status === 'success'
        ? colors.success
        : colors.textMuted;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Backend Sync</Text>
        <Text style={[styles.status, { color: statusColor }]}>
          {isSyncing ? 'Syncing...' : statusLabel(syncStatus.status)}
        </Text>
      </View>

      <Text style={styles.meta}>
        Last synced: {formatRelativeTime(syncStatus.lastSyncedAt)}
      </Text>
      <Text style={styles.meta}>
        Last attempt: {formatRelativeTime(syncStatus.lastAttemptAt)}
      </Text>

      {syncStatus.status === 'success' ? (
        <Text style={styles.meta}>
          Uploaded {syncStatus.accepted} new, updated {syncStatus.updated},
          skipped {syncStatus.skipped}
          {syncStatus.conflicts > 0
            ? `, ${syncStatus.conflicts} conflicts`
            : ''}
        </Text>
      ) : null}

      {syncStatus.error ? (
        <Text style={styles.error}>{syncStatus.error}</Text>
      ) : null}

      <Pressable
        style={[styles.button, isSyncing && styles.buttonDisabled]}
        onPress={onSyncNow}
        disabled={isSyncing}>
        <Text style={styles.buttonText}>
          {isSyncing ? 'Syncing...' : 'Sync now'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  status: {
    fontSize: 13,
    fontWeight: '600',
  },
  meta: {
    fontSize: 13,
    color: colors.textMuted,
  },
  error: {
    fontSize: 13,
    color: colors.error,
  },
  button: {
    marginTop: 8,
    backgroundColor: colors.primaryDark,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
