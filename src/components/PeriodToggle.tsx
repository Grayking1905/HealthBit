/**
 * PeriodToggle — Segmented pill control
 * Source: docs/frontend.md §7.7
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { palette } from '../theme/colors';

export type Period = 'Day' | 'Week' | 'Month' | '3mo';

interface PeriodToggleProps {
  selected: Period;
  onSelect: (period: Period) => void;
}

const periods: Period[] = ['Day', 'Week', 'Month', '3mo'];

export function PeriodToggle({ selected, onSelect }: PeriodToggleProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.border }]}>
      {periods.map(period => {
        const isActive = period === selected;
        return (
          <Pressable
            key={period}
            style={[
              styles.pill,
              isActive && { backgroundColor: palette.accentActivity },
            ]}
            onPress={() => onSelect(period)}>
            <Text
              style={[
                styles.label,
                { color: isActive ? palette.white : colors.inkSecondary },
              ]}>
              {period}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  pill: {
    flex: 1,
    borderRadius: 999,
    paddingVertical: 8,
    alignItems: 'center',
  },
  label: {
    ...typography.caption,
    fontWeight: '600',
  },
});
