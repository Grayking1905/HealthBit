/**
 * GlassInput — Glass-styled text input for auth screens
 * Source: docs/frontend.md §7.2
 */

import React from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../theme';

interface GlassInputProps extends TextInputProps {
  icon?: React.ReactNode;
}

export function GlassInput({ icon, style, ...props }: GlassInputProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.inputBg,
          borderColor: colors.border,
        },
      ]}>
      {icon && <View style={styles.icon}>{icon}</View>}
      <TextInput
        style={[
          styles.input,
          { color: colors.inkPrimary },
          style,
        ]}
        placeholderTextColor={colors.inkSecondary}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    minHeight: 52,
  },
  icon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 14,
  },
});
