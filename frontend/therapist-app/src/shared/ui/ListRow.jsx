import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { IconChevronRight } from '@tabler/icons-react-native';
import { colors, spacing, standards, typography } from '@theme';
import Avatar from './Avatar';

const TONE_MAP = {
  brand: { bg: colors.bgBrandSoft, fg: colors.textBrand },
  success: { bg: colors.successBg, fg: colors.success },
  error: { bg: colors.errorBg, fg: colors.error },
  accent: { bg: colors.bgAccentSoft, fg: colors.textAccent },
  locked: { bg: colors.lockedBg, fg: colors.locked },
};

export default function ListRow({
  icon: Icon,
  tone = 'brand',
  avatarId,
  avatarName,
  avatarUri,
  avatarRole,
  title,
  subtitle,
  right,
  meta,
  onPress,
}) {
  const palette = TONE_MAP[tone] || TONE_MAP.brand;
  const Wrapper = onPress ? Pressable : View;
  const wrapperStyle = onPress
    ? ({ pressed }) => [styles.row, pressed && { backgroundColor: colors.bgSunken }]
    : styles.row;

  return (
    <Wrapper onPress={onPress} style={wrapperStyle}>
      {avatarName || avatarId || avatarUri ? (
        <Avatar id={avatarId} uri={avatarUri} name={avatarName} role={avatarRole} size="md" />
      ) : Icon ? (
        <View style={[styles.iconTile, { backgroundColor: palette.bg }]}>
          <Icon size={standards.sizeIconRow} color={palette.fg} strokeWidth={1.75} />
        </View>
      ) : null}

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {!!subtitle && (
          <Text style={styles.sub} numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>

      {(right || meta) && (
        <View style={styles.trailing}>
          {!!right && <Text style={styles.right}>{right}</Text>}
          {meta}
        </View>
      )}
      {onPress ? (
        <IconChevronRight size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />
      ) : null}
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  row: {
    width: '100%',
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    backgroundColor: colors.bgSurface,
    paddingHorizontal: spacing.gutter,
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconTile: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.06)',
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    color: colors.textPrimary,
  },
  sub: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.textSecondary,
  },
  trailing: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: 4,
  },
  right: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
  },
});
