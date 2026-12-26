// T-07 My Month Log — sessions & hours marked this month (prototype parity)
import React, { useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  IconCalendarCheck,
  IconCalendarOff,
  IconCalendarX,
  IconChevronLeft,
  IconChevronRight,
} from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Badge, Card, Chip, ListRow, StateView, StatStrip } from '@shared/ui';
import { formatDate, todayIST } from '@utils/format';
import { colors, spacing, standards, typography } from '@theme';
import { useGetTherapistLogQuery } from '../api';

function shiftMonth(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

const ICONS = {
  attended: { Icon: IconCalendarCheck, tone: 'success' },
  absent: { Icon: IconCalendarX, tone: 'error' },
  cancelled: { Icon: IconCalendarOff, tone: 'accent' },
};

export default function T07MonthLog() {
  const [month, setMonth] = useState(() => todayIST().slice(0, 7));
  const [filter, setFilter] = useState('All');
  const q = useGetTherapistLogQuery(month);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') q.refetch();
    });
    return () => sub.remove();
  }, [q]);

  const rows = useMemo(() => (Array.isArray(q.data) ? q.data : q.data?.entries || q.data?.items || []), [q.data]);
  const attendedCount = rows.filter((r) => r.mark === 'attended').length;
  const totalHours = Number(
    q.data?.totalHours ?? rows.reduce((sum, r) => sum + (r.mark === 'attended' ? Number(r.hours || 0) : 0), 0)
  );
  const missedCount = rows.length - attendedCount;

  const filtered = useMemo(() => {
    if (filter === 'All') return rows;
    return rows.filter((r) => r.mark === filter.toLowerCase());
  }, [rows, filter]);

  return (
    <Screen
      variant="scroll"
      edges={[]}
      refreshing={q.isFetching}
      onRefresh={q.refetch}
      backgroundColor={colors.bgSunken}
      contentContainerStyle={styles.screenPad}
      header={<AppBar variant="root" title="Blessings" />}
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

        <StatStrip
          items={[
            { label: 'Sessions', value: String(attendedCount) },
            { label: 'Hours', value: `${totalHours}` },
            { label: 'Missed', value: String(missedCount) },
          ]}
        />

        <View style={styles.chipsRow}>
          {['All', 'Attended', 'Absent', 'Cancelled'].map((f) => (
            <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
          ))}
        </View>

        <StateView
          isLoading={q.isLoading}
          isError={q.isError}
          isEmpty={!q.isLoading && filtered.length === 0}
          emptyTitle="No sessions marked yet"
          emptyText="Sessions you mark this month appear here."
          onRetry={q.refetch}
        >
          <View style={styles.list}>
            {filtered.map((r) => {
              const meta = ICONS[r.mark] || ICONS.attended;
              return (
                <ListRow
                  key={r.id}
                  icon={meta.Icon}
                  tone={meta.tone}
                  title={r.studentName || 'Student'}
                  subtitle={`${formatDate(r.sessionDate)}${r.admissionNo ? ` · ${r.admissionNo}` : ''}`}
                  right={r.hours ? `${r.hours} hrs` : '—'}
                  meta={
                    <Badge
                      label={r.mark || 'attended'}
                      tone={r.mark === 'attended' ? 'success' : r.mark === 'absent' ? 'danger' : 'neutral'}
                    />
                  }
                />
              );
            })}
          </View>
        </StateView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenPad: { paddingHorizontal: 0, paddingTop: 0 },
  stack: { gap: spacing[1] },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing[3], marginHorizontal: spacing.gutter, marginTop: spacing[4] },
  monthTxt: { fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.textPrimary },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], paddingHorizontal: spacing.gutter, paddingBottom: spacing[2] },
  list: {},
});
