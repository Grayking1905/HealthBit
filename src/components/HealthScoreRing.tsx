/**
 * HealthScoreRing — Signature element
 * Source: docs/frontend.md §8
 *
 * Animated circular ring with gradient fill (accent-score).
 * Fills from 0 to score on mount (600ms ease-out). Displays score centered.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface HealthScoreRingProps {
  score: number; // 0–100
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function HealthScoreRing({
  score,
  size = 160,
  strokeWidth = 10,
  label,
}: HealthScoreRingProps) {
  const { colors, scoreGradient } = useTheme();
  const animatedValue = useRef(new Animated.Value(0)).current;

  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: score / 100,
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [score, animatedValue]);

  const strokeDashoffset = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  const scoreLabel =
    label || (score >= 80 ? 'Good overall' : score >= 60 ? 'Fair' : 'Needs attention');

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Defs>
          <SvgGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={scoreGradient[0]} />
            <Stop offset="0.5" stopColor={scoreGradient[1]} />
            <Stop offset="1" stopColor={scoreGradient[2]} />
          </SvgGradient>
        </Defs>
        {/* Background track */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={colors.border}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        {/* Animated score arc */}
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          stroke="url(#scoreGrad)"
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          rotation={-90}
          origin={`${center}, ${center}`}
        />
      </Svg>
      {/* Centered score text */}
      <View style={styles.textContainer}>
        <Text style={[styles.score, { color: colors.inkPrimary }]}>{score}</Text>
        <Text style={[styles.label, { color: colors.inkSecondary }]}>
          {scoreLabel}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  score: {
    ...typography.displayLarge,
    fontWeight: '700',
  },
  label: {
    ...typography.caption,
    marginTop: 2,
  },
});
