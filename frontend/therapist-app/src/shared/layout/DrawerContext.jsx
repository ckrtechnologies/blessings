import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import {
  IconBeach,
  IconCalendarCheck,
  IconLock,
  IconLogout,
  IconUserCircle,
} from '@tabler/icons-react-native';
import Avatar from '@shared/ui/Avatar';
import { logout } from '@store/authSlice';
import { navigate } from '@navigation/navigationRef';
import { ROUTES } from '@navigation/routes';
import { colors, components, spacing, typography } from '@theme';

const DrawerContext = createContext({
  open: false,
  openDrawer: () => {},
  closeDrawer: () => {},
});

export function useAppDrawer() {
  return useContext(DrawerContext);
}

const DRAWER_WIDTH = Math.round(Dimensions.get('window').width * 0.8);

export function DrawerProvider({ children }) {
  const [open, setOpen] = useState(false);
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const user = useSelector((st) => st.auth.user);

  const openDrawer = useCallback(() => {
    setOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    Animated.timing(slideAnim, {
      toValue: -DRAWER_WIDTH,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setOpen(false));
  }, [slideAnim]);

  useEffect(() => {
    if (open) {
      slideAnim.setValue(-DRAWER_WIDTH);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }).start();
    }
  }, [open, slideAnim]);

  const goRoute = (routeName) => {
    closeDrawer();
    setTimeout(() => navigate(routeName), 180);
  };

  const handleLogout = () => {
    closeDrawer();
    setTimeout(() => dispatch(logout()), 180);
  };

  const items = [
    { label: 'Profile', Icon: IconUserCircle, route: ROUTES.T09_PROFILE },
    { label: 'My attendance', Icon: IconCalendarCheck, route: ROUTES.T15_MY_ATTENDANCE },
    { label: 'Leave', Icon: IconBeach, route: ROUTES.T08_LEAVE },
    { label: 'Change password', Icon: IconLock, route: ROUTES.T10_CHANGE_PASSWORD },
  ];

  return (
    <DrawerContext.Provider value={{ open, openDrawer, closeDrawer }}>
      {children}
      <Modal visible={open} transparent animationType="none" onRequestClose={closeDrawer} statusBarTranslucent>
        <View style={styles.layer}>
          <Pressable style={styles.scrim} onPress={closeDrawer} />
          <Animated.View style={[styles.drawer, { width: DRAWER_WIDTH, transform: [{ translateX: slideAnim }] }]}>
            <Pressable
              onPress={() => goRoute(ROUTES.T09_PROFILE)}
              style={[styles.dHead, { paddingTop: insets.top + spacing[5] }]}
            >
              <Avatar id={user?.id} uri={user?.avatarUrl} name={user?.name || 'Teacher'} role="teacher" size="lg" ring />
              <Text style={styles.dName} numberOfLines={1}>{user?.name || 'Teacher'}</Text>
              <Text style={styles.dSub} numberOfLines={1}>
                {user?.speciality || 'Therapist'}{user?.mobile ? ` · ${user.mobile}` : ''}
              </Text>
            </Pressable>

            <ScrollView style={styles.dList}>
              {items.map((item) => {
                const Icon = item.Icon;
                return (
                  <Pressable
                    key={item.route}
                    onPress={() => goRoute(item.route)}
                    style={({ pressed }) => [styles.dItem, pressed && { backgroundColor: colors.bgSunken }]}
                  >
                    <Icon size={22} color={colors.textSecondary} strokeWidth={1.75} />
                    <Text style={styles.dLabel}>{item.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={{ paddingBottom: Math.max(insets.bottom, spacing[4]) }}>
              <Pressable
                onPress={handleLogout}
                style={({ pressed }) => [styles.logout, pressed && { backgroundColor: colors.bgSunken }]}
              >
                <IconLogout size={22} color={colors.error} strokeWidth={1.75} />
                <Text style={styles.logoutTxt}>Log out</Text>
              </Pressable>
              <Text style={styles.version}>Blessings Therapist App v1.0</Text>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </DrawerContext.Provider>
  );
}

const styles = StyleSheet.create({
  layer: {
    flex: 1,
    flexDirection: 'row',
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.bgOverlay,
  },
  drawer: {
    height: '100%',
    backgroundColor: colors.bgSurface,
    justifyContent: 'space-between',
  },
  dHead: {
    backgroundColor: components.header.bg,
    paddingHorizontal: spacing[5],
    paddingBottom: spacing[5],
    gap: 4,
  },
  dName: {
    marginTop: spacing[3],
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: components.header.fg,
  },
  dSub: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: components.header.fg,
    opacity: 0.9,
  },
  dList: {
    flex: 1,
    paddingVertical: spacing[2],
  },
  dItem: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    paddingHorizontal: spacing[5],
  },
  dLabel: {
    flex: 1,
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.textPrimary,
  },
  logout: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    paddingHorizontal: spacing[5],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  logoutTxt: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold,
    color: colors.error,
  },
  version: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[1],
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.textMuted,
  },
});
