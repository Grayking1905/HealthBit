import type { HealthRecordInput } from '../types/index.js';

const REQUIRED_FIELDS = [
  'id',
  'metricType',
  'category',
  'value',
  'unit',
  'source',
  'startTime',
] as const;

export function validateHealthRecords(
  records: unknown,
): { valid: true; records: HealthRecordInput[] } | { valid: false; error: string } {
  if (!Array.isArray(records)) {
    return { valid: false, error: 'records must be an array' };
  }

  if (records.length === 0) {
    return { valid: true, records: [] };
  }

  if (records.length > 500) {
    return { valid: false, error: 'Maximum 500 records per sync request' };
  }

  const validated: HealthRecordInput[] = [];

  for (const [index, record] of records.entries()) {
    if (!record || typeof record !== 'object') {
      return { valid: false, error: `Record at index ${index} is invalid` };
    }

    const candidate = record as Record<string, unknown>;

    for (const field of REQUIRED_FIELDS) {
      if (typeof candidate[field] !== 'string' && typeof candidate[field] !== 'number') {
        return {
          valid: false,
          error: `Record at index ${index} is missing field "${field}"`,
        };
      }
    }

    if (typeof candidate.value !== 'number' || Number.isNaN(candidate.value)) {
      return {
        valid: false,
        error: `Record at index ${index} has an invalid value`,
      };
    }

    validated.push({
      id: String(candidate.id),
      metricType: String(candidate.metricType),
      category: String(candidate.category),
      value: candidate.value,
      unit: String(candidate.unit),
      source: String(candidate.source),
      deviceId:
        typeof candidate.deviceId === 'string' ? candidate.deviceId : undefined,
      startTime: String(candidate.startTime),
      endTime:
        typeof candidate.endTime === 'string' ? candidate.endTime : undefined,
      syncedAt:
        typeof candidate.syncedAt === 'string' ? candidate.syncedAt : undefined,
      metadata:
        candidate.metadata && typeof candidate.metadata === 'object'
          ? (candidate.metadata as Record<string, string | number | boolean>)
          : undefined,
    });
  }

  return { valid: true, records: validated };
}
