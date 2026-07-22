import { Platform } from 'react-native';

import { HealthConnectProvider } from './health-connect/HealthConnectProvider';
import { HealthKitProvider } from './healthkit/HealthKitProvider';
import type { HealthDataProvider } from './types';

let provider: HealthDataProvider | null = null;

export function getHealthProvider(): HealthDataProvider | null {
  if (provider) {
    return provider;
  }

  if (Platform.OS === 'ios') {
    provider = new HealthKitProvider();
  } else if (Platform.OS === 'android') {
    provider = new HealthConnectProvider();
  }

  return provider;
}

export { HealthConnectProvider } from './health-connect/HealthConnectProvider';
export { HealthKitProvider } from './healthkit/HealthKitProvider';
export type { HealthDataProvider } from './types';
