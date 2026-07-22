import { apiRequest } from './client';
import type { DashboardMetrics, HealthRecord } from '../../types/health';
import type { SyncRecordsResult } from '../../types/api';

export async function syncHealthRecords(
  records: HealthRecord[],
): Promise<SyncRecordsResult> {
  return apiRequest<SyncRecordsResult>('/health/records/sync', {
    method: 'POST',
    body: { records },
  });
}

export async function fetchBackendDashboard(): Promise<DashboardMetrics> {
  return apiRequest<DashboardMetrics>('/health/dashboard');
}

export async function fetchBackendRecords(
  since?: string,
  limit = 100,
): Promise<HealthRecord[]> {
  const params = new URLSearchParams();
  if (since) {
    params.set('since', since);
  }
  params.set('limit', String(limit));

  const response = await apiRequest<{ records: HealthRecord[] }>(
    `/health/records?${params.toString()}`,
  );
  return response.records;
}
