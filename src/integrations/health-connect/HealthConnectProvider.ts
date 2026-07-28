import {
  aggregateRecord,
  aggregateGroupByDuration,
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  readRecords,
  requestPermission,
  SdkAvailabilityStatus,
} from 'react-native-health-connect';

import type { HealthDataProvider } from '../types';
import type {
  DashboardMetrics,
  HealthPermissionStatus,
  HealthRecord,
} from '../../types/health';
import { endOfToday, startOfToday, toIsoString } from '../../utils/date';

const PERMISSIONS = [
  { accessType: 'read' as const, recordType: 'Steps' as const },
  { accessType: 'read' as const, recordType: 'HeartRate' as const },
  { accessType: 'read' as const, recordType: 'SleepSession' as const },
  { accessType: 'read' as const, recordType: 'Distance' as const },
  { accessType: 'read' as const, recordType: 'TotalCaloriesBurned' as const },
  { accessType: 'read' as const, recordType: 'OxygenSaturation' as const },
  { accessType: 'read' as const, recordType: 'BloodPressure' as const },
  { accessType: 'read' as const, recordType: 'ExerciseSession' as const },
];

const HISTORY_DAYS = 30;

function hoursBetween(start: string, end: string): number {
  return (new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60);
}

/**
 * Generate an array of date strings (YYYY-MM-DD) for the last N days including today.
 */
