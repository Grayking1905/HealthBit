/**
 * MiniTrendCard — Trends screen list row
 * Source: docs/frontend.md §7.8
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Sparkline } from './Sparkline';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';

interface MiniTrendCardProps {
  title: string;
  accentColor: string;
  sparklineData: number[];
  onPress?: () => void;
}

export function MiniTrendCard({
  title,
  accentColor,
  sparklineData,
  onPress,
}: MiniTrendCardProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: colors.border },
        pressed && styles.pressed,
      ]}>
      <View style={[styles.dot, { backgroundColor: accentColor }]} />
      <Text style={[styles.title, { color: colors.inkPrimary }]}>{title}</Text>
      <View style={styles.sparkline}>
        <Sparkline data={sparklineData} color={accentColor} width={60} height={24} />
      </View>
      <Text style={[styles.chevron, { color: colors.inkSecondary }]}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  pressed: {
    opacity: 0.7,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  title: {
    ...typography.body,
    flex: 1,
  },
  sparkline: {
    marginRight: 8,
  },
  chevron: {
    fontSize: 22,
    fontWeight: '300',
  },
});
