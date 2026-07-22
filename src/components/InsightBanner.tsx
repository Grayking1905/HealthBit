/**
 * InsightBanner — AI insight notification card
 * Source: docs/frontend.md §7.7, pages.md A4
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CleanCard } from './CleanCard';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';

interface InsightBannerProps {
  title: string;
  description: string;
  type?: 'info' | 'warning' | 'success';
}

export function InsightBanner({
  title,
  description,
  type = 'info',
}: InsightBannerProps) {
  const { colors, palette: p } = useTheme();

  const iconMap = { info: 'ⓘ', warning: '⚠', success: '✓' };
  const colorMap = { info: p.info, warning: p.warning, success: p.success };

  return (
    <CleanCard static accentColor={colorMap[type]}>
      <View style={styles.row}>
        <Text style={[styles.icon, { color: colorMap[type] }]}>
          {iconMap[type]}
        </Text>
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: colors.inkPrimary }]}>
            {title}
          </Text>
          <Text style={[styles.description, { color: colors.inkSecondary }]}>
            {description}
          </Text>
        </View>
      </View>
    </CleanCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  icon: {
    fontSize: 20,
    marginTop: 2,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    ...typography.bodyBold,
    marginBottom: 2,
  },
  description: {
    ...typography.bodySmall,
  },
});
