/**
 * HomeScreen — Clean UI Overview
 * Rebuilt for modern clean design
 */

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CleanCard } from '../components/CleanCard';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { mockUser } from '../data/mockData';
import { healthSyncService } from '../services/sync/HealthSyncService';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

interface HomeScreenProps {
  navigation: NativeStackNavigationProp<any>;
}

export function HomeScreen({ navigation }: HomeScreenProps) {
  const { colors, radii } = useTheme();
  const [isSyncing, setIsSyncing] = useState(false);

  const handleManualSync = async () => {
    setIsSyncing(true);
    const result = await healthSyncService.syncToBackend();
    setIsSyncing(false);
    
    if (result.status === 'success') {
      Alert.alert('Sync Complete', `Successfully synced ${result.accepted} records.`);
    } else {
      Alert.alert('Sync Failed', result.error || 'An unknown error occurred.');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.greeting, { color: colors.inkSecondary }]}>
                Good Morning,
              </Text>
              <Text style={[styles.name, { color: colors.inkPrimary }]}>
                {mockUser.name}
              </Text>
            </View>
            <Pressable onPress={() => navigation.navigate('ProfileTab', { screen: 'Notifications' })} style={styles.bellButton}>
              <Text style={styles.bellIcon}>🔔</Text>
              <View style={[styles.badge, { backgroundColor: colors.subOptimalBg }]} />
            </Pressable>
          </View>

          {/* Stats Row */}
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

          {/* Overview Card */}
          <CleanCard static style={styles.overviewCard}>
            <View style={styles.overviewHeaderRow}>
              <Text style={[styles.overviewTitle, { color: colors.inkPrimary }]}>Overview</Text>
              <Pressable 
                style={[styles.syncButton, { backgroundColor: colors.subOptimalBg }]} 
                onPress={handleManualSync}
                disabled={isSyncing}
              >
                {isSyncing ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Text style={[styles.syncButtonText, { color: colors.primary }]}>Sync Data</Text>
                )}
              </Pressable>
            </View>
            <View style={styles.resultsRow}>
              <Text style={[styles.resultsScore, { color: colors.inkPrimary }]}>40/47</Text>
              <Text style={[styles.resultsLabel, { color: colors.inkSecondary }]}>Results</Text>
            </View>
            
            {/* Segmented Bar Graphic */}
            <View style={styles.barGraphic}>
              {Array.from({ length: 4 }).map((_, i) => (
                <View key={`mint-${i}`} style={[styles.barSegment, { backgroundColor: colors.optimalBg, borderRadius: radii.sm }]} />
              ))}
              {Array.from({ length: 3 }).map((_, i) => (
                <View key={`teal-${i}`} style={[styles.barSegment, { backgroundColor: colors.primary, borderRadius: radii.sm }]} />
              ))}
              {Array.from({ length: 3 }).map((_, i) => (
                <View key={`pink-${i}`} style={[styles.barSegment, { backgroundColor: colors.subOptimalBg, borderRadius: radii.sm }]} />
              ))}
            </View>

            <View style={styles.barLabels}>
              <Text style={[styles.barLabelText, { color: colors.inkPrimary }]}>Optimal 20</Text>
              <Text style={[styles.barLabelText, { color: colors.inkPrimary }]}>Sub Optimal 7</Text>
            </View>
          </CleanCard>

          {/* 2x2 Grid */}
          <View style={styles.grid}>
            <View style={styles.gridRow}>
              <CleanCard 
                style={styles.gridCard} 
                onPress={() => navigation.navigate('BiomarkersTab', { screen: 'TrendsOverview' })}>
                <Text style={styles.gridIcon}>⚄</Text>
                <Text style={[styles.gridTitle, { color: colors.inkPrimary }]}>Biomarkers{'\n'}Overview</Text>
                <Text style={[styles.gridArrow, { color: colors.inkPrimary }]}>↗</Text>
              </CleanCard>
              <CleanCard 
                style={styles.gridCard} 
                onPress={() => navigation.navigate('TestsTab')}>
                <Text style={styles.gridIcon}>🧪</Text>
                <Text style={[styles.gridTitle, { color: colors.inkPrimary }]}>Test{'\n'}History</Text>
                <Text style={[styles.gridArrow, { color: colors.inkPrimary }]}>↗</Text>
              </CleanCard>
            </View>
            <View style={styles.gridRow}>
              <CleanCard 
                style={styles.gridCard} 
                onPress={() => navigation.navigate('AssistantTab')}>
                <Text style={styles.gridIcon}>✨</Text>
                <Text style={[styles.gridTitle, { color: colors.inkPrimary }]}>AI Health{'\n'}Assistant</Text>
                <Text style={[styles.gridArrow, { color: colors.inkPrimary }]}>↗</Text>
              </CleanCard>
              <CleanCard 
                style={styles.gridCard} 
                onPress={() => {}}>
                <Text style={styles.gridIcon}>💡</Text>
                <Text style={[styles.gridTitle, { color: colors.inkPrimary }]}>Insights{'\n'}& Tips</Text>
                <Text style={[styles.gridArrow, { color: colors.inkPrimary }]}>↗</Text>
              </CleanCard>
            </View>
          </View>
          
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
    paddingBottom: 120, // space for custom floating tab bar
    gap: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: {
    ...typography.body,
  },
  name: {
    ...typography.displayMedium,
    fontWeight: '700',
  },
  bellButton: {
    padding: 8,
    position: 'relative',
  },
  bellIcon: {
    fontSize: 24,
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 8,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  overviewCard: {
    padding: 24,
  },
  overviewHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  overviewTitle: {
    ...typography.bodyBold,
  },
  syncButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  resultsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 24,
  },
  resultsScore: {
    fontSize: 48,
    fontWeight: '700',
    letterSpacing: -1,
  },
  resultsLabel: {
    ...typography.body,
  },
  barGraphic: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    height: 48,
    marginBottom: 16,
  },
  barSegment: {
    flex: 1,
    marginHorizontal: 2,
  },
  barLabels: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  barLabelText: {
    fontSize: 13,
    fontWeight: '500',
  },
  grid: {
    gap: 16,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 16,
  },
  gridCard: {
    flex: 1,
    aspectRatio: 1,
    padding: 20,
    justifyContent: 'space-between',
  },
  gridIcon: {
    fontSize: 24,
    color: '#297262',
  },
  gridTitle: {
    ...typography.bodyBold,
    marginTop: 'auto',
  },
  gridArrow: {
    position: 'absolute',
    top: 20,
    right: 20,
    fontSize: 18,
    fontWeight: '300',
  },
});
