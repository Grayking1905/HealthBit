/**
 * SyncScheduler — Simple interval-based sync scheduler
 * Source: docs/prd.md §4.1 — "sync on app open, plus a periodic background job"
 *
 * This provides a simple in-app interval timer for periodic sync.
 * For true background sync (app killed), Android WorkManager / iOS BGTaskScheduler
 * would need native module integration — deferred for now.
 */

import { healthSyncService } from './HealthSyncService';
import type { SyncStatus } from '../../types/api';

export type SyncInterval = '15min' | '30min' | '1hour' | '4hours' | 'manual';

const INTERVAL_MS: Record<Exclude<SyncInterval, 'manual'>, number> = {
  '15min': 15 * 60 * 1000,
  '30min': 30 * 60 * 1000,
  '1hour': 60 * 60 * 1000,
  '4hours': 4 * 60 * 60 * 1000,
};

class SyncScheduler {
  private timerId: ReturnType<typeof setInterval> | null = null;
  private currentInterval: SyncInterval = 'manual';
  private onSyncComplete?: (status: SyncStatus) => void;

  /**
   * Start automatic sync at the given interval.
   * Setting interval to 'manual' stops auto-sync.
   */
  start(interval: SyncInterval, onComplete?: (status: SyncStatus) => void): void {
    this.stop(); // Clear any existing timer

    this.currentInterval = interval;
    this.onSyncComplete = onComplete;

    if (interval === 'manual') {
      return;
    }

    const ms = INTERVAL_MS[interval];

    this.timerId = setInterval(async () => {
      try {
        console.log(`[SyncScheduler] Auto-sync triggered (interval: ${interval})`);
        const status = await healthSyncService.syncToBackend();
        this.onSyncComplete?.(status);
      } catch (error) {
        console.warn('[SyncScheduler] Auto-sync error:', error);
      }
    }, ms);

    console.log(`[SyncScheduler] Started auto-sync every ${interval}`);
  }

  /**
   * Stop automatic sync
   */
  stop(): void {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
      console.log('[SyncScheduler] Stopped auto-sync');
    }
    this.currentInterval = 'manual';
  }

  /**
   * Get current scheduler state
   */
  getInterval(): SyncInterval {
    return this.currentInterval;
  }

  isRunning(): boolean {
    return this.timerId !== null;
  }
}

export const syncScheduler = new SyncScheduler();
