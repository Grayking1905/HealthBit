import { NativeModules, Platform } from 'react-native';

/**
 * Set to your PC's Wi‑Fi IP when testing on a physical Android device.
 * Find it with: ipconfig (Windows) — use the IPv4 under your Wi‑Fi adapter.
 * Set back to null when using an emulator (uses 10.0.2.2 automatically).
 */
export const DEV_API_HOST_OVERRIDE: string | null = '192.168.137.112';

const DEV_PORT = 3000;
const ANDROID_EMULATOR_HOST = '10.0.2.2';
const IOS_SIMULATOR_HOST = 'localhost';

function getHostFromMetroScriptUrl(): string | null {
  const sourceCode = NativeModules.SourceCode as
    | { scriptURL?: string }
    | undefined;

  const scriptURL = sourceCode?.scriptURL;
  if (!scriptURL) {
    return null;
  }

  const match = scriptURL.match(/^https?:\/\/([^/:]+)/);
  const host = match?.[1];

  if (!host || host === 'localhost' || host === '127.0.0.1') {
    return null;
  }

  return host;
}

export function getDevApiHost(): string {
  if (DEV_API_HOST_OVERRIDE) {
    return DEV_API_HOST_OVERRIDE;
  }

  const metroHost = getHostFromMetroScriptUrl();
  if (metroHost) {
    return metroHost;
  }

  if (Platform.OS === 'android') {
    return ANDROID_EMULATOR_HOST;
  }

  return IOS_SIMULATOR_HOST;
}

export function getDevApiBaseUrl(): string {
  return `http://${getDevApiHost()}:${DEV_PORT}/api/v1`;
}

export const DEV_API_PORT = DEV_PORT;
