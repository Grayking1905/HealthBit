/**
 * HomeScreen — Clean UI Overview
 * Proper chart layout with constrained widths, entrance animations, and tappable navigation
 */

import React, { useMemo, useRef, useEffect } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  ActivityIndicator,
  Dimensions,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BarChart } from 'react-native-gifted-charts';
import { CleanCard } from '../components/CleanCard';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { mockUser } from '../data/mockData';
import { useHealthData } from '../hooks/useHealthData';
import { HEALTH_APP_SOURCES } from '../config/healthSources';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

interface HomeScreenProps {
  navigation: NativeStackNavigationProp<any>;
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const CARD_PADDING = 20;
const SCREEN_PADDING = 24;
// Chart fits inside: screen - 2*screen_padding - 2*card_padding - yAxis label width
const CHART_CONTAINER_WIDTH = SCREEN_WIDTH - 2 * SCREEN_PADDING - 2 * CARD_PADDING;

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatChartLabel(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return WEEKDAY_SHORT[d.getDay()];
}

function formatNumber(n: number): string {
  if (n >= 1000) {
    return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
  }
  return String(Math.round(n * 10) / 10);
}

const METRIC_CONFIG: Record<string, { title: string; icon: string; color: string; unit: string }> = {
  steps:     { title: 'Steps',        icon: '👟', color: '#297262', unit: 'steps' },
  calories:  { title: 'Calories',     icon: '🔥', color: '#2E7969', unit: 'kcal'  },
  heartRate: { title: 'Heart Rate',   icon: '❤️', color: '#F66687', unit: 'bpm'   },
  spo2:      { title: 'Blood Oxygen', icon: '🩸', color: '#3B82F6', unit: '%'     },
  exercise:  { title: 'Exercise',     icon: '🏃‍♂️', color: '#297262', unit: 'min'   },
  sleep:     { title: 'Sleep',        icon: '💤', color: '#7C6FE0', unit: 'h'     },
};

/** Animated card wrapper — fades in and slides up on mount */
function AnimatedCard({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: any }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[style, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      {children}
    </Animated.View>
  );
}

/** Reusable chart card — properly constrained within card layout */
function MetricChartCard({
  title, icon, color, unit, history, todayValue, isSyncing, syncNow, onPress, colors, showSync,
}: {
  title: string; icon: string; color: string; unit: string;
  history: { date: string; value: number }[];
  todayValue: number | null; isSyncing: boolean; syncNow: () => void;
  onPress: () => void; colors: any; showSync?: boolean;
}) {
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: false });
    }, 150);
    return () => clearTimeout(timer);
  }, [history.length]);

  // Take only last 14 days for the home screen overview
  const displayHistory = useMemo(() => history.slice(-14), [history]);

  const chartData = useMemo(() => {
    return displayHistory.map((item, index, arr) => {
      const isToday = index === arr.length - 1;
      const showLabel = index % 2 === 0 || isToday;
      return {
        value: item.value,
        label: showLabel ? formatChartLabel(item.date) : '',
        frontColor: isToday ? color : color + '70',
      };
    });
  }, [displayHistory, color]);

  const avg = useMemo(() => {
    const nonZero = displayHistory.filter(h => h.value > 0);
    if (nonZero.length === 0) return 0;
    return nonZero.reduce((a, b) => a + b.value, 0) / nonZero.length;
  }, [displayHistory]);

  const hasData = chartData.some(d => d.value > 0);

  // Calculate bar dimensions to fit within the container
  const barWidth = 16;
  const spacing = 8;
  const totalChartWidth = chartData.length * (barWidth + spacing) + 50; // +50 for y-axis labels

  return (
    <Pressable onPress={onPress}>
      <CleanCard static style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <View style={{ flex: 1 }}>
            <View style={styles.chartTitleRow}>
              <Text style={styles.chartIcon}>{icon}</Text>
              <Text style={[styles.chartTitle, { color: colors.inkPrimary }]}>{title}</Text>
            </View>
            <Text style={[styles.chartSubtitle, { color: colors.inkSecondary }]}>
              Today: {formatNumber(todayValue ?? 0)} {unit} · Avg: {formatNumber(avg)} {unit}/day
            </Text>
          </View>
          {showSync && (
            <Pressable
              onPress={(e) => { e.stopPropagation?.(); syncNow(); }}
              disabled={isSyncing}
              style={[styles.syncBtn, { backgroundColor: colors.canvas }]}
            >
              {isSyncing
                ? <ActivityIndicator size="small" color={colors.primary} />
                : <Text style={{ color: colors.primary, fontWeight: '600', fontSize: 13 }}>Sync</Text>
              }
            </Pressable>
          )}
        </View>

        {hasData ? (
          <View style={styles.chartContainer}>
            <ScrollView
              ref={scrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingRight: 8 }}
            >
              <BarChart
                data={chartData}
                width={Math.max(totalChartWidth, CHART_CONTAINER_WIDTH)}
                height={120}
                barWidth={barWidth}
                noOfSections={3}
                barBorderRadius={4}
                frontColor={color}
                yAxisThickness={0}
                xAxisThickness={0}
                hideRules
                spacing={spacing}
                initialSpacing={6}
                endSpacing={6}
                yAxisTextStyle={{ color: colors.inkSecondary, fontSize: 9 }}
                xAxisLabelTextStyle={{ color: colors.inkSecondary, fontSize: 8 }}
                isAnimated
                animationDuration={400}
              />
            </ScrollView>
          </View>
        ) : (
          <View style={styles.noDataContainer}>
            <Text style={{ fontSize: 28, marginBottom: 8 }}>{icon}</Text>
            <Text style={[styles.noDataText, { color: colors.inkSecondary }]}>
              No {title.toLowerCase()} data yet
            </Text>
          </View>
        )}

        <View style={styles.tapHint}>
          <Text style={[styles.tapHintText, { color: color }]}>View details →</Text>
        </View>
      </CleanCard>
    </Pressable>
  );
}

