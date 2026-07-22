import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import type { RootStackParamList } from './types';
import { useAuth } from '../../context/AuthContext';
import { LoginScreen } from '../../features/auth/LoginScreen';
import { DashboardScreen } from '../../features/dashboard/DashboardScreen';
import { OnboardingScreen } from '../../features/onboarding/OnboardingScreen';
import { isOnboardingComplete } from '../../services/storage/onboardingStorage';
import { colors } from '../../theme/colors';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [onboardingComplete, setOnboardingComplete] = useState<boolean | null>(
    null,
  );

  useEffect(() => {
    if (!isAuthenticated) {
      setOnboardingComplete(null);
      return;
    }

    isOnboardingComplete().then(setOnboardingComplete);
  }, [isAuthenticated]);

  if (isAuthLoading || (isAuthenticated && onboardingComplete === null)) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerShadowVisible: false,
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.background },
        }}>
        {!isAuthenticated ? (
          <Stack.Screen name="Login" options={{ headerShown: false }}>
            {() => <LoginScreen onAuthenticated={() => undefined} />}
          </Stack.Screen>
        ) : !onboardingComplete ? (
          <Stack.Screen name="Onboarding" options={{ headerShown: false }}>
            {({ navigation }) => (
              <OnboardingScreen
                onComplete={() => {
                  setOnboardingComplete(true);
                  navigation.replace('Dashboard');
                }}
              />
            )}
          </Stack.Screen>
        ) : (
          <Stack.Screen
            name="Dashboard"
            component={DashboardScreen}
            options={{ title: 'Healthbit' }}
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
