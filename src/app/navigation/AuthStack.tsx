/**
 * AuthStack — Splash → Login → SignUp → ForgotPassword
 * Source: docs/frontend.md §4
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SplashScreen } from '../../screens/SplashScreen';
import { LoginScreen } from '../../screens/LoginScreen';
import { SignUpScreen } from '../../screens/SignUpScreen';
import { ForgotPasswordScreen } from '../../screens/ForgotPasswordScreen';
import type { AuthStackParamList } from './types';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

const Stack = createNativeStackNavigator<AuthStackParamList>();

interface AuthStackProps {
  onLogin: () => void;
}

export function AuthStack({ onLogin }: AuthStackProps) {
  
  // Wrapper components to avoid inline functions in Stack.Screen which can break native-stack
  const SplashWrapper = () => {
    const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
    return (
      <SplashScreen
        onReady={destination => {
          if (destination === 'login') {
            navigation.replace('Login');
          }
        }}
      />
    );
  };

  const LoginWrapper = () => {
    const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
    return <LoginScreen navigation={navigation} onLogin={onLogin} />;
  };

  const SignUpWrapper = () => {
    const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
    return <SignUpScreen navigation={navigation} onSignUp={onLogin} />;
  };

  const ForgotWrapper = () => {
    const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
    return <ForgotPasswordScreen navigation={navigation} />;
  };

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Splash" component={SplashWrapper} />
      <Stack.Screen name="Login" component={LoginWrapper} />
      <Stack.Screen name="SignUp" component={SignUpWrapper} />
      <Stack.Screen name="ForgotPassword" component={ForgotWrapper} />
    </Stack.Navigator>
  );
}
