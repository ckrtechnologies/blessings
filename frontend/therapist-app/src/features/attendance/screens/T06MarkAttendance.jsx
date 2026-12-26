// T-06 Mark Attendance — Attended / Absent / Cancelled + hours stepper
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDispatch } from 'react-redux';
import { IconMinus, IconPlus } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Avatar, Button, Card, Input } from '@shared/ui';
import { pushToast } from '@store/toastSlice';
import { formatTime } from '@utils/format';
import { colors, radius, spacing, standards, typography } from '@theme';
import { useMarkSessionAttendanceMutation, useUpdateSessionAttendanceMutation } from '../api';

const STATUS_OPTS = [
  { value: 'attended', label: 'Attended' },
  { value: 'absent', label: 'Absent' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function T06MarkAttendance({ route, navigation }) {
  const dispatch = useDispatch();
  const { slotId, sessionDate, session = {} } = route.params || {};
  const existingId = session.attendanceId || null;
  const studentName = session.child?.name || session.studentName || 'Student';
  const studentAvatar = session.child?.avatarUrl || session.studentAvatarUrl;
  const therapy = session.therapy || session.therapyName || 'Therapy';
  const startTime = session.start || session.startAt;
  const endTime = session.end || session.endAt;

  const [mark, setMark] = useState(session.mark || 'attended');
  const [hours, setHours] = useState(Number(session.hours || 1));
  const [note, setNote] = useState('');

  const [createAtt, { isLoading: creating }] = useMarkSessionAttendanceMutation();
  const [updateAtt, { isLoading: updating }] = useUpdateSessionAttendanceMutation();
  const saving = creating || updating;

  const save = async () => {
    if (saving) return;
    const finalHours = mark === 'attended' ? hours : 0;
    try {
      if (existingId) {
        await updateAtt({ id: existingId, mark, hours: finalHours }).unwrap();
      } else {
        await createAtt({ slotId, sessionDate, mark, hours: finalHours }).unwrap();
      }
      dispatch(
        pushToast({
          message: `${studentName}: ${mark}${mark === 'attended' ? ` · ${hours} hrs` : ''}`,
        })
      );
      navigation.goBack();
    } catch (err) {
      dispatch(pushToast({ message: err?.data?.error?.message || 'Unable to save attendance', tone: 'error' }));
    }
  };

  return (
    <Screen
      variant="form"
      edges={['bottom']}
      header={<AppBar title="Mark attendance" subtitle="Today" onBack={() => navigation.goBack()} />}
      footer={<Button title="Save attendance" loading={saving} onPress={save} />}
    >
      <View style={styles.stack}>
        <Card style={styles.headCard}>
          <View style={styles.headRow}>
            <Avatar id={session.child?.id || session.studentId} uri={studentAvatar} name={studentName} size="md" />
            <View style={styles.headBody}>
              <Text style={styles.name}>{studentName}</Text>
              <Text style={styles.meta}>
                {therapy} · {formatTime(startTime)} – {formatTime(endTime)}
              </Text>
            </View>
          </View>
        </Card>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Session status</Text>
          <View style={styles.segRow}>
            {STATUS_OPTS.map((opt) => {
              const active = mark === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => setMark(opt.value)}
                  style={[styles.segBtn, active && styles.segActive]}
                >
                  <Text style={[styles.segTxt, active && styles.segTxtActive]}>{opt.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {mark === 'attended' && (
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Duration (hours)</Text>
            <View style={styles.stepper}>
              <Pressable
                onPress={() => setHours((h) => Math.max(0.5, Number((h - 0.5).toFixed(1))))}
                style={styles.stepBtn}
                accessibilityLabel="Decrease hours"
              >
                <IconMinus size={standards.sizeIconRow} color={colors.textBrand} strokeWidth={2} />
              </Pressable>
              <Text style={styles.stepVal}>{hours} hrs</Text>
              <Pressable
                onPress={() => setHours((h) => Math.min(6, Number((h + 0.5).toFixed(1))))}
                style={styles.stepBtn}
                accessibilityLabel="Increase hours"
              >
                <IconPlus size={standards.sizeIconRow} color={colors.textBrand} strokeWidth={2} />
              </Pressable>
            </View>
          </View>
        )}

        {mark !== 'attended' && (
          <Input
            label="Reason (optional)"
            value={note}
            onChangeText={setNote}
            placeholder="e.g. child unwell, parent informed"
            returnKeyType="done"
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing[4] },
  headCard: { padding: spacing[3] },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  headBody: { flex: 1, gap: 2 },
  name: { fontSize: typography.size.lg, fontWeight: typography.weight.bold, color: colors.textPrimary },
  meta: { fontSize: typography.size.sm, color: colors.textSecondary },
  fieldGroup: { gap: spacing[2] },
  label: { fontSize: typography.size.sm, fontWeight: typography.weight.semibold, color: colors.textPrimary },
  segRow: { flexDirection: 'row', gap: spacing[2] },
  segBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segActive: {
    backgroundColor: colors.actionPrimary,
    borderColor: colors.actionPrimary,
  },
  segTxt: { fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: colors.textPrimary },
  segTxtActive: { color: colors.textInverse },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    padding: spacing[2],
    backgroundColor: colors.bgSurface,
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: colors.bgBrandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: { fontSize: typography.size.xl, fontWeight: typography.weight.heavy, color: colors.textPrimary },
});
