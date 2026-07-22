/**
 * Validation Service — per-metric plausibility checks and unit normalization
 * Source: docs/issues.md §3 and testing.md §2.1, §2.3
 */

// Canonical units and valid ranges per metric type
const METRIC_RULES = {
  heart_rate:         { unit: 'bpm',    min: 20,   max: 300  },
  resting_heart_rate: { unit: 'bpm',    min: 20,   max: 200  },
  hrv:                { unit: 'ms',     min: 0,    max: 300  },
  steps:              { unit: 'count',  min: 0,    max: 200000 },
  distance:           { unit: 'km',     min: 0,    max: 500  },
  calories:           { unit: 'kcal',   min: 0,    max: 50000 },
  active_minutes:     { unit: 'min',    min: 0,    max: 1440 },
  exercise:           { unit: 'min',    min: 0,    max: 1440 },
  sleep:              { unit: 'hours',  min: 0,    max: 24   },
  spo2:               { unit: '%',      min: 0,    max: 100  },
  blood_pressure:     { unit: 'mmHg',   min: 20,   max: 300  },
  weight:             { unit: 'kg',     min: 1,    max: 500  },
};

// Known unit conversions
const UNIT_CONVERSIONS = {
  lb:  { to: 'kg',   factor: 0.453592 },
  lbs: { to: 'kg',   factor: 0.453592 },
  F:   { to: 'C',    factor: null },   // special formula
  mi:  { to: 'km',   factor: 1.60934  },
};

/**
 * Normalize a value to canonical units.
 * Returns { value, unit } in canonical form.
 */
function normalizeUnit(value, unit, metricType) {
  const rule = METRIC_RULES[metricType];
  if (!rule) return { value, unit }; // unknown metric, pass through

  // Already canonical
  if (unit === rule.unit) return { value, unit };

  // Temperature special case
  if (unit === 'F' || unit === '°F') {
    return { value: (value - 32) * 5 / 9, unit: '°C' };
  }

  const conversion = UNIT_CONVERSIONS[unit];
  if (conversion) {
    return { value: value * conversion.factor, unit: conversion.to };
  }

  // Unknown unit — pass through (will be stored as-is)
  return { value, unit };
}

/**
 * Validate a single health record.
 * Returns { valid: true } or { valid: false, reason: string }
 */
function validateRecord(record) {
  const { metric_type, value, recorded_at } = record;

  // Check metric_type is known
  const rule = METRIC_RULES[metric_type];
  if (!rule) {
    return { valid: false, reason: 'UNKNOWN_METRIC_TYPE' };
  }

  // Check value is a number
  if (typeof value !== 'number' || isNaN(value)) {
    return { valid: false, reason: 'INVALID_VALUE' };
  }

  // Check value is in range
  if (value < rule.min || value > rule.max) {
    return { valid: false, reason: 'OUT_OF_RANGE' };
  }

  // Check timestamp is not in the future (allow 5 min buffer for clock skew)
  const recordedDate = new Date(recorded_at);
  const now = new Date();
  now.setMinutes(now.getMinutes() + 5);
  if (recordedDate > now) {
    return { valid: false, reason: 'FUTURE_TIMESTAMP' };
  }

  return { valid: true };
}

module.exports = {
  METRIC_RULES,
  normalizeUnit,
  validateRecord,
};
