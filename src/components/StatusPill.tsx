import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import { typography } from '../theme/typography';

export type StatusType = 'optimal' | 'suboptimal';

interface StatusPillProps {
  type: StatusType;
  label: string;
  style?: StyleProp<ViewStyle>;
}

export function StatusPill({ type, label, style }: StatusPillProps) {
  const { colors } = useTheme();

  const isOptimal = type === 'optimal';
  const bgColor = isOptimal ? colors.optimalBg : colors.subOptimalBg;
  const textColor = isOptimal ? colors.optimalText : colors.subOptimalText;

  return (
    <View style={[styles.pill, { backgroundColor: bgColor }, style]}>
      <Text style={[styles.text, { color: textColor }]}>
        {label} {isOptimal && '✓'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    ...typography.caption,
    fontWeight: '600',
  },
});
