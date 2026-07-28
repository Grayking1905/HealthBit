/**
 * Health Connect Data Source Configuration
 *
 * Maps friendly app names to their Android package names used by
 * Health Connect's `dataOriginFilter`. When a source is selected,
 * only data written by that app's package will be queried.
 *
 * "All Sources" (null filter) merges data from every contributing app.
 */

export interface HealthAppSource {
  id: string;
  label: string;
  /** Android package name(s) — null means "all sources" */
  packageNames: string[] | null;
  icon: string;
}

export const HEALTH_APP_SOURCES: HealthAppSource[] = [
  {
    id: 'all',
    label: 'All Sources',
    packageNames: null,
    icon: '📊',
  },
  {
    id: 'noisefit',
    label: 'NoiseFit',
    packageNames: ['com.noise.health'],
    icon: '⌚',
  },
  {
    id: 'google_fit',
    label: 'Google Fit',
    packageNames: ['com.google.android.apps.fitness'],
    icon: '💚',
  },
  {
    id: 'samsung_health',
    label: 'Samsung Health',
    packageNames: ['com.sec.android.app.shealth'],
    icon: '💙',
  },
];

export function getSourceById(id: string): HealthAppSource {
  return HEALTH_APP_SOURCES.find(s => s.id === id) ?? HEALTH_APP_SOURCES[0];
}
