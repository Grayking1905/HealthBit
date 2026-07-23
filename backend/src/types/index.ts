export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
}

export interface HealthRecordInput {
  id: string;
  metricType: string;
  category: string;
  value: number;
  unit: string;
  source: string;
  deviceId?: string;
  startTime: string;
  endTime?: string;
  syncedAt?: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface SyncRecordsResult {
  accepted: number;
  updated: number;
  skipped: number;
  conflicts: Array<{
    clientRecordId: string;
    reason: string;
  }>;
  syncedAt: string;
}

export interface DashboardMetrics {
  steps: number | null;
  heartRate: number | null;
  sleepHours: number | null;
  lastUpdated: string | null;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export {};
