// T-05 Student Detail — plan, hours, health alerts, intake
import React, { useEffect } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { IconAlertTriangle, IconPhone, IconPill, IconStethoscope } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Avatar, Badge, Card, StateView } from '@shared/ui';
import { formatDate } from '@utils/format';
import { colors, radius, spacing, standards, typography } from '@theme';
import { useGetTherapistStudentDetailQuery } from '../api';

export default function T05StudentDetail({ route, navigation }) {
  const { studentId } = route.params || {};
  const q = useGetTherapistStudentDetailQuery(studentId, { skip: !studentId });

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && studentId) q.refetch();
    });
    return () => sub.remove();
  }, [q, studentId]);

  const d = q.data || {};
  const st = d.student || d;
  const intake = d.intake || st.intake || {};
  const alerts = d.healthAlerts || st.healthAlerts || [];
  const recent = Array.isArray(d.recentAttendance) ? d.recentAttendance : [];
  const doneHrs = Number(d.monthHours?.attended || 0);
  const planHrs = Number(d.monthHours?.plan || (st.hoursPerDay || 1) * 24);
  const pct = planHrs > 0 ? Math.min(100, Math.round((doneHrs / planHrs) * 100)) : 0;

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
              <Avatar uri={st.avatarUrl} name={st.name || 'Student'} size="lg" />
              <View style={styles.headBody}>
                <Text style={styles.name}>{st.name}</Text>
                <Text style={styles.meta}>{st.admissionNo} · {st.hoursPerDay || 1} hrs/day</Text>
                <Badge label={st.status || 'active'} tone={st.status === 'active' ? 'success' : 'warn'} />
              </View>
            </View>
          </Card>

          {alerts.length > 0 && (
            <View style={styles.alertBox}>
              <IconAlertTriangle size={20} color={colors.error} strokeWidth={2} />
              <Text style={styles.alertTxt}>Health alert: {alerts.join(', ')}</Text>
            </View>
          )}

          <Text style={styles.sectionTitle}>Plan &amp; hours</Text>
          <Card style={styles.cardGap}>
            <View style={styles.kv}><Text style={styles.k}>Plan</Text><Text style={styles.v}>{st.hoursPerDay || 1} hrs / day</Text></View>
            <View style={styles.kv}><Text style={styles.k}>Hours done this month</Text><Text style={styles.v}>{doneHrs} of {planHrs} hrs</Text></View>
            <View style={styles.barTrack}><View style={[styles.barFill, { width: `${pct}%` }]} /></View>
          </Card>

          <Text style={styles.sectionTitle}>Intake &amp; health</Text>
          <Card style={styles.cardGap}>
            <View style={styles.infoRow}>
              <IconStethoscope size={standards.sizeIconInline} color={colors.textBrand} strokeWidth={1.75} />
              <View style={styles.flex1}>
                <Text style={styles.infoTitle}>Diagnosis / Concern</Text>
                <Text style={styles.infoSub}>{intake.concern || st.concern || 'Not specified'}</Text>
              </View>
            </View>
            <View style={styles.infoRow}>
              <IconPill size={standards.sizeIconInline} color={colors.textBrand} strokeWidth={1.75} />
              <View style={styles.flex1}>
                <Text style={styles.infoTitle}>On-going medicines</Text>
                <Text style={styles.infoSub}>{intake.medicines || 'None reported'}</Text>
              </View>
            </View>
            <View style={styles.infoRow}>
              <IconPhone size={standards.sizeIconInline} color={colors.textBrand} strokeWidth={1.75} />
              <View style={styles.flex1}>
                <Text style={styles.infoTitle}>{st.parentName || 'Parent'}</Text>
                <Text style={styles.infoSub}>Contact via front desk</Text>
              </View>
            </View>
          </Card>

          <Text style={styles.sectionTitle}>Recent sessions</Text>
          {recent.length > 0 ? (
            recent.slice(0, 6).map((a) => (
              <Card key={a.id} style={styles.sessCard}>
                <View style={styles.kv}>
                  <Text style={styles.k}>{formatDate(a.sessionDate)}</Text>
                  <Badge label={`${a.mark}${a.hours ? ` · ${a.hours}h` : ''}`} tone={a.mark === 'attended' ? 'success' : a.mark === 'absent' ? 'danger' : 'neutral'} />
                </View>
              </Card>
            ))
          ) : (
            <Card><Text style={styles.infoSub}>No recent sessions marked yet.</Text></Card>
          )}
        </View>
      </StateView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing[3] },
  flex1: { flex: 1 },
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
  kv: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  k: { fontSize: typography.size.sm, color: colors.textSecondary, fontWeight: typography.weight.medium },
  v: { fontSize: typography.size.sm, color: colors.textPrimary, fontWeight: typography.weight.bold },
  barTrack: { height: 8, borderRadius: radius.pill, backgroundColor: colors.bgBand, overflow: 'hidden', marginTop: 4 },
  barFill: { height: '100%', backgroundColor: colors.actionPrimary },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[2] },
  infoTitle: { fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: colors.textPrimary },
  infoSub: { fontSize: typography.size.xs, color: colors.textSecondary },
  sessCard: { padding: spacing[3] },
});
