/**
 * Health API — Backend endpoint wrappers
 * Source: docs/api.md §4, §5, §6
 *
 * Updated to match the actual backend contract for sync, sources, records, summary.
 */

import { apiRequest } from './client';
import type { DashboardMetrics, HealthRecord } from '../../types/health';
import type { SyncRecordsResult } from '../../types/api';

// ── Health Sources ──────────────────────────────────────────────────────────────

export interface HealthSourceResponse {
  id: string;
  platform: string;
  provider_name: string | null;
  connected_at: string;
  last_synced_at: string | null;
  is_active: boolean;
  already_existed?: boolean;
}

export async function registerHealthSource(
  platform: 'health_connect' | 'apple_health',
  providerName?: string,
): Promise<HealthSourceResponse> {
  return apiRequest<HealthSourceResponse>('/health/sources', {
    method: 'POST',
    body: { platform, provider_name: providerName },
  });
}

export async function listHealthSources(): Promise<{ sources: HealthSourceResponse[] }> {
  return apiRequest<{ sources: HealthSourceResponse[] }>('/health/sources');
}

// ── Health Sync (Core Ingestion) ────────────────────────────────────────────────

export interface SyncPayloadRecord {
  metric_type: string;
  value: number;
  unit: string;
  recorded_at: string;
  raw_payload?: unknown;
}

export interface SyncResponse {
  inserted: number;
  skipped_duplicates: number;
  rejected: Array<{
    metric_type: string;
    recorded_at: string;
    reason: string;
  }>;
  synced_at: string;
}

export async function syncHealthRecords(
  sourceId: string,
  records: SyncPayloadRecord[],
): Promise<SyncResponse> {
  return apiRequest<SyncResponse>('/health/sync', {
    method: 'POST',
    body: { source_id: sourceId, records },
  });
}

// ── Health Records Query ────────────────────────────────────────────────────────

export async function fetchBackendRecords(
  metricType: string,
  from: string,
  to: string,
  page = 1,
  pageSize = 50,
): Promise<{
  records: Array<{
    id: string;
    metric_type: string;
    value: number;
    unit: string;
    recorded_at: string;
    source: { platform: string; provider_name: string | null };
  }>;
  page: number;
  page_size: number;
  total_count: number;
}> {
  const params = new URLSearchParams({
    metric_type: metricType,
    from,
    to,
    page: String(page),
    page_size: String(pageSize),
  });

  return apiRequest(`/health/records?${params.toString()}`);
}

// ── Health Summary ──────────────────────────────────────────────────────────────

export async function fetchBackendSummary(
  period: 'day' | 'week' | 'month' | '3months',
  metricType?: string,
): Promise<{
  period: string;
  summaries: Array<{
    metric_type: string;
    avg_value: number | null;
    min_value: number | null;
    max_value: number | null;
    record_count: number;
    unit: string;
  }>;
}> {
  const params = new URLSearchParams({ period });
  if (metricType) {
    params.set('metric_type', metricType);
  }

  return apiRequest(`/health/summary?${params.toString()}`);
}

// ── Dashboard Convenience ───────────────────────────────────────────────────────

export async function fetchBackendDashboard(): Promise<DashboardMetrics> {
  return apiRequest<DashboardMetrics>('/health/dashboard');
}
