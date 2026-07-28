export type HealthDataSource = 'healthkit' | 'health_connect' | 'ble';

export type HealthMetricCategory =
  | 'activity'
  | 'heart'
  | 'blood_oxygen'
  | 'blood_pressure'
  | 'sleep'
  | 'weight'
  | 'exercise'
  | 'nutrition'
  | 'temperature'
  | 'respiratory'
  | 'ecg';

export type HealthMetricType =
  | 'steps'
  | 'distance'
  | 'calories_burned'
  | 'active_minutes'
  | 'exercise_sessions'
  | 'floors_climbed'
  | 'heart_rate'
  | 'resting_heart_rate'
  | 'heart_rate_variability'
  | 'spo2'
  | 'systolic_bp'
  | 'diastolic_bp'
  | 'sleep_duration'
  | 'sleep_stages'
  | 'weight'
  | 'bmi'
  | 'body_fat'
  | 'lean_mass'
  | 'respiratory_rate'
  | 'body_temperature'
  | 'ecg';

export interface HealthRecord {
  id: string;
  metricType: HealthMetricType;
  category: HealthMetricCategory;
  value: number;
  unit: string;
  source: HealthDataSource;
  deviceId?: string;
  startTime: string;
  endTime?: string;
  syncedAt?: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface DashboardMetrics {
  steps: number | null;
  stepHistory?: { date: string; value: number }[];
  caloriesHistory?: { date: string; value: number }[];
  heartRate: number | null;
  heartRateHistory?: { date: string; value: number }[];
  sleepHours: number | null;
  sleepStages?: any[]; // For sleep cycle visualization
  sleepHistory?: { date: string; value: number }[];
  spo2: number | null;
  spo2History?: { date: string; value: number }[];
  exerciseMinutes: number | null;
  exerciseHistory?: { date: string; value: number }[];
  lastUpdated: string | null;
}

export interface HealthPermissionStatus {
  isAvailable: boolean;
  isAuthorized: boolean;
  platform: 'ios' | 'android' | 'unsupported';
}

export type { SyncStatus, SyncRecordsResult, AuthUser, AuthResponse } from '../api';
