/**
 * SummaryCard — Home screen metric card
 * Source: docs/frontend.md §7.6, pages.md A3
 *
 * Shows metric label, value (monospace), unit, and sparkline.
 * Tinted by the metric's accent color. Tappable → MetricDetail.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CleanCard } from './CleanCard';
import { Sparkline } from './Sparkline';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';

interface SummaryCardProps {
  title: string;
  value: string;
  unit?: string;
  accentColor: string;
  sparklineData?: number[];
  onPress?: () => void;
}

export function SummaryCard({
  title,
  value,
  unit,
  accentColor,
  sparklineData,
  onPress,
}: SummaryCardProps) {
  const { colors } = useTheme();

  return (
    <CleanCard
      onPress={onPress}
      accentColor={accentColor}
      style={styles.card}>
      {/* Accent dot */}
      <View style={[styles.dot, { backgroundColor: accentColor }]} />
      <Text style={[styles.title, { color: colors.inkSecondary }]}>
        {title}
      </Text>
      <View style={styles.valueRow}>
        <Text style={[styles.value, { color: colors.inkPrimary }]}>
          {value}
        </Text>
        {unit ? (
          <Text style={[styles.unit, { color: colors.inkSecondary }]}>
            {unit}
          </Text>
        ) : null}
      </View>
      {sparklineData && sparklineData.length >= 2 ? (
        <View style={styles.sparkline}>
          <Sparkline data={sparklineData} color={accentColor} width={100} height={28} />
        </View>
      ) : null}
    </CleanCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    flex: 1,
    minHeight: 120,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 8,
  },
  title: {
    ...typography.caption,
    fontWeight: '600',
    marginBottom: 6,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  value: {
    ...typography.dataLarge,
  },
  unit: {
    ...typography.caption,
    marginBottom: 4,
  },
  sparkline: {
    marginTop: 8,
  },
});
