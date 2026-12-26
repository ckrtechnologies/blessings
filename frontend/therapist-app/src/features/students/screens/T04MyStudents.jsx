// T-04 My Students — prototype T04Home parity (hello banner, stats, filter, full-bleed ListRow)
import React, { useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSelector } from 'react-redux';
import { IconMessageCircle, IconSearch } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Avatar, Badge, Chip, Input, ListRow, StateView, StatStrip } from '@shared/ui';
import { ROUTES } from '@navigation/routes';
import { formatDate, todayIST } from '@utils/format';
import { colors, spacing, standards, typography } from '@theme';
import { useGetTherapistStudentsQuery } from '../api';
import { useGetTherapistTodayQuery } from '../../today/api';
import { useGetTherapistLogQuery } from '../../attendance/api';

const FILTERS = ['All', 'To mark', 'Marked', 'Paused'];

export default function T04MyStudents({ navigation }) {
  const me = useSelector((st) => st.auth.user);
  const todayIso = todayIST();
  const month = todayIso.slice(0, 7);

  const stQ = useGetTherapistStudentsQuery();
  const todayQ = useGetTherapistTodayQuery();
  const logQ = useGetTherapistLogQuery(month);

  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        stQ.refetch();
        todayQ.refetch();
      }
    });
    return () => sub.remove();
  }, [stQ, todayQ]);

  const students = useMemo(() => (Array.isArray(stQ.data) ? stQ.data : stQ.data?.items || []), [stQ.data]);
  const todaySessions = useMemo(() => (Array.isArray(todayQ.data?.sessions) ? todayQ.data.sessions : []), [todayQ.data]);

  const todayMap = useMemo(() => {
    const map = {};
    todaySessions.forEach((s) => {
      const cid = s.child?.id || s.studentId;
      if (!cid) return;
      const marked = Boolean(s.attendanceId || s.mark);
      if (!map[cid]) map[cid] = marked ? 'Marked' : 'To mark';
      else if (!marked) map[cid] = 'To mark';
    });
    return map;
  }, [todaySessions]);

  const toMarkCount = students.filter((s) => s.status !== 'paused' && todayMap[s.id] === 'To mark').length;
  const hrsMonth = Math.round(Number(logQ.data?.totalHours || 0));

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return students.filter((st) => {
      const stState = st.status === 'paused' ? 'Paused' : todayMap[st.id] || 'Marked';
      if (filter === 'Paused' && st.status !== 'paused') return false;
      if (filter === 'To mark' && (st.status === 'paused' || stState !== 'To mark')) return false;
      if (filter === 'Marked' && (st.status === 'paused' || stState !== 'Marked')) return false;
      if (q && !`${st.name || ''} ${st.admissionNo || ''} ${st.therapyName || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [students, todayMap, term, filter]);

  return (
    <Screen
      variant="scroll"
      edges={[]}
      refreshing={stQ.isFetching}
      onRefresh={() => {
        stQ.refetch();
        todayQ.refetch();
      }}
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
      <View style={styles.hello}>
        <Avatar id={me?.id} uri={me?.avatarUrl} name={me?.name || 'Teacher'} role="teacher" size="md" ring />
        <View style={styles.flex1}>
          <Text style={styles.helloTitle}>Hello, {me?.name || 'Teacher'}</Text>
          <Text style={styles.helloSub}>{formatDate(todayIso)} · {me?.speciality || 'Therapist'}</Text>
        </View>
      </View>

      <StatStrip
        items={[
          { label: 'Assigned', value: String(students.length) },
          { label: 'To mark today', value: String(toMarkCount) },
          { label: 'Hrs this month', value: String(hrsMonth) },
        ]}
      />

      <Text style={styles.sectionTitle}>My students</Text>

      <View style={styles.searchWrap}>
        <Input
          left={<IconSearch size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />}
          placeholder="Search child or admission no."
          returnKeyType="search"
          value={term}
          onChangeText={setTerm}
        />
      </View>

      <View style={styles.chipsRow}>
        {FILTERS.map((f) => (
          <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
        ))}
      </View>

      <StateView
        isLoading={stQ.isLoading}
        isError={stQ.isError}
        isEmpty={!stQ.isLoading && filtered.length === 0}
        emptyTitle="No matching students"
        emptyText="Try another filter or search term."
        onRetry={stQ.refetch}
      >
        <View>
          {filtered.map((st) => {
            const isPaused = st.status === 'paused';
            const dayState = todayMap[st.id] || 'Marked';
            const badgeLabel = isPaused ? 'Paused' : dayState;
            const badgeTone = isPaused ? 'warn' : dayState === 'Marked' ? 'success' : 'info';

            return (
              <ListRow
                key={st.id}
                avatarId={st.id}
                avatarName={st.name}
                avatarUri={st.avatarUrl}
                title={st.name}
                subtitle={`${st.therapyName || st.admissionNo} · ${st.hoursPerDay || 1} hrs/day`}
                meta={<Badge label={badgeLabel} tone={badgeTone} />}
                onPress={() => navigation.navigate(ROUTES.T05_STUDENT_DETAIL, { studentId: st.id })}
              />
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
  hello: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing.gutter,
    paddingVertical: spacing[4],
    backgroundColor: colors.bgSurface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  helloTitle: { fontSize: typography.size.xl, fontWeight: typography.weight.bold, color: colors.textPrimary },
  helloSub: { fontSize: typography.size.sm, fontWeight: typography.weight.medium, color: colors.textSecondary, marginTop: 2 },
  sectionTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.textPrimary,
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing[2],
    paddingBottom: spacing[2],
  },
  searchWrap: {
    paddingHorizontal: spacing.gutter,
    paddingBottom: spacing[3],
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    paddingHorizontal: spacing.gutter,
    paddingBottom: spacing[3],
  },
});
