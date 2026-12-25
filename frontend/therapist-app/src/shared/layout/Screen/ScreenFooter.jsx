import React from 'react';
import { StyleSheet } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { colors, spacing } from '@theme';

export default function ScreenFooter({ bottomInset = 0, onLayout, children }) {
  return (
    <KeyboardStickyView
      offset={{ closed: 0, opened: bottomInset }}
      onLayout={onLayout}
      style={[
        styles.footer,
        {
          paddingBottom: Math.max(bottomInset, spacing[3]),
        },
      ]}
    >
      {children}
    </KeyboardStickyView>
  );
}

const styles = StyleSheet.create({
  footer: {
    backgroundColor: colors.bgSurface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing[3],
    paddingHorizontal: spacing.gutter,
  },
});
