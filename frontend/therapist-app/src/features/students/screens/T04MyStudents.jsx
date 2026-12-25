// T-04 My Students — assigned children with therapy and hours
import React, { useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSelector } from 'react-redux';
import { IconSearch } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Avatar, Badge, Card, Input, StateView } from '@shared/ui';
import { ROUTES } from '@navigation/routes';
import { colors, radius, spacing, standards, typography } from '@theme';
import { useGetTherapistStudentsQuery } from '../api';

const FILTERS = ['All', 'Active', 'Paused'];

export default function T04MyStudents({ navigation }) {
  const me = useSelector((st) => st.auth.user);
  const stQ = useGetTherapistStudentsQuery();
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') stQ.refetch();
    });
    return () => sub.remove();
  }, [stQ]);

  const students = useMemo(() => (Array.isArray(stQ.data) ? stQ.data : stQ.data?.items || []), [stQ.data]);

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return students.filter((st) => {
      if (filter === 'Active' && st.status !== 'active') return false;
      if (filter === 'Paused' && st.status !== 'paused') return false;
      if (q && !`${st.name || ''} ${st.admissionNo || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [students, term, filter]);

  return (
    <Screen
      variant="scroll"
      edges={[]}
      refreshing={stQ.isFetching}
      onRefresh={stQ.refetch}
      backgroundColor={colors.bgSunken}
      header={<AppBar title="My Students" subtitle={`${students.length} assigned · ${me?.speciality || 'Therapist'}`} />}
    >
      <View style={styles.stack}>
        <Input
          left={<IconSearch size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />}
          placeholder="Search child or admission no."
          returnKeyType="search"
          value={term}
          onChangeText={setTerm}
        />

        <View style={styles.chipsRow}>
          {FILTERS.map((f) => {
            const active = filter === f;
            return (
              <Pressable key={f} onPress={() => setFilter(f)} style={[styles.chip, active && styles.chipOn]}>
                <Text style={[styles.chipTxt, active && styles.chipTxtOn]}>{f}</Text>
              </Pressable>
            );
          })}
        </View>

        <StateView
          isLoading={stQ.isLoading}
          isError={stQ.isError}
          isEmpty={!stQ.isLoading && filtered.length === 0}
          emptyTitle="No students found"
          emptyText="Assigned students will appear here."
          onRetry={stQ.refetch}
        >
          <View style={styles.list}>
            {filtered.map((st) => {
              const therapies = (st.therapies || st.enrolments || []).map((t) => t.therapyName || t.name).filter(Boolean);
              return (
                <Card
                  key={st.id}
                  onPress={() => navigation.navigate(ROUTES.T05_STUDENT_DETAIL, { studentId: st.id })}
                  style={styles.card}
                >
                  <View style={styles.row}>
                    <Avatar uri={st.avatarUrl} name={st.name} size="md" />
                    <View style={styles.body}>
                      <Text style={styles.name}>{st.name}</Text>
                      <Text style={styles.meta} numberOfLines={1}>
                        {therapies.length ? therapies.join(', ') : st.admissionNo} · {st.hoursPerDay || 1} hrs/day
                      </Text>
                    </View>
                    <Badge
                      label={st.status === 'paused' ? 'Paused' : 'Active'}
                      tone={st.status === 'paused' ? 'warn' : 'success'}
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
  stack: { gap: spacing[3] },
  chipsRow: { flexDirection: 'row', gap: spacing[2] },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1] + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bgSurface,
  },
  chipOn: { backgroundColor: colors.actionPrimary, borderColor: colors.actionPrimary },
  chipTxt: { fontSize: typography.size.xs, fontWeight: typography.weight.bold, color: colors.textSecondary },
  chipTxtOn: { color: colors.textInverse },
  list: { gap: spacing[3] },
  card: { padding: spacing[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  body: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.textPrimary },
  meta: { fontSize: typography.size.xs, color: colors.textSecondary },
});
