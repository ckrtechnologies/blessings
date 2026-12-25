import React from 'react';
import { FlatList, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { spacing } from '@theme';

export default function ScreenBody({
  variant = 'scroll',
  footerHeight = 0,
  bottomInset = 0,
  refreshing = false,
  onRefresh,
  listProps,
  style,
  contentContainerStyle,
  children,
}) {
  const effectiveBottomPadding = bottomInset + (footerHeight > 0 ? spacing[4] : spacing[6]);
  const refreshControl = onRefresh ? (
    <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} />
  ) : undefined;

  if (variant === 'static' || variant === 'map') {
    return (
      <View style={[styles.body, { paddingBottom: bottomInset }, style]}>
        {children}
      </View>
    );
  }

  if (variant === 'list' && listProps) {
    return (
      <FlatList
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        style={[styles.body, style]}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingBottom: effectiveBottomPadding },
          contentContainerStyle,
        ]}
        {...listProps}
      />
    );
  }

  if (variant === 'form') {
    const keyboardCtaGap = 16;
    const computedBottomOffset = footerHeight > 0 ? footerHeight + keyboardCtaGap + 12 : keyboardCtaGap + 20;

    return (
      <KeyboardAwareScrollView
        mode={Platform.OS === 'android' ? 'layout' : 'insets'}
        bottomOffset={computedBottomOffset}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={[styles.body, style]}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingBottom: effectiveBottomPadding },
          contentContainerStyle,
        ]}
      >
        {children}
      </KeyboardAwareScrollView>
    );
  }

  if (variant === 'chat') {
    return (
      <View style={[styles.body, style]}>
        {children}
      </View>
    );
  }

  return (
    <ScrollView
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
      style={[styles.body, style]}
      contentContainerStyle={[
        styles.contentContainer,
        { paddingBottom: effectiveBottomPadding },
        contentContainerStyle,
      ]}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
  },
  contentContainer: {
    flexGrow: 1,
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing[4],
  },
});
