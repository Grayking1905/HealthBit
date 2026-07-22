/**
 * ConnectSourcesScreen — Manage connected platforms
 * Source: pages.md A6
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CleanCard } from '../components/CleanCard';
import { PrimaryButton } from '../components/PrimaryButton';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { palette } from '../theme/colors';
import { mockSources } from '../data/mockData';

export function ConnectSourcesScreen() {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
            Manage your connected health data sources
          </Text>

          {mockSources.map(source => (
            <CleanCard key={source.id} static>
              <View style={styles.sourceRow}>
                <View style={[styles.sourceIcon, { backgroundColor: palette.accentActivity + '20' }]}>
                  <Text style={styles.sourceIconText}>
                    {source.platform === 'ios' ? '🍎' : '💚'}
                  </Text>
                </View>
                <View style={styles.sourceInfo}>
                  <Text style={[styles.sourceName, { color: colors.inkPrimary }]}>
                    {source.name}
                  </Text>
                  <Text style={[styles.sourceStatus, { color: colors.inkSecondary }]}>
                    {source.connected ? `Connected · Last sync: ${source.lastSync}` : 'Not connected'}
                  </Text>
                </View>
                <View style={[styles.statusDot, {
                  backgroundColor: source.connected ? palette.success : palette.error,
                }]} />
              </View>
            </CleanCard>
          ))}

          <PrimaryButton
            title="+ Add Source"
            onPress={() => {}}
            style={styles.addButton}
          />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  content: { padding: 20, gap: 12 },
  subtitle: { ...typography.body },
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
  addButton: { marginTop: 8 },
});
