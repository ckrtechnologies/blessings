// T-15 My Attendance — monthly check-in/out log
import React, { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { IconCalendarCheck, IconChevronLeft, IconChevronRight } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Badge, Card, ListRow, StateView } from '@shared/ui';
import { formatDate, todayIST } from '@utils/format';
import { colors, spacing, standards, typography } from '@theme';
import { useGetMyStaffAttendanceLogQuery } from '../api';

function shiftMonth(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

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

export default function T15MyAttendance({ navigation }) {
  const [month, setMonth] = useState(() => todayIST().slice(0, 7));
  const q = useGetMyStaffAttendanceLogQuery(month);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') q.refetch();
    });
    return () => sub.remove();
  }, [q]);
  const rows = Array.isArray(q.data) ? q.data : q.data?.entries || q.data?.items || [];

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
              <ListRow
                key={r.id || r.day}
                icon={IconCalendarCheck}
                tone={r.late ? 'accent' : 'success'}
                title={formatDate(r.day || r.date)}
                subtitle={`In: ${formatIsoTimeIST(r.checkInAt)} · Out: ${formatIsoTimeIST(r.checkOutAt)}`}
                meta={<Badge label={r.late ? 'Late' : 'Present'} tone={r.late ? 'warn' : 'success'} />}
              />
            ))}
          </View>
        </StateView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing[3] },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing[3] },
  monthTxt: { fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.textPrimary },
  list: { gap: spacing[2] },
});
