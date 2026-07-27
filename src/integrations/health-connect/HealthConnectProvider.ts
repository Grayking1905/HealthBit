import {
  aggregateRecord,
  aggregateGroupByPeriod,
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
  { accessType: 'read' as const, recordType: 'ActiveCaloriesBurned' as const },
  { accessType: 'read' as const, recordType: 'OxygenSaturation' as const },
  { accessType: 'read' as const, recordType: 'BloodPressure' as const },
];

function hoursBetween(start: string, end: string): number {
  return (new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60);
}

export class HealthConnectProvider implements HealthDataProvider {
  readonly platform = 'android' as const;

  private async ensureInitialized(): Promise<boolean> {
    const status = await getSdkStatus();
    if (status !== SdkAvailabilityStatus.SDK_AVAILABLE) {
      return false;
    }

    return initialize();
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
    const available = await this.isAvailable();
    if (!available) {
      return {
        isAvailable: false,
        isAuthorized: false,
        platform: 'android',
      };
    }

    await this.ensureInitialized();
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

  async fetchDashboardMetrics(): Promise<DashboardMetrics> {
    const status = await this.getPermissionStatus();
    if (!status.isAuthorized) {
      return {
        steps: null,
        stepHistory: [],
        heartRate: null,
        sleepHours: null,
        lastUpdated: null,
      };
    }

    const timeRangeFilter = {
      operator: 'between' as const,
      startTime: startOfToday().toISOString(),
      endTime: endOfToday().toISOString(),
    };

    const historyFilter = {
      operator: 'between' as const,
      startTime: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(), // Past 7 days including today
      endTime: endOfToday().toISOString(),
    };

    const [stepsAggregate, heartRecords, sleepRecords, stepHistoryRaw] = await Promise.all([
      aggregateRecord({
        recordType: 'Steps',
        timeRangeFilter,
      }),
      readRecords('HeartRate', {
        timeRangeFilter,
        pageSize: 1,
        ascendingOrder: false,
      }),
      readRecords('SleepSession', {
        timeRangeFilter: {
          operator: 'between',
          startTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          endTime: endOfToday().toISOString(),
        },
        pageSize: 1,
        ascendingOrder: false,
      }),
      aggregateGroupByPeriod({
        recordType: 'Steps',
        timeRangeFilter: historyFilter,
        timeRangeSlicer: { period: 'DAYS', length: 1 },
      }),
    ]);

    const latestHeart = heartRecords.records[0];
    const latestHeartSample = latestHeart?.samples?.[latestHeart.samples.length - 1];
    const latestSleep = sleepRecords.records[0];

    const stepHistory = stepHistoryRaw.map(group => ({
      date: group.startTime,
      value: group.result.COUNT_TOTAL ?? 0,
    }));

    return {
      steps: stepsAggregate.COUNT_TOTAL ?? null,
      stepHistory,
      heartRate: latestHeartSample?.beatsPerMinute ?? null,
      sleepHours: latestSleep
        ? hoursBetween(latestSleep.startTime, latestSleep.endTime)
        : null,
      lastUpdated: toIsoString(new Date()),
    };
  }

  async fetchRecentRecords(limit = 10): Promise<HealthRecord[]> {
    const status = await this.getPermissionStatus();
    if (!status.isAuthorized) {
      return [];
    }

    const todayFilter = {
      operator: 'between' as const,
      startTime: startOfToday().toISOString(),
      endTime: endOfToday().toISOString(),
    };

    const timeRangeFilter = {
      operator: 'between' as const,
      startTime: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      endTime: endOfToday().toISOString(),
    };

    const [stepsAggregate, heartRecords, sleepRecords] = await Promise.all([
      aggregateRecord({
        recordType: 'Steps',
        timeRangeFilter: todayFilter,
      }),
      readRecords('HeartRate', {
        timeRangeFilter,
        pageSize: limit,
        ascendingOrder: false,
      }),
      readRecords('SleepSession', {
        timeRangeFilter,
        pageSize: limit,
        ascendingOrder: false,
      }),
    ]);

    const records: HealthRecord[] = [];
    const todayKey = startOfToday().toISOString().slice(0, 10);

    if (stepsAggregate.COUNT_TOTAL != null) {
      records.push({
        id: `steps-${todayKey}`,
        metricType: 'steps',
        category: 'activity',
        value: stepsAggregate.COUNT_TOTAL,
        unit: 'count',
        source: 'health_connect',
        startTime: todayFilter.startTime,
        endTime: todayFilter.endTime,
      });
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
