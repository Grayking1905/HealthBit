/**
 * Mock data for the HealthBit app
 * Realistic demo values matching api.md response shapes
 */

import { palette } from '../theme/colors';

export const mockUser = {
  id: 'usr_1',
  name: 'Mohit',
  email: 'mohit@example.com',
};

export const mockHealthScore = {
  score: 82,
  label: 'Good overall',
  trend: 'stable' as const,
};

export interface MetricSummary {
  key: string;
  title: string;
  value: string;
  unit?: string;
  accentColor: string;
  sparklineData: number[];
  stats: { current: string; avg: string; min: string; max: string };
}

export const mockMetrics: MetricSummary[] = [
  {
    key: 'steps',
    title: 'Steps',
    value: '6,210',
    accentColor: palette.accentActivity,
    sparklineData: [4200, 5100, 6800, 5400, 7200, 6100, 6210],
    stats: { current: '6,210', avg: '5,870', min: '3,100', max: '9,450' },
  },
  {
    key: 'heart_rate',
    title: 'Heart Rate',
    value: '74',
    unit: 'bpm',
    accentColor: palette.accentHeart,
    sparklineData: [72, 78, 68, 75, 80, 71, 74],
    stats: { current: '74', avg: '76', min: '58', max: '121' },
  },
  {
    key: 'sleep',
    title: 'Sleep',
    value: '7h 20m',
    accentColor: palette.accentSleep,
    sparklineData: [6.5, 7.2, 5.8, 8.1, 7.0, 6.8, 7.3],
    stats: { current: '7h 20m', avg: '7h 05m', min: '5h 10m', max: '8h 45m' },
  },
  {
    key: 'spo2',
    title: 'SpO₂',
    value: '97',
    unit: '%',
    accentColor: palette.accentVitals,
    sparklineData: [96, 97, 98, 97, 96, 97, 97],
    stats: { current: '97', avg: '97', min: '94', max: '99' },
  },
  {
    key: 'blood_pressure',
    title: 'Blood Pressure',
    value: '120/78',
    unit: 'mmHg',
    accentColor: palette.accentPressure,
    sparklineData: [118, 122, 119, 125, 120, 117, 120],
    stats: { current: '120/78', avg: '119/77', min: '112/70', max: '132/85' },
  },
  {
    key: 'weight',
    title: 'Weight',
    value: '72.4',
    unit: 'kg',
    accentColor: palette.accentPressure,
    sparklineData: [73.1, 72.8, 72.6, 72.9, 72.5, 72.3, 72.4],
    stats: { current: '72.4', avg: '72.7', min: '71.8', max: '73.5' },
  },
];

export const mockInsight = {
  title: 'Trending up over the last 2 weeks',
  description: 'Your resting heart rate has increased by 4 bpm compared to your 30-day average. This may be related to changes in sleep or activity levels.',
  type: 'info' as const,
};

export const mockNotifications = [
  {
    id: 'n1',
    title: 'Elevated heart rate detected',
    body: 'Your resting heart rate was 92 bpm for 3 consecutive readings.',
    time: '2 hours ago',
    type: 'warning' as const,
    read: false,
  },
  {
    id: 'n2',
    title: 'Weekly summary ready',
    body: 'Your health score improved from 78 to 82 this week.',
    time: '1 day ago',
    type: 'info' as const,
    read: true,
  },
  {
    id: 'n3',
    title: 'Sync completed',
    body: '24 new records synced from Health Connect.',
    time: '3 hours ago',
    type: 'success' as const,
    read: true,
  },
];

export const mockConsents = [
  { key: 'heart_rate', label: 'Heart Rate', enabled: true, color: palette.accentHeart },
  { key: 'steps', label: 'Steps', enabled: true, color: palette.accentActivity },
  { key: 'sleep', label: 'Sleep', enabled: true, color: palette.accentSleep },
  { key: 'spo2', label: 'SpO₂', enabled: false, color: palette.accentVitals },
  { key: 'blood_pressure', label: 'Blood Pressure', enabled: false, color: palette.accentPressure },
  { key: 'weight', label: 'Weight', enabled: false, color: palette.accentPressure },
];

export const mockSources = [
  { id: 's1', name: 'Health Connect', platform: 'android', connected: true, lastSync: '3 hours ago' },
  { id: 's2', name: 'Samsung Galaxy Watch', platform: 'android', connected: true, lastSync: '3 hours ago' },
];

export const onboardingSlides = [
  {
    title: 'See your health,\nall in one place',
    subtitle: 'HealthBit pulls data from your wearables and medical devices into a single, clean overview.',
    icon: '💓',
  },
  {
    title: 'Spot trends\nbefore they matter',
    subtitle: 'AI-powered insights flag unusual patterns in your vitals so you can act early.',
    icon: '📊',
  },
  {
    title: 'Share safely\nwith your doctor',
    subtitle: 'Choose exactly which metrics your doctor can see — you stay in control.',
    icon: '🛡️',
  },
];
