/**
 * Request Validation Schemas (Zod)
 * Source: docs/api.md — all request body contracts
 *         docs/prd.md §5.4 — plausible value ranges
 */

import { z } from 'zod';

// ── Auth Schemas ────────────────────────────────────────────────────────────────

export const registerSchema = z.object({
  email: z.string().email('Must be a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  full_name: z.string().min(1).optional(),
  date_of_birth: z.string().optional(), // ISO date string
});

export const loginSchema = z.object({
  email: z.string().email('Must be a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const refreshSchema = z.object({
  refresh_token: z.string().min(1, 'Refresh token is required'),
});

// ── Health Source Schemas ────────────────────────────────────────────────────────

export const createSourceSchema = z.object({
  platform: z.enum(['health_connect', 'apple_health']),
  provider_name: z.string().optional(),
});

// ── Health Sync Schemas ─────────────────────────────────────────────────────────

/**
 * Plausible value ranges per metric type.
 * Records outside these ranges are rejected (not an error, just skipped).
 * Source: docs/issues.md §4 — "noisy wearable data"
 */
export const METRIC_RANGES: Record<string, { min: number; max: number; unit: string }> = {
  heart_rate:             { min: 20,    max: 300,    unit: 'bpm' },
  resting_heart_rate:     { min: 25,    max: 200,    unit: 'bpm' },
  heart_rate_variability: { min: 1,     max: 300,    unit: 'ms' },
  steps:                  { min: 0,     max: 200000, unit: 'count' },
  distance:               { min: 0,     max: 100000, unit: 'm' },
  calories_burned:        { min: 0,     max: 50000,  unit: 'kcal' },
  active_minutes:         { min: 0,     max: 1440,   unit: 'min' },
  floors_climbed:         { min: 0,     max: 500,    unit: 'count' },
  spo2:                   { min: 50,    max: 100,    unit: '%' },
  systolic_bp:            { min: 50,    max: 300,    unit: 'mmHg' },
  diastolic_bp:           { min: 20,    max: 200,    unit: 'mmHg' },
  sleep_duration:         { min: 0,     max: 24,     unit: 'h' },
  weight:                 { min: 1,     max: 500,    unit: 'kg' },
  bmi:                    { min: 5,     max: 100,    unit: 'kg/m2' },
  body_fat:               { min: 1,     max: 80,     unit: '%' },
  lean_mass:              { min: 1,     max: 200,    unit: 'kg' },
  respiratory_rate:       { min: 4,     max: 60,     unit: 'breaths/min' },
  body_temperature:       { min: 30,    max: 45,     unit: '°C' },
  exercise_sessions:      { min: 0,     max: 1440,   unit: 'min' },
};

const syncRecordSchema = z.object({
  metric_type: z.string().min(1),
  value: z.number(),
  unit: z.string().min(1),
  recorded_at: z.string().datetime({ message: 'Must be an ISO 8601 datetime string' }),
  raw_payload: z.any().optional(),
});

export const syncBatchSchema = z.object({
  source_id: z.string().uuid('source_id must be a valid UUID'),
  records: z.array(syncRecordSchema).min(1, 'At least one record is required').max(1000, 'Batch size limited to 1000 records'),
});

// ── Query Schemas ───────────────────────────────────────────────────────────────

export const recordsQuerySchema = z.object({
  metric_type: z.string().min(1),
  from: z.string().datetime(),
  to: z.string().datetime(),
  page: z.coerce.number().int().positive().default(1),
  page_size: z.coerce.number().int().positive().max(200).default(50),
});

export const summaryQuerySchema = z.object({
  period: z.enum(['day', 'week', 'month', '3months']),
  metric_type: z.string().optional(),
});

/**
 * Validate that a metric value is within plausible range.
 * Returns null if valid, or a reason string if rejected.
 */
export function validateMetricRange(metricType: string, value: number): string | null {
  const range = METRIC_RANGES[metricType];
  if (!range) {
    // Unknown metric type — allow it through (free-text per db.md §4)
    return null;
  }

  if (value < range.min || value > range.max) {
    return `OUT_OF_RANGE: ${metricType} value ${value} outside plausible range [${range.min}, ${range.max}]`;
  }

  return null;
}
