import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { IconArrowLeft } from '@tabler/icons-react-native';
import { colors, components, spacing, standards, typography } from '@theme';

export default function AppBar({
  title,
  subtitle,
  onBack,
  right = null,
  backgroundColor = components.header.bg,
}) {
  return (
    <View style={[styles.bar, { backgroundColor }]}>
      <View style={styles.left}>
        {onBack && (
          <Pressable
            onPress={onBack}
            accessibilityLabel="Back"
            hitSlop={10}
            style={({ pressed }) => [styles.backBtn, pressed && { opacity: standards.opacityPressed }]}
          >
            <IconArrowLeft size={standards.sizeIconBar} color={components.header.fg} strokeWidth={1.75} />
          </Pressable>
        )}
        <View style={styles.titles}>
          <Text numberOfLines={1} style={styles.title}>
            {title}
          </Text>
          {!!subtitle && (
            <Text numberOfLines={1} style={styles.subtitle}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: components.header.height,
    paddingHorizontal: spacing.gutter,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    minWidth: 0,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titles: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: components.header.fg,
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
  },
  subtitle: {
    color: colors.bgBrandSoft,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.medium,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
});
