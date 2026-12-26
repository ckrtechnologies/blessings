// T-14 Today — self check-in/out + today's sessions with health alerts
import React, { useEffect } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDispatch } from 'react-redux';
import {
  IconAlertTriangle,
  IconLogin2,
  IconLogout2,
  IconMessageCircle,
} from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Avatar, Badge, Button, StateView } from '@shared/ui';
import { pushToast } from '@store/toastSlice';
import { ROUTES, TABS } from '@navigation/routes';
import { formatDate, formatTime, todayIST } from '@utils/format';
import { colors, radius, spacing, standards, typography } from '@theme';
import {
  useGetTherapistTodayQuery,
  useStaffCheckInMutation,
  useStaffCheckOutMutation,
} from '../api';

function formatIsoTimeIST(iso) {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export default function T14Today({ navigation }) {
  const dispatch = useDispatch();
  const todayIso = todayIST();

  const todayQ = useGetTherapistTodayQuery();
  const [checkIn, { isLoading: checkingIn }] = useStaffCheckInMutation();
  const [checkOut, { isLoading: checkingOut }] = useStaffCheckOutMutation();

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') todayQ.refetch();
    });
    return () => sub.remove();
  }, [todayQ]);

  const data = todayQ.data || {};
  const sessions = Array.isArray(data.sessions) ? data.sessions : [];
  const checkInAt = data.checkIn?.at || null;
  const checkOutAt = data.checkOut?.at || null;
  const checkedIn = Boolean(checkInAt);
  const checkedOut = Boolean(checkOutAt);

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

  return (
    <Screen
      variant="scroll"
      edges={[]}
      refreshing={todayQ.isFetching}
      onRefresh={todayQ.refetch}
      backgroundColor={colors.bgSunken}
      contentContainerStyle={styles.screenPad}
      header={
        <AppBar
          variant="root"
          title="Blessings"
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
      <View style={styles.punchCard}>
        <View style={styles.punchTop}>
          <View style={styles.flex1}>
            <Text style={styles.punchTitle}>My attendance · {formatDate(data.date || todayIso)}</Text>
            <Text style={styles.punchSub}>
              {data.checkIn?.late ? 'Marked late today' : 'Late after 09:15 AM'}
            </Text>
          </View>
          <Badge
            label={checkedOut ? 'Checked out' : checkedIn ? 'At centre' : 'Not checked in'}
            tone={checkedOut ? 'neutral' : checkedIn ? 'success' : 'warn'}
          />
        </View>

        <View style={styles.timesRow}>
          <View style={styles.timeBox}>
            <Text style={styles.timeLbl}>Check in</Text>
            <Text style={styles.timeVal}>{formatIsoTimeIST(checkInAt)}</Text>
          </View>
          <View style={styles.timeBox}>
            <Text style={styles.timeLbl}>Check out</Text>
            <Text style={styles.timeVal}>{formatIsoTimeIST(checkOutAt)}</Text>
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
      </View>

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
        <View>
          {sessions.map((x) => {
            const child = x.child || {};
            const childName = child.name || x.studentName || 'Student';
            const alerts = x.alerts || x.healthAlerts || [];
            const isMarked = Boolean(x.attendanceId || x.mark);
            const openMark = () =>
              navigation.navigate(ROUTES.T06_MARK_ATTENDANCE, {
                slotId: x.slotId || x.id,
                sessionDate: data.date || todayIso,
                studentId: child.id || x.studentId,
                session: x,
              });

            return (
              <Pressable
                key={x.slotId || x.id}
                onPress={openMark}
                style={({ pressed }) => [styles.sessRow, pressed && { backgroundColor: colors.bgSunken }]}
              >
                <Avatar id={child.id} uri={child.avatarUrl} name={childName} size="md" />
                <View style={styles.sessBody}>
                  <Text style={styles.sessTime}>
                    {formatTime(x.start)} – {formatTime(x.end)}
                  </Text>
                  <Text style={styles.sessMeta} numberOfLines={1}>
                    {childName} · {x.therapy || 'Therapy'} · {x.room || 'Room'}
                  </Text>
                  {alerts.length > 0 && (
                    <View style={styles.alertRow}>
                      <IconAlertTriangle size={14} color={colors.error} strokeWidth={2} />
                      <Text style={styles.alertTxt}>{alerts.join(', ')}</Text>
                    </View>
                  )}
                </View>
                {isMarked ? (
                  <Badge
                    label={x.mark === 'absent' ? 'Absent' : x.mark === 'cancelled' ? 'Cancelled' : 'Marked'}
                    tone={x.mark === 'absent' ? 'danger' : 'success'}
                  />
                ) : (
                  <Button title="Mark" size="sm" variant="secondary" block={false} onPress={openMark} />
                )}
              </Pressable>
            );
          })}
        </View>
      </StateView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenPad: { paddingHorizontal: 0, paddingTop: 0 },
  flex1: { flex: 1 },
  punchCard: {
    marginHorizontal: spacing.gutter,
    marginTop: spacing[4],
    padding: spacing[4],
    borderRadius: radius.lg,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing[3],
  },
  punchTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing[2] },
  punchTitle: { fontSize: typography.size.lg, fontWeight: typography.weight.bold, color: colors.textPrimary },
  punchSub: { fontSize: typography.size.sm, fontWeight: typography.weight.medium, color: colors.textSecondary, marginTop: 2 },
  timesRow: { flexDirection: 'row', gap: spacing[2] },
  timeBox: {
    flex: 1,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: radius.md,
    backgroundColor: colors.bgSunken,
    gap: 2,
  },
  timeLbl: { fontSize: typography.size.xs, color: colors.textSecondary, fontWeight: typography.weight.semibold },
  timeVal: { fontSize: typography.size.xl, color: colors.textPrimary, fontWeight: typography.weight.heavy },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing[5],
    paddingBottom: spacing[2],
  },
  sectionTitle: { fontSize: typography.size.lg, fontWeight: typography.weight.bold, color: colors.textPrimary },
  sectionLink: { fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: colors.textBrand },
  sessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing.gutter,
    paddingVertical: spacing[3],
    backgroundColor: colors.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sessBody: { flex: 1, minWidth: 0, gap: 2 },
  sessTime: { fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.textPrimary },
  sessMeta: { fontSize: typography.size.sm, fontWeight: typography.weight.medium, color: colors.textSecondary },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  alertTxt: { fontSize: typography.size.xs, fontWeight: typography.weight.bold, color: colors.error },
});
