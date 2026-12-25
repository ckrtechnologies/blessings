// T-07 My Month Log — sessions & hours marked this month
import React, { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Badge, Card, StateView } from '@shared/ui';
import { formatDate, todayIST } from '@utils/format';
import { colors, spacing, standards, typography } from '@theme';
import { useGetTherapistLogQuery } from '../api';

function shiftMonth(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

export default function T07MonthLog() {
  const [month, setMonth] = useState(() => todayIST().slice(0, 7));
  const q = useGetTherapistLogQuery(month);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') q.refetch();
    });
    return () => sub.remove();
  }, [q]);

  const rows = Array.isArray(q.data) ? q.data : q.data?.entries || q.data?.items || [];
  const totalHours = Number(
    q.data?.totalHours ?? rows.reduce((sum, r) => sum + (r.mark === 'attended' ? Number(r.hours || 0) : 0), 0)
  );
  const attendedCount = rows.filter((r) => r.mark === 'attended').length;

  return (
    <Screen
      variant="scroll"
      edges={[]}
      refreshing={q.isFetching}
      onRefresh={q.refetch}
      backgroundColor={colors.bgSunken}
      header={<AppBar title="My Log" subtitle="Sessions & hours marked" />}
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

        <View style={styles.statsRow}>
          <Card style={styles.statCard}>
            <Text style={styles.statVal}>{attendedCount}</Text>
            <Text style={styles.statLbl}>Attended</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statVal}>{totalHours} hrs</Text>
            <Text style={styles.statLbl}>Total hours</Text>
          </Card>
        </View>

        <StateView
          isLoading={q.isLoading}
          isError={q.isError}
          isEmpty={!q.isLoading && rows.length === 0}
          emptyTitle="No sessions in this month"
          emptyText="Marked sessions will appear here."
          onRetry={q.refetch}
        >
          <View style={styles.list}>
            {rows.map((r) => (
              <Card key={r.id} style={styles.rowCard}>
                <View style={styles.row}>
                  <View style={styles.flex1}>
                    <Text style={styles.title}>{r.studentName || 'Student'}</Text>
                    <Text style={styles.sub}>{formatDate(r.sessionDate)} · {r.hours ? `${r.hours} hrs` : '0 hrs'}</Text>
                  </View>
                  <Badge
                    label={r.mark || 'attended'}
                    tone={r.mark === 'attended' ? 'success' : r.mark === 'absent' ? 'danger' : 'neutral'}
                  />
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
  statsRow: { flexDirection: 'row', gap: spacing[3] },
  statCard: { flex: 1, alignItems: 'center', gap: 2, padding: spacing[3] },
  statVal: { fontSize: typography.size.xl, fontWeight: typography.weight.heavy, color: colors.textBrand },
  statLbl: { fontSize: typography.size.xs, color: colors.textSecondary, fontWeight: typography.weight.semibold },
  list: { gap: spacing[2] },
  rowCard: { padding: spacing[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  title: { fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.textPrimary },
  sub: { fontSize: typography.size.xs, color: colors.textSecondary, marginTop: 2 },
});
