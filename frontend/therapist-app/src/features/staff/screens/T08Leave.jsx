// T-08 Leave & Balance — balances, apply form, request status
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDispatch } from 'react-redux';
import Screen from '@shared/layout/Screen';
import { AppBar, Badge, Button, Card, Input, StateView } from '@shared/ui';
import { pushToast } from '@store/toastSlice';
import { formatDate, todayIST } from '@utils/format';
import { colors, radius, spacing, typography } from '@theme';
import { useApplyLeaveMutation, useGetMyLeaveQuery } from '../api';

export default function T08Leave({ navigation }) {
  const dispatch = useDispatch();
  const q = useGetMyLeaveQuery();

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') q.refetch();
    });
    return () => sub.remove();
  }, [q]);
  const [applyLeave, { isLoading: applying }] = useApplyLeaveMutation();

  const today = todayIST();
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [reason, setReason] = useState('');
  const toRef = useRef(null);
  const reasonRef = useRef(null);

  const balances = Array.isArray(q.data?.balances) ? q.data.balances : [];
  const requests = Array.isArray(q.data?.requests) ? q.data.requests : [];
  const activeTypeId = leaveTypeId || balances[0]?.leaveTypeId || balances[0]?.id || 'casual';

  const submit = async () => {
    if (reason.trim().length < 3) {
      dispatch(pushToast({ message: 'Please enter a short reason (min 3 chars)', tone: 'error' }));
      return;
    }
    try {
      await applyLeave({
        leaveTypeId: activeTypeId,
        fromDate,
        toDate,
        halfDay: false,
        reason: reason.trim(),
      }).unwrap();
      setReason('');
      dispatch(pushToast({ message: 'Leave request submitted' }));
    } catch (err) {
      dispatch(pushToast({ message: err?.data?.error?.message || 'Unable to apply leave', tone: 'error' }));
    }
  };

  return (
    <Screen
      variant="form"
      edges={['bottom']}
      refreshing={q.isFetching}
      onRefresh={q.refetch}
      backgroundColor={colors.bgSunken}
      header={<AppBar title="Leave & Balance" onBack={() => navigation.goBack()} />}
      footer={<Button title="Apply for leave" loading={applying} onPress={submit} />}
    >
      <StateView isLoading={q.isLoading} isError={q.isError} onRetry={q.refetch}>
        <View style={styles.stack}>
          {balances.length > 0 && (
            <View style={styles.balGrid}>
              {balances.map((b) => {
                const id = b.leaveTypeId || b.id;
                const selected = id === activeTypeId;
                return (
                  <Pressable
                    key={id}
                    onPress={() => setLeaveTypeId(id)}
                    style={[styles.balCard, selected && styles.balSelected]}
                  >
                    <Text style={[styles.balVal, selected && styles.balTxtOn]}>{b.remaining ?? b.daysPerYear ?? 0}</Text>
                    <Text style={[styles.balLbl, selected && styles.balTxtOn]} numberOfLines={1}>{b.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <Card style={styles.formCard}>
            <Text style={styles.sectionTitle}>Request leave</Text>
            <Input
              label="From date (YYYY-MM-DD)"
              value={fromDate}
              onChangeText={setFromDate}
              returnKeyType="next"
              onSubmitEditing={() => toRef.current?.focus()}
            />
            <Input
              ref={toRef}
              label="To date (YYYY-MM-DD)"
              value={toDate}
              onChangeText={setToDate}
              returnKeyType="next"
              onSubmitEditing={() => reasonRef.current?.focus()}
            />
            <Input
              ref={reasonRef}
              label="Reason"
              value={reason}
              onChangeText={setReason}
              placeholder="e.g. Family function or medical leave"
              returnKeyType="done"
              onSubmitEditing={submit}
            />
          </Card>

          <Text style={styles.sectionTitle}>Recent requests ({requests.length})</Text>
          {requests.map((r) => (
            <Card key={r.id} style={styles.reqCard}>
              <View style={styles.reqRow}>
                <View style={styles.flex1}>
                  <Text style={styles.reqTitle}>{r.leaveTypeName || r.leaveTypeId} · {formatDate(r.fromDate)} – {formatDate(r.toDate)}</Text>
                  <Text style={styles.reqSub} numberOfLines={2}>{r.reason}</Text>
                </View>
                <Badge
                  label={r.status || 'pending'}
                  tone={r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'danger' : 'warn'}
                />
              </View>
            </Card>
          ))}
        </View>
      </StateView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing[3] },
  flex1: { flex: 1 },
  balGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  balCard: {
    minWidth: '30%',
    flex: 1,
    padding: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
    gap: 2,
  },
  balSelected: { backgroundColor: colors.actionPrimary, borderColor: colors.actionPrimary },
  balVal: { fontSize: typography.size.xl, fontWeight: typography.weight.heavy, color: colors.textBrand },
  balLbl: { fontSize: typography.size.xs, fontWeight: typography.weight.bold, color: colors.textSecondary },
  balTxtOn: { color: colors.textInverse },
  formCard: { gap: spacing[3] },
  sectionTitle: { fontSize: typography.size.md, fontWeight: typography.weight.bold, color: colors.textPrimary },
  reqCard: { padding: spacing[3] },
  reqRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  reqTitle: { fontSize: typography.size.sm, fontWeight: typography.weight.bold, color: colors.textPrimary },
  reqSub: { fontSize: typography.size.xs, color: colors.textSecondary, marginTop: 2 },
});
