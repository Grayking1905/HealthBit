/**
 * ConsentSetupScreen — Per-metric sharing toggles (onboarding)
 * Source: docs/frontend.md §7.5, pages.md A2.3
 */

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CleanCard } from '../components/CleanCard';
import { ToggleRow } from '../components/ToggleRow';
import { PrimaryButton } from '../components/PrimaryButton';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';
import { mockConsents } from '../data/mockData';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

interface ConsentSetupScreenProps {
  navigation: NativeStackNavigationProp<any>;
  onComplete: () => void;
}

export function ConsentSetupScreen({
  navigation,
  onComplete,
}: ConsentSetupScreenProps) {
  const { colors } = useTheme();
  const [consents, setConsents] = useState(
    mockConsents.map(c => ({ ...c })),
  );

  const toggleConsent = (key: string) => {
    setConsents(prev =>
      prev.map(c => (c.key === key ? { ...c, enabled: !c.enabled } : c)),
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <SafeAreaView style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[styles.title, { color: colors.inkPrimary }]}>
            Share with your doctor
          </Text>
          <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
            Choose which metrics your doctor can see when you link accounts. You can change these anytime.
          </Text>

          <CleanCard static style={styles.toggleList}>
            {consents.map(consent => (
              <ToggleRow
                key={consent.key}
                label={consent.label}
                value={consent.enabled}
                onValueChange={() => toggleConsent(consent.key)}
                accentColor={consent.color}
              />
            ))}
          </CleanCard>

          <PrimaryButton title="Continue" onPress={onComplete} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  content: {
    padding: 24,
    gap: 20,
    paddingTop: 40,
  },
  title: {
    ...typography.displayMedium,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.body,
  },
  toggleList: {
    paddingVertical: 4,
  },
});
