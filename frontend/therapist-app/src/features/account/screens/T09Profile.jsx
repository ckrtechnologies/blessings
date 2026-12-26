// T-09 Profile — prototype T09Profile parity (full-bleed head + ListRow sections)
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import {
  IconBeach,
  IconCalendarCheck,
  IconLock,
  IconLogout,
  IconMessageCircle,
  IconPhone,
  IconStethoscope,
  IconUsers,
} from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Avatar, Badge, Button, ListRow } from '@shared/ui';
import { logout } from '@store/authSlice';
import { ROUTES } from '@navigation/routes';
import { colors, spacing, standards, typography } from '@theme';
import { useLogoutAccountMutation } from '../api';
import { useGetTherapistStudentsQuery } from '../../students/api';

export default function T09Profile({ navigation }) {
  const dispatch = useDispatch();
  const { user, refreshToken } = useSelector((st) => st.auth);
  const stQ = useGetTherapistStudentsQuery();
  const [logoutApi, { isLoading: loggingOut }] = useLogoutAccountMutation();

  const studentsCount = Array.isArray(stQ.data) ? stQ.data.length : stQ.data?.items?.length || 0;

  const handleLogout = async () => {
    try {
      if (refreshToken) await logoutApi({ refreshToken }).unwrap();
    } catch {
      // ignore network error on logout
    }
    dispatch(logout());
  };

  return (
    <Screen
      variant="scroll"
      edges={['bottom']}
      backgroundColor={colors.bgSunken}
      contentContainerStyle={styles.screenPad}
      header={
        <AppBar
          title="Profile"
          subtitle={user?.empCode || 'Blessings Staff'}
          onBack={() => navigation.goBack()}
        />
      }
    >
      <View style={styles.head}>
        <Avatar id={user?.id} uri={user?.avatarUrl} name={user?.name || 'Teacher'} role="teacher" size="lg" ring />
        <View style={styles.headBody}>
          <Text style={styles.name}>{user?.name || 'Teacher'}</Text>
          <Text style={styles.sub}>
            {user?.speciality || 'Therapist'}{user?.empCode ? ` · ${user.empCode}` : ''}
          </Text>
          <Badge label={user?.status || 'active'} tone="brand" />
        </View>
      </View>

      <Text style={styles.secTitle}>Attendance &amp; leave</Text>
      <View>
        <ListRow
          icon={IconCalendarCheck}
          tone="success"
          title="My attendance"
          subtitle="Check-in times and days present this month"
          onPress={() => navigation.navigate(ROUTES.T15_MY_ATTENDANCE)}
        />
        <ListRow
          icon={IconBeach}
          tone="accent"
          title="Leave"
          subtitle="Apply and track leave requests"
          onPress={() => navigation.navigate(ROUTES.T08_LEAVE)}
        />
        <ListRow
          icon={IconMessageCircle}
          tone="brand"
          title="Messages"
          subtitle="Direct chats with Admin & Front Desk"
          onPress={() => navigation.getParent()?.getParent()?.navigate(ROUTES.T18_MESSAGES)}
        />
      </View>

      <Text style={styles.secTitle}>Details</Text>
      <View>
        <ListRow icon={IconPhone} title={user?.mobile || '—'} subtitle="Login mobile number" />
        <ListRow icon={IconStethoscope} title={user?.speciality || 'Therapist'} subtitle="Speciality" />
        <ListRow icon={IconUsers} title={`${studentsCount} children`} subtitle="Assigned by the centre" />
      </View>

      <Text style={styles.secTitle}>Security</Text>
      <View>
        <ListRow
          icon={IconLock}
          title="Change password"
          onPress={() => navigation.navigate(ROUTES.T10_CHANGE_PASSWORD)}
        />
      </View>

      <View style={styles.logoutWrap}>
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
  screenPad: { paddingHorizontal: 0, paddingTop: 0 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    paddingHorizontal: spacing.gutter,
    paddingVertical: spacing[5],
    backgroundColor: colors.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headBody: { flex: 1, alignItems: 'flex-start', gap: 4 },
  name: { fontSize: typography.size.xl, fontWeight: typography.weight.bold, color: colors.textPrimary },
  sub: { fontSize: typography.size.sm, fontWeight: typography.weight.medium, color: colors.textSecondary },
  secTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing[5],
    paddingBottom: spacing[2],
  },
  logoutWrap: {
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing[5],
    paddingBottom: spacing[4],
  },
});
