/**
 * SignUpScreen — Registration
 * Source: docs/frontend.md §7.2, pages.md A1.3
 */

import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { GlassInput } from '../components/GlassInput';
import { PrimaryButton } from '../components/PrimaryButton';
import { ToggleRow } from '../components/ToggleRow';
import { useTheme, meshGradient } from '../theme';
import { typography } from '../theme/typography';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

interface SignUpScreenProps {
  navigation: NativeStackNavigationProp<any>;
  onSignUp: () => void;
}

export function SignUpScreen({ navigation, onSignUp }: SignUpScreenProps) {
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignUp = () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (!agreedToTerms) {
      setError('Please agree to the terms & conditions');
      return;
    }
    setIsLoading(true);
    setError(null);
    setTimeout(() => {
      setIsLoading(false);
      onSignUp();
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
              Create your account
            </Text>
            <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
              Start tracking your health in one place
            </Text>
          </View>

          <View style={styles.form}>
            <GlassInput
              placeholder="Full name"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />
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
            <GlassInput
              placeholder="Confirm password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />

            <ToggleRow
              label="I agree to the Terms & Privacy Policy"
              value={agreedToTerms}
              onValueChange={setAgreedToTerms}
            />

            {error && <Text style={styles.error}>{error}</Text>}

            <PrimaryButton
              title="Create Account"
              onPress={handleSignUp}
              isLoading={isLoading}
              disabled={!agreedToTerms}
            />
          </View>

          <Pressable onPress={() => navigation.goBack()} style={styles.backLink}>
            <Text style={[styles.link, { color: colors.inkPrimary }]}>
              Already have an account? Sign in
            </Text>
          </Pressable>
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
    gap: 28,
  },
  header: { gap: 8 },
  title: {
    ...typography.displayMedium,
    fontWeight: '700',
  },
  subtitle: { ...typography.body },
  form: { gap: 14 },
  error: { color: '#FF6B6B', ...typography.caption },
  backLink: { alignItems: 'center' },
  link: { ...typography.bodySmall, fontWeight: '600' },
});
