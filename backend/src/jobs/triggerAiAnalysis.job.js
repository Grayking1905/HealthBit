const db = require('../db/pool');
const { aiService: aiConfig } = require('../../config/env');

/**
 * Nightly job: for each patient with recent data, call the FastAPI AI service.
 * Source: docs/prd.md §5.10.4, §5.10.5
 */
async function triggerAiAnalysis() {
  console.log('[JOB] triggerAiAnalysis started');

  try {
    // Get all patients who have data synced in the last 7 days
    const patients = await db.query(`
      SELECT DISTINCT patient_id FROM health_records
      WHERE recorded_at >= now() - INTERVAL '7 days'
    `);

    for (const { patient_id } of patients.rows) {
      try {
        const response = await fetch(`${aiConfig.url}/analyze`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ patient_id }),
        });

        if (!response.ok) {
          console.warn(`[JOB] AI analysis failed for patient ${patient_id}: ${response.status}`);
        }
      } catch (err) {
        console.warn(`[JOB] Could not reach AI service for patient ${patient_id}:`, err.message);
      }
    }

    console.log('[JOB] triggerAiAnalysis completed');
  } catch (error) {
    console.error('[JOB] triggerAiAnalysis failed:', error);
  }
}

module.exports = { triggerAiAnalysis };
