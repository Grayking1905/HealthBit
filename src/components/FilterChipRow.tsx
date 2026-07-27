/**
 * FilterChipRow — Horizontal scrollable filter pills
 * Source: docs/frontend.md §7.8
 */

import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { palette } from '../theme/colors';

interface FilterChipRowProps {
  chips: string[];
  selected: string;
  onSelect: (chip: string) => void;
}

export function FilterChipRow({ chips, selected, onSelect }: FilterChipRowProps) {
  const { colors } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}>
      {chips.map(chip => {
        const isActive = chip === selected;
        return (
          <Pressable
            key={chip}
            style={[
              styles.chip,
              {
                backgroundColor: isActive
                  ? palette.accentActivity
                  : colors.border,
                borderColor: isActive ? palette.accentActivity : colors.border,
              },
            ]}
            onPress={() => onSelect(chip)}>
            <Text
              style={[
                styles.label,
                { color: isActive ? palette.white : colors.inkSecondary },
              ]}>
              {chip}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  chip: {
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
  },
  label: {
    ...typography.caption,
    fontWeight: '600',
  },
});
