import { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getHealthProvider } from '../../integrations';
import { setOnboardingComplete } from '../../services/storage/onboardingStorage';
import { colors } from '../../theme/colors';

interface OnboardingScreenProps {
  onComplete: () => void;
}

const FEATURES = [
  {
    title: 'Wearables via platform sync',
    description:
      'Apple Watch, Galaxy Watch, Pixel Watch, Fitbit, Garmin, and more sync through Apple Health or Health Connect.',
  },
  {
    title: 'Medical devices via Bluetooth',
    description:
      'Blood pressure monitors, glucometers, pulse oximeters, and scales connect directly over BLE.',
  },
  {
    title: 'Secure backend sync',
    description:
      'Health data is normalized and prepared for upload to your secure REST or GraphQL API.',
  },
];

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const platformName = Platform.OS === 'ios' ? 'Apple Health' : 'Health Connect';

  const handleConnect = async () => {
    const provider = getHealthProvider();
    if (!provider) {
      setError('Health data is not supported on this platform.');
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      await provider.requestPermissions();
      await setOnboardingComplete();
      onComplete();
    } catch (connectError) {
      setError(
        connectError instanceof Error
          ? connectError.message
          : 'Unable to connect health data',
      );
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSkip = async () => {
    await setOnboardingComplete();
    onComplete();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.badge}>Healthbit</Text>
        <Text style={styles.title}>Your health, unified</Text>
        <Text style={styles.description}>
          Connect {platformName} to aggregate data from wearables and prepare
          medical device integrations over Bluetooth.
        </Text>
      </View>

      <View style={styles.featureList}>
        {FEATURES.map(feature => (
          <View key={feature.title} style={styles.featureCard}>
            <Text style={styles.featureTitle}>{feature.title}</Text>
            <Text style={styles.featureDescription}>{feature.description}</Text>
          </View>
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        style={[styles.primaryButton, isConnecting && styles.buttonDisabled]}
        onPress={handleConnect}
        disabled={isConnecting}>
        {isConnecting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryButtonText}>Connect {platformName}</Text>
        )}
      </Pressable>

      <Pressable style={styles.secondaryButton} onPress={handleSkip}>
        <Text style={styles.secondaryButtonText}>Skip for now</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 24,
    gap: 20,
  },
  hero: {
    marginTop: 24,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#CCFBF1',
    color: colors.primaryDark,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.textMuted,
  },
  featureList: {
    gap: 12,
  },
  featureCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
  },
  featureDescription: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textMuted,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  error: {
    color: colors.error,
    fontSize: 14,
  },
});
