/**
 * TrendsScreen — Biomarkers Overview
 * Rebuilt for modern clean design
 */

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { CleanCard } from '../components/CleanCard';
import { StatusPill } from '../components/StatusPill';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

interface TrendsScreenProps {
  navigation: NativeStackNavigationProp<any>;
}

export function TrendsScreen({ navigation }: TrendsScreenProps) {
  const { colors, radii } = useTheme();
  const [filter, setFilter] = useState<'All' | 'Out of Range'>('All');

  // SVG Line Chart Component to match the reference
  const MockLineChart = ({ color, isSubOptimal }: { color: string, isSubOptimal: boolean }) => (
    <View style={styles.chartContainer}>
      <Svg width="100%" height="100" viewBox="0 0 300 100">
        {/* Typical Range shaded area */}
        <Rect x="0" y="40" width="300" height="60" fill={colors.canvas} rx={8} />
        <Text style={[styles.chartRangeText, { color: colors.inkSecondary }]}>Typical Range</Text>
        
        {/* Y-Axis Labels */}
        <Text style={[styles.yAxisLabel, { top: 20, color: colors.inkSecondary }]}>18</Text>
        <Text style={[styles.yAxisLabel, { top: 70, color: colors.inkSecondary }]}>14</Text>

        {/* X-Axis Labels */}
        <View style={styles.xAxisLabels}>
          <Text style={[styles.xAxisText, { color: colors.inkSecondary }]}>Jan 25</Text>
          <Text style={[styles.xAxisText, { color: colors.inkSecondary }]}>July 25</Text>
          <Text style={[styles.xAxisText, { color: colors.inkSecondary }]}>Jan 26</Text>
          <Text style={[styles.xAxisText, { color: colors.inkSecondary }]}>Jul 26</Text>
        </View>

        {/* Line Path */}
        <Path 
          d="M 50 20 L 120 50 L 190 40 L 260 10" 
          fill="none" 
          stroke={color} 
          strokeWidth="2" 
        />
        
        {/* Data Points */}
        <Circle cx="50" cy="20" r="4" fill={color} />
        <Circle cx="120" cy="50" r="4" fill={color} />
        <Circle cx="190" cy="40" r="4" fill={color} />
        
        {/* Current Data Point with Label */}
        <Circle cx="260" cy="10" r="6" fill={color} />
        <Rect x="245" y="-15" width="30" height="18" fill={color} rx="4" />
      </Svg>
      {/* Absolute positioned values since SVG text requires different handling in RN */}
      <Text style={[styles.dataPointLabel, { left: 40, top: -10, color: color }]}>20.7</Text>
      <Text style={[styles.dataPointLabel, { left: 110, top: 20, color: color }]}>15.8</Text>
      <Text style={[styles.dataPointLabel, { left: 180, top: 10, color: color }]}>17.6</Text>
      <Text style={[styles.dataPointLabel, { left: 247, top: -14, color: '#FFF' }]}>21.3</Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <Text style={[styles.title, { color: colors.inkPrimary }]}>
            Biomarkers Overview
          </Text>

          {/* Segmented Control */}
          <View style={styles.segmentedControl}>
            <View style={[styles.segmentBg, { backgroundColor: colors.cardBg, borderRadius: radii.pill }]}>
              <Pressable 
                onPress={() => setFilter('All')} 
                style={[styles.segmentTab, filter === 'All' && [styles.segmentActive, { shadowColor: '#000', elevation: 2 }]]}>
                <Text style={[styles.segmentText, { color: filter === 'All' ? colors.inkPrimary : colors.inkSecondary, fontWeight: filter === 'All' ? '600' : '400' }]}>All</Text>
              </Pressable>
              <Pressable 
                onPress={() => setFilter('Out of Range')} 
                style={[styles.segmentTab, filter === 'Out of Range' && [styles.segmentActive, { shadowColor: '#000', elevation: 2 }]]}>
                <Text style={[styles.segmentText, { color: filter === 'Out of Range' ? colors.inkPrimary : colors.inkSecondary, fontWeight: filter === 'Out of Range' ? '600' : '400' }]}>Out of Range</Text>
              </Pressable>
            </View>
            <Pressable style={styles.filterBtn}>
              <Text style={{ fontSize: 20 }}>⚲</Text>
            </Pressable>
          </View>

          {/* Cardiovascular Section */}
          <Text style={[styles.sectionTitle, { color: colors.inkPrimary }]}>Cardiovascular</Text>

          {/* SubOptimal Card */}
          <CleanCard static style={styles.metricCard}>
            <View style={styles.cardHeader}>
              <Text style={[styles.metricName, { color: colors.inkPrimary }]}>Hemoglobin (Hb)</Text>
              <StatusPill type="suboptimal" label="Sub Optimal" />
            </View>
            <View style={styles.valueRow}>
              <Text style={[styles.metricValue, { color: colors.inkPrimary }]}>21.3</Text>
              <Text style={[styles.metricUnit, { color: colors.inkSecondary }]}>g/dl</Text>
            </View>
            <MockLineChart color={colors.primary} isSubOptimal={true} />
          </CleanCard>

          {/* Optimal Card */}
          <CleanCard static style={styles.metricCard}>
            <View style={styles.cardHeader}>
              <Text style={[styles.metricName, { color: colors.inkPrimary }]}>Albumin</Text>
              <StatusPill type="optimal" label="Optimal" />
            </View>
            <View style={styles.valueRow}>
              <Text style={[styles.metricValue, { color: colors.inkPrimary }]}>4.2</Text>
              <Text style={[styles.metricUnit, { color: colors.inkSecondary }]}>g/dl</Text>
            </View>
            <MockLineChart color={colors.primary} isSubOptimal={false} />
          </CleanCard>

        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  content: {
    padding: 24,
    paddingBottom: 120, // space for tab bar
    gap: 20,
  },
  title: {
    ...typography.displayMedium,
    fontWeight: '700',
  },
  segmentedControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  segmentBg: {
    flex: 1,
    flexDirection: 'row',
    padding: 4,
  },
  segmentTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 999,
  },
  segmentActive: {
    backgroundColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  segmentText: {
    fontSize: 14,
  },
  filterBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    ...typography.displaySmall,
    fontWeight: '600',
    marginTop: 8,
  },
  metricCard: {
    padding: 24,
    gap: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricName: {
    ...typography.bodyBold,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginBottom: 16,
  },
  metricValue: {
    fontSize: 40,
    fontWeight: '700',
    letterSpacing: -1,
  },
  metricUnit: {
    fontSize: 16,
    fontWeight: '500',
  },
  chartContainer: {
    width: '100%',
    height: 140,
    marginTop: 8,
    position: 'relative',
  },
  chartRangeText: {
    position: 'absolute',
    left: 40,
    top: 60,
    fontSize: 10,
    fontWeight: '500',
  },
  yAxisLabel: {
    position: 'absolute',
    left: 0,
    fontSize: 10,
  },
  xAxisLabels: {
    position: 'absolute',
    bottom: 0,
    left: 30,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  xAxisText: {
    fontSize: 10,
  },
  dataPointLabel: {
    position: 'absolute',
    fontSize: 11,
    fontWeight: '600',
  }
});
