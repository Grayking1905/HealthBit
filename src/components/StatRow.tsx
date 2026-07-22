/**
 * StatRow — Current / Avg / Min / Max values
 * Source: docs/frontend.md §7.7
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';

interface StatRowProps {
  current: string;
  avg: string;
  min: string;
  max: string;
  unit?: string;
}

export function StatRow({ current, avg, min, max, unit }: StatRowProps) {
  const { colors } = useTheme();
  const items = [
    { label: 'Current', value: current },
    { label: 'Avg', value: avg },
    { label: 'Min', value: min },
    { label: 'Max', value: max },
  ];

  return (
    <View style={styles.container}>
      {items.map(item => (
        <View key={item.label} style={styles.item}>
          <Text style={[styles.label, { color: colors.inkSecondary }]}>
            {item.label}
          </Text>
          <Text style={[styles.value, { color: colors.inkPrimary }]}>
            {item.value}
            {unit ? (
              <Text style={[styles.unit, { color: colors.inkSecondary }]}>
                {' '}{unit}
              </Text>
            ) : null}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  item: {
    alignItems: 'center',
    flex: 1,
  },
  label: {
    ...typography.caption,
    marginBottom: 4,
  },
  value: {
    ...typography.dataSmall,
  },
  unit: {
    ...typography.caption,
  },
});
