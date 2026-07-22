import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { MetricCard } from './components/MetricCard';
import { SyncStatusCard } from './components/SyncStatusCard';
import { useAuth } from '../../context/AuthContext';
import { useHealthData } from '../../hooks/useHealthData';
import { colors } from '../../theme/colors';
import { formatRelativeTime, formatSleepDuration } from '../../utils/date';

export function DashboardScreen() {
  const { user, signOut } = useAuth();
  const {
    metrics,
    permissionStatus,
    syncStatus,
    isLoading,
    isRefreshing,
    isSyncing,
    error,
    requestPermissions,
    refresh,
    syncNow,
  } = useHealthData();

  const platformLabel =
    permissionStatus.platform === 'ios' ? 'Apple Health' : 'Health Connect';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={refresh} />
      }>
      <View style={styles.header}>
        <Text style={styles.heading}>Health Dashboard</Text>
        <Text style={styles.subheading}>
          {user?.name ?? user?.email} · synced from {platformLabel}
        </Text>
      </View>

      <SyncStatusCard
        syncStatus={syncStatus}
        isSyncing={isSyncing}
        onSyncNow={syncNow}
      />

      {!permissionStatus.isAuthorized ? (
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Connect your health data</Text>
          <Text style={styles.bannerText}>
            Grant access to read steps, heart rate, and sleep from{' '}
            {platformLabel}. Wearables sync through the platform automatically.
          </Text>
          <Pressable style={styles.button} onPress={requestPermissions}>
            <Text style={styles.buttonText}>Connect {platformLabel}</Text>
          </Pressable>
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.primary} />
      ) : (
        <View style={styles.grid}>
          <MetricCard
            title="Steps Today"
            value={metrics.steps?.toLocaleString() ?? '--'}
            subtitle="Activity"
            accentColor={colors.primary}
          />
          <MetricCard
            title="Heart Rate"
            value={metrics.heartRate?.toString() ?? '--'}
            unit="bpm"
            subtitle="Latest reading"
            accentColor={colors.error}
          />
          <MetricCard
            title="Sleep"
            value={formatSleepDuration(metrics.sleepHours)}
            subtitle="Most recent session"
            accentColor="#4338CA"
          />
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerLabel}>Data last updated</Text>
        <Text style={styles.footerValue}>
          {formatRelativeTime(metrics.lastUpdated)}
        </Text>
        <Text style={styles.footerHint}>
          Platform:{' '}
          {Platform.OS === 'ios' ? 'iOS / HealthKit' : 'Android / Health Connect'}
        </Text>
        <Pressable onPress={signOut}>
          <Text style={styles.signOut}>Sign out</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    gap: 16,
  },
  header: {
    marginBottom: 8,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
  },
  subheading: {
    marginTop: 6,
    fontSize: 15,
    color: colors.textMuted,
  },
  banner: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bannerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  bannerText: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textMuted,
    marginBottom: 16,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  grid: {
    gap: 16,
  },
  footer: {
    marginTop: 8,
    padding: 16,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  footerLabel: {
    fontSize: 12,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  footerValue: {
    marginTop: 4,
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  footerHint: {
    marginTop: 8,
    fontSize: 12,
    color: colors.textMuted,
  },
  signOut: {
    marginTop: 12,
    color: colors.error,
    fontWeight: '600',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: {
    color: colors.error,
    fontSize: 14,
  },
});
