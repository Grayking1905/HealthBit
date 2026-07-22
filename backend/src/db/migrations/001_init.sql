-- HealthBit Database Schema
-- Full DDL from docs/db.md

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 1. Identity Tables
-- ============================================================

CREATE TABLE IF NOT EXISTS patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(255),
    date_of_birth DATE,
    units_preference VARCHAR(10) DEFAULT 'metric' CHECK (units_preference IN ('metric','imperial')),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS doctors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 2. Relationships
-- ============================================================

CREATE TABLE IF NOT EXISTS doctor_patient_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id UUID NOT NULL REFERENCES doctors(id),
    patient_id UUID NOT NULL REFERENCES patients(id),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active','revoked')),
    linked_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (doctor_id, patient_id)
);

-- ============================================================
-- 3. Health Sources
-- ============================================================

CREATE TABLE IF NOT EXISTS health_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id),
    platform VARCHAR(20) NOT NULL CHECK (platform IN ('health_connect','apple_health')),
    provider_name VARCHAR(100),
    connected_at TIMESTAMPTZ DEFAULT now(),
    last_synced_at TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true
);

-- ============================================================
-- 4. Health Records (core normalized table)
-- ============================================================

CREATE TABLE IF NOT EXISTS health_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id),
    source_id UUID NOT NULL REFERENCES health_sources(id),
    metric_type VARCHAR(30) NOT NULL,
    value NUMERIC NOT NULL,
    unit VARCHAR(20) NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL,
    synced_at TIMESTAMPTZ DEFAULT now(),
    raw_payload JSONB,
    UNIQUE (patient_id, source_id, metric_type, recorded_at)
);

CREATE INDEX IF NOT EXISTS idx_health_records_patient_metric_time
    ON health_records (patient_id, metric_type, recorded_at DESC);

-- ============================================================
-- 5. Daily Summary (pre-aggregated rollup)
-- ============================================================

CREATE TABLE IF NOT EXISTS daily_summary (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id),
    metric_type VARCHAR(30) NOT NULL,
    summary_date DATE NOT NULL,
    avg_value NUMERIC,
    min_value NUMERIC,
    max_value NUMERIC,
    record_count INTEGER NOT NULL,
    UNIQUE (patient_id, metric_type, summary_date)
);

-- ============================================================
-- 6. Consent (per-metric-type sharing permission)
-- ============================================================

CREATE TABLE IF NOT EXISTS data_consents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id),
    metric_type VARCHAR(30) NOT NULL,
    granted BOOLEAN NOT NULL,
    granted_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (patient_id, metric_type)
);

-- ============================================================
-- 7. AI Reports
-- ============================================================

CREATE TABLE IF NOT EXISTS ai_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id),
    report_type VARCHAR(30) CHECK (report_type IN ('health_score','anomaly','trend')),
    summary TEXT,
    data JSONB,
    generated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 8. Audit Log
-- ============================================================

CREATE TABLE IF NOT EXISTS audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID,
    actor_type VARCHAR(20) CHECK (actor_type IN ('patient','doctor','system')),
    action VARCHAR(50),
    resource_type VARCHAR(50),
    resource_id UUID,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 9. Appointments
-- ============================================================

CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id),
    doctor_id UUID NOT NULL REFERENCES doctors(id),
    scheduled_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','cancelled')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 10. Notifications
-- ============================================================

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_id UUID NOT NULL,
    recipient_type VARCHAR(10) NOT NULL CHECK (recipient_type IN ('patient','doctor')),
    type VARCHAR(30),
    title VARCHAR(255) NOT NULL,
    body TEXT,
    related_metric_type VARCHAR(30),
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);
