/**
 * ToggleRow — Label + Switch component
 * Source: docs/frontend.md §7.5, pages.md Shared Components
 */

import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { palette } from '../theme/colors';

interface ToggleRowProps {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  accentColor?: string;
  subtitle?: string;
}

export function ToggleRow({
  label,
  value,
  onValueChange,
  accentColor,
  subtitle,
}: ToggleRowProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <View style={styles.labelContainer}>
        {accentColor && (
          <View style={[styles.dot, { backgroundColor: accentColor }]} />
        )}
        <View>
          <Text style={[styles.label, { color: colors.inkPrimary }]}>
            {label}
          </Text>
          {subtitle && (
            <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: accentColor || palette.accentActivity }}
        thumbColor={palette.white}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  label: {
    ...typography.body,
  },
  subtitle: {
    ...typography.caption,
    marginTop: 2,
  },
});