export function HomeScreen({ navigation }: HomeScreenProps) {
  const { colors } = useTheme();
  const { metrics, isSyncing, syncNow, selectedSourceId, setSelectedSourceId } = useHealthData();

  const navigateToDetail = (metricType: string) => {
    const config = METRIC_CONFIG[metricType];
    if (!config) return;
    navigation.navigate('HealthDetail', {
      metricType,
      title: config.title,
      icon: config.icon,
      color: config.color,
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

          {/* Header */}
          <AnimatedCard delay={0}>
            <View style={styles.header}>
              <View>
                <Text style={[styles.greeting, { color: colors.inkSecondary }]}>Good Morning,</Text>
                <Text style={[styles.name, { color: colors.inkPrimary }]}>{mockUser.name}</Text>
              </View>
              <Pressable onPress={() => navigation.navigate('ProfileTab', { screen: 'Notifications' })} style={styles.bellButton}>
                <Text style={styles.bellIcon}>🔔</Text>
                <View style={[styles.badge, { backgroundColor: colors.subOptimalBg }]} />
              </Pressable>
            </View>
          </AnimatedCard>

          {/* Stats Row */}
          <AnimatedCard delay={50}>
            <View style={styles.statsRow}>
              <View>
                <Text style={[styles.statLabel, { color: colors.inkSecondary }]}>Member Since</Text>
                <Text style={[styles.statValue, { color: colors.primary }]}>Aug 2025</Text>
              </View>
              <View>
                <Text style={[styles.statLabel, { color: colors.inkSecondary }]}>Tests Conducted</Text>
                <Text style={[styles.statValue, { color: colors.primary }]}>94</Text>
              </View>
              <View>
                <Text style={[styles.statLabel, { color: colors.inkSecondary }]}>Next Test</Text>
                <Text style={[styles.statValue, { color: colors.primary }]}>Feb 2026</Text>
              </View>
            </View>
          </AnimatedCard>

          {/* Data Source Toggle */}
          <AnimatedCard delay={100}>
            <View style={styles.sourceToggleContainer}>
              <Text style={[styles.sourceToggleLabel, { color: colors.inkSecondary }]}>Data Source</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sourceToggleRow}>
                {HEALTH_APP_SOURCES.map((source) => {
                  const isActive = source.id === selectedSourceId;
                  return (
                    <Pressable
                      key={source.id}
                      onPress={() => setSelectedSourceId(source.id)}
                      style={[
                        styles.sourcePill,
                        {
                          backgroundColor: isActive ? colors.primary : colors.cardBg,
                          borderColor: isActive ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={styles.sourcePillIcon}>{source.icon}</Text>
                      <Text style={[styles.sourcePillText, { color: isActive ? '#FFFFFF' : colors.inkPrimary }]}>
                        {source.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </AnimatedCard>

          {/* Health Metrics Grid — Tappable */}
          <AnimatedCard delay={150}>
            <View style={styles.metricsGrid}>
              {[
                { key: 'heartRate', icon: '❤️', label: 'Heart Rate', value: metrics.heartRate, unit: 'bpm', color: '#F66687' },
                { key: 'spo2', icon: '🩸', label: 'SpO2', value: metrics.spo2, unit: '%', color: '#3B82F6' },
                { key: 'exercise', icon: '🏃‍♂️', label: 'Exercise', value: metrics.exerciseMinutes, unit: 'min', color: '#297262' },
                { key: 'sleep', icon: '💤', label: 'Sleep', value: metrics.sleepHours ? parseFloat(metrics.sleepHours.toFixed(1)) : null, unit: 'h', color: '#7C6FE0' },
              ].map((m) => (
                <Pressable key={m.key} style={styles.metricCardWrapper} onPress={() => navigateToDetail(m.key)}>
                  <View style={[styles.metricCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                    <View style={[styles.metricIconBg, { backgroundColor: m.color + '15' }]}>
                      <Text style={styles.metricIcon}>{m.icon}</Text>
                    </View>
                    <View style={styles.metricBody}>
                      {m.value != null ? (
                        <View style={styles.metricValueRow}>
                          <Text style={[styles.metricValue, { color: colors.inkPrimary }]}>{m.value}</Text>
                          <Text style={[styles.metricUnit, { color: colors.inkSecondary }]}>{m.unit}</Text>
                        </View>
                      ) : (
                        <Text style={[styles.metricNoData, { color: colors.inkSecondary }]}>—</Text>
                      )}
                      <Text style={[styles.metricLabel, { color: colors.inkSecondary }]}>{m.label}</Text>
                    </View>
                    <Text style={[styles.metricArrow, { color: m.color }]}>›</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </AnimatedCard>

          {/* Chart Cards */}
          <AnimatedCard delay={200}>
            <MetricChartCard
              title="Steps" icon="👟" color={METRIC_CONFIG.steps.color} unit="steps" history={metrics.stepHistory ?? []}
              todayValue={metrics.steps} isSyncing={isSyncing} syncNow={syncNow}
              onPress={() => navigateToDetail('steps')} colors={colors} showSync
            />
          </AnimatedCard>

          <AnimatedCard delay={250}>
            <MetricChartCard
              title="Calories" icon="🔥" color={METRIC_CONFIG.calories.color} unit="kcal" history={metrics.caloriesHistory ?? []}
              todayValue={null} isSyncing={isSyncing} syncNow={syncNow}
              onPress={() => navigateToDetail('calories')} colors={colors}
            />
          </AnimatedCard>

          <AnimatedCard delay={300}>
            <MetricChartCard
              title="Heart Rate" icon="❤️" color={METRIC_CONFIG.heartRate.color} unit="bpm" history={metrics.heartRateHistory ?? []}
              todayValue={metrics.heartRate} isSyncing={isSyncing} syncNow={syncNow}
              onPress={() => navigateToDetail('heartRate')} colors={colors}
            />
          </AnimatedCard>

          <AnimatedCard delay={350}>
            <MetricChartCard
              title="Sleep" icon="💤" color={METRIC_CONFIG.sleep.color} unit="h" history={metrics.sleepHistory ?? []}
              todayValue={metrics.sleepHours} isSyncing={isSyncing} syncNow={syncNow}
              onPress={() => navigateToDetail('sleep')} colors={colors}
            />
          </AnimatedCard>

          <AnimatedCard delay={400}>
            <MetricChartCard
              title="Exercise" icon="🏃‍♂️" color={METRIC_CONFIG.exercise.color} unit="min" history={metrics.exerciseHistory ?? []}
              todayValue={metrics.exerciseMinutes} isSyncing={isSyncing} syncNow={syncNow}
              onPress={() => navigateToDetail('exercise')} colors={colors}
            />
          </AnimatedCard>

          <AnimatedCard delay={450}>
            <MetricChartCard
              title="Blood Oxygen" icon="🩸" color={METRIC_CONFIG.spo2.color} unit="%" history={metrics.spo2History ?? []}
              todayValue={metrics.spo2} isSyncing={isSyncing} syncNow={syncNow}
              onPress={() => navigateToDetail('spo2')} colors={colors}
            />
          </AnimatedCard>

          {/* Quick Links Grid */}
          <AnimatedCard delay={500}>
            <View style={styles.linksGrid}>
              {[
                { icon: '⚄', label: 'Biomarkers', onPress: () => navigation.navigate('BiomarkersTab', { screen: 'TrendsOverview' }) },
                { icon: '🧪', label: 'Test History', onPress: () => navigation.navigate('TestsTab') },
                { icon: '✨', label: 'AI Assistant', onPress: () => navigation.navigate('AssistantTab') },
                { icon: '💡', label: 'Insights', onPress: () => {} },
              ].map((link, i) => (
                <Pressable key={i} style={styles.linkCardWrapper} onPress={link.onPress}>
                  <View style={[styles.linkCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                    <Text style={styles.linkIcon}>{link.icon}</Text>
                    <Text style={[styles.linkLabel, { color: colors.inkPrimary }]}>{link.label}</Text>
                    <Text style={[styles.linkArrow, { color: colors.primary }]}>↗</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </AnimatedCard>

        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  content: {
    padding: SCREEN_PADDING,
    paddingBottom: 120,
    gap: 16,
  },
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: { ...typography.body },
  name: { ...typography.displayMedium, fontWeight: '700' },
  bellButton: { padding: 8, position: 'relative' },
  bellIcon: { fontSize: 24 },
  badge: {
    position: 'absolute', top: 6, right: 8,
    width: 10, height: 10, borderRadius: 5,
    borderWidth: 2, borderColor: '#FFFFFF',
  },
  // Stats
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  statLabel: { fontSize: 12, fontWeight: '500', marginBottom: 4 },
  statValue: { fontSize: 14, fontWeight: '600' },
  // Source Toggle
  sourceToggleContainer: { gap: 8 },
  sourceToggleLabel: { fontSize: 13, fontWeight: '600', paddingHorizontal: 4 },
  sourceToggleRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 2 },
  sourcePill: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1, gap: 6,
  },
  sourcePillIcon: { fontSize: 14 },
  sourcePillText: { fontSize: 13, fontWeight: '600' },
  // Metrics Grid (2x2)
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricCardWrapper: {
    width: (SCREEN_WIDTH - 2 * SCREEN_PADDING - 10) / 2,
  },
  metricCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'column',
    gap: 8,
  },
  metricIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricIcon: { fontSize: 18 },
  metricBody: { gap: 2 },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  metricValue: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  metricUnit: { fontSize: 13, fontWeight: '500' },
  metricNoData: { fontSize: 20, fontWeight: '700' },
  metricLabel: { fontSize: 12, fontWeight: '500' },
  metricArrow: {
    position: 'absolute',
    top: 14,
    right: 14,
    fontSize: 22,
    fontWeight: '300',
  },
  // Chart Card
  chartCard: {
    padding: CARD_PADDING,
    overflow: 'hidden',
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  chartTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  chartIcon: { fontSize: 16, marginRight: 6 },
  chartTitle: { ...typography.bodyBold, fontSize: 15 },
  chartSubtitle: { fontSize: 11, fontWeight: '500' },
  syncBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  chartContainer: {
    overflow: 'hidden',
    borderRadius: 8,
    marginHorizontal: -4,
  },
  noDataContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  noDataText: { ...typography.body, textAlign: 'center' },
  tapHint: {
    alignItems: 'flex-end',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#00000008',
  },
  tapHintText: { fontSize: 12, fontWeight: '600' },
  // Quick Links
  linksGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  linkCardWrapper: {
    width: (SCREEN_WIDTH - 2 * SCREEN_PADDING - 10) / 2,
  },
  linkCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    aspectRatio: 1.3,
    justifyContent: 'space-between',
  },
  linkIcon: { fontSize: 24 },
  linkLabel: { ...typography.bodyBold, fontSize: 13 },
  linkArrow: {
    position: 'absolute',
    top: 16, right: 16,
    fontSize: 16, fontWeight: '300',
  },
});
