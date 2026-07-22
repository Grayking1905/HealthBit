import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
  type StyleProp,
} from 'react-native';
import { useTheme } from '../theme';

interface CleanCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  static?: boolean;
  onPress?: () => void;
  accentColor?: string;
}

export function CleanCard({
  children,
  style,
  static: isStatic = false,
  onPress,
}: CleanCardProps) {
  const { colors, radii, shadows } = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (isStatic) return;
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
      speed: 20,
      bounciness: 10,
    }).start();
  };

  const handlePressOut = () => {
    if (isStatic) return;
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 10,
    }).start();
  };

  const containerStyle = [
    styles.card,
    {
      backgroundColor: colors.cardBg,
      borderRadius: radii.xl,
      ...shadows.card,
    },
    style,
  ];

  if (isStatic && !onPress) {
    return <View style={containerStyle}>{children}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={{ width: '100%' }}>
      <Animated.View style={[containerStyle, { transform: [{ scale: scaleAnim }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    padding: 20,
    marginVertical: 6,
  },
});
