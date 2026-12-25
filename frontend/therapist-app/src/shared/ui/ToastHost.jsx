import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { dismissToast } from '@store/toastSlice';
import { colors, elevation, radius, spacing, standards, typography } from '@theme';

export default function ToastHost() {
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const items = useSelector((st) => st.toast.items);

  useEffect(() => {
    if (!items.length) return undefined;
    const latest = items[items.length - 1];
    const t = setTimeout(() => dispatch(dismissToast(latest.id)), 2800);
    return () => clearTimeout(t);
  }, [items, dispatch]);

  if (!items.length) return null;
  const cur = items[items.length - 1];
  const bg = cur.tone === 'error' ? colors.error : colors.textPrimary;

  return (
    <View pointerEvents="none" style={[styles.wrap, { bottom: Math.max(insets.bottom + 72, 84) }]}>
      <View style={[styles.toast, { backgroundColor: bg }]}>
        <Text style={styles.txt}>{cur.message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.gutter,
    right: spacing.gutter,
    zIndex: standards.zToast,
    alignItems: 'center',
  },
  toast: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    ...elevation[2],
  },
  txt: {
    color: colors.textInverse,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
  },
});
