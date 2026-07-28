import type {
  DashboardMetrics,
  HealthPermissionStatus,
  HealthRecord,
} from '../types/health';

export interface HealthDataProvider {
  readonly platform: 'ios' | 'android';

  isAvailable(): Promise<boolean>;

  requestPermissions(): Promise<HealthPermissionStatus>;

  getPermissionStatus(): Promise<HealthPermissionStatus>;

  fetchDashboardMetrics(dataOriginFilter?: string[]): Promise<DashboardMetrics>;

  fetchRecentRecords(limit?: number, dataOriginFilter?: string[]): Promise<HealthRecord[]>;
}
