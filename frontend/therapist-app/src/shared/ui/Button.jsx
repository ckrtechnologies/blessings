import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, components, spacing, standards, typography } from '@theme';

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'lg',
  loading = false,
  disabled = false,
  icon = null,
  style,
}) {
  const isDisabled = disabled || loading;
  const height = size === 'sm' ? components.button.heightSm : components.button.height;

  const palette = {
    primary: { bg: components.button.primaryBg, fg: components.button.primaryFg, border: 'transparent' },
    secondary: { bg: components.button.secondaryBg, fg: components.button.secondaryFg, border: 'transparent' },
    outline: { bg: colors.bgSurface, fg: colors.actionPrimary, border: colors.actionPrimary },
    danger: { bg: colors.errorBg, fg: colors.error, border: colors.error },
  }[variant] || { bg: components.button.primaryBg, fg: components.button.primaryFg, border: 'transparent' };

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.btn,
        {
          height,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderWidth: palette.border === 'transparent' ? 0 : 1.5,
          opacity: isDisabled ? standards.opacityDisabled : pressed ? standards.opacityPressed : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : (
        <>
          {icon}
          <Text style={[styles.label, { color: palette.fg, fontSize: size === 'sm' ? typography.size.sm : typography.size.md }]}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: components.button.radius,
    paddingHorizontal: spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
  label: {
    fontWeight: typography.weight.bold,
  },
});
