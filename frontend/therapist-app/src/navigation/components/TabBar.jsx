import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  IconBrandYoutube,
  IconListCheck,
  IconMessageCircle,
  IconSun,
  IconUsers,
} from '@tabler/icons-react-native';
import { useGetMyChatsQuery } from '@features/messages/api';
import { colors, components, elevation, spacing, standards, typography } from '@theme';
import { TABS } from '../routes';

const TAB_META = {
  [TABS.TODAY]: { label: 'Today', Icon: IconSun },
  [TABS.STUDENTS]: { label: 'Students', Icon: IconUsers },
  [TABS.LOG]: { label: 'My log', Icon: IconListCheck },
  [TABS.LEARN]: { label: 'Learn', Icon: IconBrandYoutube },
  [TABS.CONNECT]: { label: 'Connect', Icon: IconMessageCircle },
};

export default function TabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const focusedRoute = state.routes[state.index];
  const focusedOptions = descriptors[focusedRoute.key]?.options;

  const chatsQ = useGetMyChatsQuery(undefined, { pollingInterval: 15000 });
  const chats = Array.isArray(chatsQ.data) ? chatsQ.data : chatsQ.data?.items || [];
  const unreadTotal = chats.reduce((sum, c) => sum + Number(c.unreadCount || 0), 0);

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
        const showBadge = route.name === TABS.CONNECT && unreadTotal > 0;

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
          <Pressable
            key={route.key}
            onPress={onPress}
            style={styles.tab}
            accessibilityRole="tab"
            accessibilityState={{ selected: isFocused }}
          >
            <View style={[styles.iconPill, isFocused && styles.iconPillActive]}>
              <Icon size={standards.sizeIconTab} color={color} strokeWidth={isFocused ? 2.1 : 1.75} />
              {showBadge && (
                <View style={styles.badge}>
                  <Text style={styles.badgeTxt}>{unreadTotal > 99 ? '99+' : unreadTotal}</Text>
                </View>
              )}
            </View>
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
  iconPill: {
    position: 'relative',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillActive: {
    backgroundColor: colors.bgBrandSoft,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: 2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTxt: {
    color: colors.textInverse,
    fontSize: 10,
    fontWeight: typography.weight.bold,
  },
  label: {
    fontSize: 11,
  },
});
