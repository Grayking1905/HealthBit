import {
  authorizationStatusFor,
  getMostRecentQuantitySample,
  isHealthDataAvailable,
  queryCategorySamples,
  queryStatisticsForQuantity,
  requestAuthorization,
} from '@kingstinct/react-native-healthkit';
import { AuthorizationStatus } from '@kingstinct/react-native-healthkit/types';

import type { HealthDataProvider } from '../types';
import type {
  DashboardMetrics,
  HealthPermissionStatus,
  HealthRecord,
} from '../../types/health';
import { endOfToday, startOfToday, toIsoString } from '../../utils/date';

const READ_TYPES = [
  'HKQuantityTypeIdentifierStepCount',
  'HKQuantityTypeIdentifierHeartRate',
  'HKQuantityTypeIdentifierRestingHeartRate',
  'HKQuantityTypeIdentifierDistanceWalkingRunning',
  'HKQuantityTypeIdentifierActiveEnergyBurned',
  'HKQuantityTypeIdentifierOxygenSaturation',
  'HKCategoryTypeIdentifierSleepAnalysis',
] as const;

function isAuthorized(): boolean {
  return READ_TYPES.every(
    type => authorizationStatusFor(type) === AuthorizationStatus.sharingAuthorized,
  );
}

function hoursBetween(start: Date, end: Date): number {
  return (end.getTime() - start.getTime()) / (1000 * 60 * 60);
}

export class HealthKitProvider implements HealthDataProvider {
  readonly platform = 'ios' as const;

  async isAvailable(): Promise<boolean> {
    return isHealthDataAvailable();
  }

  async requestPermissions(): Promise<HealthPermissionStatus> {
    const available = await this.isAvailable();
    if (!available) {
      return {
        isAvailable: false,
        isAuthorized: false,
        platform: 'ios',
      };
    }

    await requestAuthorization({
      toRead: [...READ_TYPES],
    });

    return this.getPermissionStatus();
  }

  async getPermissionStatus(): Promise<HealthPermissionStatus> {
    const available = await this.isAvailable();
    return {
      isAvailable: available,
      isAuthorized: available && isAuthorized(),
      platform: 'ios',
    };
  }

  async fetchDashboardMetrics(): Promise<DashboardMetrics> {
    const status = await this.getPermissionStatus();
    if (!status.isAuthorized) {
      return {
        steps: null,
        heartRate: null,
        sleepHours: null,
        lastUpdated: null,
      };
    }

    const start = startOfToday();
    const end = endOfToday();

    const [stepsStats, heartSample, sleepSamples] = await Promise.all([
      queryStatisticsForQuantity('HKQuantityTypeIdentifierStepCount', ['cumulativeSum'], {
        filter: { date: { startDate: start, endDate: end } },
      }),
      getMostRecentQuantitySample('HKQuantityTypeIdentifierHeartRate'),
      queryCategorySamples('HKCategoryTypeIdentifierSleepAnalysis', {
        limit: 20,
        ascending: false,
      }),
    ]);

    const latestSleep = sleepSamples[0];
    const sleepHours =
      latestSleep?.startDate && latestSleep?.endDate
        ? hoursBetween(latestSleep.startDate, latestSleep.endDate)
        : null;

    return {
      steps: stepsStats.sumQuantity?.quantity ?? null,
      heartRate: heartSample?.quantity ?? null,
      sleepHours,
      lastUpdated: toIsoString(new Date()),
    };
  }

  async fetchRecentRecords(limit = 10): Promise<HealthRecord[]> {
    const status = await this.getPermissionStatus();
    if (!status.isAuthorized) {
      return [];
    }

    const start = startOfToday();
    const end = endOfToday();

    const [stepsStats, heartSample, sleepSamples] = await Promise.all([
      queryStatisticsForQuantity('HKQuantityTypeIdentifierStepCount', ['cumulativeSum'], {
        filter: { date: { startDate: start, endDate: end } },
      }),
      getMostRecentQuantitySample('HKQuantityTypeIdentifierHeartRate'),
      queryCategorySamples('HKCategoryTypeIdentifierSleepAnalysis', {
        limit,
        ascending: false,
      }),
    ]);

    const records: HealthRecord[] = [];
    const todayKey = start.toISOString().slice(0, 10);

    if (stepsStats.sumQuantity?.quantity != null) {
      records.push({
        id: `steps-${todayKey}`,
        metricType: 'steps',
        category: 'activity',
        value: stepsStats.sumQuantity.quantity,
        unit: stepsStats.sumQuantity.unit ?? 'count',
        source: 'healthkit',
        startTime: toIsoString(start),
        endTime: toIsoString(end),
      });
    }

    if (heartSample) {
      records.push({
        id: heartSample.uuid,
        metricType: 'heart_rate',
        category: 'heart',
        value: heartSample.quantity,
        unit: heartSample.unit ?? 'count/min',
        source: 'healthkit',
        startTime: toIsoString(heartSample.startDate),
        endTime: toIsoString(heartSample.endDate),
      });
    }

    for (const sample of sleepSamples) {
      if (!sample.startDate || !sample.endDate) {
        continue;
      }

      records.push({
        id: sample.uuid,
        metricType: 'sleep_duration',
        category: 'sleep',
        value: hoursBetween(sample.startDate, sample.endDate),
        unit: 'h',
        source: 'healthkit',
        startTime: toIsoString(sample.startDate),
        endTime: toIsoString(sample.endDate),
      });
    }

    return records.slice(0, limit);
  }
}
