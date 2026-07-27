/**
 * LoginScreen — Glass-themed login
 * Source: docs/frontend.md §7.2, pages.md A1.2
 */

import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { GlassInput } from '../components/GlassInput';
import { PrimaryButton } from '../components/PrimaryButton';
import { useTheme, meshGradient } from '../theme';
import { typography } from '../theme/typography';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

interface LoginScreenProps {
  navigation: NativeStackNavigationProp<any>;
  onLogin: () => void;
}

export function LoginScreen({ navigation, onLogin }: LoginScreenProps) {
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false); 
  const [error, setError] = useState<string | null>(null); 

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password');
      return;
    }
    setIsLoading(true);
    setError(null);
    // Mock login — simulate network delay
    setTimeout(() => {
      setIsLoading(false);
      onLogin();
    }, 800);
  };

  return (
    <View style={styles.flex}>
      <LinearGradient
        colors={[...meshGradient].map(c => c + '20')}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.inkPrimary }]}>
              Welcome back
            </Text>
            <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
              Sign in to see your health trends
            </Text>
          </View>

          <View style={styles.form}>
            <GlassInput
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoCorrect={false}
            />
            <GlassInput
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            {error && (
              <Text style={styles.error}>{error}</Text>
            )}

            <PrimaryButton
              title="Log In"
              onPress={handleLogin}
              isLoading={isLoading}
              style={styles.loginButton}
            />
          </View>

          <View style={styles.links}>
            <Pressable onPress={() => navigation.navigate('ForgotPassword')}>
              <Text style={[styles.link, { color: colors.inkSecondary }]}>
                Forgot password?
              </Text>
            </Pressable>
            <Pressable onPress={() => navigation.navigate('SignUp')}>
              <Text style={[styles.link, { color: colors.inkPrimary }]}>
                Create an account
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 32,
  },
  header: {
    gap: 8,
  },
  title: {
    ...typography.displayMedium,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.body,
  },
  form: {
    gap: 14,
  },
  loginButton: {
    marginTop: 8,
  },
  error: {
    color: '#FF6B6B',
    ...typography.caption,
  },
  links: {
    alignItems: 'center',
    gap: 12,
  },
  link: {
    ...typography.bodySmall,
    fontWeight: '600',
  },
});
