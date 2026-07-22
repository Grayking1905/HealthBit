import { Platform } from 'react-native';

const DEV_ANDROID_HOST = 'localhost';
const DEV_IOS_HOST = 'localhost';
const DEV_PORT = 3000;

function getDevHost(): string {
  return Platform.OS === 'android' ? DEV_ANDROID_HOST : DEV_IOS_HOST;
}

export const API_BASE_URL = __DEV__
  ? `http://${getDevHost()}:${DEV_PORT}/api`
  : 'https://api.healthbit.example.com/api';
