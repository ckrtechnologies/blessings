// T-09 Profile — therapist info, quick links & logout
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import {
  IconBeach,
  IconCalendarCheck,
  IconChevronRight,
  IconLock,
  IconLogout,
  IconMessageCircle,
} from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Avatar, Button, Card } from '@shared/ui';
import { useLogoutAccountMutation } from '../api';
import { logout } from '@store/authSlice';
import { ROUTES } from '@navigation/routes';
import { colors, spacing, standards, typography } from '@theme';

export default function T09Profile({ navigation }) {
  const dispatch = useDispatch();
  const { user, refreshToken } = useSelector((st) => st.auth);
  const [logoutApi, { isLoading: loggingOut }] = useLogoutAccountMutation();

  const handleLogout = async () => {
    try {
      if (refreshToken) await logoutApi({ refreshToken }).unwrap();
    } catch {
      // ignore network error on logout
    }
    dispatch(logout());
  };

  const links = [
    { label: 'My Attendance', Icon: IconCalendarCheck, onPress: () => navigation.navigate(ROUTES.T15_MY_ATTENDANCE) },
    { label: 'Leave & Balance', Icon: IconBeach, onPress: () => navigation.navigate(ROUTES.T08_LEAVE) },
    { label: 'Messages', Icon: IconMessageCircle, onPress: () => navigation.getParent()?.getParent()?.navigate(ROUTES.T18_MESSAGES) },
    { label: 'Change Password', Icon: IconLock, onPress: () => navigation.navigate(ROUTES.T10_CHANGE_PASSWORD) },
  ];

  return (
    <Screen
      variant="scroll"
      edges={[]}
      backgroundColor={colors.bgSunken}
      header={<AppBar title="Profile" subtitle={user?.empCode || 'Blessings Staff'} />}
    >
      <View style={styles.stack}>
        <Card style={styles.profileCard}>
          <View style={styles.row}>
            <Avatar uri={user?.avatarUrl} name={user?.name || 'Teacher'} size="lg" />
            <View style={styles.flex1}>
              <Text style={styles.name}>{user?.name || 'Teacher'}</Text>
              <Text style={styles.sub}>{user?.speciality || 'Therapist'} · {user?.mobile || ''}</Text>
              {!!user?.shift && <Text style={styles.meta}>Shift: {user.shift}</Text>}
            </View>
          </View>
        </Card>

        <Card style={styles.linksCard}>
          {links.map((item, idx) => {
            const Icon = item.Icon;
            return (
              <View key={item.label} style={[styles.linkWrap, idx > 0 && styles.linkBorder]}>
                <Button
                  title={item.label}
                  variant="outline"
                  size="sm"
                  onPress={item.onPress}
                  icon={<Icon size={standards.sizeIconInline} color={colors.actionPrimary} strokeWidth={1.75} />}
                  style={styles.linkBtn}
                />
                <IconChevronRight size={standards.sizeIconInline} color={colors.textMuted} style={styles.chev} />
              </View>
            );
          })}
        </Card>

        <Button
          title="Log out"
          variant="danger"
          loading={loggingOut}
          onPress={handleLogout}
          icon={<IconLogout size={standards.sizeIconInline} color={colors.error} strokeWidth={1.75} />}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing[4] },
  flex1: { flex: 1, gap: 2 },
  profileCard: { padding: spacing[4] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  name: { fontSize: typography.size.xl, fontWeight: typography.weight.heavy, color: colors.textPrimary },
  sub: { fontSize: typography.size.sm, color: colors.textSecondary },
  meta: { fontSize: typography.size.xs, color: colors.textMuted },
  linksCard: { padding: spacing[2], gap: spacing[2] },
  linkWrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  linkBorder: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing[2] },
  linkBtn: { flex: 1, borderWidth: 0, justifyContent: 'flex-start' },
  chev: { marginRight: spacing[2] },
});
