// T-03 Set New Password — forced on first login
import React, { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { IconCircle, IconCircleCheck, IconLock } from '@tabler/icons-react-native';
import Screen from '@shared/layout/Screen';
import { AppBar, Button, Input } from '@shared/ui';
import { logout, setCredentials } from '@store/authSlice';
import { pushToast } from '@store/toastSlice';
import { colors, spacing, standards, typography } from '@theme';
import { useChangePasswordMutation } from '../api';

export default function T03SetPassword() {
  const dispatch = useDispatch();
  const { tempPassword } = useSelector((st) => st.auth);
  const confirmRef = useRef(null);
  const [changePw, { isLoading }] = useChangePasswordMutation();

  const [currentPassword, setCurrentPassword] = useState(tempPassword || '');
  const [nextPw, setNextPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  const rules = [
    [nextPw.length >= 8, 'At least 8 characters'],
    [/\d/.test(nextPw), 'One number'],
    [Boolean(nextPw) && nextPw === confirmPw, 'Both passwords match'],
  ];
  const allValid = Boolean(currentPassword) && rules.every((r) => r[0]);

  const submit = async () => {
    if (!allValid || isLoading) return;
    try {
      await changePw({ currentPassword, newPassword: nextPw }).unwrap();
      dispatch(setCredentials({ mustChangePassword: false, tempPassword: null }));
      dispatch(pushToast({ message: 'Password updated' }));
    } catch (err) {
      dispatch(pushToast({ message: err?.data?.error?.message || 'Unable to update password', tone: 'error' }));
    }
  };

  return (
    <Screen
      variant="form"
      edges={['bottom']}
      header={<AppBar title="Set your password" subtitle="First login" onBack={() => dispatch(logout())} />}
      footer={<Button title="Save password" disabled={!allValid} loading={isLoading} onPress={submit} />}
    >
      <View style={styles.stack}>
        {!tempPassword && (
          <Input
            label="Temporary password"
            left={<IconLock size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />}
            secureTextEntry
            returnKeyType="next"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            placeholder="Enter temporary password"
          />
        )}
        <Input
          label="New password"
          left={<IconLock size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />}
          secureTextEntry
          autoComplete="new-password"
          returnKeyType="next"
          value={nextPw}
          onChangeText={setNextPw}
          onSubmitEditing={() => confirmRef.current?.focus()}
          placeholder="New password"
        />
        <Input
          ref={confirmRef}
          label="Confirm password"
          left={<IconLock size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />}
          secureTextEntry
          autoComplete="new-password"
          returnKeyType="done"
          value={confirmPw}
          onChangeText={setConfirmPw}
          onSubmitEditing={submit}
          placeholder="Re-enter password"
        />
        <View style={styles.rules}>
          {rules.map(([ok, lbl]) => (
            <View key={lbl} style={styles.ruleRow}>
              {ok ? (
                <IconCircleCheck size={standards.sizeIconInline} color={colors.success} strokeWidth={2} />
              ) : (
                <IconCircle size={standards.sizeIconInline} color={colors.textMuted} strokeWidth={1.75} />
              )}
              <Text style={[styles.ruleTxt, ok && styles.ruleOk]}>{lbl}</Text>
            </View>
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing[4],
  },
  rules: {
    gap: spacing[2],
    paddingTop: spacing[1],
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  ruleTxt: {
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    fontWeight: typography.weight.medium,
  },
  ruleOk: {
    color: colors.success,
    fontWeight: typography.weight.bold,
  },
});
