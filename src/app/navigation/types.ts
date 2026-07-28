/**
 * Navigation type definitions for the entire app
 */

import type { MetricSummary } from '../../data/mockData';

export type AuthStackParamList = {
  Splash: undefined;
  Login: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
};

export type OnboardingStackParamList = {
  WelcomeCarousel: undefined;
  ConnectHealthPlatform: undefined;
  ConsentSetup: undefined;
};

export type HomeStackParamList = {
  HomeOverview: undefined;
  MetricDetail: { metric: MetricSummary };
  HealthDetail: { metricType: string; title: string; icon: string; color: string };
};

export type TrendsStackParamList = {
  TrendsOverview: undefined;
  MetricDetail: { metric: MetricSummary };
};

export type ProfileStackParamList = {
  ProfileOverview: undefined;
  Notifications: undefined;
  ConnectSources: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  BiomarkersTab: undefined; // formerly Trends
  AssistantTab: undefined;  // FAB action
  TestsTab: undefined;      // formerly Consent (placeholder for tests)
  ProfileTab: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  Onboarding: undefined;
  Main: undefined;
  // Legacy compat
  Login: undefined;
  Dashboard: undefined;
};
