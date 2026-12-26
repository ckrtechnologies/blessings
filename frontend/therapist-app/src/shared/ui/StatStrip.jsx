import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@theme';

export default function StatStrip({ items = [] }) {
  return (
    <View style={styles.row}>
      {items.map((it) => (
        <View key={it.label} style={styles.box}>
          <Text style={styles.val}>{it.value}</Text>
          <Text style={styles.lbl}>{it.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing[2],
    paddingHorizontal: spacing.gutter,
    paddingVertical: spacing[3],
  },
  box: {
    flex: 1,
    backgroundColor: colors.bgSurface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[3],
    gap: 2,
  },
  val: {
    fontSize: typography.size['2xl'],
    fontWeight: typography.weight.heavy,
    color: colors.textPrimary,
  },
  lbl: {
    fontSize: typography.size.xs,
    color: colors.textSecondary,
    fontWeight: typography.weight.semibold,
  },
});
