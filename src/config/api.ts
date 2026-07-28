import { getDevApiBaseUrl } from './devApiHost';

// For prototype builds, always use the dev API URL since there is
// no production server yet. Replace this with the real production
// URL when deploying to production.
export const API_BASE_URL = getDevApiBaseUrl();

export { getDevApiBaseUrl, getDevApiHost } from './devApiHost';
