/**
 * AppNavigator — Root navigator
 * Source: docs/frontend.md §4
 *
 * Reads auth state to route to AuthStack, OnboardingStack, or MainTabs.
 */

import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthStack } from './AuthStack';
import { OnboardingStack } from './OnboardingStack';
import { MainTabs } from './MainTabs';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  // Simple local auth state for demo — replaces the old AuthContext flow
  // which calls a real API. When the backend is built, swap this back
  // to useAuth() from AuthContext.
  const [authState, setAuthState] = useState<'auth' | 'onboarding' | 'main'>('auth');

  const handleLogin = () => setAuthState('onboarding');
  const handleOnboardingComplete = () => setAuthState('main');

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {authState === 'auth' ? (
          <Stack.Screen name="Auth">
            {() => <AuthStack onLogin={handleLogin} />}
          </Stack.Screen>
        ) : authState === 'onboarding' ? (
          <Stack.Screen name="Onboarding">
            {() => <OnboardingStack onComplete={handleOnboardingComplete} />}
          </Stack.Screen>
        ) : (
          <Stack.Screen name="Main" component={MainTabs} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
