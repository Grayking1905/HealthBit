/**
 * OnboardingStack — WelcomeCarousel → ConnectHealthPlatform → ConsentSetup
 * Source: docs/frontend.md §4
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { WelcomeCarouselScreen } from '../../screens/WelcomeCarouselScreen';
import { ConnectHealthPlatformScreen } from '../../screens/ConnectHealthPlatformScreen';
import { ConsentSetupScreen } from '../../screens/ConsentSetupScreen';
import type { OnboardingStackParamList } from './types';

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

interface OnboardingStackProps {
  onComplete: () => void;
}

export function OnboardingStack({ onComplete }: OnboardingStackProps) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="WelcomeCarousel" component={WelcomeCarouselScreen} />
      <Stack.Screen name="ConnectHealthPlatform" component={ConnectHealthPlatformScreen} />
      <Stack.Screen name="ConsentSetup">
        {({ navigation }) => (
          <ConsentSetupScreen navigation={navigation} onComplete={onComplete} />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
