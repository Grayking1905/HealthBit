/**
 * SplashScreen — Initial load screen
 * Source: docs/frontend.md §7.1, pages.md A1.1
 *
 * Centered glass app icon + pulsing dots loader.
 * Checks auth state and navigates accordingly.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';

interface SplashScreenProps {
  onReady: (destination: 'login' | 'onboarding' | 'home') => void;
}

function PulsingDot({ delay, color }: { delay: number; color: string }) {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [delay, opacity]);

  return (
    <Animated.View
      style={[styles.dot, { backgroundColor: color, opacity }]}
    />
  );
}

export function SplashScreen({ onReady }: SplashScreenProps) {
  const { colors, palette: p } = useTheme();

  useEffect(() => {
    // Simulate auth check delay
    const timer = setTimeout(() => {
      onReady('login');
    }, 2000);
    return () => clearTimeout(timer);
  }, [onReady]);

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      {/* Glass app icon */}
      <View style={[styles.iconContainer, { borderColor: colors.border }]}>
        <LinearGradient
          colors={['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.05)']}
          style={StyleSheet.absoluteFill}
        />
        <Text style={styles.iconEmoji}>💓</Text>
      </View>

      <Text style={[styles.appName, { color: colors.inkPrimary }]}>HealthBit</Text>

      {/* Pulsing dots loader */}
      <View style={styles.dotsRow}>
        <PulsingDot delay={0} color={p.accentActivity} />
        <PulsingDot delay={150} color={p.accentVitals} />
        <PulsingDot delay={300} color={p.accentHeart} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 16,
  },
  iconEmoji: {
    fontSize: 48,
  },
  appName: {
    ...typography.displayMedium,
    fontWeight: '700',
    marginBottom: 32,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
