/**
 * ForgotPasswordScreen
 * Source: pages.md A1.4
 */

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { GlassInput } from '../components/GlassInput';
import { PrimaryButton } from '../components/PrimaryButton';
import { useTheme, meshGradient } from '../theme';
import { typography } from '../theme/typography';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

interface ForgotPasswordScreenProps {
  navigation: NativeStackNavigationProp<any>;
}

export function ForgotPasswordScreen({ navigation }: ForgotPasswordScreenProps) {
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSend = () => {
    setSent(true);
    setTimeout(() => navigation.goBack(), 2000);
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
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: colors.inkPrimary }]}>
            Reset password
          </Text>
          <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
            Enter your email and we'll send you a reset link
          </Text>

          {sent ? (
            <View style={[styles.successBox, { backgroundColor: colors.border }]}>
              <Text style={[styles.successText, { color: colors.inkPrimary }]}>
                ✓ Reset link sent! Check your inbox.
              </Text>
            </View>
          ) : (
            <View style={styles.form}>
              <GlassInput
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <PrimaryButton title="Send reset link" onPress={handleSend} />
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 },
  title: { ...typography.displayMedium, fontWeight: '700' },
  subtitle: { ...typography.body },
  form: { gap: 14 },
  successBox: { borderRadius: 16, padding: 20, alignItems: 'center' },
  successText: { ...typography.body, fontWeight: '600' },
});
