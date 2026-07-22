/**
 * Synthetic Data Seeder
 * Creates fake patients, sources, and realistic health records for demo/testing.
 * Source: docs/issues.md §8
 *
 * Usage: node src/db/seed.js
 */

const db = require('./pool');
const bcrypt = require('bcrypt');
const { bcrypt: bcryptConfig } = require('../../config/env');

// Metric types with realistic daily value generators
const METRIC_GENERATORS = {
  heart_rate:         () => 55 + Math.random() * 45,   // 55–100 bpm
  resting_heart_rate: () => 55 + Math.random() * 20,   // 55–75 bpm
  steps:              () => Math.floor(2000 + Math.random() * 10000), // 2k–12k
  calories:           () => Math.floor(1500 + Math.random() * 1500),
  sleep:              () => 5 + Math.random() * 4,       // 5–9 hours
  spo2:               () => 94 + Math.random() * 6,      // 94–100%
  weight:             () => 60 + Math.random() * 30,     // 60–90 kg
  active_minutes:     () => Math.floor(10 + Math.random() * 90),
};

const UNITS = {
  heart_rate: 'bpm',
  resting_heart_rate: 'bpm',
  steps: 'count',
  calories: 'kcal',
  sleep: 'hours',
  spo2: '%',
  weight: 'kg',
  active_minutes: 'min',
};

async function seed() {
  console.log('🌱 Seeding database...\n');

  // 1. Create demo patients
  const passwordHash = await bcrypt.hash('password123', bcryptConfig.saltRounds);

  const patients = [
    { email: 'alice@demo.com', full_name: 'Alice Johnson', dob: '1990-03-15' },
    { email: 'bob@demo.com', full_name: 'Bob Smith', dob: '1985-07-22' },
    { email: 'charlie@demo.com', full_name: 'Charlie Brown', dob: '1998-11-08' },
  ];

  const patientIds = [];
  for (const p of patients) {
    const result = await db.query(
      `INSERT INTO patients (email, password_hash, full_name, date_of_birth)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
       RETURNING id`,
      [p.email, passwordHash, p.full_name, p.dob]
    );
    patientIds.push(result.rows[0].id);
    console.log(`  ✓ Patient: ${p.full_name} (${p.email})`);
  }

  // 2. Create a demo doctor
  const doctorResult = await db.query(
    `INSERT INTO doctors (email, password_hash, full_name)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
     RETURNING id`,
    ['dr.sharma@demo.com', passwordHash, 'Dr. A. Sharma']
  );
  const doctorId = doctorResult.rows[0].id;
  console.log(`  ✓ Doctor: Dr. A. Sharma (dr.sharma@demo.com)`);

  // 3. Link doctor to all patients
  for (const pid of patientIds) {
    await db.query(
      `INSERT INTO doctor_patient_links (doctor_id, patient_id)
       VALUES ($1, $2)
       ON CONFLICT (doctor_id, patient_id) DO NOTHING`,
      [doctorId, pid]
    );
  }
  console.log(`  ✓ Doctor linked to ${patientIds.length} patients`);

  // 4. Create health sources for each patient
  const sourceIds = [];
  for (const pid of patientIds) {
    const sourceResult = await db.query(
      `INSERT INTO health_sources (patient_id, platform, provider_name)
       VALUES ($1, 'health_connect', 'Samsung Health')
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [pid]
    );
    if (sourceResult.rows.length > 0) {
      sourceIds.push({ patientId: pid, sourceId: sourceResult.rows[0].id });
    }
  }
  console.log(`  ✓ Health sources created\n`);

  // 5. Generate 30 days of health records for each patient
  console.log('  Generating health records (30 days)...');
  let totalRecords = 0;

  for (const { patientId, sourceId } of sourceIds) {
    for (let day = 0; day < 30; day++) {
      const date = new Date();
      date.setDate(date.getDate() - day);

      for (const [metricType, generator] of Object.entries(METRIC_GENERATORS)) {
        // Multiple readings per day for HR-like metrics
        const readingsPerDay = metricType.includes('heart') ? 6 : 1;

        for (let r = 0; r < readingsPerDay; r++) {
          const recordedAt = new Date(date);
          recordedAt.setHours(6 + r * 3, Math.floor(Math.random() * 60));

          const value = parseFloat(generator().toFixed(1));

          await db.query(
            `INSERT INTO health_records (patient_id, source_id, metric_type, value, unit, recorded_at)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT DO NOTHING`,
            [patientId, sourceId, metricType, value, UNITS[metricType], recordedAt.toISOString()]
          );
          totalRecords++;
        }
      }
    }
  }
  console.log(`  ✓ ${totalRecords} health records created\n`);

  // 6. Set some consents
  for (const pid of patientIds) {
    for (const mt of ['heart_rate', 'steps', 'sleep', 'spo2']) {
      await db.query(
        `INSERT INTO data_consents (patient_id, metric_type, granted)
         VALUES ($1, $2, true)
         ON CONFLICT (patient_id, metric_type) DO NOTHING`,
        [pid, mt]
      );
    }
    // Weight is NOT shared
    await db.query(
      `INSERT INTO data_consents (patient_id, metric_type, granted)
       VALUES ($1, 'weight', false)
       ON CONFLICT (patient_id, metric_type) DO NOTHING`,
      [pid]
    );
  }
  console.log('  ✓ Consent settings applied');

  // 7. Create a sample AI report
  await db.query(
    `INSERT INTO ai_reports (patient_id, report_type, summary, data)
     VALUES ($1, 'health_score', 'Overall health score based on 30-day data', $2)`,
    [patientIds[0], JSON.stringify({ score: 82 })]
  );
  console.log('  ✓ Sample AI report created');

  // 8. Create a sample notification
  await db.query(
    `INSERT INTO notifications (recipient_id, recipient_type, type, title, body, related_metric_type)
     VALUES ($1, 'patient', 'ai_alert', 'Resting heart rate trending up', 'Your resting heart rate has increased over the last 2 weeks.', 'heart_rate')`,
    [patientIds[0]]
  );
  console.log('  ✓ Sample notification created');

  console.log('\n🎉 Seed complete!\n');
  console.log('Demo credentials:');
  console.log('  Patient: alice@demo.com / password123');
  console.log('  Patient: bob@demo.com / password123');
  console.log('  Doctor:  dr.sharma@demo.com / password123\n');

  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