function generateDateRange(days: number): string[] {
  const dates: string[] = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

export class HealthConnectProvider implements HealthDataProvider {
  readonly platform = 'android' as const;

  /** Cache SDK init to avoid repeated native bridge calls */
  private _initialized = false;

  private async ensureInitialized(): Promise<boolean> {
    if (this._initialized) {
      return true;
    }

    const status = await getSdkStatus();
    if (status !== SdkAvailabilityStatus.SDK_AVAILABLE) {
      return false;
    }

    const result = await initialize();
    if (result) {
      this._initialized = true;
    }
    return result;
  }

  async isAvailable(): Promise<boolean> {
    const status = await getSdkStatus();
    return status === SdkAvailabilityStatus.SDK_AVAILABLE;
  }

  async requestPermissions(): Promise<HealthPermissionStatus> {
    const available = await this.ensureInitialized();
    if (!available) {
      return {
        isAvailable: false,
        isAuthorized: false,
        platform: 'android',
      };
    }

    await requestPermission(PERMISSIONS);
    return this.getPermissionStatus();
  }

  async getPermissionStatus(): Promise<HealthPermissionStatus> {
    const available = await this.ensureInitialized();
    if (!available) {
      return {
        isAvailable: false,
        isAuthorized: false,
        platform: 'android',
      };
    }

    const granted = await getGrantedPermissions();
    const grantedTypes = new Set(
      granted
        .filter(permission => 'recordType' in permission)
        .map(permission => permission.recordType),
    );

    const corePermissions = ['Steps', 'HeartRate', 'SleepSession'] as const;
    const hasCorePermissions = corePermissions.every(type => grantedTypes.has(type));

    return {
      isAvailable: true,
      isAuthorized: hasCorePermissions,
      platform: 'android',
    };
  }

  async fetchDashboardMetrics(dataOriginFilter?: string[]): Promise<DashboardMetrics> {
    const status = await this.getPermissionStatus();
    if (!status.isAuthorized) {
      return this.emptyDashboard();
    }

    const timeRangeFilter = {
      operator: 'between' as const,
      startTime: startOfToday().toISOString(),
      endTime: endOfToday().toISOString(),
    };

    const historyFilter = {
      operator: 'between' as const,
      startTime: new Date(Date.now() - (HISTORY_DAYS - 1) * 24 * 60 * 60 * 1000).toISOString(),
      endTime: endOfToday().toISOString(),
    };

    const safeFetch = async <T>(promise: Promise<T>, fallback: T): Promise<T> => {
      try {
        return await promise;
      } catch (error) {
        console.warn('HealthConnect fetch error:', error);
        return fallback;
      }
    };

    const originFilter = dataOriginFilter?.length ? dataOriginFilter : undefined;

    // ── Parallel data fetch ──────────────────────────────────────────────
    const [
      stepsAggregate,
      heartRecords,
      sleepRecords,
      stepHistoryRaw,
      caloriesHistoryRaw,
      oxygenRecords,
      exerciseAggregate,
      // History aggregations
      heartHistoryRaw,
      sleepHistoryRecords,
      exerciseHistoryRaw,
      oxygenHistoryRecords,
    ] = await Promise.all([
      // Today's values
      safeFetch(aggregateRecord({
        recordType: 'Steps',
        timeRangeFilter,
        dataOriginFilter: originFilter,
      }), { COUNT_TOTAL: null }),
      safeFetch(readRecords('HeartRate', {
        timeRangeFilter,
        pageSize: 10,
        ascendingOrder: false,
        dataOriginFilter: originFilter,
      }), { records: [] }),
      safeFetch(readRecords('SleepSession', {
        timeRangeFilter: {
          operator: 'between',
          startTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          endTime: endOfToday().toISOString(),
        },
        pageSize: 1,
        ascendingOrder: false,
        dataOriginFilter: originFilter,
      }), { records: [] }),

      // 14-day history aggregations
      safeFetch(aggregateGroupByDuration({
        recordType: 'Steps',
        timeRangeFilter: historyFilter,
        timeRangeSlicer: { duration: 'DAYS', length: 1 },
        dataOriginFilter: originFilter,
      }), []),
      safeFetch(aggregateGroupByDuration({
        recordType: 'TotalCaloriesBurned',
        timeRangeFilter: historyFilter,
        timeRangeSlicer: { duration: 'DAYS', length: 1 },
        dataOriginFilter: originFilter,
      }), []),
      safeFetch(readRecords('OxygenSaturation', {
        timeRangeFilter: {
          operator: 'between',
          startTime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          endTime: endOfToday().toISOString(),
        },
        pageSize: 10,
        ascendingOrder: false,
        dataOriginFilter: originFilter,
      }), { records: [] }),
      safeFetch(aggregateRecord({
        recordType: 'ExerciseSession',
        timeRangeFilter,
        dataOriginFilter: originFilter,
      }), { EXERCISE_DURATION_TOTAL: null }),

      // Heart Rate history — aggregate per day
      safeFetch(aggregateGroupByDuration({
        recordType: 'HeartRate',
        timeRangeFilter: historyFilter,
        timeRangeSlicer: { duration: 'DAYS', length: 1 },
        dataOriginFilter: originFilter,
      }), []),
      // Sleep history — read all sessions in the 14-day range
      safeFetch(readRecords('SleepSession', {
        timeRangeFilter: historyFilter,
        pageSize: 30,
        ascendingOrder: false,
        dataOriginFilter: originFilter,
      }), { records: [] }),
      // Exercise history — aggregate per day
      safeFetch(aggregateGroupByDuration({
        recordType: 'ExerciseSession',
        timeRangeFilter: historyFilter,
        timeRangeSlicer: { duration: 'DAYS', length: 1 },
        dataOriginFilter: originFilter,
      }), []),
      // SpO2 history — read all readings in the 14-day range
      safeFetch(readRecords('OxygenSaturation', {
        timeRangeFilter: historyFilter,
        pageSize: 200,
        ascendingOrder: false,
        dataOriginFilter: originFilter,
      }), { records: [] }),
    ]);

    // ── Process today's values ───────────────────────────────────────────
    // Heart Rate
    let heartRate: number | null = null;
    const allHeartSamples: number[] = [];
    for (const record of heartRecords.records) {
      if (record.samples) {
        for (const sample of record.samples) {
          if (sample.beatsPerMinute > 0) {
            allHeartSamples.push(sample.beatsPerMinute);
          }
        }
      }
    }
    if (allHeartSamples.length > 0) {
      heartRate = allHeartSamples[0];
    }

    // SpO2 — average today's readings
    let spo2: number | null = null;
    const spo2Readings: number[] = [];
    for (const record of oxygenRecords.records) {
      const pct = (record as any)?.percentage;
      if (pct != null && pct > 0 && pct <= 100) {
        spo2Readings.push(pct);
      }
    }
    if (spo2Readings.length > 0) {
      spo2 = Math.round(spo2Readings.reduce((a, b) => a + b, 0) / spo2Readings.length);
    }

    // Sleep
    const latestSleep = sleepRecords.records[0];

    // Exercise
    const exerciseDurationSeconds = (exerciseAggregate as any).EXERCISE_DURATION_TOTAL?.inSeconds ?? 0;

    // ── Build gap-free 14-day histories ──────────────────────────────────
    const dateRange = generateDateRange(HISTORY_DAYS);

    // Steps history
    const stepsByDate = new Map<string, number>();
    for (const group of stepHistoryRaw) {
      const dateKey = group.startTime.slice(0, 10);
      stepsByDate.set(dateKey, (stepsByDate.get(dateKey) ?? 0) + (group.result.COUNT_TOTAL ?? 0));
    }
    const stepHistory = dateRange.map(date => ({
      date,
      value: stepsByDate.get(date) ?? 0,
    }));

    // Calories history
    const caloriesByDate = new Map<string, number>();
    for (const group of caloriesHistoryRaw) {
      const dateKey = group.startTime.slice(0, 10);
      const kcal = (group as any).result.ENERGY_TOTAL?.inKilocalories ?? 0;
      caloriesByDate.set(dateKey, (caloriesByDate.get(dateKey) ?? 0) + kcal);
    }
    const caloriesHistory = dateRange.map(date => ({
      date,
      value: Math.round(caloriesByDate.get(date) ?? 0),
    }));

    // Heart Rate history — use AVG per day from aggregate
    const hrByDate = new Map<string, number>();
    for (const group of heartHistoryRaw) {
      const dateKey = group.startTime.slice(0, 10);
      const avg = (group as any).result?.AVG ?? (group as any).result?.BPM_AVG ?? null;
      if (avg != null && avg > 0) {
        hrByDate.set(dateKey, Math.round(avg));
      }
    }
    const heartRateHistory = dateRange.map(date => ({
      date,
      value: hrByDate.get(date) ?? 0,
    }));

    // Sleep history — map session durations to their start dates
    const sleepByDate = new Map<string, number>();
    for (const record of sleepHistoryRecords.records) {
      const dateKey = record.startTime.slice(0, 10);
      const hours = hoursBetween(record.startTime, record.endTime);
      if (hours > 0 && hours < 24) {
        sleepByDate.set(dateKey, (sleepByDate.get(dateKey) ?? 0) + hours);
      }
    }
    const sleepHistory = dateRange.map(date => ({
      date,
      value: Math.round((sleepByDate.get(date) ?? 0) * 10) / 10,
    }));

    // Exercise history — duration per day
    const exerciseByDate = new Map<string, number>();
    for (const group of exerciseHistoryRaw) {
      const dateKey = group.startTime.slice(0, 10);
      const seconds = (group as any).result?.EXERCISE_DURATION_TOTAL?.inSeconds ?? 0;
      if (seconds > 0) {
        exerciseByDate.set(dateKey, (exerciseByDate.get(dateKey) ?? 0) + Math.round(seconds / 60));
      }
    }
    const exerciseHistory = dateRange.map(date => ({
      date,
      value: exerciseByDate.get(date) ?? 0,
    }));

    // SpO2 history — average readings per day
    const spo2ByDate = new Map<string, number[]>();
    for (const record of oxygenHistoryRecords.records) {
      const dateKey = record.startTime.slice(0, 10);
      const pct = (record as any)?.percentage;
      if (pct != null && pct > 0 && pct <= 100) {
        if (!spo2ByDate.has(dateKey)) {
          spo2ByDate.set(dateKey, []);
        }
        spo2ByDate.get(dateKey)!.push(pct);
      }
    }
    const spo2History = dateRange.map(date => {
      const readings = spo2ByDate.get(date);
      if (readings && readings.length > 0) {
        return { date, value: Math.round(readings.reduce((a, b) => a + b, 0) / readings.length) };
      }
      return { date, value: 0 };
    });

    return {
      steps: stepsAggregate.COUNT_TOTAL ?? null,
      stepHistory,
      caloriesHistory,
      heartRate,
      heartRateHistory,
      sleepHours: latestSleep
        ? hoursBetween(latestSleep.startTime, latestSleep.endTime)
        : null,
      sleepStages: latestSleep?.stages ?? [],
      sleepHistory,
      spo2,
      spo2History,
      exerciseMinutes: exerciseDurationSeconds > 0 ? Math.round(exerciseDurationSeconds / 60) : null,
      exerciseHistory,
      lastUpdated: toIsoString(new Date()),
    };
  }

  private emptyDashboard(): DashboardMetrics {
    return {
      steps: null,
      stepHistory: [],
      caloriesHistory: [],
      heartRate: null,
      heartRateHistory: [],
      sleepHours: null,
      sleepStages: [],
      sleepHistory: [],
      spo2: null,
      spo2History: [],
      exerciseMinutes: null,
      exerciseHistory: [],
      lastUpdated: null,
    };
  }

  async fetchRecentRecords(limit = 10, dataOriginFilter?: string[]): Promise<HealthRecord[]> {
    const status = await this.getPermissionStatus();
    if (!status.isAuthorized) {
      return [];
    }

    const timeRangeFilter = {
      operator: 'between' as const,
      startTime: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      endTime: endOfToday().toISOString(),
    };

    const safeFetch = async <T>(promise: Promise<T>, fallback: T): Promise<T> => {
      try {
        return await promise;
      } catch (error) {
        console.warn('HealthConnect sync fetch error:', error);
        return fallback;
      }
    };

    const originFilter = dataOriginFilter?.length ? dataOriginFilter : undefined;

    const [heartRecords, sleepRecords, stepHistoryRaw, caloriesHistoryRaw] = await Promise.all([
      safeFetch(readRecords('HeartRate', {
        timeRangeFilter,
        pageSize: limit,
        ascendingOrder: false,
        dataOriginFilter: originFilter,
      }), { records: [] }),
      safeFetch(readRecords('SleepSession', {
        timeRangeFilter,
        pageSize: limit,
        ascendingOrder: false,
        dataOriginFilter: originFilter,
      }), { records: [] }),
      safeFetch(aggregateGroupByDuration({
        recordType: 'Steps',
        timeRangeFilter,
        timeRangeSlicer: { duration: 'DAYS', length: 1 },
        dataOriginFilter: originFilter,
      }), []),
      safeFetch(aggregateGroupByDuration({
        recordType: 'TotalCaloriesBurned',
        timeRangeFilter,
        timeRangeSlicer: { duration: 'DAYS', length: 1 },
        dataOriginFilter: originFilter,
      }), []),
    ]);

    const records: HealthRecord[] = [];

    for (const group of stepHistoryRaw) {
      const val = group.result.COUNT_TOTAL;
      if (val != null && val > 0) {
        records.push({
          id: `steps-${group.startTime.slice(0, 10)}`,
          metricType: 'steps',
          category: 'activity',
          value: val,
          unit: 'count',
          source: 'health_connect',
          startTime: group.startTime,
          endTime: group.endTime,
        });
      }
    }

    for (const group of caloriesHistoryRaw) {
      const val = (group as any).result.ENERGY_TOTAL?.inKilocalories;
      if (val != null && val > 0) {
        records.push({
          id: `calories-${group.startTime.slice(0, 10)}`,
          metricType: 'calories_burned',
          category: 'activity',
          value: Math.round(val),
          unit: 'kcal',
          source: 'health_connect',
          startTime: group.startTime,
          endTime: group.endTime,
        });
      }
    }

    for (const record of heartRecords.records) {
      const sample = record.samples?.[record.samples.length - 1];
      if (!sample) {
        continue;
      }

      records.push({
        id: record.metadata?.id ?? `${record.startTime}-heart`,
        metricType: 'heart_rate',
        category: 'heart',
        value: sample.beatsPerMinute,
        unit: 'bpm',
        source: 'health_connect',
        startTime: record.startTime,
        endTime: record.endTime,
      });
    }

    for (const record of sleepRecords.records) {
      records.push({
        id: record.metadata?.id ?? `${record.startTime}-sleep`,
        metricType: 'sleep_duration',
        category: 'sleep',
        value: hoursBetween(record.startTime, record.endTime),
        unit: 'h',
        source: 'health_connect',
        startTime: record.startTime,
        endTime: record.endTime,
      });
    }

    return records.slice(0, limit);
  }
}
