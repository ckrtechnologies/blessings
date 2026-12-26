import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { IconArrowLeft, IconMenu2 } from '@tabler/icons-react-native';
import { useAppDrawer } from '@shared/layout/DrawerContext';
import { colors, components, spacing, standards, typography } from '@theme';
import logoMark from '../assets/logo-mark.png';

export default function AppBar({
  variant = 'stack',
  title,
  subtitle,
  onBack,
  right = null,
  backgroundColor = components.header.bg,
}) {
  const { openDrawer } = useAppDrawer();
  const isRoot = variant === 'root';

  return (
    <View style={[styles.bar, { backgroundColor }]}>
      <View style={styles.left}>
        {isRoot ? (
          <View style={styles.brandRow}>
            <Pressable
              onPress={openDrawer}
              accessibilityLabel="Menu"
              hitSlop={10}
              style={({ pressed }) => [styles.menuBtn, pressed && { opacity: standards.opacityPressed }]}
            >
              <IconMenu2 size={24} color={components.header.fg} strokeWidth={1.9} />
            </Pressable>
            <View style={styles.markTile}>
              <Image source={logoMark} style={styles.logoImg} resizeMode="contain" />
            </View>
            <Text numberOfLines={1} style={styles.brandTitle}>
              {title || 'Blessings'}
            </Text>
          </View>
        ) : (
          <>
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
          </>
        )}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: components.header.height,
    paddingHorizontal: spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    minWidth: 0,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  menuBtn: {
    width: standards.sizeTouch,
    height: standards.sizeTouch,
    borderRadius: standards.sizeTouch / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markTile: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 4,
  },
  logoImg: {
    width: 26,
    height: 26,
  },
  brandTitle: {
    color: components.header.fg,
    fontSize: typography.size.xl,
    fontWeight: typography.weight.heavy,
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
    paddingRight: spacing[2],
  },
});
