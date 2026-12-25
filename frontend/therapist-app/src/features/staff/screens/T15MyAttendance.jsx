// T-15 My Attendance — monthly check-in/out log
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Badge, Card, StateView } from '@shared/ui';
import { useGetMyStaffAttendanceLogQuery } from '../api';
import { formatDate, formatTime, todayIST } from '@utils/format';
import { colors, spacing, standards, typography } from '@theme';

function shiftMonth(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

export default function T15MyAttendance({ navigation }) {
  const [month, setMonth] = useState(() => todayIST().slice(0, 7));
  const q = useGetMyStaffAttendanceLogQuery(month);
  const rows = Array.isArray(q.data) ? q.data : q.data?.items || q.data?.logs || [];

  return (
    <Screen
      variant="scroll"
      edges={['bottom']}
      refreshing={q.isFetching}
      onRefresh={q.refetch}
      backgroundColor={colors.bgSunken}
      header={<AppBar title="My Attendance" subtitle={month} onBack={() => navigation.goBack()} />}
    >
      <View style={styles.stack}>
        <Card style={styles.monthBar}>
          <Pressable onPress={() => setMonth((m) => shiftMonth(m, -1))} hitSlop={10}>
            <IconChevronLeft size={standards.sizeIconRow} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.monthTxt}>{month}</Text>
          <Pressable onPress={() => setMonth((m) => shiftMonth(m, 1))} hitSlop={10}>
            <IconChevronRight size={standards.sizeIconRow} color={colors.textPrimary} />
          </Pressable>
        </Card>

        <StateView
          isLoading={q.isLoading}
          isError={q.isError}
          isEmpty={!q.isLoading && rows.length === 0}
          emptyTitle="No attendance records"
          emptyText="Check-in records for this month will appear here."
          onRetry={q.refetch}
        >
          <View style={styles.list}>
            {rows.map((r) => (
              <Card key={r.id || r.date} style={styles.rowCard}>
                <View style={styles.row}>
                  <View style={styles.flex1}>
                    <Text style={styles.title}>{formatDate(r.date || r.workDate)}</Text>
                    <Text style={styles.sub}>
                      In: {r.checkInAt ? formatTime(new Date(r.checkInAt).toTimeString().slice(0, 5)) : '—'} · Out:{' '}
                      {r.checkOutAt ? formatTime(new Date(r.checkOutAt).toTimeString().slice(0, 5)) : '—'}
                    </Text>
                  </View>
                  <Badge label={r.status || 'present'} tone={r.status === 'late' ? 'warn' : 'success'} />
                </View>
              </Card>
            ))}
          </View>
        </StateView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing[3] },
  flex1: { flex: 1 },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing[3] },
  monthTxt: { fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.textPrimary },
  list: { gap: spacing[2] },
  rowCard: { padding: spacing[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  title: { fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.textPrimary },
  sub: { fontSize: typography.size.xs, color: colors.textSecondary, marginTop: 2 },
});
