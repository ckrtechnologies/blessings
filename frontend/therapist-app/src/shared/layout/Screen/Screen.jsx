import React, { useState } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, components } from '@theme';
import ScreenBody from './ScreenBody';
import ScreenFooter from './ScreenFooter';
import { useScreenEdges } from './useScreenEdges';

export default function Screen({
  variant = 'scroll',
  header = null,
  footer = null,
  footerHeight: footerHeightProp = null,
  barStyle = 'light-content',
  statusBarColor = null,
  edges,
  backgroundColor = colors.bgApp,
  children,
  ...rest
}) {
  const insets = useSafeAreaInsets();
  const [measuredFooterHeight, setMeasuredFooterHeight] = useState(0);
  const { top, bottom } = useScreenEdges({
    hasHeader: !!header,
    hasFooter: !!footer,
    override: edges,
  });

  const effectiveFooterHeight = footer ? footerHeightProp || measuredFooterHeight || 72 : 0;
  const headerBg = header?.props?.backgroundColor || components.header.bg;
  const topBarBg = statusBarColor || (header ? headerBg : components.header.bg);

  return (
    <View style={[styles.root, { backgroundColor }]}>
      <StatusBar barStyle={barStyle} backgroundColor="transparent" translucent />
      {header ? (
        <View style={{ paddingTop: insets.top, backgroundColor: headerBg }}>{header}</View>
      ) : (
        top && <View style={{ height: insets.top, backgroundColor: topBarBg }} />
      )}
      <ScreenBody
        variant={variant}
        footerHeight={effectiveFooterHeight}
        bottomInset={bottom ? insets.bottom : 0}
        {...rest}
      >
        {children}
      </ScreenBody>
      {footer && (
        <ScreenFooter
          bottomInset={insets.bottom}
          onLayout={(e) => {
            const h = Math.round(e.nativeEvent?.layout?.height || 0);
            if (h > 0 && Math.abs(h - measuredFooterHeight) > 1) {
              setMeasuredFooterHeight(h);
            }
          }}
        >
          {footer}
        </ScreenFooter>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
