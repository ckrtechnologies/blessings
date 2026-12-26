// T-05 Student Detail — plan, hours, health alerts, intake
import React, { useEffect } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { IconAlertTriangle, IconPhone, IconPill, IconStethoscope } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Avatar, Badge, Card, ListRow, StateView } from '@shared/ui';
import { colors, radius, spacing, typography } from '@theme';
import { useGetTherapistStudentDetailQuery } from '../api';

function calcAge(dob) {
  if (!dob) return null;
  const dt = new Date(dob);
  if (Number.isNaN(dt.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dt.getFullYear();
  const m = now.getMonth() - dt.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dt.getDate())) age -= 1;
  return Math.max(0, age);
}

export default function T05StudentDetail({ route, navigation }) {
  const { studentId } = route.params || {};
  const q = useGetTherapistStudentDetailQuery(studentId, { skip: !studentId });

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && studentId) q.refetch();
    });
    return () => sub.remove();
  }, [q, studentId]);

  const st = q.data || {};
  const alerts = st.alerts || [];
  const issues = st.issues || [];
  const age = calcAge(st.dob);

  return (
    <Screen
      variant="scroll"
      edges={['bottom']}
      refreshing={q.isFetching}
      onRefresh={q.refetch}
      backgroundColor={colors.bgSunken}
      header={<AppBar title={st.name || 'Student'} subtitle={st.admissionNo || 'Student detail'} onBack={() => navigation.goBack()} />}
    >
      <StateView isLoading={q.isLoading} isError={q.isError} isEmpty={!q.isLoading && !st.id} onRetry={q.refetch}>
        <View style={styles.stack}>
          <Card style={styles.headCard}>
            <View style={styles.headRow}>
              <Avatar id={studentId} uri={st.avatarUrl} name={st.name || 'Student'} size="lg" />
              <View style={styles.headBody}>
                <Text style={styles.name}>{st.name}</Text>
                <Text style={styles.meta}>
                  {st.admissionNo}{age !== null ? ` · ${age} yrs` : ''}{st.therapyName ? ` · ${st.therapyName}` : ''}
                </Text>
                <Badge label={st.status || 'active'} tone={st.status === 'active' ? 'success' : 'warn'} />
              </View>
            </View>
          </Card>

          {alerts.length > 0 && (
            <View style={styles.alertBox}>
              <IconAlertTriangle size={20} color={colors.error} strokeWidth={2} />
              <Text style={styles.alertTxt}>
                Health alert: {alerts.join(', ')}
                {st.foodAllergyDetails ? ` (${st.foodAllergyDetails})` : ''}
              </Text>
            </View>
          )}

          <Text style={styles.sectionTitle}>Plan &amp; allocation</Text>
          <Card style={styles.cardGap}>
            <View style={styles.kv}><Text style={styles.k}>Plan hours</Text><Text style={styles.v}>{st.hoursPerDay || 1} hrs / day</Text></View>
            <View style={styles.kv}><Text style={styles.k}>Therapy</Text><Text style={styles.v}>{st.therapyName || '—'}</Text></View>
          </Card>

          <Text style={styles.sectionTitle}>Intake &amp; health</Text>
          <View style={styles.listGap}>
            <ListRow
              icon={IconStethoscope}
              title={st.diagnosis || 'Diagnosis'}
              subtitle={issues.length ? `Reported: ${issues.join(', ')}` : 'No issues reported'}
            />
            <ListRow
              icon={IconPill}
              tone="accent"
              title="On-going medicines"
              subtitle={st.medicines || 'None reported'}
            />
            <ListRow
              icon={IconPhone}
              tone="brand"
              title="Parent contact"
              subtitle="Contact parent via front desk"
            />
          </View>
        </View>
      </StateView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing[3] },
  headCard: { padding: spacing[4] },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  headBody: { flex: 1, gap: 4 },
  name: { fontSize: typography.size.xl, fontWeight: typography.weight.heavy, color: colors.textPrimary },
  meta: { fontSize: typography.size.sm, color: colors.textSecondary },
  alertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    padding: spacing[3],
    borderRadius: radius.md,
    backgroundColor: colors.errorBg,
  },
  alertTxt: { flex: 1, fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: colors.error },
  sectionTitle: { fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.textPrimary, marginTop: spacing[1] },
  cardGap: { gap: spacing[2] },
  listGap: { gap: spacing[2] },
  kv: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  k: { fontSize: typography.size.sm, color: colors.textSecondary, fontWeight: typography.weight.medium },
  v: { fontSize: typography.size.sm, color: colors.textPrimary, fontWeight: typography.weight.bold },
});
