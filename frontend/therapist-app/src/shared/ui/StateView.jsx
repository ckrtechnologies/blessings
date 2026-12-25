import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@theme';
import Button from './Button';

export default function StateView({
  isLoading = false,
  isError = false,
  isEmpty = false,
  emptyTitle = 'Nothing here yet',
  emptyText = '',
  onRetry,
  children,
}) {
  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.actionPrimary} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Unable to load data</Text>
        <Text style={styles.sub}>Check your connection and try again.</Text>
        {onRetry ? <Button title="Try again" size="sm" onPress={onRetry} style={styles.btn} /> : null}
      </View>
    );
  }

  if (isEmpty) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>{emptyTitle}</Text>
        {!!emptyText && <Text style={styles.sub}>{emptyText}</Text>}
      </View>
    );
  }

  return typeof children === 'function' ? children() : children;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[6],
    gap: spacing[2],
  },
  title: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  sub: {
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  btn: {
    marginTop: spacing[2],
  },
});
