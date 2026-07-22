/**
 * ConnectHealthPlatformScreen — OS health permission request
 * Source: docs/frontend.md §7.4, pages.md A2.2
 */

import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { PrimaryButton } from '../components/PrimaryButton';
import { CleanCard } from '../components/CleanCard';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { palette } from '../theme/colors';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

interface ConnectHealthPlatformScreenProps {
  navigation: NativeStackNavigationProp<any>;
}

const METRICS_LIST = ['Steps', 'Heart Rate', 'Sleep', 'SpO₂', 'Weight', 'Blood Pressure'];
const platformName = Platform.OS === 'ios' ? 'Apple Health' : 'Health Connect';
const platformIcon = Platform.OS === 'ios' ? '🍎' : '💚';

export function ConnectHealthPlatformScreen({
  navigation,
}: ConnectHealthPlatformScreenProps) {
  const { colors } = useTheme();

  const handleConnect = () => {
    // In production: trigger OS health permission dialog
    navigation.navigate('ConsentSetup');
  };

  const handleSkip = () => {
    navigation.navigate('ConsentSetup');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <SafeAreaView style={styles.flex}>
        <View style={styles.content}>
          {/* Platform icon tile */}
          <View style={[styles.iconTile, { borderColor: colors.border }]}>
            <LinearGradient
              colors={['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.05)']}
              style={StyleSheet.absoluteFill}
            />
            <Text style={styles.platformIcon}>{platformIcon}</Text>
          </View>

          <Text style={[styles.title, { color: colors.inkPrimary }]}>
            Connect your phone's{'\n'}health data
          </Text>
          <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
            HealthBit reads from {platformName} to show your vitals. Your data stays on-device until you choose to sync.
          </Text>

          {/* Metrics checklist */}
          <CleanCard static style={styles.metricsList}>
            {METRICS_LIST.map((metric, index) => (
              <View
                key={metric}
                style={[
                  styles.metricRow,
                  index < METRICS_LIST.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.border,
                  },
                ]}>
                <Text style={[styles.checkmark, { color: palette.accentActivity }]}>✓</Text>
                <Text style={[styles.metricLabel, { color: colors.inkPrimary }]}>
                  {metric}
                </Text>
              </View>
            ))}
          </CleanCard>

          <View style={styles.actions}>
            <PrimaryButton
              title={`Connect ${platformName}`}
              onPress={handleConnect}
            />
            <Text
              style={[styles.skipText, { color: colors.inkSecondary }]}
              onPress={handleSkip}>
              Skip for now
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  content: {
    flex: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  iconTile: {
    width: 80,
    height: 80,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 8,
  },
  platformIcon: { fontSize: 40 },
  title: {
    ...typography.displayMedium,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    textAlign: 'center',
  },
  metricsList: {
    width: '100%',
    padding: 4,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  checkmark: {
    fontSize: 16,
    fontWeight: '700',
  },
  metricLabel: {
    ...typography.body,
  },
  actions: {
    width: '100%',
    gap: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  skipText: {
    ...typography.bodySmall,
    fontWeight: '600',
  },
});
