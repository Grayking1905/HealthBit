/**
 * MetricDetailScreen — Drill-down for any metric
 * Source: docs/frontend.md §7.7, pages.md A4
 */

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CleanCard } from '../components/CleanCard';
import { PeriodToggle, type Period } from '../components/PeriodToggle';
import { StatRow } from '../components/StatRow';
import { Sparkline } from '../components/Sparkline';
import { InsightBanner } from '../components/InsightBanner';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { mockInsight } from '../data/mockData';
import type { MetricSummary } from '../data/mockData';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

type MetricDetailScreenProps = NativeStackScreenProps<any, 'MetricDetail'>;

export function MetricDetailScreen({ route }: MetricDetailScreenProps) {
  const { colors } = useTheme();
  const metric = route.params?.metric as MetricSummary;
  const [period, setPeriod] = useState<Period>('Week');

  if (!metric) {
    return (
      <View style={[styles.container, { backgroundColor: colors.canvas }]}>
        <Text style={{ color: colors.inkPrimary }}>No metric data</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Period Toggle */}
          <PeriodToggle selected={period} onSelect={setPeriod} />

          {/* Trend Chart Area — solid card, NOT glass (§5 legibility rule) */}
          <View style={[styles.chartCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <View style={styles.chartArea}>
              <Sparkline
                data={metric.sparklineData}
                color={metric.accentColor}
                width={300}
                height={150}
              />
            </View>
          </View>

          {/* Stat Row */}
          <StatRow
            current={metric.stats.current}
            avg={metric.stats.avg}
            min={metric.stats.min}
            max={metric.stats.max}
            unit={metric.unit}
          />

          {/* AI Insight Banner */}
          <InsightBanner
            title={mockInsight.title}
            description={mockInsight.description}
            type={mockInsight.type}
          />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  content: {
    padding: 20,
    gap: 20,
  },
  chartCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
  },
  chartArea: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 20,
  },
});
