import { apiRequest } from './client';
import type { DashboardMetrics, HealthRecord } from '../../types/health';
import type { SyncRecordsResult } from '../../types/api';

export async function syncHealthRecords(
  sourceId: string | number,
  records: HealthRecord[],
): Promise<SyncRecordsResult> {
  // Map frontend HealthRecord to backend schema
  const payloadRecords = records.map(r => ({
    metric_type: r.metricType,
    value: r.value,
    unit: r.unit,
    recorded_at: r.endTime || r.startTime,
  }));

  return apiRequest<SyncRecordsResult>('/health/sync', {
    method: 'POST',
    body: { 
      source_id: sourceId,
      records: payloadRecords 
    },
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
