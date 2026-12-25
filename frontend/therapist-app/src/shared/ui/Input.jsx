import React, { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { IconEye, IconEyeOff } from '@tabler/icons-react-native';
import { colors, components, spacing, standards, typography } from '@theme';

const Input = forwardRef(function Input(
  { label, error, hint, secureTextEntry = false, left = null, style, inputStyle, ...rest },
  ref
) {
  const [focused, setFocused] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  const borderColor = error
    ? components.input.borderError
    : focused
      ? components.input.borderFocus
      : components.input.border;

  return (
    <View style={[styles.wrap, style]}>
      {!!label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.box, { borderColor }]}>
        {left ? <View style={styles.left}>{left}</View> : null}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={secureTextEntry && !showSecret}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[styles.field, inputStyle]}
          {...rest}
        />
        {secureTextEntry && (
          <Pressable
            onPress={() => setShowSecret((v) => !v)}
            hitSlop={10}
            accessibilityLabel={showSecret ? 'Hide password' : 'Show password'}
            style={styles.eye}
          >
            {showSecret ? (
              <IconEyeOff size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />
            ) : (
              <IconEye size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />
            )}
          </Pressable>
        )}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
});

export default Input;

const styles = StyleSheet.create({
  wrap: {
    gap: spacing[1],
  },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.textPrimary,
  },
  box: {
    minHeight: components.input.height,
    borderRadius: components.input.radius,
    borderWidth: 1.5,
    backgroundColor: components.input.bg,
    paddingHorizontal: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  left: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  field: {
    flex: 1,
    fontSize: typography.size.md,
    fontWeight: typography.weight.medium,
    color: colors.textPrimary,
    paddingVertical: spacing[2],
  },
  eye: {
    padding: spacing[1],
  },
  error: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.error,
  },
  hint: {
    fontSize: typography.size.xs,
    color: colors.textMuted,
  },
});
