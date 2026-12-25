import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  IconBrandYoutube,
  IconListCheck,
  IconSun,
  IconUserCircle,
  IconUsers,
} from '@tabler/icons-react-native';
import { colors, components, elevation, spacing, standards, typography } from '@theme';
import { TABS } from '../routes';

const TAB_META = {
  [TABS.TODAY]: { label: 'Today', Icon: IconSun },
  [TABS.STUDENTS]: { label: 'Students', Icon: IconUsers },
  [TABS.LOG]: { label: 'My log', Icon: IconListCheck },
  [TABS.LEARN]: { label: 'Learn', Icon: IconBrandYoutube },
  [TABS.PROFILE]: { label: 'Profile', Icon: IconUserCircle },
};

export default function TabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const focusedRoute = state.routes[state.index];
  const focusedOptions = descriptors[focusedRoute.key]?.options;

  if (focusedOptions?.tabBarStyle?.display === 'none') {
    return null;
  }

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing[2]) }]}>
      {state.routes.map((route, idx) => {
        const isFocused = state.index === idx;
        const meta = TAB_META[route.name] || { label: route.name, Icon: IconSun };
        const Icon = meta.Icon;
        const color = isFocused ? components.tabBar.active : components.tabBar.inactive;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <Pressable key={route.key} onPress={onPress} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: isFocused }}>
            <Icon size={standards.sizeIconTab} color={color} strokeWidth={isFocused ? 2.1 : 1.75} />
            <Text style={[styles.label, { color, fontWeight: isFocused ? typography.weight.bold : typography.weight.semibold }]}>
              {meta.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: components.tabBar.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing[2],
    ...elevation[1],
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minHeight: 48,
  },
  label: {
    fontSize: 11,
  },
});
