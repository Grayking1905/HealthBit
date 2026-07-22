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

  fetchDashboardMetrics(): Promise<DashboardMetrics>;

  fetchRecentRecords(limit?: number): Promise<HealthRecord[]>;
}
