const { Queue, Worker } = require('bullmq');
const IORedis = require('ioredis');
const { redis } = require('../../config/env');
const { aggregateSummaries } = require('./aggregateSummaries.job');
const { triggerAiAnalysis } = require('./triggerAiAnalysis.job');

let connection;
let jobQueue;

/**
 * Initialize BullMQ scheduler with repeatable nightly jobs.
 * Silently skips if Redis is unavailable (jobs are optional for dev).
 */
async function initScheduler() {
  try {
    // Only try to connect a few times so we don't spam ECONNREFUSED
    connection = new IORedis(redis.url, { 
      maxRetriesPerRequest: 1,
      retryStrategy(times) {
        if (times > 3) {
          return null; // Stop retrying
        }
        return Math.min(times * 50, 2000);
      }
    });

    connection.on('error', err => {
      console.warn('[SCHEDULER] Redis connection error:', err.message);
    });

    jobQueue = new Queue('healthbit-jobs', { connection });
    jobQueue.on('error', err => {
      console.warn('[SCHEDULER] Queue error (Redis might be down):', err.message);
    });

    try {
      // Nightly aggregation (runs at 2:00 AM)
      await jobQueue.add('aggregateSummaries', {}, {
        repeat: { pattern: '0 2 * * *' },
      });

      // Nightly AI trigger (runs at 3:00 AM)
      await jobQueue.add('triggerAiAnalysis', {}, {
        repeat: { pattern: '0 3 * * *' },
      });
    } catch (err) {
      console.warn('[SCHEDULER] Failed to add jobs to queue:', err.message);
    }

    // Worker to process jobs
    const worker = new Worker('healthbit-jobs', async (job) => {
      switch (job.name) {
        case 'aggregateSummaries':
          await aggregateSummaries();
          break;
        case 'triggerAiAnalysis':
          await triggerAiAnalysis();
          break;
        default:
          console.log(`[SCHEDULER] Unknown job: ${job.name}`);
      }
    }, { connection });

    worker.on('failed', (job, err) => {
      console.error(`[SCHEDULER] Job ${job.name} failed:`, err.message);
    });

    worker.on('error', err => {
      console.warn('[SCHEDULER] Worker error (Redis might be down):', err.message);
    });

    console.log('[SCHEDULER] BullMQ scheduler initialized');
  } catch (error) {
    console.warn('[SCHEDULER] Redis unavailable — background jobs disabled:', error.message);
  }
}

module.exports = { initScheduler };
