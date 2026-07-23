import { getDevApiBaseUrl } from './devApiHost';

export const API_BASE_URL = __DEV__
  ? getDevApiBaseUrl()
  : 'https://api.healthbit.example.com/api/v1';

export { getDevApiBaseUrl, getDevApiHost } from './devApiHost';
