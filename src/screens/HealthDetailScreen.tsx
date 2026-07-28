/**
 * HealthDetailScreen — Full monthly/daily analysis for any health metric
 * Properly constrained charts, entrance animations, clean modern design
 */

import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  Dimensions,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import { CleanCard } from '../components/CleanCard';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { useHealthData } from '../hooks/useHealthData';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

type Props = NativeStackScreenProps<any, 'HealthDetail'>;
type Period = '7D' | '14D' | '30D';

const SCREEN_WIDTH = Dimensions.get('window').width;
const CARD_PADDING = 20;
const SCREEN_PADDING = 20;
const INNER_WIDTH = SCREEN_WIDTH - 2 * SCREEN_PADDING - 2 * CARD_PADDING;

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatLabel(dateStr: string, period: Period): string {
  const d = new Date(dateStr + 'T00:00:00');
  if (period === '30D') {
    return `${d.getDate()}`;
  }
  return WEEKDAY_SHORT[d.getDay()];
}

function formatNumber(n: number): string {
  if (n >= 10000) return (n / 1000).toFixed(0) + 'k';
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
  return String(Math.round(n * 10) / 10);
}

function generateDateRange(days: number): string[] {
  const dates: string[] = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

function getUnit(metricType: string): string {
  const units: Record<string, string> = { steps: 'steps', calories: 'kcal', heartRate: 'bpm', spo2: '%', exercise: 'min', sleep: 'h' };
  return units[metricType] || '';
}

/** Entrance animation wrapper */
function FadeIn({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: any }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 350, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 350, delay, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

export function HealthDetailScreen({ route, navigation }: Props) {
  const { colors } = useTheme();
  const { metrics } = useHealthData();
  const { metricType, title, icon, color } = route.params as {
    metricType: string; title: string; icon: string; color: string;
  };

  const [period, setPeriod] = useState<Period>('14D');
  const unit = getUnit(metricType);

  // Get raw history data
  const rawHistory = useMemo(() => {
    const map: Record<string, { date: string; value: number }[] | undefined> = {
      steps: metrics.stepHistory,
      calories: metrics.caloriesHistory,
      heartRate: metrics.heartRateHistory,
      spo2: metrics.spo2History,
      exercise: metrics.exerciseHistory,
      sleep: metrics.sleepHistory,
    };
    return map[metricType] ?? [];
  }, [metricType, metrics]);

  // Build data for selected period (gap-free)
  const historyData = useMemo(() => {
    const days = period === '7D' ? 7 : period === '14D' ? 14 : 30;
    const dateRange = generateDateRange(days);
    const dataMap = new Map<string, number>();
    for (const item of rawHistory) {
      dataMap.set(item.date, item.value);
    }
    return dateRange.map(date => ({ date, value: dataMap.get(date) ?? 0 }));
  }, [rawHistory, period]);

  // Statistics
  const stats = useMemo(() => {
    const values = historyData.map(d => d.value);
    const nonZero = values.filter(v => v > 0);
    const today = values[values.length - 1] ?? 0;
    const total = values.reduce((a, b) => a + b, 0);
    const avg = nonZero.length > 0 ? total / nonZero.length : 0;
    const min = nonZero.length > 0 ? Math.min(...nonZero) : 0;
    const max = nonZero.length > 0 ? Math.max(...nonZero) : 0;
    return { today, avg, min, max, total, daysWithData: nonZero.length };
  }, [historyData]);

  // Line Chart data — properly sized for the container
  const lineData = useMemo(() => {
    return historyData.map(item => ({ value: item.value }));
  }, [historyData]);

  // Bar Chart data
  const barData = useMemo(() => {
    const days = period === '7D' ? 7 : period === '14D' ? 14 : 30;
    const labelEvery = days <= 7 ? 1 : days <= 14 ? 2 : 5;
    return historyData.map((item, index, arr) => {
      const isToday = index === arr.length - 1;
      return {
        value: item.value,
        label: index % labelEvery === 0 || isToday ? formatLabel(item.date, period) : '',
        frontColor: isToday ? color : color + '70',
      };
    });
  }, [historyData, period, color]);

  // Weekly comparison (month only)
  const weeklyData = useMemo(() => {
    if (period !== '30D') return [];
    const weeks: { label: string; value: number }[] = [];
    for (let w = 0; w < 4; w++) {
      const start = w * 7;
      const end = Math.min(start + 7, historyData.length);
      const weekSlice = historyData.slice(start, end);
      const nonZero = weekSlice.filter(d => d.value > 0);
      const avg = nonZero.length > 0 ? nonZero.reduce((a, b) => a + b.value, 0) / nonZero.length : 0;
      weeks.push({ label: `Wk ${w + 1}`, value: Math.round(avg * 10) / 10 });
    }
    return weeks.map((w, i) => ({
      value: w.value,
      label: w.label,
      frontColor: i === weeks.length - 1 ? color : color + '50',
    }));
  }, [historyData, period, color]);

  // Dynamic bar sizing based on period
  const barWidth = period === '30D' ? 6 : period === '14D' ? 12 : 24;
  const barSpacing = period === '30D' ? 3 : period === '14D' ? 5 : 10;
  const barChartWidth = barData.length * (barWidth + barSpacing) + 40;

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

          {/* Header */}
          <FadeIn delay={0}>
            <View style={styles.header}>
              <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
                <Text style={[styles.backArrow, { color: colors.inkPrimary }]}>←</Text>
              </Pressable>
              <View style={styles.headerCenter}>
                <Text style={styles.headerIcon}>{icon}</Text>
                <Text style={[styles.headerTitle, { color: colors.inkPrimary }]}>{title}</Text>
              </View>
              <View style={styles.backBtn} />
            </View>
          </FadeIn>

          {/* Period Toggle */}
          <FadeIn delay={50}>
            <View style={[styles.periodBar, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              {(['7D', '14D', '30D'] as Period[]).map((p) => (
                <Pressable
                  key={p}
                  onPress={() => setPeriod(p)}
                  style={[styles.periodPill, period === p && { backgroundColor: color }]}
                >
                  <Text style={[styles.periodText, { color: period === p ? '#FFF' : colors.inkSecondary }]}>
                    {p === '7D' ? 'Week' : p === '14D' ? '2 Weeks' : 'Month'}
                  </Text>
                </Pressable>
              ))}
            </View>
          </FadeIn>

          {/* Today Card */}
          <FadeIn delay={100}>
            <View style={[styles.todayCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <View style={[styles.todayAccent, { backgroundColor: color }]} />
              <View style={styles.todayContent}>
                <Text style={[styles.todayLabel, { color: colors.inkSecondary }]}>Today</Text>
                <View style={styles.todayValueRow}>
                  <Text style={[styles.todayValue, { color: colors.inkPrimary }]}>{formatNumber(stats.today)}</Text>
                  <Text style={[styles.todayUnit, { color: colors.inkSecondary }]}>{unit}</Text>
                </View>
              </View>
              <Text style={styles.todayBgIcon}>{icon}</Text>
            </View>
          </FadeIn>

          {/* Line Chart — Trend */}
          <FadeIn delay={150}>
            <CleanCard static style={styles.sectionCard}>
              <Text style={[styles.sectionTitle, { color: colors.inkPrimary }]}>Trend</Text>
              <Text style={[styles.sectionSub, { color: colors.inkSecondary }]}>
                {period === '7D' ? 'Last 7 days' : period === '14D' ? 'Last 14 days' : 'Last 30 days'}
              </Text>
              {lineData.length > 0 ? (
                <View style={styles.lineChartContainer}>
                  <LineChart
                    data={lineData}
                    width={INNER_WIDTH - 10}
                    height={160}
                    color={color}
                    thickness={2}
                    hideDataPoints={lineData.length > 14}
                    dataPointsColor={color}
                    dataPointsRadius={3}
                    curved
                    areaChart
                    startFillColor={color + '30'}
                    endFillColor={color + '05'}
                    startOpacity={0.3}
                    endOpacity={0.05}
                    yAxisThickness={0}
                    xAxisThickness={0}
                    hideRules
                    noOfSections={4}
                    yAxisTextStyle={{ color: colors.inkSecondary, fontSize: 9 }}
                    isAnimated
                    animationDuration={600}
                  />
                </View>
              ) : (
                <Text style={[styles.noData, { color: colors.inkSecondary }]}>No data</Text>
              )}
            </CleanCard>
          </FadeIn>

          {/* Stats Row */}
          <FadeIn delay={200}>
            <View style={styles.statsRow}>
              {[
                { label: 'AVERAGE', value: formatNumber(stats.avg), accent: color },
                { label: 'BEST', value: formatNumber(stats.max), accent: '#2E7969' },
                { label: 'LOWEST', value: formatNumber(stats.min), accent: '#F66687' },
              ].map((s, i) => (
                <View key={i} style={[styles.statBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                  <View style={[styles.statDot, { backgroundColor: s.accent }]} />
                  <Text style={[styles.statBoxLabel, { color: colors.inkSecondary }]}>{s.label}</Text>
                  <Text style={[styles.statBoxValue, { color: colors.inkPrimary }]}>{s.value}</Text>
                  <Text style={[styles.statBoxUnit, { color: colors.inkSecondary }]}>{unit}</Text>
                </View>
              ))}
            </View>
          </FadeIn>

          {/* Bar Chart — Daily Breakdown */}
          <FadeIn delay={250}>
            <CleanCard static style={styles.sectionCard}>
              <Text style={[styles.sectionTitle, { color: colors.inkPrimary }]}>Daily Breakdown</Text>
              <Text style={[styles.sectionSub, { color: colors.inkSecondary }]}>
                {stats.daysWithData} of {historyData.length} days with data
              </Text>
              {barData.length > 0 ? (
                <View style={styles.barChartContainer}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <BarChart
                      data={barData}
                      width={Math.max(barChartWidth, INNER_WIDTH)}
                      height={130}
                      barWidth={barWidth}
                      noOfSections={3}
                      barBorderRadius={3}
                      frontColor={color}
                      yAxisThickness={0}
                      xAxisThickness={0}
                      hideRules
                      spacing={barSpacing}
                      initialSpacing={4}
                      endSpacing={4}
                      yAxisTextStyle={{ color: colors.inkSecondary, fontSize: 9 }}
                      xAxisLabelTextStyle={{ color: colors.inkSecondary, fontSize: 8 }}
                      isAnimated
                      animationDuration={400}
                    />
                  </ScrollView>
                </View>
              ) : (
                <Text style={[styles.noData, { color: colors.inkSecondary }]}>No data</Text>
              )}
            </CleanCard>
          </FadeIn>

          {/* Weekly Comparison (Month only) */}
          {period === '30D' && weeklyData.length > 0 && (
            <FadeIn delay={300}>
              <CleanCard static style={styles.sectionCard}>
                <Text style={[styles.sectionTitle, { color: colors.inkPrimary }]}>Weekly Average</Text>
                <Text style={[styles.sectionSub, { color: colors.inkSecondary }]}>Comparing weekly averages</Text>
                <View style={styles.barChartContainer}>
                  <BarChart
                    data={weeklyData}
                    width={INNER_WIDTH}
                    height={120}
                    barWidth={40}
                    noOfSections={3}
                    barBorderRadius={6}
                    frontColor={color}
                    yAxisThickness={0}
                    xAxisThickness={0}
                    hideRules
                    spacing={16}
                    initialSpacing={12}
                    yAxisTextStyle={{ color: colors.inkSecondary, fontSize: 9 }}
                    xAxisLabelTextStyle={{ color: colors.inkSecondary, fontSize: 10, fontWeight: '600' }}
                    isAnimated
                    animationDuration={400}
                  />
                </View>
              </CleanCard>
            </FadeIn>
          )}

          {/* Period Summary */}
          <FadeIn delay={350}>
            <View style={[styles.summaryCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.inkPrimary, marginBottom: 12 }]}>Summary</Text>
              <View style={styles.summaryRow}>
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryValue, { color: colors.inkPrimary }]}>
                    {formatNumber(stats.total)}
                  </Text>
                  <Text style={[styles.summaryLabel, { color: colors.inkSecondary }]}>Total {unit}</Text>
                </View>
                <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryValue, { color: colors.inkPrimary }]}>
                    {stats.daysWithData}/{historyData.length}
                  </Text>
                  <Text style={[styles.summaryLabel, { color: colors.inkSecondary }]}>Active Days</Text>
                </View>
                <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryValue, { color: colors.inkPrimary }]}>
                    {formatNumber(stats.avg)}
                  </Text>
                  <Text style={[styles.summaryLabel, { color: colors.inkSecondary }]}>Avg/{unit}</Text>
                </View>
              </View>
            </View>
          </FadeIn>

        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  content: { padding: SCREEN_PADDING, paddingBottom: 120, gap: 14 },
  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backArrow: { fontSize: 24, fontWeight: '300' },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerIcon: { fontSize: 22 },
  headerTitle: { ...typography.displayMedium, fontWeight: '700', fontSize: 20 },
  // Period Toggle
  periodBar: {
    flexDirection: 'row', borderRadius: 12, borderWidth: 1, padding: 3, gap: 3,
  },
  periodPill: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  periodText: { fontSize: 13, fontWeight: '600' },
  // Today Card
  todayCard: {
    borderRadius: 16, borderWidth: 1, flexDirection: 'row',
    alignItems: 'center', overflow: 'hidden',
  },
  todayAccent: { width: 4, alignSelf: 'stretch' },
  todayContent: { padding: 16, flex: 1 },
  todayLabel: { fontSize: 13, fontWeight: '500', marginBottom: 4 },
  todayValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  todayValue: { fontSize: 36, fontWeight: '700', letterSpacing: -1 },
  todayUnit: { fontSize: 16, fontWeight: '500' },
  todayBgIcon: { fontSize: 48, opacity: 0.1, marginRight: 16 },
  // Section Cards
  sectionCard: { padding: CARD_PADDING, overflow: 'hidden' },
  sectionTitle: { ...typography.bodyBold, fontSize: 15, marginBottom: 2 },
  sectionSub: { fontSize: 11, fontWeight: '500', marginBottom: 14 },
  lineChartContainer: { overflow: 'hidden', borderRadius: 8 },
  barChartContainer: { overflow: 'hidden', borderRadius: 8 },
  noData: { ...typography.body, textAlign: 'center', marginVertical: 30 },
  // Stats Row
  statsRow: { flexDirection: 'row', gap: 8 },
  statBox: {
    flex: 1, borderRadius: 14, borderWidth: 1,
    padding: 12, alignItems: 'center', gap: 2,
  },
  statDot: { width: 6, height: 6, borderRadius: 3, marginBottom: 4 },
  statBoxLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  statBoxValue: { fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  statBoxUnit: { fontSize: 10, fontWeight: '500' },
  // Summary
  summaryCard: { borderRadius: 16, borderWidth: 1, padding: CARD_PADDING },
  summaryRow: { flexDirection: 'row' },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryDivider: { width: 1, height: '100%' },
  summaryValue: { fontSize: 18, fontWeight: '700', marginBottom: 2 },
  summaryLabel: { fontSize: 10, fontWeight: '500' },
});
