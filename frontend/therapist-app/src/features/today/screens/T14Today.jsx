// T-14 Today — self check-in/out + today's sessions with health alerts
import React, { useEffect } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import {
  IconAlertTriangle,
  IconLogin2,
  IconLogout2,
  IconMessageCircle,
} from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Avatar, Badge, Button, Card, StateView } from '@shared/ui';
import { pushToast } from '@store/toastSlice';
import { ROUTES, TABS } from '@navigation/routes';
import { formatDate, formatTime, todayIST } from '@utils/format';
import { colors, spacing, standards, typography } from '@theme';
import {
  useGetMyStaffAttendanceQuery,
  useGetTherapistTodayQuery,
  useStaffCheckInMutation,
  useStaffCheckOutMutation,
} from '../api';

export default function T14Today({ navigation }) {
  const dispatch = useDispatch();
  const me = useSelector((st) => st.auth.user);
  const todayIso = todayIST();
  const monthYm = todayIso.slice(0, 7);

  const todayQ = useGetTherapistTodayQuery();
  const staffQ = useGetMyStaffAttendanceQuery(monthYm);
  const [checkIn, { isLoading: checkingIn }] = useStaffCheckInMutation();
  const [checkOut, { isLoading: checkingOut }] = useStaffCheckOutMutation();

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        todayQ.refetch();
        staffQ.refetch();
      }
    });
    return () => sub.remove();
  }, [todayQ, staffQ]);

  const sessions = Array.isArray(todayQ.data) ? todayQ.data : todayQ.data?.sessions || todayQ.data?.items || [];
  const staffLogs = Array.isArray(staffQ.data) ? staffQ.data : staffQ.data?.items || staffQ.data?.logs || [];
  const todayShift = staffLogs.find((l) => String(l.date || l.workDate || '').slice(0, 10) === todayIso) || null;

  const checkedIn = Boolean(todayShift?.checkInAt || todayShift?.loginAt);
  const checkedOut = Boolean(todayShift?.checkOutAt || todayShift?.logoutAt);

  const handleCheckIn = async () => {
    try {
      await checkIn().unwrap();
      dispatch(pushToast({ message: 'Checked in for today' }));
    } catch (err) {
      dispatch(pushToast({ message: err?.data?.error?.message || 'Unable to check in', tone: 'error' }));
    }
  };

  const handleCheckOut = async () => {
    try {
      await checkOut().unwrap();
      dispatch(pushToast({ message: 'Checked out for today' }));
    } catch (err) {
      dispatch(pushToast({ message: err?.data?.error?.message || 'Unable to check out', tone: 'error' }));
    }
  };

  const refreshing = todayQ.isFetching || staffQ.isFetching;
  const onRefresh = () => {
    todayQ.refetch();
    staffQ.refetch();
  };

  return (
    <Screen
      variant="scroll"
      edges={[]}
      refreshing={refreshing}
      onRefresh={onRefresh}
      backgroundColor={colors.bgSunken}
      header={
        <AppBar
          title="Today"
          subtitle={me?.name || 'Blessings Therapist'}
          right={
            <Pressable
              onPress={() => navigation.getParent()?.getParent()?.navigate(ROUTES.T18_MESSAGES)}
              hitSlop={10}
              accessibilityLabel="Messages"
            >
              <IconMessageCircle size={standards.sizeIconBar} color={colors.textInverse} strokeWidth={1.75} />
            </Pressable>
          }
        />
      }
    >
      <View style={styles.stack}>
        <Card style={styles.punchCard}>
          <View style={styles.punchTop}>
            <View style={styles.flex1}>
              <Text style={styles.punchTitle}>My attendance · {formatDate(todayIso)}</Text>
              <Text style={styles.punchSub}>Tap below when you arrive or leave the centre</Text>
            </View>
            <Badge
              label={checkedOut ? 'Checked out' : checkedIn ? 'At centre' : 'Not checked in'}
              tone={checkedOut ? 'neutral' : checkedIn ? 'success' : 'warn'}
            />
          </View>

          <View style={styles.timesRow}>
            <View style={styles.timeBox}>
              <Text style={styles.timeLbl}>Check in</Text>
              <Text style={styles.timeVal}>
                {todayShift?.checkInAt ? formatTime(new Date(todayShift.checkInAt).toTimeString().slice(0, 5)) : '—'}
              </Text>
            </View>
            <View style={styles.timeBox}>
              <Text style={styles.timeLbl}>Check out</Text>
              <Text style={styles.timeVal}>
                {todayShift?.checkOutAt ? formatTime(new Date(todayShift.checkOutAt).toTimeString().slice(0, 5)) : '—'}
              </Text>
            </View>
          </View>

          {!checkedIn && (
            <Button
              title="Check in"
              loading={checkingIn}
              onPress={handleCheckIn}
              icon={<IconLogin2 size={standards.sizeIconInline} color={colors.textInverse} strokeWidth={2} />}
            />
          )}
          {checkedIn && !checkedOut && (
            <Button
              title="Check out"
              variant="outline"
              loading={checkingOut}
              onPress={handleCheckOut}
              icon={<IconLogout2 size={standards.sizeIconInline} color={colors.actionPrimary} strokeWidth={2} />}
            />
          )}
        </Card>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Today&apos;s sessions ({sessions.length})</Text>
          <Pressable onPress={() => navigation.navigate(TABS.STUDENTS)} hitSlop={8}>
            <Text style={styles.sectionLink}>Students</Text>
          </Pressable>
        </View>

        <StateView
          isLoading={todayQ.isLoading}
          isError={todayQ.isError}
          isEmpty={!todayQ.isLoading && sessions.length === 0}
          emptyTitle="No sessions today"
          emptyText="Your timetable is scheduled by the front desk."
          onRetry={todayQ.refetch}
        >
          <View style={styles.sessList}>
            {sessions.map((x) => {
              const alerts = x.healthAlerts || x.alerts || [];
              const isMarked = Boolean(x.attendanceId || x.mark);
              return (
                <Card
                  key={x.slotId || x.id}
                  onPress={() =>
                    navigation.navigate(ROUTES.T06_MARK_ATTENDANCE, {
                      slotId: x.slotId || x.id,
                      sessionDate: todayIso,
                      studentId: x.studentId,
                      session: x,
                    })
                  }
                  style={styles.sessCard}
                >
                  <View style={styles.sessRow}>
                    <Avatar uri={x.studentAvatarUrl} name={x.studentName || 'Student'} size="sm" />
                    <View style={styles.sessBody}>
                      <Text style={styles.sessTime}>
                        {formatTime(x.startAt)} – {formatTime(x.endAt)}
                      </Text>
                      <Text style={styles.sessMeta} numberOfLines={1}>
                        {x.studentName} · {x.therapyName || 'Therapy'} · {x.room || 'Room'}
                      </Text>
                      {alerts.length > 0 && (
                        <View style={styles.alertRow}>
                          <IconAlertTriangle size={14} color={colors.error} strokeWidth={2} />
                          <Text style={styles.alertTxt}>{alerts.join(', ')}</Text>
                        </View>
                      )}
                    </View>
                    <Badge
                      label={isMarked ? String(x.mark || 'Marked') : 'Mark'}
                      tone={x.mark === 'absent' ? 'danger' : isMarked ? 'success' : 'brand'}
                    />
                  </View>
                </Card>
              );
            })}
          </View>
        </StateView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing[4] },
  flex1: { flex: 1 },
  punchCard: { gap: spacing[3] },
  punchTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing[2] },
  punchTitle: { fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.textPrimary },
  punchSub: { fontSize: typography.size.xs, color: colors.textSecondary, marginTop: 2 },
  timesRow: { flexDirection: 'row', gap: spacing[3] },
  timeBox: {
    flex: 1,
    padding: spacing[3],
    borderRadius: 10,
    backgroundColor: colors.bgSunken,
    gap: 2,
  },
  timeLbl: { fontSize: typography.size.xs, color: colors.textMuted, fontWeight: typography.weight.semibold },
  timeVal: { fontSize: typography.size.md, color: colors.textPrimary, fontWeight: typography.weight.bold },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: typography.size.lg, fontWeight: typography.weight.bold, color: colors.textPrimary },
  sectionLink: { fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: colors.textBrand },
  sessList: { gap: spacing[3] },
  sessCard: { padding: spacing[3] },
  sessRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  sessBody: { flex: 1, minWidth: 0, gap: 2 },
  sessTime: { fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: colors.textPrimary },
  sessMeta: { fontSize: typography.size.xs, color: colors.textSecondary },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  alertTxt: { fontSize: typography.size.xs, fontWeight: typography.weight.bold, color: colors.error },
});
