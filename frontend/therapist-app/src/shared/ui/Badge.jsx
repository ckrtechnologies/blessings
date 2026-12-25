import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@theme';

const TONES = {
  brand: { bg: colors.bgBrandSoft, fg: colors.textBrand },
  accent: { bg: colors.bgAccentSoft, fg: colors.textAccent },
  success: { bg: colors.successBg, fg: colors.success },
  danger: { bg: colors.errorBg, fg: colors.error },
  warn: { bg: colors.warningBg, fg: colors.warning },
  info: { bg: colors.infoBg, fg: colors.info },
  neutral: { bg: colors.bgBand, fg: colors.textSecondary },
};

export default function Badge({ label, tone = 'brand', style }) {
  const t = TONES[tone] || TONES.brand;
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }, style]}>
      <Text style={[styles.txt, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 3,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  txt: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
  },
});
